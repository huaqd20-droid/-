import { io, Socket } from "socket.io-client";
import { StreamMetadata, Participant } from "../types";

export interface WebRTCConfig {
  roomId: string;
  role: "host" | "viewer";
  nickname: string;
  avatar: string;
  onRemoteStream: (stream: MediaStream, type: "screen" | "camera") => void;
  onStreamMetaUpdate: (meta: StreamMetadata) => void;
  onPeerJoined: (participant: Participant) => void;
  onPeerLeft: () => void;
  onChatMessage: (msg: any) => void;
  onRemoteSubtitle: (data: { sender: string; text: string; isFinal: boolean }) => void;
  onCoupleAction: (data: { action: string; payload: any; senderName: string }) => void;
  onConnectionStateChange: (state: RTCPeerConnectionState) => void;
}

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun2.l.google.com:19302" },
  ],
};

export class WebRTCManager {
  private socket: Socket | null = null;
  private pc: RTCPeerConnection | null = null;
  private config: WebRTCConfig;
  private localCameraStream: MediaStream | null = null;
  private localScreenStream: MediaStream | null = null;
  private mixedAudioTrack: MediaStreamTrack | null = null;
  private pendingCandidates: RTCIceCandidateInit[] = [];

  constructor(config: WebRTCConfig) {
    this.config = config;
  }

  public initSocket() {
    this.socket = io(window.location.origin, {
      transports: ["websocket", "polling"],
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    this.socket.on("connect", () => {
      console.log("Connected to signaling server with socket ID:", this.socket?.id);
      this.socket?.emit("join-room", {
        roomId: this.config.roomId,
        role: this.config.role,
        nickname: this.config.nickname,
        avatar: this.config.avatar,
      });
    });

    this.socket.on("joined-room-success", (data) => {
      console.log("Joined room successfully:", data);
      if (data.otherParticipant) {
        this.config.onPeerJoined(data.otherParticipant);
        // If host, initiate WebRTC offer
        if (this.config.role === "host") {
          this.createOffer();
        }
      }
    });

    this.socket.on("peer-joined", (data) => {
      console.log("Peer joined room:", data);
      this.config.onPeerJoined(data.participant);
      // If host, initiate offer when peer joins
      if (this.config.role === "host") {
        this.createOffer();
      }
    });

    this.socket.on("peer-left", () => {
      console.log("Peer left room");
      this.config.onPeerLeft();
      this.closePeerConnection();
    });

    this.socket.on("offer", async ({ offer }) => {
      console.log("Received WebRTC offer");
      await this.handleOffer(offer);
    });

    this.socket.on("answer", async ({ answer }) => {
      console.log("Received WebRTC answer");
      await this.handleAnswer(answer);
    });

    this.socket.on("ice-candidate", async ({ candidate }) => {
      await this.handleIceCandidate(candidate);
    });

    this.socket.on("stream-meta-update", (meta: StreamMetadata) => {
      this.config.onStreamMetaUpdate(meta);
    });

    this.socket.on("new-message", (msg) => {
      this.config.onChatMessage(msg);
    });

    this.socket.on("remote-subtitle", (data) => {
      this.config.onRemoteSubtitle(data);
    });

    this.socket.on("couple-action", (data) => {
      this.config.onCoupleAction(data);
    });
  }

  private initPeerConnection(): RTCPeerConnection {
    if (this.pc) return this.pc;

    this.pc = new RTCPeerConnection(ICE_SERVERS);

    this.pc.onicecandidate = (event) => {
      if (event.candidate && this.socket) {
        this.socket.emit("ice-candidate", {
          roomId: this.config.roomId,
          candidate: event.candidate,
        });
      }
    };

    this.pc.onnegotiationneeded = async () => {
      console.log("WebRTC negotiation needed");
      if (this.config.role === "host" || this.pc?.signalingState === "stable") {
        await this.createOffer();
      }
    };

    this.pc.onconnectionstatechange = () => {
      if (this.pc) {
        console.log("WebRTC connection state changed:", this.pc.connectionState);
        this.config.onConnectionStateChange(this.pc.connectionState);
      }
    };

    this.pc.ontrack = (event) => {
      console.log("Received remote track:", event.track.kind, event.streams);
      const stream = event.streams[0] || new MediaStream([event.track]);

      // Handle unmuting / active events
      event.track.onunmute = () => {
        console.log("Remote track unmuted:", event.track.kind);
        const isScreen = stream.id.includes("screen") || (event.track.label && event.track.label.toLowerCase().includes("screen"));
        this.config.onRemoteStream(stream, isScreen ? "screen" : "camera");
      };

      const isScreen = stream.id.includes("screen") || (event.track.label && event.track.label.toLowerCase().includes("screen"));
      this.config.onRemoteStream(stream, isScreen ? "screen" : "camera");
    };

    // Attach currently active local tracks
    this.syncLocalTracksToPeer();

    return this.pc;
  }

  public syncLocalTracksToPeer() {
    if (!this.pc || this.pc.signalingState === "closed") return;

    try {
      const currentSenders = this.pc.getSenders();
      let hasAddedTrack = false;

      // 1. Camera stream tracks
      if (this.localCameraStream) {
        this.localCameraStream.getVideoTracks().forEach((track) => {
          const sender = currentSenders.find((s) => s.track?.id === track.id || (s.track?.kind === "video" && !s.track.label.toLowerCase().includes("screen")));
          if (sender) {
            try { sender.replaceTrack(track); } catch (e) {}
          } else {
            try {
              this.pc?.addTrack(track, this.localCameraStream!);
              hasAddedTrack = true;
            } catch (e) {}
          }
        });
      }

      // 2. Screen stream tracks
      if (this.localScreenStream) {
        this.localScreenStream.getVideoTracks().forEach((track) => {
          const sender = currentSenders.find((s) => s.track?.id === track.id || (s.track?.label && s.track.label.toLowerCase().includes("screen")));
          if (sender) {
            try { sender.replaceTrack(track); } catch (e) {}
          } else {
            try {
              this.pc?.addTrack(track, this.localScreenStream!);
              hasAddedTrack = true;
            } catch (e) {}
          }
        });
      }

      // 3. Mixed audio track
      if (this.mixedAudioTrack) {
        const audioSender = currentSenders.find((s) => s.track?.kind === "audio");
        if (audioSender) {
          try { audioSender.replaceTrack(this.mixedAudioTrack); } catch (e) {}
        } else {
          try {
            const audioStream = new MediaStream([this.mixedAudioTrack]);
            this.pc?.addTrack(this.mixedAudioTrack, audioStream);
            hasAddedTrack = true;
          } catch (e) {}
        }
      }

      if (hasAddedTrack && this.pc.signalingState === "stable") {
        this.createOffer();
      }
    } catch (err) {
      console.warn("Error syncing local tracks:", err);
    }
  }

  public async createOffer() {
    const pc = this.initPeerConnection();
    this.syncLocalTracksToPeer();
    try {
      const offer = await pc.createOffer({
        offerToReceiveAudio: true,
        offerToReceiveVideo: true,
      });
      await pc.setLocalDescription(offer);
      this.socket?.emit("offer", {
        roomId: this.config.roomId,
        offer,
      });
    } catch (err) {
      console.error("Error creating offer:", err);
    }
  }

  public async handleOffer(offer: RTCSessionDescriptionInit) {
    const pc = this.initPeerConnection();
    this.syncLocalTracksToPeer();
    try {
      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      await this.drainPendingCandidates();

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      this.socket?.emit("answer", {
        roomId: this.config.roomId,
        answer,
      });
    } catch (err) {
      console.error("Error handling offer:", err);
    }
  }

  public async handleAnswer(answer: RTCSessionDescriptionInit) {
    if (!this.pc) return;
    try {
      await this.pc.setRemoteDescription(new RTCSessionDescription(answer));
      await this.drainPendingCandidates();
    } catch (err) {
      console.error("Error handling answer:", err);
    }
  }

  public async handleIceCandidate(candidate: RTCIceCandidateInit) {
    if (!candidate) return;
    if (!this.pc || !this.pc.remoteDescription || !this.pc.remoteDescription.type) {
      // Queue candidate until remote description is set
      this.pendingCandidates.push(candidate);
      return;
    }
    try {
      await this.pc.addIceCandidate(new RTCIceCandidate(candidate));
    } catch (err) {
      console.warn("Error adding ice candidate:", err);
    }
  }

  private async drainPendingCandidates() {
    if (!this.pc || !this.pc.remoteDescription) return;
    const candidates = [...this.pendingCandidates];
    this.pendingCandidates = [];
    for (const cand of candidates) {
      try {
        await this.pc.addIceCandidate(new RTCIceCandidate(cand));
      } catch (err) {
        console.warn("Error adding queued ice candidate:", err);
      }
    }
  }

  public setLocalCamera(stream: MediaStream | null) {
    this.localCameraStream = stream;
    this.syncLocalTracksToPeer();
  }

  public setLocalScreen(stream: MediaStream | null) {
    this.localScreenStream = stream;
    this.syncLocalTracksToPeer();
    if (this.socket) {
      this.socket.emit("stream-meta-update", {
        roomId: this.config.roomId,
        meta: { screenShare: !!stream },
      });
    }
  }

  public setMixedAudioTrack(track: MediaStreamTrack | null) {
    this.mixedAudioTrack = track;
    this.syncLocalTracksToPeer();
  }

  public sendChatMessage(text: string, type: "chat" | "topic" | "emotion" = "chat") {
    this.socket?.emit("send-message", {
      roomId: this.config.roomId,
      text,
      type,
    });
  }

  public broadcastSubtitle(text: string, isFinal: boolean) {
    this.socket?.emit("broadcast-subtitle", {
      roomId: this.config.roomId,
      text,
      isFinal,
    });
  }

  public sendCoupleAction(action: string, payload: any = {}) {
    this.socket?.emit("couple-action", {
      roomId: this.config.roomId,
      action,
      payload,
    });
  }

  public closePeerConnection() {
    if (this.pc) {
      try {
        this.pc.close();
      } catch (e) {}
      this.pc = null;
    }
    this.pendingCandidates = [];
  }

  public dispose() {
    this.closePeerConnection();
    if (this.socket) {
      try {
        this.socket.disconnect();
      } catch (e) {}
      this.socket = null;
    }
    this.localCameraStream?.getTracks().forEach((t) => t.stop());
    this.localScreenStream?.getTracks().forEach((t) => t.stop());
  }
}

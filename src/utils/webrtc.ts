import { io, Socket } from "socket.io-client";
import { StreamMetadata, Participant } from "../types";

export interface WebRTCConfig {
  roomId: string;
  role: "host" | "viewer";
  nickname: string;
  avatar: string;
  initialCameraStream?: MediaStream | null;
  initialScreenStream?: MediaStream | null;
  initialMixedAudioTrack?: MediaStreamTrack | null;
  onRemoteStream: (stream: MediaStream, type: "screen" | "camera") => void;
  onStreamMetaUpdate: (meta: StreamMetadata) => void;
  onPeerJoined: (participant: Participant) => void;
  onPeerLeft: () => void;
  onChatMessage: (msg: any) => void;
  onRemoteSubtitle: (data: { sender: string; text: string; isFinal: boolean }) => void;
  onCoupleAction: (data: { action: string; payload: any; senderName: string }) => void;
  onConnectionStateChange: (state: RTCPeerConnectionState) => void;
}

export interface RemoteTracksMeta {
  cameraTrackId?: string;
  screenTrackId?: string;
  audioTrackId?: string;
  screenShareActive: boolean;
  cameraActive: boolean;
}

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun2.l.google.com:19302" },
    { urls: "stun:stun3.l.google.com:19302" },
    { urls: "stun:stun4.l.google.com:19302" },
  ],
  iceCandidatePoolSize: 2,
};

export class WebRTCManager {
  private socket: Socket | null = null;
  private pc: RTCPeerConnection | null = null;
  private config: WebRTCConfig;
  private polite: boolean;
  private makingOffer: boolean = false;
  private ignoreOffer: boolean = false;
  private isSettingRemoteAnswerPending: boolean = false;

  private localCameraStream: MediaStream | null = null;
  private localScreenStream: MediaStream | null = null;
  private mixedAudioTrack: MediaStreamTrack | null = null;

  // Remote streams and tracks
  private remoteCameraStream: MediaStream | null = null;
  private remoteScreenStream: MediaStream | null = null;
  private remoteAudioStream: MediaStream | null = null;
  private remoteTracksMeta: RemoteTracksMeta | null = null;

  private pendingCandidates: RTCIceCandidateInit[] = [];
  private lastMetaJson: string = "";

  constructor(config: WebRTCConfig) {
    this.config = config;
    // Host is polite to avoid offer glare when peer joins
    this.polite = config.role === "viewer";
    if (config.initialCameraStream) this.localCameraStream = config.initialCameraStream;
    if (config.initialScreenStream) this.localScreenStream = config.initialScreenStream;
    if (config.initialMixedAudioTrack) this.mixedAudioTrack = config.initialMixedAudioTrack;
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

      this.broadcastTracksMeta();
    });

    this.socket.on("joined-room-success", (data) => {
      console.log("Joined room successfully:", data);
      if (data.streamMeta) {
        this.config.onStreamMetaUpdate(data.streamMeta);
      }
      if (data.otherParticipant) {
        this.config.onPeerJoined(data.otherParticipant);
        this.initPeerConnection();
        this.syncLocalTracksToPeer();
      }
    });

    this.socket.on("peer-joined", (data) => {
      console.log("Peer joined room:", data);
      this.config.onPeerJoined(data.participant);
      this.initPeerConnection();
      this.syncLocalTracksToPeer();
      this.broadcastTracksMeta();
    });

    this.socket.on("peer-left", () => {
      console.log("Peer left room");
      this.config.onPeerLeft();
      this.remoteCameraStream = null;
      this.remoteScreenStream = null;
      this.remoteAudioStream = null;
      this.remoteTracksMeta = null;
      this.closePeerConnection();
    });

    // Perfect Negotiation: Offer
    this.socket.on("offer", async ({ offer }) => {
      await this.handleOffer(offer);
    });

    // Perfect Negotiation: Answer
    this.socket.on("answer", async ({ answer }) => {
      await this.handleAnswer(answer);
    });

    // ICE Candidate
    this.socket.on("ice-candidate", async ({ candidate }) => {
      await this.handleIceCandidate(candidate);
    });

    // Stream Track Mapping & Meta
    this.socket.on("stream-tracks-meta", ({ tracksMeta }) => {
      this.remoteTracksMeta = tracksMeta;
      this.reclassifyRemoteTracks();
    });

    this.socket.on("stream-meta-update", (meta: StreamMetadata) => {
      this.config.onStreamMetaUpdate(meta);
      if (!meta.screenShare && this.remoteScreenStream) {
        this.remoteScreenStream = null;
        this.config.onRemoteStream(new MediaStream(), "screen");
      }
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
    if (this.pc && this.pc.signalingState !== "closed") {
      return this.pc;
    }

    this.pc = new RTCPeerConnection(ICE_SERVERS);

    this.pc.onicecandidate = (event) => {
      if (event.candidate && this.socket) {
        this.socket.emit("ice-candidate", {
          roomId: this.config.roomId,
          candidate: event.candidate,
        });
      }
    };

    // Standard Perfect Negotiation onnegotiationneeded
    this.pc.onnegotiationneeded = async () => {
      if (!this.pc) return;
      try {
        if (this.makingOffer || this.pc.signalingState !== "stable") {
          return;
        }
        this.makingOffer = true;
        const offer = await this.pc.createOffer();
        if (this.pc.signalingState !== "stable") return;
        await this.pc.setLocalDescription(offer);
        this.socket?.emit("offer", {
          roomId: this.config.roomId,
          offer: this.pc.localDescription,
        });
      } catch (err) {
        console.warn("Negotiation needed error:", err);
      } finally {
        this.makingOffer = false;
      }
    };

    this.pc.onconnectionstatechange = () => {
      if (this.pc) {
        this.config.onConnectionStateChange(this.pc.connectionState);
      }
    };

    this.pc.ontrack = (event) => {
      const track = event.track;

      if (track.kind === "audio") {
        if (!this.remoteAudioStream) {
          this.remoteAudioStream = new MediaStream([track]);
        } else {
          const currentAudio = this.remoteAudioStream.getAudioTracks()[0];
          if (currentAudio && currentAudio.id !== track.id) {
            this.remoteAudioStream.removeTrack(currentAudio);
            this.remoteAudioStream.addTrack(track);
          }
        }
        this.config.onRemoteStream(this.remoteAudioStream, "camera");
        return;
      }

      if (track.kind === "video") {
        this.classifyAndDispatchVideoTrack(track, event.streams[0]);
      }

      track.onended = () => {
        this.reclassifyRemoteTracks();
      };
      track.onunmute = () => {
        if (track.kind === "video") {
          this.classifyAndDispatchVideoTrack(track, event.streams[0]);
        }
      };
    };

    return this.pc;
  }

  private classifyAndDispatchVideoTrack(track: MediaStreamTrack, originalStream?: MediaStream) {
    const trackId = track.id;
    const isExplicitScreen =
      this.remoteTracksMeta?.screenTrackId === trackId ||
      (this.remoteTracksMeta?.screenShareActive &&
        this.remoteCameraStream &&
        this.remoteCameraStream.getVideoTracks().some((t) => t.id !== trackId)) ||
      (originalStream && originalStream.id.toLowerCase().includes("screen")) ||
      (track.label && track.label.toLowerCase().includes("screen"));

    if (isExplicitScreen) {
      if (!this.remoteScreenStream || this.remoteScreenStream.getVideoTracks()[0]?.id !== trackId) {
        this.remoteScreenStream = new MediaStream([track]);
        this.config.onRemoteStream(this.remoteScreenStream, "screen");
      }
    } else {
      if (!this.remoteCameraStream || this.remoteCameraStream.getVideoTracks()[0]?.id !== trackId) {
        this.remoteCameraStream = new MediaStream([track]);
        this.config.onRemoteStream(this.remoteCameraStream, "camera");
      }
    }
  }

  private reclassifyRemoteTracks() {
    if (!this.pc) return;
    const receivers = this.pc.getReceivers();
    receivers.forEach((receiver) => {
      const track = receiver.track;
      if (track && track.kind === "video" && track.readyState === "live") {
        this.classifyAndDispatchVideoTrack(track);
      }
    });
  }

  public broadcastTracksMeta() {
    if (!this.socket) return;
    const cameraTrack = this.localCameraStream?.getVideoTracks()[0];
    const screenTrack = this.localScreenStream?.getVideoTracks()[0];
    const audioTrack = this.mixedAudioTrack || this.localCameraStream?.getAudioTracks()[0];

    const tracksMeta: RemoteTracksMeta = {
      cameraTrackId: cameraTrack?.id,
      screenTrackId: screenTrack?.id,
      audioTrackId: audioTrack?.id,
      screenShareActive: !!this.localScreenStream && this.localScreenStream.getVideoTracks().length > 0,
      cameraActive: !!this.localCameraStream && this.localCameraStream.getVideoTracks().length > 0,
    };

    const metaStr = JSON.stringify(tracksMeta);
    if (metaStr === this.lastMetaJson) return; // Skip redundant broadcasts
    this.lastMetaJson = metaStr;

    this.socket.emit("stream-tracks-meta", {
      roomId: this.config.roomId,
      tracksMeta,
    });
  }

  public syncLocalTracksToPeer() {
    const pc = this.initPeerConnection();
    if (pc.signalingState === "closed") return;

    try {
      const currentSenders = pc.getSenders();

      // 1. Camera Video Track
      const camVideoTrack = this.localCameraStream?.getVideoTracks()[0] || null;
      if (camVideoTrack) {
        const camSender = currentSenders.find(
          (s) => s.track?.kind === "video" && s.track.id !== this.localScreenStream?.getVideoTracks()[0]?.id
        );
        if (camSender) {
          camSender.replaceTrack(camVideoTrack).catch(() => {});
        } else {
          pc.addTrack(camVideoTrack, this.localCameraStream!);
        }
      }

      // 2. Screen Video Track
      const screenVideoTrack = this.localScreenStream?.getVideoTracks()[0] || null;
      if (screenVideoTrack) {
        const screenSender = currentSenders.find((s) => s.track?.id === screenVideoTrack.id);
        if (!screenSender) {
          pc.addTrack(screenVideoTrack, this.localScreenStream!);
        }
      } else {
        currentSenders.forEach((sender) => {
          if (
            sender.track &&
            sender.track.kind === "video" &&
            sender.track.id !== camVideoTrack?.id
          ) {
            try {
              pc.removeTrack(sender);
            } catch (e) {}
          }
        });
      }

      // 3. Mixed Audio Track
      const audioTrack = this.mixedAudioTrack || this.localCameraStream?.getAudioTracks()[0] || null;
      if (audioTrack) {
        const audioSender = currentSenders.find((s) => s.track?.kind === "audio");
        if (audioSender) {
          audioSender.replaceTrack(audioTrack).catch(() => {});
        } else {
          const audioStream = new MediaStream([audioTrack]);
          pc.addTrack(audioTrack, audioStream);
        }
      }

      this.broadcastTracksMeta();
    } catch (err) {
      console.warn("Error syncing local tracks to peer:", err);
    }
  }

  public async handleOffer(offer: RTCSessionDescriptionInit) {
    const pc = this.initPeerConnection();
    try {
      const readyForOffer =
        !this.makingOffer &&
        (pc.signalingState === "stable" || this.isSettingRemoteAnswerPending);
      const offerCollision = !readyForOffer;

      this.ignoreOffer = !this.polite && offerCollision;
      if (this.ignoreOffer) {
        console.log("Glared offer ignored (impolite peer)");
        return;
      }

      this.isSettingRemoteAnswerPending = false;
      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      await this.drainPendingCandidates();

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      this.socket?.emit("answer", {
        roomId: this.config.roomId,
        answer: pc.localDescription,
      });
    } catch (err) {
      console.error("Error handling WebRTC offer:", err);
    }
  }

  public async handleAnswer(answer: RTCSessionDescriptionInit) {
    if (!this.pc) return;
    try {
      this.isSettingRemoteAnswerPending = true;
      await this.pc.setRemoteDescription(new RTCSessionDescription(answer));
      this.isSettingRemoteAnswerPending = false;
      await this.drainPendingCandidates();
    } catch (err) {
      console.error("Error handling WebRTC answer:", err);
    }
  }

  public async handleIceCandidate(candidate: RTCIceCandidateInit) {
    if (!candidate) return;
    if (!this.pc || !this.pc.remoteDescription || !this.pc.remoteDescription.type) {
      this.pendingCandidates.push(candidate);
      return;
    }
    try {
      await this.pc.addIceCandidate(new RTCIceCandidate(candidate));
    } catch (err) {
      if (!this.ignoreOffer) {
        console.warn("Error adding ice candidate:", err);
      }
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
        console.warn("Error draining ice candidate:", err);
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
  }
}

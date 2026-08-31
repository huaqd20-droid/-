import React, { useState, useEffect, useRef, useTransition } from "react";
import { Navbar } from "./components/Navbar";
import { Lobby } from "./components/Lobby";
import { VideoRoom } from "./components/VideoRoom";
import { ChatAndSubtitles } from "./components/ChatAndSubtitles";
import { AudioMixerPanel } from "./components/AudioMixerPanel";
import { EmotionAnalysisModal } from "./components/EmotionAnalysisModal";
import { ContentRecommendationModal } from "./components/ContentRecommendationModal";
import { CoupleTopicsModal } from "./components/CoupleTopicsModal";
import { SessionSummaryModal } from "./components/SessionSummaryModal";
import { MiniProgramGuideModal } from "./components/MiniProgramGuideModal";
import { ScreenShareOptionsModal } from "./components/ScreenShareOptionsModal";
import {
  UserRole,
  StreamMetadata,
  ChatMessage,
  SubtitleItem,
  CoupleTopic,
  AudioVolumes,
  EmotionAnalysisResult,
  ContentRecommendation,
  Participant,
} from "./types";
import { AudioMixer } from "./utils/audioMixer";
import { SpeechSubtitleEngine } from "./utils/speech";
import { WebRTCManager } from "./utils/webrtc";
import { createVirtualCameraStream, createRomanticCinemaStream } from "./utils/virtualStream";
import confetti from "canvas-confetti";

export default function App() {
  // App navigation state
  const [inRoom, setInRoom] = useState(false);
  const [roomId, setRoomId] = useState("");
  const [role, setRole] = useState<UserRole>("host");
  const [nickname, setNickname] = useState("房主宝贝 🐱");
  const [avatar, setAvatar] = useState("🐱");
  const [isSimulationMode, setIsSimulationMode] = useState(false);

  // Companion timer (seconds in room)
  const [sessionSeconds, setSessionSeconds] = useState(0);

  // Partner & WebRTC Connection States
  const [partnerParticipant, setPartnerParticipant] = useState<Participant | null>(null);
  const [isPartnerOnline, setIsPartnerOnline] = useState(false);
  const [connectionState, setConnectionState] = useState("new");

  // Media Streams
  const [localCameraStream, setLocalCameraStream] = useState<MediaStream | null>(null);
  const [localScreenStream, setLocalScreenStream] = useState<MediaStream | null>(null);
  const [remoteCameraStream, setRemoteCameraStream] = useState<MediaStream | null>(null);
  const [remoteScreenStream, setRemoteScreenStream] = useState<MediaStream | null>(null);

  const [streamMeta, setStreamMeta] = useState<StreamMetadata>({
    screenShare: false,
    camera: true,
    mic: true,
    audioShare: false,
  });

  // Audio Engine & Volumes
  const [audioMixer, setAudioMixer] = useState<AudioMixer | null>(null);
  const [volumes, setVolumes] = useState<AudioVolumes>({
    micVolume: 1.0,
    screenVolume: 1.0,
    peerVolume: 1.0,
    isMuted: false,
  });

  // Speech & Subtitles Engine
  const [speechEngine, setSpeechEngine] = useState<SpeechSubtitleEngine | null>(null);
  const [isSubtitlesActive, setIsSubtitlesActive] = useState(false);
  const [currentSubtitle, setCurrentSubtitle] = useState<SubtitleItem | null>(null);

  // Chat & Interactive Actions
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [activeTopic, setActiveTopic] = useState<CoupleTopic | null>(null);
  const [topicVotes, setTopicVotes] = useState<{ A: number; B: number; myVote?: "A" | "B" }>({
    A: 0,
    B: 0,
  });

  // Modals Visibility
  const [isMixerOpen, setIsMixerOpen] = useState(false);
  const [isAIEmotionOpen, setIsAIEmotionOpen] = useState(false);
  const [isAIRecommendOpen, setIsAIRecommendOpen] = useState(false);
  const [isAITopicsOpen, setIsAITopicsOpen] = useState(false);
  const [isSummaryOpen, setIsSummaryOpen] = useState(false);
  const [isMiniProgramGuideOpen, setIsMiniProgramGuideOpen] = useState(false);
  const [isScreenShareOptionsOpen, setIsScreenShareOptionsOpen] = useState(false);
  const [screenShareError, setScreenShareError] = useState<string | null>(null);

  const webrtcManagerRef = useRef<WebRTCManager | null>(null);

  // Check URL parameters for direct room link (e.g. ?room=room-123456)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get("room");
    if (roomParam) {
      setRoomId(roomParam);
      setRole("viewer");
    }
  }, []);

  // Timer while in room
  useEffect(() => {
    let interval: any = null;
    if (inRoom) {
      interval = setInterval(() => {
        setSessionSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      setSessionSeconds(0);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [inRoom]);

  // Handle entering room
  const handleEnterRoom = async (params: {
    roomId: string;
    role: UserRole;
    nickname: string;
    avatar: string;
    isSimulationMode: boolean;
  }) => {
    // Clean up any lingering previous instances
    webrtcManagerRef.current?.dispose();
    audioMixer?.dispose();
    speechEngine?.stop();

    setRoomId(params.roomId);
    setRole(params.role);
    setNickname(params.nickname);
    setAvatar(params.avatar);
    setIsSimulationMode(params.isSimulationMode);

    // Initialize Audio Mixer
    const mixer = new AudioMixer();
    setAudioMixer(mixer);

    // Initialize Speech Engine
    const speech = new SpeechSubtitleEngine("zh-CN");
    setSpeechEngine(speech);

    // Setup Local Camera/Mic with fallback
    let camStream: MediaStream | null = null;
    try {
      camStream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: { echoCancellation: true, noiseSuppression: true },
      });
    } catch (e) {
      console.warn("Could not capture video+audio, trying audio only:", e);
      try {
        camStream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true },
        });
      } catch (err) {
        console.warn("Could not capture audio only either:", err);
      }
    }

    // If physical camera is not accessible, create an animated virtual camera stream
    if (!camStream || camStream.getVideoTracks().length === 0) {
      const virtual = createVirtualCameraStream(params.nickname, params.avatar, "#f43f5e");
      if (camStream) {
        camStream = new MediaStream([
          ...virtual.stream.getVideoTracks(),
          ...camStream.getAudioTracks(),
        ]);
      } else {
        camStream = virtual.stream;
      }
    }
    setLocalCameraStream(camStream);

    const initialMixedAudio = camStream ? mixer.setupLocalMixer(camStream, null) : null;

    // Initialize WebRTC Manager with initial tracks so offer/answer is complete from the start
    const rtcManager = new WebRTCManager({
      roomId: params.roomId,
      role: params.role,
      nickname: params.nickname,
      avatar: params.avatar,
      initialCameraStream: camStream,
      initialMixedAudioTrack: initialMixedAudio,
      onRemoteStream: (stream, type) => {
        console.log("Received remote stream of type:", type);
        if (type === "screen") {
          if (stream && stream.getVideoTracks().length > 0) {
            setRemoteScreenStream(stream);
          } else {
            setRemoteScreenStream(null);
          }
        } else {
          if (stream && stream.getVideoTracks().length > 0) {
            setRemoteCameraStream(stream);
          }
          if (stream && stream.getAudioTracks().length > 0) {
            mixer.setupRemoteAudio(stream);
          }
        }
      },
      onStreamMetaUpdate: (meta) => {
        setStreamMeta(meta);
      },
      onPeerJoined: (participant) => {
        setPartnerParticipant(participant);
        setIsPartnerOnline(true);
        setMessages((prev) => [
          ...prev,
          {
            id: "sys-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7),
            sender: "系统",
            text: `💕 你的专属伴侣 ${participant.nickname} (${participant.avatar}) 已同频上线！`,
            time: new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" }),
            type: "system",
          },
        ]);
      },
      onPeerLeft: () => {
        setPartnerParticipant(null);
        setIsPartnerOnline(false);
        setRemoteCameraStream(null);
        setRemoteScreenStream(null);
      },
      onChatMessage: (msg) => {
        setMessages((prev) => [...prev, msg]);
      },
      onRemoteSubtitle: (data) => {
        setCurrentSubtitle({
          id: "sub-" + Date.now(),
          sender: data.sender,
          text: data.text,
          isFinal: data.isFinal,
          timestamp: Date.now(),
        });
      },
      onCoupleAction: (data) => {
        if (data.action === "love-burst") {
          confetti({
            particleCount: 50,
            spread: 70,
            origin: { y: 0.8 },
            colors: ["#f43f5e", "#ec4899", "#d946ef", "#fda4af"],
          });
        } else if (data.action === "broadcast-topic") {
          setActiveTopic(data.payload);
          setTopicVotes({ A: 0, B: 0 });
        } else if (data.action === "topic-vote") {
          setTopicVotes((prev) => ({
            ...prev,
            [data.payload.option]: (prev as any)[data.payload.option] + 1,
          }));
        } else if (data.action === "countdown-321") {
          // Play 3-2-1 trigger
          confetti({
            particleCount: 30,
            spread: 50,
            origin: { y: 0.5 },
          });
        }
      },
      onConnectionStateChange: (state) => {
        setConnectionState(state);
      },
    });

    rtcManager.initSocket();
    webrtcManagerRef.current = rtcManager;

    // If simulation mode, set simulated partner with live virtual camera
    if (params.isSimulationMode) {
      const partnerVirtual = createVirtualCameraStream(
        params.role === "host" ? "甜心伴侣 🐰" : "房主宝贝 🐱",
        params.role === "host" ? "🐰" : "🐱",
        "#ec4899"
      );
      setRemoteCameraStream(partnerVirtual.stream);
      setIsPartnerOnline(true);
      setTimeout(() => {
        setMessages((prev) => [
          ...prev,
          {
            id: "sys-sim-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7),
            sender: "系统",
            text: "✨ 模拟伴侣接入成功！1v1 双人视讯机位已就绪，已就绪屏幕共享、画中画、混音与 Gemini 交互体验 💕",
            time: new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" }),
            type: "system",
          },
        ]);
      }, 500);
    }

    setInRoom(true);
  };

  // Toggle Screen Share
  const handleToggleScreenShare = async () => {
    if (localScreenStream) {
      localScreenStream.getTracks().forEach((t) => t.stop());
      setLocalScreenStream(null);
      webrtcManagerRef.current?.setLocalScreen(null);

      // Re-mix without screen audio
      if (audioMixer && localCameraStream) {
        const track = audioMixer.setupLocalMixer(localCameraStream, null);
        webrtcManagerRef.current?.setMixedAudioTrack(track);
      }
    } else {
      const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
        navigator.userAgent
      );

      // On mobile or if getDisplayMedia is missing, directly open the options modal
      if (isMobile || !navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
        setScreenShareError(
          isMobile
            ? "手机系统安全机制限制了整机录屏，推荐选择【本地视频文件】播放或在电脑端打开屏幕共享。"
            : "当前浏览器环境暂未开放原生屏幕采集接口，请选择独立窗口、本地视频或浪漫放映厅体验。"
        );
        setIsScreenShareOptionsOpen(true);
        return;
      }

      await handleStartNativeScreenShare();
    }
  };

  // Start Native OS / Browser Screen Share
  const handleStartNativeScreenShare = async () => {
    setScreenShareError(null);
    let stream: MediaStream | null = null;

    try {
      // 1. Try with audio
      try {
        stream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: true, // Captures system/video audio in Chrome/Edge
        });
      } catch (err: any) {
        // Fallback without audio constraint if audio caused rejection
        console.warn("getDisplayMedia with audio failed, retrying video only:", err);
        stream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
        });
      }

      if (!stream) return;

      setLocalScreenStream(stream);
      webrtcManagerRef.current?.setLocalScreen(stream);

      // Mix screen system audio with mic
      if (audioMixer && localCameraStream) {
        const mixedTrack = audioMixer.setupLocalMixer(localCameraStream, stream);
        if (mixedTrack) {
          webrtcManagerRef.current?.setMixedAudioTrack(mixedTrack);
        }
      }

      // Auto handle user clicking browser "Stop Sharing" floating bar
      stream.getVideoTracks()[0].onended = () => {
        setLocalScreenStream(null);
        webrtcManagerRef.current?.setLocalScreen(null);
      };
    } catch (err: any) {
      console.warn("Screen share cancelled or failed:", err);
      // If permission denied or iframe blocked, give clear modal options
      if (
        err?.name === "NotAllowedError" ||
        err?.name === "SecurityError" ||
        err?.name === "InvalidStateError"
      ) {
        const isIframe = window.self !== window.top;
        setScreenShareError(
          isIframe
            ? "当前内嵌预览画框权限受限，推荐点击【新窗口独立打开网页】或【选择本地视频文件】开启双人放映厅。"
            : "屏幕共享权限已被取消或拒绝。你可以随时重新发起，或选择播放本地视频/浪漫放映厅。"
        );
        setIsScreenShareOptionsOpen(true);
      }
    }
  };

  // Start Local Video File Stream (Works in all browsers & mobile)
  const handleSelectLocalVideo = (file: File) => {
    try {
      const videoUrl = URL.createObjectURL(file);
      const videoElem = document.createElement("video");
      videoElem.src = videoUrl;
      videoElem.loop = true;
      videoElem.muted = true; // start muted for autoplay policy
      videoElem.crossOrigin = "anonymous";
      videoElem.playsInline = true;

      videoElem.onloadedmetadata = async () => {
        try {
          await videoElem.play();
          let stream: MediaStream | null = null;
          if ((videoElem as any).captureStream) {
            stream = (videoElem as any).captureStream(30);
          } else if ((videoElem as any).mozCaptureStream) {
            stream = (videoElem as any).mozCaptureStream(30);
          }

          if (stream) {
            setLocalScreenStream(stream);
            webrtcManagerRef.current?.setLocalScreen(stream);

            if (audioMixer && localCameraStream) {
              const mixedTrack = audioMixer.setupLocalMixer(localCameraStream, stream);
              if (mixedTrack) {
                webrtcManagerRef.current?.setMixedAudioTrack(mixedTrack);
              }
            }

            stream.getVideoTracks()[0].onended = () => {
              setLocalScreenStream(null);
              webrtcManagerRef.current?.setLocalScreen(null);
              videoElem.pause();
              URL.revokeObjectURL(videoUrl);
            };
          }
        } catch (e) {
          console.error("Local video stream capture failed:", e);
        }
      };
    } catch (err) {
      console.error("Failed to load local video file:", err);
    }
  };

  // Start Demo Romantic Cinema Stream
  const handleStartDemoCinemaStream = () => {
    const demo = createRomanticCinemaStream();
    setLocalScreenStream(demo.stream);
    webrtcManagerRef.current?.setLocalScreen(demo.stream);

    if (audioMixer && localCameraStream) {
      const mixedTrack = audioMixer.setupLocalMixer(localCameraStream, demo.stream);
      if (mixedTrack) {
        webrtcManagerRef.current?.setMixedAudioTrack(mixedTrack);
      }
    }

    demo.stream.getVideoTracks()[0].onended = () => {
      setLocalScreenStream(null);
      webrtcManagerRef.current?.setLocalScreen(null);
      demo.stop();
    };
  };

  // Restart / Re-acquire Camera (prevents black screen on tab switch or permissions drop)
  const handleRestartCamera = async (facingMode?: "user" | "environment") => {
    try {
      if (localCameraStream) {
        localCameraStream.getVideoTracks().forEach((t) => t.stop());
      }

      let newCamStream: MediaStream | null = null;
      try {
        newCamStream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: facingMode || "user",
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: { echoCancellation: true, noiseSuppression: true },
        });
      } catch (err) {
        console.warn("Could not capture hd facing camera, trying generic:", err);
        try {
          newCamStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        } catch (e2) {
          console.warn("Camera access denied, fallback to audio or virtual:", e2);
        }
      }

      if (!newCamStream || newCamStream.getVideoTracks().length === 0) {
        const virtual = createVirtualCameraStream(nickname, avatar, "#f43f5e");
        if (newCamStream) {
          newCamStream = new MediaStream([
            ...virtual.stream.getVideoTracks(),
            ...newCamStream.getAudioTracks(),
          ]);
        } else {
          newCamStream = virtual.stream;
        }
      }

      setLocalCameraStream(newCamStream);
      webrtcManagerRef.current?.setLocalCamera(newCamStream);

      if (audioMixer && newCamStream) {
        const mixedTrack = audioMixer.setupLocalMixer(newCamStream, localScreenStream);
        if (mixedTrack) {
          webrtcManagerRef.current?.setMixedAudioTrack(mixedTrack);
        }
      }

      setStreamMeta((prev) => ({ ...prev, camera: true }));
    } catch (err) {
      console.error("Camera restart completely failed:", err);
    }
  };

  // Toggle Camera
  const handleToggleCamera = () => {
    if (localCameraStream) {
      const videoTrack = localCameraStream.getVideoTracks()[0];
      if (videoTrack) {
        if (videoTrack.readyState === "ended") {
          // If track ended (e.g. mobile OS closed camera), re-request it
          handleRestartCamera();
          return;
        }
        videoTrack.enabled = !videoTrack.enabled;
        setStreamMeta((prev) => ({ ...prev, camera: videoTrack.enabled }));
      } else {
        handleRestartCamera();
      }
    } else {
      handleRestartCamera();
    }
  };

  // Toggle Mic
  const handleToggleMic = () => {
    if (localCameraStream) {
      const audioTrack = localCameraStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setVolumes((prev) => ({ ...prev, isMuted: !audioTrack.enabled }));
      }
    }
  };

  // Toggle Speech Subtitles
  const handleToggleSubtitles = () => {
    if (!speechEngine) return;
    if (isSubtitlesActive) {
      speechEngine.stop();
      setIsSubtitlesActive(false);
      setCurrentSubtitle(null);
    } else {
      const success = speechEngine.start((text, isFinal) => {
        setCurrentSubtitle({
          id: "sub-" + Date.now(),
          sender: nickname,
          text,
          isFinal,
          timestamp: Date.now(),
        });
        webrtcManagerRef.current?.broadcastSubtitle(text, isFinal);
      });
      setIsSubtitlesActive(success);
    }
  };

  // Send couple actions
  const handleSendCoupleAction = (action: string, payload: any = {}) => {
    webrtcManagerRef.current?.sendCoupleAction(action, payload);
    if (action === "love-burst") {
      setMessages((prev) => [
        ...prev,
        {
          id: "msg-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7),
          sender: nickname,
          text: "💖 发送了浪漫心跳爱心雨！",
          time: new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" }),
          type: "emotion",
        },
      ]);
    }
  };

  const handleSendMessage = (text: string) => {
    webrtcManagerRef.current?.sendChatMessage(text);
  };

  const handleBroadcastTopic = (topic: CoupleTopic) => {
    setActiveTopic(topic);
    setTopicVotes({ A: 0, B: 0 });
    handleSendCoupleAction("broadcast-topic", topic);
    handleSendMessage(`✨ 发起了互动卡片：【${topic.question}】`);
  };

  const handleTopicVote = (option: "A" | "B") => {
    setTopicVotes((prev) => ({
      ...prev,
      [option]: (prev as any)[option] + 1,
      myVote: option,
    }));
    handleSendCoupleAction("topic-vote", { option });
    confetti({ particleCount: 20, spread: 40 });
  };

  const handleLeaveRoom = () => {
    webrtcManagerRef.current?.dispose();
    audioMixer?.dispose();
    speechEngine?.stop();
    localCameraStream?.getTracks().forEach((t) => t.stop());
    localScreenStream?.getTracks().forEach((t) => t.stop());

    setInRoom(false);
    setLocalCameraStream(null);
    setLocalScreenStream(null);
    setRemoteCameraStream(null);
    setRemoteScreenStream(null);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans overflow-hidden relative selection:bg-rose-500/30 selection:text-rose-200">
      {/* Dynamic Ambient Background Glow Mesh for Frosted Glass effect */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute -top-48 -left-48 w-[38rem] h-[38rem] bg-gradient-to-tr from-rose-600/15 to-pink-600/15 rounded-full blur-[120px] transform-gpu" />
        <div className="absolute top-1/3 -right-48 w-[42rem] h-[42rem] bg-gradient-to-bl from-purple-600/15 via-indigo-600/10 to-transparent rounded-full blur-[130px] transform-gpu" />
        <div className="absolute -bottom-48 left-1/3 w-[38rem] h-[38rem] bg-gradient-to-tr from-rose-600/10 to-amber-600/10 rounded-full blur-[120px] transform-gpu" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900/40 via-slate-950/80 to-slate-950" />
      </div>

      <div className="relative z-10 flex-1 flex flex-col h-full overflow-hidden">
        {!inRoom ? (
          <Lobby
            initialRoomId={roomId}
            onEnterRoom={handleEnterRoom}
            onOpenMiniProgramGuide={() => setIsMiniProgramGuideOpen(true)}
          />
        ) : (
          <div className="flex-1 flex flex-col h-screen overflow-hidden">
            {/* Top Navbar */}
            <Navbar
              roomId={roomId}
              role={role}
              nickname={nickname}
              avatar={avatar}
              partnerParticipant={partnerParticipant}
              isPartnerOnline={isPartnerOnline}
              connectionState={connectionState}
              onOpenMixer={() => setIsMixerOpen(true)}
              onOpenAIEmotion={() => setIsAIEmotionOpen(true)}
              onOpenAIRecommend={() => setIsAIRecommendOpen(true)}
              onOpenAITopics={() => setIsAITopicsOpen(true)}
              onOpenMiniProgramGuide={() => setIsMiniProgramGuideOpen(true)}
              onOpenSummary={() => setIsSummaryOpen(true)}
              onLeaveRoom={handleLeaveRoom}
            />

            {/* Center Stage & Chat Layout */}
            <div className="flex-1 flex flex-col landscape:flex-row md:flex-row overflow-hidden relative">
              {/* Primary Watch Stage */}
              <VideoRoom
                roomId={roomId}
                role={role}
                nickname={nickname}
                avatar={avatar}
                partnerParticipant={partnerParticipant}
                isPartnerOnline={isPartnerOnline}
                isSimulationMode={isSimulationMode}
                localCameraStream={localCameraStream}
                localScreenStream={localScreenStream}
                remoteCameraStream={remoteCameraStream}
                remoteScreenStream={remoteScreenStream}
                streamMeta={streamMeta}
                audioMixer={audioMixer}
                volumes={volumes}
                speechEngine={speechEngine}
                isSubtitlesActive={isSubtitlesActive}
                onToggleScreenShare={handleToggleScreenShare}
                onToggleCamera={handleToggleCamera}
                onToggleMic={handleToggleMic}
                onToggleSubtitles={handleToggleSubtitles}
                onOpenMixer={() => setIsMixerOpen(true)}
                onOpenAIEmotion={() => setIsAIEmotionOpen(true)}
                onOpenAIRecommend={() => setIsAIRecommendOpen(true)}
                onOpenAITopics={() => setIsAITopicsOpen(true)}
                onOpenSummary={() => setIsSummaryOpen(true)}
                onOpenMiniProgramGuide={() => setIsMiniProgramGuideOpen(true)}
                onSendCoupleAction={handleSendCoupleAction}
                onSendMessage={handleSendMessage}
                onLeaveRoom={handleLeaveRoom}
                onRestartCamera={handleRestartCamera}
                onOpenScreenShareOptions={() => setIsScreenShareOptionsOpen(true)}
              />

              {/* Subtitles & Side Chat Panel */}
              <ChatAndSubtitles
                messages={messages}
                currentSubtitle={currentSubtitle}
                activeTopic={activeTopic}
                onSendMessage={handleSendMessage}
                onSendCoupleAction={handleSendCoupleAction}
                onTopicVote={handleTopicVote}
                topicVotes={topicVotes}
              />
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      <ScreenShareOptionsModal
        isOpen={isScreenShareOptionsOpen}
        onClose={() => setIsScreenShareOptionsOpen(false)}
        onStartNativeScreenShare={handleStartNativeScreenShare}
        onSelectLocalVideo={handleSelectLocalVideo}
        onStartDemoCinemaStream={handleStartDemoCinemaStream}
        errorMessage={screenShareError}
      />

      <AudioMixerPanel
        isOpen={isMixerOpen}
        onClose={() => setIsMixerOpen(false)}
        audioMixer={audioMixer}
        volumes={volumes}
        onVolumeChange={(newVols) => setVolumes((prev) => ({ ...prev, ...newVols }))}
        isHost={role === "host"}
      />

      <EmotionAnalysisModal
        isOpen={isAIEmotionOpen}
        onClose={() => setIsAIEmotionOpen(false)}
        localStream={localCameraStream}
        remoteStream={remoteCameraStream}
        onShareResultToChat={(analysis) => {
          handleSendMessage(
            `🥰 Gemini AI 情感感知：当前心情【${analysis.primaryMood} ${analysis.emoji}】，甜蜜度 ${analysis.happinessScore} 分！陪伴建议：“${analysis.coupleTips}”`
          );
        }}
      />

      <ContentRecommendationModal
        isOpen={isAIRecommendOpen}
        onClose={() => setIsAIRecommendOpen(false)}
        onSelectToChat={(item) => {
          handleSendMessage(
            `🍿 Gemini 推荐今晚一起看/玩：【${item.title}】(${item.tag})，契合度 ${item.matchPercentage}%！理由：“${item.coupleReason}”`
          );
        }}
      />

      <CoupleTopicsModal
        isOpen={isAITopicsOpen}
        onClose={() => setIsAITopicsOpen(false)}
        onBroadcastTopic={handleBroadcastTopic}
      />

      <SessionSummaryModal
        isOpen={isSummaryOpen}
        onClose={() => setIsSummaryOpen(false)}
        durationMinutes={Math.floor(sessionSeconds / 60) || 1}
      />

      <MiniProgramGuideModal
        isOpen={isMiniProgramGuideOpen}
        onClose={() => setIsMiniProgramGuideOpen(false)}
      />
    </div>
  );
}

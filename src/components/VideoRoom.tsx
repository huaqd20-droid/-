import React, { useState, useEffect, useRef } from "react";
import {
  Monitor,
  MonitorOff,
  Video,
  VideoOff,
  Mic,
  MicOff,
  Volume2,
  Sliders,
  Sparkles,
  Heart,
  Subtitles,
  Maximize,
  Minimize,
  Film,
  Smile,
  Shield,
  Clock,
  Tv,
  Smartphone,
  MoreHorizontal,
  X,
  Layout,
  Layers,
  LogOut,
  RotateCcw,
  RefreshCw,
  Camera,
} from "lucide-react";
import confetti from "canvas-confetti";
import { PiPVideo } from "./PiPVideo";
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
} from "../types";
import { AudioMixer } from "../utils/audioMixer";
import { SpeechSubtitleEngine } from "../utils/speech";

interface VideoRoomProps {
  roomId: string;
  role: UserRole;
  nickname: string;
  avatar: string;
  partnerParticipant?: Participant | null;
  isPartnerOnline?: boolean;
  isSimulationMode: boolean;
  localCameraStream: MediaStream | null;
  localScreenStream: MediaStream | null;
  remoteCameraStream: MediaStream | null;
  remoteScreenStream: MediaStream | null;
  streamMeta: StreamMetadata;
  audioMixer: AudioMixer | null;
  volumes: AudioVolumes;
  speechEngine: SpeechSubtitleEngine | null;
  isSubtitlesActive: boolean;
  onToggleScreenShare: () => void;
  onToggleCamera: () => void;
  onToggleMic: () => void;
  onToggleSubtitles: () => void;
  onOpenMixer: () => void;
  onOpenAIEmotion: () => void;
  onOpenAIRecommend: () => void;
  onOpenAITopics: () => void;
  onOpenSummary: () => void;
  onOpenMiniProgramGuide: () => void;
  onSendCoupleAction: (action: string, payload?: any) => void;
  onSendMessage: (text: string) => void;
  onLeaveRoom?: () => void;
  onRestartCamera?: (facingMode?: "user" | "environment") => void;
  onOpenScreenShareOptions?: () => void;
}

export const VideoRoom: React.FC<VideoRoomProps> = ({
  roomId,
  role,
  nickname,
  avatar,
  partnerParticipant,
  isPartnerOnline = false,
  isSimulationMode,
  localCameraStream,
  localScreenStream,
  remoteCameraStream,
  remoteScreenStream,
  streamMeta,
  audioMixer,
  volumes,
  speechEngine,
  isSubtitlesActive,
  onToggleScreenShare,
  onToggleCamera,
  onToggleMic,
  onToggleSubtitles,
  onOpenMixer,
  onOpenAIEmotion,
  onOpenAIRecommend,
  onOpenAITopics,
  onOpenSummary,
  onOpenMiniProgramGuide,
  onSendCoupleAction,
  onSendMessage,
  onLeaveRoom,
  onRestartCamera,
  onOpenScreenShareOptions,
}) => {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isMobileToolsOpen, setIsMobileToolsOpen] = useState(false);
  const [cinemaTheme, setCinemaTheme] = useState<"dark" | "romantic" | "cozy">(
    "romantic"
  );
  const [simulatedPlayState, setSimulatedPlayState] = useState(true);
  const [countdownNum, setCountdownNum] = useState<number | null>(null);

  const partnerNickname =
    partnerParticipant?.nickname || (role === "host" ? "甜心伴侣" : "房主宝贝");
  const partnerAvatar =
    partnerParticipant?.avatar || (role === "host" ? "🐰" : "🐱");

  const [mainStageMode, setMainStageMode] = useState<"dual-video" | "cinema">("dual-video");
  const [isLocalMirrored, setIsLocalMirrored] = useState(true);
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");

  const mainVideoRef = useRef<HTMLVideoElement>(null);
  const localMainVideoRef = useRef<HTMLVideoElement>(null);
  const remoteMainVideoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const simCanvasRef = useRef<HTMLCanvasElement>(null);

  // Attach active screen stream to main video element
  const activeMainStream = localScreenStream || remoteScreenStream;

  useEffect(() => {
    const video = mainVideoRef.current;
    if (video && activeMainStream) {
      video.srcObject = activeMainStream;
      video.play().catch((err) => {
        console.warn("Screen share autoplay blocked, retrying muted:", err);
        video.muted = true;
        video.play().catch(() => {});
      });
    }
  }, [activeMainStream]);

  // Attach camera streams to 1v1 dual video main stage with auto-play protection
  useEffect(() => {
    const video = localMainVideoRef.current;
    if (video && localCameraStream) {
      video.srcObject = localCameraStream;
      video.play().catch((err) => {
        console.warn("Local camera playback restricted, retrying muted:", err);
        video.muted = true;
        video.play().catch(() => {});
      });
    }
  }, [localCameraStream, mainStageMode]);

  useEffect(() => {
    const video = remoteMainVideoRef.current;
    if (video && remoteCameraStream) {
      video.srcObject = remoteCameraStream;
      video.volume = Math.min(1.0, Math.max(0, volumes.peerVolume));
      video.play().catch((err) => {
        console.warn("Remote camera autoplay restricted, muting to show video frames:", err);
        video.muted = true;
        video.play().catch(() => {});
      });
    }
  }, [remoteCameraStream, volumes.peerVolume, mainStageMode]);

  const handleSwitchFacingMode = () => {
    const nextMode = facingMode === "user" ? "environment" : "user";
    setFacingMode(nextMode);
    if (onRestartCamera) {
      onRestartCamera(nextMode);
    }
  };

  // Built-in romantic cinema animation on canvas for cinema backdrop
  useEffect(() => {
    if (activeMainStream || mainStageMode === "dual-video") return;
    const canvas = simCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;
    let angle = 0;

    const updateCanvasSize = () => {
      if (!canvas) return;
      canvas.width = canvas.clientWidth || 800;
      canvas.height = canvas.clientHeight || 450;
    };

    updateCanvasSize();
    window.addEventListener("resize", updateCanvasSize);

    const render = () => {
      const w = canvas.width || 800;
      const h = canvas.height || 450;

      // Dark romantic starry sky background
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, "#090d16");
      grad.addColorStop(0.5, "#170f24");
      grad.addColorStop(1, "#07090e");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Draw subtle ambient glow
      angle += 0.02;
      const glowX = w / 2 + Math.sin(angle) * 80;
      const glowY = h / 2 + Math.cos(angle * 0.7) * 40;
      const radGrad = ctx.createRadialGradient(
        glowX,
        glowY,
        10,
        glowX,
        glowY,
        w * 0.4
      );
      radGrad.addColorStop(0, "rgba(244, 63, 94, 0.2)");
      radGrad.addColorStop(0.6, "rgba(168, 85, 247, 0.08)");
      radGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = radGrad;
      ctx.fillRect(0, 0, w, h);

      // Draw floating music bars & cinema graphics
      ctx.strokeStyle = "rgba(251, 113, 133, 0.6)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x < w; x += 15) {
        const barH =
          Math.sin(angle + x * 0.03) * 25 +
          Math.cos(angle * 1.5 + x * 0.05) * 15;
        ctx.moveTo(x, h * 0.85);
        ctx.lineTo(x, h * 0.85 - Math.abs(barH));
      }
      ctx.stroke();

      // Cinema Center Icon & Text
      ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
      ctx.font = "bold 20px -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(
        role === "host"
          ? "🎬 房主屏幕已就绪 · 点击下方【共享屏幕】开启同屏看剧"
          : "🍿 正在等待房主开启屏幕共享 · 尽情享受连麦聊天吧",
        w / 2,
        h / 2 - 20
      );

      ctx.fillStyle = "rgba(244, 114, 182, 0.8)";
      ctx.font = "13px -apple-system, sans-serif";
      ctx.fillText(
        "支持电影、B站追番、游戏画面与系统声音双轨同步内录",
        w / 2,
        h / 2 + 15
      );

      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);
    return () => {
      window.removeEventListener("resize", updateCanvasSize);
      cancelAnimationFrame(animationFrameId);
    };
  }, [activeMainStream, mainStageMode, role]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  const handleHeartBurst = () => {
    confetti({
      particleCount: 40,
      spread: 60,
      origin: { y: 0.85 },
      colors: ["#f43f5e", "#ec4899", "#fda4af"],
    });
    onSendCoupleAction("love-burst");
  };

  const isDualStageActive = !activeMainStream && mainStageMode === "dual-video";

  return (
    <div
      ref={containerRef}
      id="video-room-container"
      className="flex-1 flex flex-col relative bg-transparent overflow-hidden select-none"
    >
      {/* 3-2-1 Countdown Sync Overlay */}
      {countdownNum !== null && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xl pointer-events-none animate-pulse">
          <div className="text-8xl font-black text-rose-400 drop-shadow-[0_0_50px_rgba(244,63,94,0.6)]">
            {countdownNum === 0 ? "播放！🎬" : countdownNum}
          </div>
        </div>
      )}

      {/* Main Screen Viewport */}
      <div className="flex-1 relative flex items-center justify-center bg-black/60 overflow-hidden p-2 sm:p-4 md:p-6 landscape:p-1.5">
        {activeMainStream ? (
          /* Active Screen Share Cinema View */
          <video
            ref={(el) => {
              (mainVideoRef as any).current = el;
              if (el && activeMainStream && el.srcObject !== activeMainStream) {
                el.srcObject = activeMainStream;
                el.muted = localScreenStream ? true : false;
                el.play().catch(() => {
                  el.muted = true;
                  el.play().catch(() => {});
                });
              }
            }}
            autoPlay
            playsInline
            muted={localScreenStream ? true : false}
            className="w-full h-full object-contain"
          />
        ) : isDualStageActive ? (
          /* 1v1 Dual Video Camera Stage */
          <div className="w-full max-w-5xl h-full flex flex-col justify-center items-center relative z-10 landscape:justify-center">
            <div className="grid grid-cols-1 landscape:grid-cols-2 md:grid-cols-2 gap-2 sm:gap-4 md:gap-6 w-full h-[88%] landscape:h-full max-h-[560px] landscape:max-h-none">
              {/* Local User Camera Card */}
              <div className="relative rounded-2xl md:rounded-3xl overflow-hidden bg-slate-950/70 backdrop-blur-2xl border border-rose-500/25 shadow-[0_20px_50px_rgba(0,0,0,0.5)] flex flex-col group">
                <div className="flex-1 relative bg-slate-950 flex items-center justify-center overflow-hidden">
                  <video
                    ref={localMainVideoRef}
                    autoPlay
                    playsInline
                    muted
                    className={`w-full h-full object-cover ${isLocalMirrored ? "scale-x-[-1]" : ""} ${
                      !localCameraStream || !streamMeta.camera ? "hidden" : "block"
                    }`}
                  />

                  {/* Local Camera Fallback / Blackout Recovery State */}
                  {(!localCameraStream || !streamMeta.camera) && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-rose-950/30 p-6 text-center z-10 select-none">
                      <div className="w-20 h-20 rounded-full bg-rose-500/10 border-2 border-rose-500/30 flex items-center justify-center text-4xl shadow-[0_0_30px_rgba(244,63,94,0.3)] mb-3 animate-pulse">
                        {avatar}
                      </div>
                      <h4 className="text-white font-bold text-sm mb-1">{nickname} (我方机位)</h4>
                      <p className="text-xs text-rose-300/80 mb-4 max-w-[220px]">
                        {!streamMeta.camera ? "摄像头已关闭" : "正在启动机位或等待权限..."}
                      </p>
                      <div className="flex items-center space-x-2">
                        {onRestartCamera && (
                          <button
                            onClick={() => onRestartCamera(facingMode)}
                            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold shadow-[0_0_15px_rgba(244,63,94,0.4)] transition-all"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>重试摄像头</span>
                          </button>
                        )}
                        <button
                          onClick={handleSwitchFacingMode}
                          className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] text-slate-200 border border-white/15 text-xs font-semibold transition-all"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>翻转前后摄</span>
                        </button>
                      </div>
                    </div>
                  )}
                  
                  {/* Top info badge */}
                  <div className="absolute top-3 left-3 flex items-center space-x-2 bg-slate-950/75 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/15 shadow-sm z-20">
                    <span className="text-sm">{avatar}</span>
                    <span className="text-xs font-bold text-white truncate max-w-[120px]">{nickname}</span>
                    <span className="text-[10px] px-1.5 py-0.5 bg-rose-500/30 text-rose-200 rounded font-semibold border border-rose-500/40">
                      我方机位
                    </span>
                  </div>

                  {/* Top-right quick actions */}
                  <div className="absolute top-3 right-3 flex items-center space-x-1.5 z-20">
                    <button
                      onClick={handleSwitchFacingMode}
                      className="p-1.5 bg-slate-950/70 hover:bg-slate-900/90 text-slate-300 hover:text-white rounded-xl border border-white/15 backdrop-blur-md transition-all text-xs flex items-center space-x-1"
                      title="切换前后摄像头"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline text-[10px]">切换</span>
                    </button>
                    <button
                      onClick={() => setIsLocalMirrored(!isLocalMirrored)}
                      className="p-1.5 bg-slate-950/70 hover:bg-slate-900/90 text-slate-300 hover:text-white rounded-xl border border-white/15 backdrop-blur-md transition-all text-xs"
                      title="镜像翻转摄像头"
                    >
                      镜像
                    </button>
                  </div>

                  {/* Bottom indicators */}
                  <div className="absolute bottom-3 left-3 flex items-center space-x-2 bg-slate-950/75 backdrop-blur-md px-2.5 py-1 rounded-xl border border-white/15 z-20">
                    {volumes.isMuted ? (
                      <span className="flex items-center space-x-1 text-rose-400 text-xs font-semibold">
                        <MicOff className="w-3.5 h-3.5" />
                        <span>静音中</span>
                      </span>
                    ) : (
                      <span className="flex items-center space-x-1 text-emerald-400 text-xs font-semibold">
                        <Mic className="w-3.5 h-3.5" />
                        <span>麦克风在线</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Remote Partner Camera Card */}
              <div className="relative rounded-2xl md:rounded-3xl overflow-hidden bg-slate-950/70 backdrop-blur-2xl border border-purple-500/25 shadow-[0_20px_50px_rgba(0,0,0,0.5)] flex flex-col group">
                <div className="flex-1 relative bg-slate-950 flex items-center justify-center overflow-hidden">
                  <video
                    ref={remoteMainVideoRef}
                    autoPlay
                    playsInline
                    className={`w-full h-full object-cover ${
                      !remoteCameraStream ? "hidden" : "block"
                    }`}
                  />

                  {/* Remote Camera Fallback State */}
                  {!remoteCameraStream && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-purple-950/30 p-6 text-center z-10 select-none">
                      <div className="w-20 h-20 rounded-full bg-purple-500/10 border-2 border-purple-500/30 flex items-center justify-center text-4xl shadow-[0_0_30px_rgba(168,85,247,0.3)] mb-3 animate-pulse">
                        {partnerAvatar}
                      </div>
                      <h4 className="text-white font-bold text-sm mb-1">
                        {partnerNickname}
                      </h4>
                      <p className="text-xs text-purple-300/80 mb-3 max-w-[240px]">
                        {isPartnerOnline
                          ? "伴侣已在线，正在同步视讯画面..."
                          : "正在等待伴侣画面接入... 微信小程序同层渲染 & WebRTC 双向同频中"}
                      </p>
                      <div className="flex items-center space-x-1.5 bg-purple-500/15 border border-purple-500/30 px-3 py-1.5 rounded-full text-xs text-purple-200">
                        <Heart className="w-3.5 h-3.5 fill-purple-400 text-purple-400 animate-pulse" />
                        <span>{isPartnerOnline ? "专属机位已就绪" : "心动电波搜索中"}</span>
                      </div>
                    </div>
                  )}

                  {/* Top info badge */}
                  <div className="absolute top-3 left-3 flex items-center space-x-2 bg-slate-950/75 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/15 shadow-sm z-20">
                    <span className="text-sm">{partnerAvatar}</span>
                    <span className="text-xs font-bold text-white truncate max-w-[120px]">
                      {partnerNickname}
                    </span>
                    <span className="text-[10px] px-1.5 py-0.5 bg-purple-500/30 text-purple-200 rounded font-semibold border border-purple-500/40">
                      伴侣机位
                    </span>
                  </div>

                  {/* Top-right heart connection badge */}
                  <div className="absolute top-3 right-3 flex items-center space-x-1 bg-rose-500/20 text-rose-200 border border-rose-500/30 px-2.5 py-1 rounded-full text-xs font-semibold backdrop-blur-md z-20">
                    <Heart className="w-3.5 h-3.5 fill-rose-400 text-rose-400 animate-pulse" />
                    <span>{isPartnerOnline ? "心动同频中" : "等待入房"}</span>
                  </div>

                  {/* Bottom voice indicator */}
                  <div className="absolute bottom-3 left-3 flex items-center space-x-2 bg-slate-950/75 backdrop-blur-md px-2.5 py-1 rounded-xl border border-white/15 z-20">
                    <span className="flex items-center space-x-1 text-purple-300 text-xs font-semibold">
                      <Volume2 className="w-3.5 h-3.5 text-purple-400 animate-pulse" />
                      <span>{isPartnerOnline ? "实时连麦中" : "等待连麦"}</span>
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Cinema Trigger Banner (hidden in mobile landscape to save vertical height) */}
            <div className="mt-3 hidden landscape:hidden md:flex items-center justify-between w-full max-w-5xl bg-slate-950/50 backdrop-blur-xl border border-white/10 px-4 py-2.5 rounded-2xl">
              <div className="flex items-center space-x-2 text-xs text-slate-300">
                <Sparkles className="w-4 h-4 text-rose-400" />
                <span>1v1 双人视讯已开启 · 随时点击下方【共享屏幕】同步追剧观影</span>
              </div>
              <button
                onClick={onToggleScreenShare}
                className="flex items-center space-x-1.5 bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white px-3.5 py-1.5 rounded-xl text-xs font-bold shadow-[0_0_15px_rgba(244,63,94,0.3)] transition-all"
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>一键开启看剧</span>
              </button>
            </div>
          </div>
        ) : (
          /* Classic Starry Cinema View */
          <canvas
            ref={simCanvasRef}
            className="w-full h-full object-cover block"
          />
        )}

        {/* Top Floating Cinema HUD */}
        <div className="absolute top-2 left-2 landscape:top-1.5 landscape:left-1.5 md:top-4 md:left-4 flex items-center space-x-1.5 md:space-x-2 z-20 max-w-[calc(100%-20px)] flex-wrap gap-y-1.5">
          <div className="flex items-center space-x-1.5 md:space-x-2 bg-slate-950/70 backdrop-blur-xl border border-white/15 px-2.5 md:px-3.5 py-1 md:py-1.5 rounded-full text-[11px] md:text-xs text-slate-200 shadow-[0_8px_32px_rgba(0,0,0,0.4)]">
            <Tv className="w-3 md:w-3.5 h-3 md:h-3.5 text-rose-400 flex-shrink-0" />
            <span className="font-semibold text-white truncate max-w-[130px] sm:max-w-none">
              {activeMainStream ? "4K 屏幕共享连通" : isDualStageActive ? "1v1 视讯双人同框" : "微光观影大幕"}
            </span>
            <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399] animate-pulse flex-shrink-0" />
          </div>

          {!activeMainStream && (
            <button
              onClick={() => setMainStageMode(mainStageMode === "dual-video" ? "cinema" : "dual-video")}
              className="flex items-center space-x-1 bg-white/[0.08] hover:bg-white/[0.15] text-slate-200 border border-white/15 px-2.5 md:px-3 py-1 md:py-1.5 rounded-full text-[11px] md:text-xs font-semibold backdrop-blur-md transition-all shadow-sm"
            >
              <span>{mainStageMode === "dual-video" ? "经典幕布" : "双人视讯"}</span>
            </button>
          )}

          {isSimulationMode && (
            <div className="hidden sm:flex items-center space-x-1 bg-amber-500/15 text-amber-200 border border-amber-500/30 px-2.5 py-1 rounded-full text-[11px] font-semibold backdrop-blur-md">
              <Sparkles className="w-3 h-3 text-amber-400" />
              <span>模拟模式</span>
            </div>
          )}
        </div>

        {/* Floating PiP Camera Videos (Shown when Screen Share is Active or in Cinema mode) */}
        {(activeMainStream || mainStageMode === "cinema") && (
          <>
            {/* 1. Local Camera PiP */}
            <PiPVideo
              stream={localCameraStream}
              nickname={nickname}
              avatar={avatar}
              isLocal={true}
              isMuted={volumes.isMuted}
              initialPosition={{ x: 16, y: 16 }}
              onToggleMute={onToggleMic}
              onToggleVideo={onToggleCamera}
            />

            {/* 2. Remote Partner Camera PiP */}
            {(isPartnerOnline || remoteCameraStream || isSimulationMode) && (
              <PiPVideo
                stream={remoteCameraStream}
                nickname={partnerNickname}
                avatar={partnerAvatar}
                isLocal={false}
                initialPosition={{ x: 16, y: 220 }}
              />
            )}
          </>
        )}
      </div>

      {/* Bottom Floating WatchTogether Control Bar */}
      <footer
        id="room-control-bar"
        className="h-16 landscape:h-12 md:h-20 bg-slate-950/60 backdrop-blur-2xl border-t border-white/10 px-2.5 landscape:px-3 md:px-8 flex items-center justify-between z-30 shadow-[0_-10px_30px_rgba(0,0,0,0.4)]"
      >
        {/* Core Media Controls */}
        <div className="flex items-center space-x-1.5 md:space-x-2">
          {/* Screen Share Toggle & Options Group */}
          <div className="flex items-center space-x-0.5">
            <button
              id="toggle-screen-share-btn"
              onClick={onToggleScreenShare}
              className={`flex items-center space-x-1.5 px-3 md:px-4 py-2 md:py-2.5 rounded-l-2xl font-bold text-xs transition-all shadow-lg ${
                localScreenStream
                  ? "bg-rose-500 text-white shadow-[0_0_20px_rgba(244,63,94,0.5)] border border-white/30 animate-pulse"
                  : "bg-white/[0.08] hover:bg-white/[0.15] text-slate-100 border border-white/15 backdrop-blur-md"
              }`}
              title="一键共享屏幕（支持分享系统原声音频）"
            >
              {localScreenStream ? (
                <MonitorOff className="w-4 h-4" />
              ) : (
                <Monitor className="w-4 h-4 text-rose-400" />
              )}
              <span className="hidden sm:inline">
                {localScreenStream ? "停止共享" : "共享屏幕"}
              </span>
            </button>
            {onOpenScreenShareOptions && (
              <button
                id="open-screen-share-options-btn"
                onClick={onOpenScreenShareOptions}
                className={`p-2 md:p-2.5 rounded-r-2xl border-y border-r transition-all backdrop-blur-md text-xs ${
                  localScreenStream
                    ? "bg-rose-600 text-white border-white/30 hover:bg-rose-700"
                    : "bg-white/[0.08] hover:bg-white/[0.15] text-slate-300 hover:text-white border-white/15"
                }`}
                title="选择屏幕共享方式（电脑录屏 / 本地视频文件 / 4K浪漫放映厅）"
              >
                <MoreHorizontal className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Camera Toggle */}
          <button
            id="toggle-camera-btn"
            onClick={onToggleCamera}
            className={`p-2 md:p-2.5 rounded-2xl border transition-all backdrop-blur-md ${
              localCameraStream
                ? "bg-white/[0.08] text-slate-100 border-white/15 hover:bg-white/[0.15]"
                : "bg-rose-500/20 text-rose-300 border-rose-500/30 shadow-[0_0_15px_rgba(244,63,94,0.2)]"
            }`}
            title={localCameraStream ? "关闭摄像头" : "开启摄像头"}
          >
            {localCameraStream ? (
              <Video className="w-4 h-4 text-pink-400" />
            ) : (
              <VideoOff className="w-4 h-4" />
            )}
          </button>

          {/* Mic Toggle */}
          <button
            id="toggle-mic-btn"
            onClick={onToggleMic}
            className={`p-2 md:p-2.5 rounded-2xl border transition-all backdrop-blur-md ${
              !volumes.isMuted
                ? "bg-white/[0.08] text-slate-100 border-white/15 hover:bg-white/[0.15]"
                : "bg-rose-500/20 text-rose-300 border-rose-500/30 shadow-[0_0_15px_rgba(244,63,94,0.2)]"
            }`}
            title={!volumes.isMuted ? "静音麦克风" : "取消静音"}
          >
            {!volumes.isMuted ? (
              <Mic className="w-4 h-4 text-emerald-400" />
            ) : (
              <MicOff className="w-4 h-4" />
            )}
          </button>

          {/* Audio Mixer Trigger (Desktop) */}
          <button
            id="open-mixer-bar-btn"
            onClick={onOpenMixer}
            className="hidden lg:flex items-center space-x-1.5 px-3.5 py-2.5 bg-white/[0.08] hover:bg-white/[0.15] text-slate-200 hover:text-white rounded-2xl border border-white/15 text-xs font-semibold backdrop-blur-md transition-all"
            title="独立调节麦克风与视频内录音量"
          >
            <Sliders className="w-3.5 h-3.5 text-pink-400" />
            <span>混音台</span>
          </button>
        </div>

        {/* Center: Interactive AI, Subtitles & Romance Sparks */}
        <div className="flex items-center space-x-1.5 md:space-x-2">
          {/* Real-time Subtitles toggle */}
          <button
            id="toggle-subtitles-btn"
            onClick={onToggleSubtitles}
            className={`flex items-center space-x-1 md:space-x-1.5 text-xs px-2.5 md:px-3.5 py-2 md:py-2.5 rounded-2xl border transition-all backdrop-blur-md ${
              isSubtitlesActive
                ? "bg-purple-600/80 text-white border-purple-400/60 shadow-[0_0_20px_rgba(168,85,247,0.4)] font-bold"
                : "bg-white/[0.08] text-slate-200 border-white/15 hover:bg-white/[0.15]"
            }`}
            title="开启/关闭实时双人语音字幕"
          >
            <Subtitles className="w-3.5 h-3.5 text-purple-300" />
            <span className="hidden sm:inline">字幕</span>
          </button>

          {/* AI Emotion Radar (Desktop) */}
          <button
            id="bar-ai-emotion-btn"
            onClick={onOpenAIEmotion}
            className="hidden lg:flex items-center space-x-1.5 text-xs px-3.5 py-2.5 bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 border border-rose-500/30 rounded-2xl transition-all font-semibold backdrop-blur-md shadow-sm"
          >
            <Sparkles className="w-3.5 h-3.5 text-rose-400" />
            <span>情感感知</span>
          </button>

          {/* AI Recommendations (Desktop) */}
          <button
            id="bar-ai-recommend-btn"
            onClick={onOpenAIRecommend}
            className="hidden lg:flex items-center space-x-1.5 text-xs px-3.5 py-2.5 bg-pink-500/15 hover:bg-pink-500/25 text-pink-200 border border-pink-500/30 rounded-2xl transition-all font-semibold backdrop-blur-md shadow-sm"
          >
            <Film className="w-3.5 h-3.5 text-pink-400" />
            <span>智能选片</span>
          </button>

          {/* AI Topic Sparks (Desktop) */}
          <button
            id="bar-ai-topics-btn"
            onClick={onOpenAITopics}
            className="hidden lg:flex items-center space-x-1.5 text-xs px-3.5 py-2.5 bg-purple-500/15 hover:bg-purple-500/25 text-purple-200 border border-purple-500/30 rounded-2xl transition-all font-semibold backdrop-blur-md shadow-sm"
          >
            <Heart className="w-3.5 h-3.5 text-purple-400" />
            <span>默契卡</span>
          </button>

          {/* Love Heart Burst */}
          <button
            id="bar-love-tap-btn"
            onClick={handleHeartBurst}
            className="p-2 md:p-2.5 bg-gradient-to-tr from-rose-500 to-pink-500 text-white rounded-2xl shadow-[0_0_20px_rgba(244,63,94,0.4)] hover:scale-105 active:scale-95 transition-transform border border-white/25 flex-shrink-0"
            title="发送同频心跳爱心雨"
          >
            <Heart className="w-4 h-4 fill-white" />
          </button>
        </div>

        {/* Right: Mobile Tools Modal Trigger & Fullscreen */}
        <div className="flex items-center space-x-1.5 md:space-x-2">
          {/* Mobile All Tools Button */}
          <button
            id="mobile-tools-trigger-btn"
            onClick={() => setIsMobileToolsOpen(true)}
            className="lg:hidden flex items-center space-x-1 px-2.5 py-2 bg-gradient-to-r from-rose-500/20 to-purple-500/20 hover:from-rose-500/30 hover:to-purple-500/30 text-rose-200 rounded-2xl border border-rose-500/30 backdrop-blur-md transition-all text-xs font-semibold"
            title="查看全部情侣互动与调节工具"
          >
            <Sliders className="w-3.5 h-3.5 text-rose-400" />
            <span>工具</span>
          </button>

          {/* Fullscreen */}
          <button
            id="fullscreen-toggle-btn"
            onClick={toggleFullscreen}
            className="p-2 md:p-2.5 bg-white/[0.08] hover:bg-white/[0.15] text-slate-200 hover:text-white rounded-2xl border border-white/15 backdrop-blur-md transition-all shadow-sm"
            title={isFullscreen ? "退出全屏" : "全屏影院模式"}
          >
            {isFullscreen ? (
              <Minimize className="w-4 h-4" />
            ) : (
              <Maximize className="w-4 h-4" />
            )}
          </button>
        </div>
      </footer>

      {/* Mobile Tools Bottom Sheet / Drawer */}
      {isMobileToolsOpen && (
        <div className="fixed inset-0 z-50 lg:hidden bg-black/80 backdrop-blur-2xl flex flex-col justify-end animate-fade-in">
          <div className="bg-slate-950/95 border-t border-white/15 rounded-t-3xl p-5 shadow-2xl max-h-[85vh] overflow-y-auto space-y-4">
            {/* Sheet Header */}
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center space-x-2">
                <Sliders className="w-4 h-4 text-rose-400" />
                <h3 className="font-bold text-white text-sm">互动与控制工具箱</h3>
              </div>
              <button
                onClick={() => setIsMobileToolsOpen(false)}
                className="p-1.5 bg-white/10 hover:bg-white/20 rounded-full text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Quick Grid of all tools */}
            <div className="grid grid-cols-2 gap-2.5">
              {/* Audio Mixer */}
              <button
                onClick={() => {
                  setIsMobileToolsOpen(false);
                  onOpenMixer();
                }}
                className="flex items-center space-x-2.5 p-3 rounded-2xl bg-blue-500/15 hover:bg-blue-500/25 border border-blue-500/30 text-blue-200 text-left transition-all"
              >
                <Sliders className="w-5 h-5 text-blue-400 flex-shrink-0" />
                <div>
                  <div className="text-xs font-bold text-white">双轨混音台</div>
                  <div className="text-[10px] text-blue-300/80">人声与视频音量</div>
                </div>
              </button>

              {/* AI Emotion */}
              <button
                onClick={() => {
                  setIsMobileToolsOpen(false);
                  onOpenAIEmotion();
                }}
                className="flex items-center space-x-2.5 p-3 rounded-2xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-200 text-left transition-all"
              >
                <Sparkles className="w-5 h-5 text-rose-400 flex-shrink-0" />
                <div>
                  <div className="text-xs font-bold text-white">AI 情感感知</div>
                  <div className="text-[10px] text-rose-300/80">心动同频与微表情</div>
                </div>
              </button>

              {/* AI Recommend */}
              <button
                onClick={() => {
                  setIsMobileToolsOpen(false);
                  onOpenAIRecommend();
                }}
                className="flex items-center space-x-2.5 p-3 rounded-2xl bg-pink-500/15 hover:bg-pink-500/25 border border-pink-500/30 text-pink-200 text-left transition-all"
              >
                <Film className="w-5 h-5 text-pink-400 flex-shrink-0" />
                <div>
                  <div className="text-xs font-bold text-white">智能选片推荐</div>
                  <div className="text-[10px] text-pink-300/80">双人片单定制</div>
                </div>
              </button>

              {/* AI Topics */}
              <button
                onClick={() => {
                  setIsMobileToolsOpen(false);
                  onOpenAITopics();
                }}
                className="flex items-center space-x-2.5 p-3 rounded-2xl bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/30 text-purple-200 text-left transition-all"
              >
                <Heart className="w-5 h-5 text-purple-400 flex-shrink-0" />
                <div>
                  <div className="text-xs font-bold text-white">默契破冰卡</div>
                  <div className="text-[10px] text-purple-300/80">情侣趣味互动话题</div>
                </div>
              </button>

              {/* MiniProgram Guide */}
              <button
                onClick={() => {
                  setIsMobileToolsOpen(false);
                  onOpenMiniProgramGuide();
                }}
                className="flex items-center space-x-2.5 p-3 rounded-2xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-200 text-left transition-all"
              >
                <Smartphone className="w-5 h-5 text-emerald-400 flex-shrink-0" />
                <div>
                  <div className="text-xs font-bold text-white">小程序方案</div>
                  <div className="text-[10px] text-emerald-300/80">同层渲染与双轨</div>
                </div>
              </button>

              {/* Stage Switch */}
              <button
                onClick={() => {
                  setIsMobileToolsOpen(false);
                  setMainStageMode(mainStageMode === "dual-video" ? "cinema" : "dual-video");
                }}
                className="flex items-center space-x-2.5 p-3 rounded-2xl bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 text-indigo-200 text-left transition-all"
              >
                <Layout className="w-5 h-5 text-indigo-400 flex-shrink-0" />
                <div>
                  <div className="text-xs font-bold text-white">
                    {mainStageMode === "dual-video" ? "切换经典幕布" : "切换双人视讯"}
                  </div>
                  <div className="text-[10px] text-indigo-300/80">改变主舞台模式</div>
                </div>
              </button>

              {/* Session Summary */}
              <button
                onClick={() => {
                  setIsMobileToolsOpen(false);
                  onOpenSummary();
                }}
                className="col-span-2 flex items-center space-x-2.5 p-3 rounded-2xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-200 text-left transition-all"
              >
                <Sparkles className="w-5 h-5 text-amber-400 flex-shrink-0" />
                <div>
                  <div className="text-xs font-bold text-white">甜蜜陪伴手账</div>
                  <div className="text-[10px] text-amber-300/80">生成情侣专属记忆手账</div>
                </div>
              </button>
            </div>

            {/* Quick Action Rows */}
            <div className="pt-2 flex items-center space-x-2">
              <button
                onClick={() => {
                  setIsMobileToolsOpen(false);
                  toggleFullscreen();
                }}
                className="flex-1 py-3 bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 text-white font-semibold text-xs rounded-2xl flex items-center justify-center space-x-1.5 transition-all"
              >
                {isFullscreen ? <Minimize className="w-4 h-4 text-slate-300" /> : <Maximize className="w-4 h-4 text-slate-300" />}
                <span>{isFullscreen ? "退出全屏" : "全屏影院"}</span>
              </button>

              {onLeaveRoom && (
                <button
                  onClick={() => {
                    setIsMobileToolsOpen(false);
                    onLeaveRoom();
                  }}
                  className="py-3 px-5 bg-rose-500/20 hover:bg-rose-500/35 text-rose-300 border border-rose-500/40 font-semibold text-xs rounded-2xl flex items-center space-x-1.5 transition-all"
                >
                  <LogOut className="w-4 h-4" />
                  <span>退出房间</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

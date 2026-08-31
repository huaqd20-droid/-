import React, { useState, useEffect, useRef } from "react";
import {
  Heart,
  Video,
  Monitor,
  Mic,
  Volume2,
  Sparkles,
  Users,
  Smartphone,
  ShieldCheck,
  Zap,
  ArrowRight,
  Tv,
  Gamepad2,
  Smile,
} from "lucide-react";
import { UserRole } from "../types";

interface LobbyProps {
  initialRoomId?: string;
  onEnterRoom: (params: {
    roomId: string;
    role: UserRole;
    nickname: string;
    avatar: string;
    isSimulationMode: boolean;
  }) => void;
  onOpenMiniProgramGuide: () => void;
}

const AVATARS = ["🐱", "🐰", "🐻", "🐶", "🦊", "🐼", "🐨", "🦁", "🌸", "⭐"];

export const Lobby: React.FC<LobbyProps> = ({
  initialRoomId = "",
  onEnterRoom,
  onOpenMiniProgramGuide,
}) => {
  const [role, setRole] = useState<UserRole>(initialRoomId ? "viewer" : "host");
  const [roomId, setRoomId] = useState(initialRoomId);
  const [nickname, setNickname] = useState(
    role === "host" ? "甜心房主 🐱" : "贴心宝贝 🐰"
  );
  const [avatar, setAvatar] = useState(role === "host" ? "🐱" : "🐰");
  const [isSimulationMode, setIsSimulationMode] = useState(false);

  // Hardware test states
  const [hasCamera, setHasCamera] = useState<boolean | null>(null);
  const [micLevel, setMicLevel] = useState(0);
  const videoPreviewRef = useRef<HTMLVideoElement>(null);
  const previewStreamRef = useRef<MediaStream | null>(null);
  const previewAudioCtxRef = useRef<AudioContext | null>(null);
  const previewIntervalRef = useRef<any>(null);

  useEffect(() => {
    if (initialRoomId) {
      setRoomId(initialRoomId);
      setRole("viewer");
    }
  }, [initialRoomId]);

  const cleanupDeviceTest = () => {
    if (previewIntervalRef.current) {
      clearInterval(previewIntervalRef.current);
      previewIntervalRef.current = null;
    }
    if (previewAudioCtxRef.current && previewAudioCtxRef.current.state !== "closed") {
      try {
        previewAudioCtxRef.current.close();
      } catch (e) {}
      previewAudioCtxRef.current = null;
    }
    if (previewStreamRef.current) {
      previewStreamRef.current.getTracks().forEach((t) => t.stop());
      previewStreamRef.current = null;
    }
  };

  // Start preview camera & mic test
  const startDeviceTest = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });
      previewStreamRef.current = stream;
      if (videoPreviewRef.current) {
        videoPreviewRef.current.srcObject = stream;
      }
      setHasCamera(true);

      // Mic level test
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const audioCtx = new AudioCtx();
      previewAudioCtxRef.current = audioCtx;

      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);

      const buffer = new Uint8Array(analyser.frequencyBinCount);
      previewIntervalRef.current = setInterval(() => {
        if (!audioCtx || audioCtx.state === "closed") return;
        analyser.getByteFrequencyData(buffer);
        let sum = 0;
        for (let i = 0; i < buffer.length; i++) sum += buffer[i];
        setMicLevel(Math.min(100, Math.round((sum / buffer.length / 255) * 100 * 2)));
      }, 100);
    } catch (err) {
      console.warn("Device preview notice:", err);
      setHasCamera(false);
    }
  };

  useEffect(() => {
    startDeviceTest();
    return () => {
      cleanupDeviceTest();
    };
  }, []);

  const handleCreateOrJoin = async (simulate: boolean = false) => {
    cleanupDeviceTest();

    let finalRoomId = roomId.trim();
    if (!finalRoomId) {
      // Auto generate room ID
      const randomCode = Math.floor(100000 + Math.random() * 900000);
      finalRoomId = `room-${randomCode}`;
    }

    onEnterRoom({
      roomId: finalRoomId,
      role: simulate ? "host" : role,
      nickname: nickname.trim() || (role === "host" ? "房主宝贝" : "甜心观众"),
      avatar,
      isSimulationMode: simulate,
    });
  };

  return (
    <div className="min-h-screen bg-transparent text-slate-100 flex flex-col justify-between relative overflow-hidden font-sans">
      {/* Top Header */}
      <header className="px-6 py-4 flex items-center justify-between border-b border-white/10 bg-slate-950/30 backdrop-blur-2xl z-10">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-rose-500 to-pink-500 flex items-center justify-center shadow-lg shadow-rose-500/25 border border-white/20">
            <Heart className="w-5 h-5 text-white fill-white" />
          </div>
          <div>
            <h1 className="text-base font-bold bg-gradient-to-r from-rose-100 via-pink-100 to-white bg-clip-text text-transparent">
              同频微光 · WatchTogether
            </h1>
            <p className="text-[11px] text-slate-300">
              异地情侣 1v1 屏幕共享 · 混音连麦 · Gemini 情感陪伴
            </p>
          </div>
        </div>

        <button
          onClick={onOpenMiniProgramGuide}
          className="flex items-center space-x-1.5 text-xs text-emerald-200 bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 px-3.5 py-1.5 rounded-xl backdrop-blur-md transition-all shadow-sm"
        >
          <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
          <span>小程序适配方案</span>
        </button>
      </header>

      {/* Main Content Form */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-8 flex flex-col lg:flex-row items-center justify-center gap-8 z-10">
        {/* Left Side: Room Setup Form (Frosted Glass Container) */}
        <div className="w-full lg:w-1/2 bg-slate-900/40 border border-white/15 rounded-3xl p-6 sm:p-8 backdrop-blur-2xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] relative">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-2">
              <Sparkles className="w-5 h-5 text-rose-400" />
              <h2 className="text-lg font-bold text-white tracking-wide">
                进入专属陪伴房间
              </h2>
            </div>
            <span className="text-xs bg-white/[0.08] text-rose-200 border border-rose-500/30 px-3 py-1 rounded-full font-semibold backdrop-blur-md">
              WebRTC 极速低延迟
            </span>
          </div>

          {/* Role Toggle */}
          <div className="mb-6">
            <label className="block text-xs font-semibold text-slate-300 mb-2 uppercase tracking-wider">
              1. 选择你的身份
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                id="role-host-btn"
                onClick={() => {
                  setRole("host");
                  setNickname("甜心房主 🐱");
                  setAvatar("🐱");
                }}
                className={`flex flex-col items-center justify-center p-4 rounded-2xl border transition-all text-left backdrop-blur-md ${
                  role === "host"
                    ? "bg-rose-500/20 border-rose-400 text-rose-100 shadow-[0_0_25px_rgba(244,63,94,0.25)] ring-1 ring-rose-400"
                    : "bg-white/[0.04] border-white/10 text-slate-400 hover:border-white/20 hover:text-slate-200"
                }`}
              >
                <Monitor className="w-5 h-5 mb-1.5 text-rose-400" />
                <span className="text-sm font-bold">房主 (共享端)</span>
                <span className="text-[11px] opacity-80 text-center mt-0.5">
                  一键共享屏幕/剧集 + 麦克风混音
                </span>
              </button>

              <button
                type="button"
                id="role-viewer-btn"
                onClick={() => {
                  setRole("viewer");
                  setNickname("贴心宝贝 🐰");
                  setAvatar("🐰");
                }}
                className={`flex flex-col items-center justify-center p-4 rounded-2xl border transition-all text-left backdrop-blur-md ${
                  role === "viewer"
                    ? "bg-pink-500/20 border-pink-400 text-pink-100 shadow-[0_0_25px_rgba(236,72,153,0.25)] ring-1 ring-pink-400"
                    : "bg-white/[0.04] border-white/10 text-slate-400 hover:border-white/20 hover:text-slate-200"
                }`}
              >
                <Tv className="w-5 h-5 mb-1.5 text-pink-400" />
                <span className="text-sm font-bold">观众 (观看端)</span>
                <span className="text-[11px] opacity-80 text-center mt-0.5">
                  全屏同步观看 + 画中画视频连麦
                </span>
              </button>
            </div>
          </div>

          {/* Nickname & Avatar */}
          <div className="mb-6">
            <label className="block text-xs font-semibold text-slate-300 mb-2 uppercase tracking-wider">
              2. 你的昵称与萌趣头像
            </label>
            <div className="flex items-center space-x-3 mb-3">
              <button
                type="button"
                className="w-12 h-12 text-2xl bg-white/[0.06] border border-white/15 rounded-2xl flex items-center justify-center hover:border-rose-400 transition-colors shadow-inner backdrop-blur-md"
              >
                {avatar}
              </button>
              <input
                type="text"
                id="user-nickname-input"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="输入你想让 TA 看到的称呼..."
                className="flex-1 bg-white/[0.05] border border-white/15 rounded-2xl px-4 py-2.5 text-sm text-slate-100 placeholder-slate-400 focus:outline-none focus:border-rose-400 focus:ring-1 focus:ring-rose-400 backdrop-blur-md"
              />
            </div>

            {/* Avatar Picker row */}
            <div className="flex items-center space-x-1.5 overflow-x-auto pb-1">
              {AVATARS.map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => setAvatar(a)}
                  className={`text-lg p-1.5 rounded-xl border transition-all hover:scale-110 ${
                    avatar === a
                      ? "bg-rose-500/25 border-rose-400 scale-105 shadow-sm"
                      : "bg-white/[0.03] border-white/10 opacity-70 hover:opacity-100"
                  }`}
                >
                  {a}
                </button>
              ))}
            </div>
          </div>

          {/* Room ID input */}
          <div className="mb-6">
            <label className="block text-xs font-semibold text-slate-300 mb-2 uppercase tracking-wider">
              3. 陪伴房间号
            </label>
            <div className="relative">
              <input
                type="text"
                id="room-id-input"
                value={roomId}
                onChange={(e) => setRoomId(e.target.value)}
                placeholder={
                  role === "host"
                    ? "留空将自动生成 6 位浪漫房间号"
                    : "请输入房主分享的 6 位房间号 (如: room-888888)"
                }
                className="w-full bg-white/[0.05] border border-white/15 rounded-2xl px-4 py-2.5 text-sm text-slate-100 placeholder-slate-400 focus:outline-none focus:border-rose-400 focus:ring-1 focus:ring-rose-400 backdrop-blur-md"
              />
            </div>
          </div>

          {/* Primary Action Buttons */}
          <div className="space-y-3">
            <button
              type="button"
              id="enter-room-btn"
              onClick={() => handleCreateOrJoin(false)}
              className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-rose-500 via-pink-500 to-rose-600 hover:from-rose-600 hover:to-pink-600 text-white font-bold text-sm shadow-[0_10px_25px_rgba(244,63,94,0.35)] border border-white/20 flex items-center justify-center space-x-2 transition-all transform active:scale-[0.99]"
            >
              <Heart className="w-4 h-4 fill-white" />
              <span>{role === "host" ? "创建并进入陪伴空间" : "加入伴侣房间"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {/* Quick 1-click test simulation button */}
            <button
              type="button"
              id="quick-demo-btn"
              onClick={() => handleCreateOrJoin(true)}
              className="w-full py-2.5 px-4 rounded-2xl bg-white/[0.05] hover:bg-white/[0.1] border border-rose-500/30 text-rose-200 hover:text-white text-xs font-semibold flex items-center justify-center space-x-2 backdrop-blur-md transition-all"
            >
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              <span>💑 单人即刻体验模式 (内置伴侣虚拟接入与剧集同屏模拟)</span>
            </button>
          </div>
        </div>

        {/* Right Side: Device Preview & Feature Highlights (Frosted Glass Container) */}
        <div className="w-full lg:w-1/2 flex flex-col space-y-4">
          {/* Camera preview box */}
          <div className="bg-slate-900/40 border border-white/15 rounded-3xl p-5 backdrop-blur-2xl shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center space-x-2 text-xs font-semibold text-slate-200">
                <Video className="w-4 h-4 text-rose-400" />
                <span>摄像头与麦克风自检</span>
              </div>
              <span className="text-[11px] text-slate-300 font-mono">
                {hasCamera === true
                  ? "✓ 硬件已就绪"
                  : hasCamera === false
                  ? "未检测到或未授权"
                  : "检测中..."}
              </span>
            </div>

            <div className="relative aspect-video bg-slate-950/80 rounded-2xl overflow-hidden border border-white/10 flex items-center justify-center">
              <video
                ref={videoPreviewRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover scale-x-[-1]"
              />
              {!hasCamera && (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-4 bg-slate-950/80 backdrop-blur-sm">
                  <Smile className="w-8 h-8 text-rose-400 mb-2 animate-bounce" />
                  <p className="text-xs text-slate-200 font-medium">
                    摄像头未开启（不影响使用模拟模式）
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    点击浏览器地址栏授权摄像头以开启画中画小窗
                  </p>
                </div>
              )}

              {/* Mic volume meter overlay */}
              <div className="absolute bottom-3 left-3 right-3 bg-slate-950/70 backdrop-blur-md px-3.5 py-1.5 rounded-xl border border-white/10 flex items-center space-x-2">
                <Mic className="w-3.5 h-3.5 text-pink-400" />
                <div className="flex-1 bg-white/10 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-500 h-full transition-all duration-75"
                    style={{ width: `${Math.max(5, micLevel)}%` }}
                  />
                </div>
                <span className="text-[10px] font-mono text-slate-300">
                  {micLevel}%
                </span>
              </div>
            </div>
          </div>

          {/* Architecture Feature Cards */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-slate-900/40 border border-white/10 rounded-2xl p-4 backdrop-blur-xl">
              <div className="flex items-center space-x-2 text-rose-400 mb-1">
                <Monitor className="w-4 h-4" />
                <span className="text-xs font-bold text-white">
                  双轨音画内录
                </span>
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                Web Audio API 混音：房主麦克风 + 视频/游戏原声系统内录同步传输
              </p>
            </div>

            <div className="bg-slate-900/40 border border-white/10 rounded-2xl p-4 backdrop-blur-xl">
              <div className="flex items-center space-x-2 text-pink-400 mb-1">
                <Sparkles className="w-4 h-4" />
                <span className="text-xs font-bold text-white">
                  Gemini 3.7 AI 赋能
                </span>
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                实时字幕、情侣表情情感感知、智能选片、默契互动破冰卡
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-4 text-center text-xs text-slate-400 border-t border-white/10 bg-slate-950/30 backdrop-blur-md z-10">
        <p>
          专为异地情侣量身打造 · 基于 WebRTC + Web Audio + Google Gemini 情感陪伴
        </p>
      </footer>
    </div>
  );
};

import React, { useState } from "react";
import {
  Heart,
  Sparkles,
  Smartphone,
  Sliders,
  Volume2,
  Share2,
  Users,
  Film,
  Wifi,
  Copy,
  Check,
  Menu,
  X,
  LogOut,
} from "lucide-react";
import { UserRole, Participant } from "../types";

interface NavbarProps {
  roomId: string;
  role: UserRole;
  nickname: string;
  avatar: string;
  partnerParticipant?: Participant | null;
  isPartnerOnline: boolean;
  connectionState: string;
  onOpenMixer: () => void;
  onOpenAIEmotion: () => void;
  onOpenAIRecommend: () => void;
  onOpenAITopics: () => void;
  onOpenMiniProgramGuide: () => void;
  onOpenSummary: () => void;
  onLeaveRoom: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  roomId,
  role,
  nickname,
  avatar,
  partnerParticipant,
  isPartnerOnline,
  connectionState,
  onOpenMixer,
  onOpenAIEmotion,
  onOpenAIRecommend,
  onOpenAITopics,
  onOpenMiniProgramGuide,
  onOpenSummary,
  onLeaveRoom,
}) => {
  const [copied, setCopied] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const copyRoomLink = () => {
    const url = `${window.location.origin}${window.location.pathname}?room=${roomId}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      <header
        id="app-navbar"
        className="h-14 landscape:h-11 md:h-16 bg-slate-950/60 backdrop-blur-2xl border-b border-white/10 px-2.5 md:px-6 flex items-center justify-between z-30 select-none text-slate-100 shadow-[0_4px_30px_rgba(0,0,0,0.3)] relative"
      >
        {/* Left: Brand & Room Info */}
        <div className="flex items-center space-x-1.5 md:space-x-3 min-w-0">
          <div className="flex items-center space-x-1 md:space-x-2 bg-gradient-to-r from-rose-500/20 via-pink-500/15 to-purple-500/20 px-2 md:px-3.5 py-1 md:py-1.5 rounded-full border border-rose-500/30 backdrop-blur-md shadow-inner flex-shrink-0">
            <Heart className="w-3.5 h-3.5 md:w-4 md:h-4 text-rose-400 fill-rose-400 animate-pulse flex-shrink-0" />
            <span className="text-xs md:text-sm font-semibold tracking-wide bg-gradient-to-r from-rose-100 via-pink-100 to-white bg-clip-text text-transparent hidden xs:inline">
              同频微光
            </span>
          </div>

          {/* Room Code Pill */}
          <button
            id="copy-room-btn"
            onClick={copyRoomLink}
            title="点击复制专属双人邀请链接"
            className="flex items-center space-x-1 bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-[11px] md:text-xs px-2 md:px-2.5 py-1 md:py-1.5 rounded-full transition-all text-slate-200 hover:text-white backdrop-blur-md shadow-sm flex-shrink-0"
          >
            <span className="text-slate-400 hidden sm:inline">房号:</span>
            <span className="font-mono font-semibold text-rose-300 max-w-[65px] sm:max-w-none truncate">{roomId}</span>
            {copied ? (
              <Check className="w-3 h-3 text-emerald-400" />
            ) : (
              <Copy className="w-3 h-3 text-slate-400" />
            )}
          </button>

          {/* Partner Connection Status */}
          <div className="flex items-center space-x-1 text-xs px-2 py-1 rounded-full bg-white/[0.05] border border-white/10 backdrop-blur-md flex-shrink-0">
            <span
              className={`w-2 h-2 rounded-full ${
                isPartnerOnline ? "bg-emerald-400 shadow-[0_0_8px_#34d399] animate-pulse" : "bg-amber-400"
              }`}
            />
            <span className="text-slate-200 text-[10px] md:text-xs font-medium">
              {isPartnerOnline
                ? `${partnerParticipant?.avatar || "🐰"} ${partnerParticipant?.nickname || "伴侣已在线"}`
                : "等待TA入房"}
            </span>
          </div>
        </div>

        {/* Center: Desktop AI Companion Tools Bar */}
        <div className="hidden lg:flex items-center space-x-2">
          <button
            id="nav-ai-emotion-btn"
            onClick={onOpenAIEmotion}
            className="flex items-center space-x-1.5 text-xs font-semibold bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 border border-rose-500/30 px-3.5 py-1.5 rounded-full transition-all backdrop-blur-md shadow-sm hover:shadow-[0_0_15px_rgba(244,63,94,0.3)]"
          >
            <Sparkles className="w-3.5 h-3.5 text-rose-400" />
            <span>AI 情感雷达</span>
          </button>

          <button
            id="nav-ai-recommend-btn"
            onClick={onOpenAIRecommend}
            className="flex items-center space-x-1.5 text-xs font-semibold bg-pink-500/15 hover:bg-pink-500/25 text-pink-200 border border-pink-500/30 px-3.5 py-1.5 rounded-full transition-all backdrop-blur-md shadow-sm hover:shadow-[0_0_15px_rgba(236,72,153,0.3)]"
          >
            <Film className="w-3.5 h-3.5 text-pink-400" />
            <span>智能片单推荐</span>
          </button>

          <button
            id="nav-ai-topics-btn"
            onClick={onOpenAITopics}
            className="flex items-center space-x-1.5 text-xs font-semibold bg-purple-500/15 hover:bg-purple-500/25 text-purple-200 border border-purple-500/30 px-3.5 py-1.5 rounded-full transition-all backdrop-blur-md shadow-sm hover:shadow-[0_0_15px_rgba(168,85,247,0.3)]"
          >
            <Heart className="w-3.5 h-3.5 text-purple-400" />
            <span>默契破冰卡</span>
          </button>
        </div>

        {/* Right: Actions (Desktop & Mobile) */}
        <div className="flex items-center space-x-1 md:space-x-2 flex-shrink-0">
          {/* Desktop specific buttons */}
          <button
            id="nav-audio-mixer-btn"
            onClick={onOpenMixer}
            title="双轨混音与音量调节 (麦克风 + 视频内录)"
            className="hidden sm:flex p-2 bg-white/[0.06] hover:bg-white/[0.12] text-slate-200 hover:text-white rounded-xl border border-white/15 backdrop-blur-md transition-all shadow-sm"
          >
            <Sliders className="w-4 h-4 text-pink-400" />
          </button>

          <button
            id="nav-miniprogram-guide-btn"
            onClick={onOpenMiniProgramGuide}
            title="微信小程序适配方案与跨端架构"
            className="hidden md:flex items-center space-x-1.5 text-xs font-medium bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 border border-emerald-500/30 px-3 py-1.5 rounded-xl backdrop-blur-md transition-all shadow-sm"
          >
            <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
            <span>小程序方案</span>
          </button>

          <button
            id="nav-session-summary-btn"
            onClick={onOpenSummary}
            title="生成甜蜜陪伴手账记忆"
            className="hidden sm:flex p-2 bg-white/[0.06] hover:bg-white/[0.12] text-amber-300 hover:text-amber-200 rounded-xl border border-white/15 backdrop-blur-md transition-all shadow-sm"
          >
            <Sparkles className="w-4 h-4" />
          </button>

          {/* User Identity Pill */}
          <div className="flex items-center space-x-1 bg-white/[0.06] backdrop-blur-md px-2 py-1 rounded-full border border-white/15 text-xs shadow-inner">
            <span className="text-sm leading-none">{avatar}</span>
            <span className="font-semibold text-slate-200 truncate max-w-[45px] sm:max-w-[80px] text-[11px] md:text-xs">
              {nickname}
            </span>
          </div>

          {/* Mobile All-in-One Menu Button */}
          <button
            id="mobile-nav-menu-btn"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="lg:hidden px-2 py-1.5 bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 rounded-xl border border-rose-500/30 backdrop-blur-md transition-all shadow-sm flex items-center space-x-1 text-xs font-semibold"
            title="查看全部功能与工具"
          >
            {isMobileMenuOpen ? <X className="w-3.5 h-3.5" /> : <Menu className="w-3.5 h-3.5" />}
            <span className="text-[11px]">功能</span>
          </button>

          {/* Leave Button: ALWAYS visible on Mobile and Desktop */}
          <button
            id="nav-leave-btn"
            onClick={onLeaveRoom}
            className="text-xs font-semibold text-rose-200 hover:text-white bg-rose-600/30 hover:bg-rose-600/50 border border-rose-500/40 px-2.5 py-1.5 rounded-xl backdrop-blur-md transition-all shadow-sm flex items-center space-x-1 flex-shrink-0"
            title="退出当前房间"
          >
            <LogOut className="w-3.5 h-3.5 text-rose-300" />
            <span className="text-[11px] md:text-xs">退出</span>
          </button>
        </div>
      </header>

      {/* Mobile Drawer Action Menu */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden bg-black/80 backdrop-blur-2xl flex flex-col justify-end animate-fade-in">
          <div className="bg-slate-950/95 border-t border-white/15 rounded-t-3xl p-5 shadow-2xl max-h-[85vh] overflow-y-auto space-y-4">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center space-x-2">
                <span className="text-lg">{avatar}</span>
                <div>
                  <h3 className="font-bold text-white text-sm">{nickname}</h3>
                  <p className="text-[11px] text-slate-400">
                    房间号: <span className="text-rose-300 font-mono font-semibold">{roomId}</span>
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-2 bg-white/10 hover:bg-white/20 rounded-full text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Quick Grid of All Features */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  onOpenAIEmotion();
                }}
                className="flex items-center space-x-2.5 p-3 rounded-2xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-200 text-left transition-all"
              >
                <Sparkles className="w-5 h-5 text-rose-400 flex-shrink-0" />
                <div>
                  <div className="text-xs font-bold text-white">AI 情感雷达</div>
                  <div className="text-[10px] text-rose-300/80">心动同频与微表情</div>
                </div>
              </button>

              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  onOpenAIRecommend();
                }}
                className="flex items-center space-x-2.5 p-3 rounded-2xl bg-pink-500/15 hover:bg-pink-500/25 border border-pink-500/30 text-pink-200 text-left transition-all"
              >
                <Film className="w-5 h-5 text-pink-400 flex-shrink-0" />
                <div>
                  <div className="text-xs font-bold text-white">智能选片推荐</div>
                  <div className="text-[10px] text-pink-300/80">个性化双人片单</div>
                </div>
              </button>

              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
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

              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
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

              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  onOpenSummary();
                }}
                className="flex items-center space-x-2.5 p-3 rounded-2xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-200 text-left transition-all"
              >
                <Sparkles className="w-5 h-5 text-amber-400 flex-shrink-0" />
                <div>
                  <div className="text-xs font-bold text-white">甜蜜陪伴手账</div>
                  <div className="text-[10px] text-amber-300/80">生成情侣专属记忆</div>
                </div>
              </button>

              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  onOpenMiniProgramGuide();
                }}
                className="flex items-center space-x-2.5 p-3 rounded-2xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-200 text-left transition-all"
              >
                <Smartphone className="w-5 h-5 text-emerald-400 flex-shrink-0" />
                <div>
                  <div className="text-xs font-bold text-white">微信小程序方案</div>
                  <div className="text-[10px] text-emerald-300/80">LivePusher/Player</div>
                </div>
              </button>
            </div>

            {/* Bottom Actions: Copy link & Leave */}
            <div className="pt-2 flex items-center space-x-2">
              <button
                onClick={copyRoomLink}
                className="flex-1 py-3 bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 text-white font-semibold text-xs rounded-2xl flex items-center justify-center space-x-1.5 transition-all"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-slate-300" />}
                <span>{copied ? "已复制专属邀请链接" : "复制双人邀请链接"}</span>
              </button>

              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  onLeaveRoom();
                }}
                className="py-3 px-5 bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 font-semibold text-xs rounded-2xl flex items-center space-x-1.5 transition-all"
              >
                <LogOut className="w-4 h-4" />
                <span>退出房间</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};


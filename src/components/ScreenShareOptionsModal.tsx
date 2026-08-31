import React, { useRef } from "react";
import {
  Monitor,
  ExternalLink,
  FileVideo,
  Sparkles,
  X,
  Smartphone,
  ShieldAlert,
  Info,
  CheckCircle2,
  Tv,
} from "lucide-react";

interface ScreenShareOptionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStartNativeScreenShare: () => void;
  onSelectLocalVideo: (file: File) => void;
  onStartDemoCinemaStream: () => void;
  errorMessage?: string | null;
}

export const ScreenShareOptionsModal: React.FC<ScreenShareOptionsModalProps> = ({
  isOpen,
  onClose,
  onStartNativeScreenShare,
  onSelectLocalVideo,
  onStartDemoCinemaStream,
  errorMessage,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const isMobile =
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
      navigator.userAgent
    );

  const isInIframe = window.self !== window.top;

  const handleOpenStandalone = () => {
    window.open(window.location.href, "_blank");
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onSelectLocalVideo(file);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
      <div className="bg-slate-900/95 border border-white/15 rounded-3xl w-full max-w-lg overflow-hidden shadow-[0_25px_60px_rgba(0,0,0,0.6)] flex flex-col text-slate-100 relative">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-gradient-to-r from-rose-500/10 via-purple-500/10 to-transparent">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-rose-500/20 border border-rose-500/30 flex items-center justify-center text-rose-400">
              <Tv className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white">屏幕共享与双人放映厅</h3>
              <p className="text-xs text-rose-300/80">选择你与伴侣喜爱的同屏追剧方式</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto custom-scrollbar">
          {errorMessage && (
            <div className="p-3.5 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-start space-x-3 text-xs text-amber-200">
              <ShieldAlert className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold text-amber-100">屏幕采集状态提示：</p>
                <p className="leading-relaxed text-amber-200/90">{errorMessage}</p>
              </div>
            </div>
          )}

          {/* Option 1: Native Desktop Screen Share */}
          {!isMobile && (
            <div
              onClick={() => {
                onClose();
                onStartNativeScreenShare();
              }}
              className="p-4 rounded-2xl bg-white/[0.04] hover:bg-rose-500/10 border border-white/10 hover:border-rose-500/30 transition-all cursor-pointer group flex items-start space-x-4"
            >
              <div className="w-11 h-11 rounded-2xl bg-rose-500/20 flex items-center justify-center text-rose-400 group-hover:scale-105 transition-transform flex-shrink-0">
                <Monitor className="w-6 h-6" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <h4 className="text-sm font-bold text-white group-hover:text-rose-300 transition-colors">
                    采集电脑屏幕 / 浏览器标签页
                  </h4>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30">
                    推荐
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  选择任一屏幕、B站/爱奇艺标签页或播放器窗口，支持同时勾选分享系统原声音频。
                </p>
              </div>
            </div>
          )}

          {/* Option 2: Standalone Window (for iframe sandboxing) */}
          {isInIframe && (
            <div
              onClick={handleOpenStandalone}
              className="p-4 rounded-2xl bg-white/[0.04] hover:bg-purple-500/10 border border-white/10 hover:border-purple-500/30 transition-all cursor-pointer group flex items-start space-x-4"
            >
              <div className="w-11 h-11 rounded-2xl bg-purple-500/20 flex items-center justify-center text-purple-400 group-hover:scale-105 transition-transform flex-shrink-0">
                <ExternalLink className="w-6 h-6" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <h4 className="text-sm font-bold text-white group-hover:text-purple-300 transition-colors">
                    新窗口独立打开网页
                  </h4>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
                    权限无阻
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  跳出内嵌预览画框，在原生浏览器标签页中运行，享受完全无限制的屏幕捕获与音视频权限。
                </p>
              </div>
            </div>
          )}

          {/* Option 3: Local Video File Share */}
          <div
            onClick={() => fileInputRef.current?.click()}
            className="p-4 rounded-2xl bg-white/[0.04] hover:bg-emerald-500/10 border border-white/10 hover:border-emerald-500/30 transition-all cursor-pointer group flex items-start space-x-4"
          >
            <input
              type="file"
              ref={fileInputRef}
              accept="video/*"
              className="hidden"
              onChange={handleFileChange}
            />
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 flex items-center justify-center text-emerald-400 group-hover:scale-105 transition-transform flex-shrink-0">
              <FileVideo className="w-6 h-6" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between mb-1">
                <h4 className="text-sm font-bold text-white group-hover:text-emerald-300 transition-colors">
                  选择本地视频/电影文件播放
                </h4>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  全设备通用
                </span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                无需屏幕录制权限，直接选择电脑或手机中的 MP4/WebM/MKV 视频文件即可双人同屏播放。
              </p>
            </div>
          </div>

          {/* Option 4: Romantic Built-in Demo Cinema */}
          <div
            onClick={() => {
              onClose();
              onStartDemoCinemaStream();
            }}
            className="p-4 rounded-2xl bg-white/[0.04] hover:bg-pink-500/10 border border-white/10 hover:border-pink-500/30 transition-all cursor-pointer group flex items-start space-x-4"
          >
            <div className="w-11 h-11 rounded-2xl bg-pink-500/20 flex items-center justify-center text-pink-400 group-hover:scale-105 transition-transform flex-shrink-0">
              <Sparkles className="w-6 h-6" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between mb-1">
                <h4 className="text-sm font-bold text-white group-hover:text-pink-300 transition-colors">
                  加载 4K 浪漫示例放映厅视讯
                </h4>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-pink-500/20 text-pink-300 border border-pink-500/30">
                  一键体验
                </span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                快速载入高品质动态星空影院与背景旋律，立即体验混音调音台、画中画机位与双人同屏。
              </p>
            </div>
          </div>

          {/* Mobile specific note */}
          {isMobile && (
            <div className="p-3.5 rounded-2xl bg-slate-800/60 border border-white/10 flex items-start space-x-3 text-xs text-slate-300">
              <Smartphone className="w-4 h-4 text-purple-400 flex-shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold text-white">📱 手机移动端特别说明：</p>
                <p className="leading-relaxed">
                  iOS / Android 移动端浏览器由于系统安全机制限制了整机屏幕录制，推荐在手机端点击【选择本地视频文件】播放，或在电脑端浏览器中开启屏幕共享。
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-white/10 bg-slate-950/40 flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center space-x-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-rose-400" />
            <span>支持与麦克风双轨独立混音</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold transition-colors"
          >
            取消
          </button>
        </div>
      </div>
    </div>
  );
};

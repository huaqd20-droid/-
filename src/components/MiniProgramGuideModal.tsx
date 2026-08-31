import React, { useState } from "react";
import {
  Smartphone,
  Monitor,
  CheckCircle,
  AlertTriangle,
  XCircle,
  ArrowRight,
  ExternalLink,
  Code2,
  QrCode,
  X,
  Sparkles,
} from "lucide-react";

interface MiniProgramGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MiniProgramGuideModal: React.FC<MiniProgramGuideModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<"matrix" | "code" | "qrcode">("matrix");

  if (!isOpen) return null;

  const comparisonMatrix = [
    {
      feature: "1v1 实时视频通话",
      h5Status: "原生 WebRTC (低延迟 P2P)",
      mpStatus: "<live-pusher> + <live-player>",
      mpFeasibility: "支持 (需开通腾讯云 TRTC / 实时音视频类目)",
      level: "good",
    },
    {
      feature: "屏幕共享 (电脑/手机)",
      h5Status: "getDisplayMedia 一键捕获",
      mpStatus: "系统沙盒限制，无屏幕流采集 API",
      mpFeasibility: "无法直接实现 (引导跳浏览器 H5)",
      level: "bad",
    },
    {
      feature: "系统音频内录 (剧集/游戏原声)",
      h5Status: "Web Audio API + getDisplayMedia 音频混音",
      mpStatus: "仅可采集麦克风，无法内录扬声器音频",
      mpFeasibility: "无法内录系统声音",
      level: "bad",
    },
    {
      feature: "画中画浮窗 (PiP)",
      h5Status: "HTML5 Canvas / 绝对定位拖拽 / Document PiP",
      mpStatus: "<cover-view> 浮层 或 小程序悬浮窗",
      mpFeasibility: "支持 (性能略受限)",
      level: "warning",
    },
    {
      feature: "Gemini AI 情感感知与话题卡",
      h5Status: "后端代理 REST / WebSocket 全量支持",
      mpStatus: "wx.request / wx.connectSocket 全量支持",
      mpFeasibility: "完美支持",
      level: "good",
    },
  ];

  return (
    <div
      id="miniprogram-guide-modal"
      className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fade-in"
    >
      <div className="bg-slate-900/60 backdrop-blur-2xl border border-white/20 rounded-3xl max-w-3xl w-full p-6 shadow-[0_20px_50px_rgba(0,0,0,0.5)] relative text-slate-100 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between mb-4 border-b border-white/10 pb-3.5">
          <div className="flex items-center space-x-2.5">
            <div className="p-2.5 bg-emerald-500/20 text-emerald-300 rounded-2xl border border-emerald-500/30 backdrop-blur-md">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white flex items-center space-x-2">
                <span>微信小程序跨端适配与落地架构方案</span>
                <span className="text-[10px] bg-emerald-500/25 text-emerald-200 px-2 py-0.5 rounded-full border border-emerald-500/30 font-semibold">
                  技术方案白皮书
                </span>
              </h3>
              <p className="text-xs text-slate-300">
                PC/移动端 H5 与微信小程序混合架构方案
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Controls */}
        <div className="flex items-center space-x-2 mb-4">
          <button
            onClick={() => setActiveTab("matrix")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
              activeTab === "matrix"
                ? "bg-emerald-500/25 text-emerald-200 border border-emerald-500/40 shadow-sm"
                : "text-slate-400 hover:text-white hover:bg-white/[0.05]"
            }`}
          >
            功能差异与选型矩阵
          </button>
          <button
            onClick={() => setActiveTab("code")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
              activeTab === "code"
                ? "bg-emerald-500/25 text-emerald-200 border border-emerald-500/40 shadow-sm"
                : "text-slate-400 hover:text-white hover:bg-white/[0.05]"
            }`}
          >
            小程序端代码与跳转实现
          </button>
          <button
            onClick={() => setActiveTab("qrcode")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
              activeTab === "qrcode"
                ? "bg-emerald-500/25 text-emerald-200 border border-emerald-500/40 shadow-sm"
                : "text-slate-400 hover:text-white hover:bg-white/[0.05]"
            }`}
          >
            跨端无缝接力二维码
          </button>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto pr-1">
          {activeTab === "matrix" && (
            <div className="space-y-4">
              <div className="bg-slate-950/40 rounded-2xl border border-white/10 overflow-hidden backdrop-blur-md">
                <table className="w-full text-left text-xs">
                  <thead className="bg-white/[0.04] border-b border-white/10 text-slate-300">
                    <tr>
                      <th className="p-3.5 font-bold">功能特性</th>
                      <th className="p-3.5 font-bold">PC / 手机浏览器 (H5)</th>
                      <th className="p-3.5 font-bold">微信小程序实现方案</th>
                      <th className="p-3.5 font-bold">MVP 架构策略</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {comparisonMatrix.map((item, idx) => (
                      <tr key={idx} className="hover:bg-white/[0.03] transition-colors">
                        <td className="p-3.5 font-bold text-white">
                          {item.feature}
                        </td>
                        <td className="p-3.5 text-slate-200">{item.h5Status}</td>
                        <td className="p-3.5 text-slate-200">{item.mpStatus}</td>
                        <td className="p-3.5">
                          <span
                            className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                              item.level === "good"
                                ? "bg-emerald-500/20 text-emerald-200 border border-emerald-500/30"
                                : item.level === "warning"
                                ? "bg-amber-500/20 text-amber-200 border border-amber-500/30"
                                : "bg-rose-500/20 text-rose-200 border border-rose-500/30"
                            }`}
                          >
                            {item.level === "good" && <CheckCircle className="w-3 h-3" />}
                            {item.level === "warning" && (
                              <AlertTriangle className="w-3 h-3" />
                            )}
                            {item.level === "bad" && <XCircle className="w-3 h-3" />}
                            <span>{item.mpFeasibility}</span>
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Strategy Conclusion */}
              <div className="bg-emerald-500/10 border border-emerald-500/25 rounded-2xl p-4 text-xs space-y-2 backdrop-blur-md">
                <div className="font-bold text-emerald-300 flex items-center space-x-1.5">
                  <Sparkles className="w-4 h-4" />
                  <span>MVP 跨端落地方案与架构结论：</span>
                </div>
                <p className="text-slate-200 leading-relaxed">
                  1. <strong>PC/手机浏览器 H5 为全功能主力端</strong>：支持高画质屏幕共享、系统原声内录、双向混音、画中画小窗与实时字幕。
                </p>
                <p className="text-slate-200 leading-relaxed">
                  2. <strong>微信小程序定位轻量陪伴端</strong>：支持 1v1 纯语音/视频连麦、文字聊天、Gemini 情感分析与破冰话题卡。
                </p>
                <p className="text-slate-200 leading-relaxed">
                  3. <strong>跨端协同</strong>：房主在 PC 端发起屏幕共享后，小程序端一键生成“网页端观看邀请码/链接”，引导观众或房主随时无缝跳转至浏览器享受高清同屏看剧。
                </p>
              </div>
            </div>
          )}

          {activeTab === "code" && (
            <div className="space-y-3 font-mono text-xs">
              <div className="bg-slate-950/50 p-4 rounded-2xl border border-white/10 backdrop-blur-md">
                <div className="text-emerald-400 mb-2 font-bold font-sans">
                  小程序端 WXML 视频组件模板：
                </div>
                <pre className="text-slate-200 overflow-x-auto text-[11px] leading-relaxed">
{`<!-- 微信小程序端 WXML: live-pusher 房主推流与 live-player 观众拉流 -->
<view class="container">
  <!-- 对方大画面 -->
  <live-player 
    id="player" 
    src="{{playUrl}}" 
    mode="RTC" 
    autoplay 
    bindstatechange="onPlayerStateChange" 
    class="fullscreen-player"
  />

  <!-- 本地摄像头画中画 (使用 cover-view) -->
  <cover-view class="pip-camera-box">
    <live-pusher 
      id="pusher" 
      url="{{pushUrl}}" 
      mode="RTC" 
      autopush 
      enable-camera="true" 
      muted="{{isMuted}}"
    />
  </cover-view>
</view>`}
                </pre>
              </div>

              <div className="bg-slate-950/50 p-4 rounded-2xl border border-white/10 backdrop-blur-md">
                <div className="text-emerald-400 mb-2 font-bold font-sans">
                  小程序跳转浏览器 H5 引导代码：
                </div>
                <pre className="text-slate-200 overflow-x-auto text-[11px] leading-relaxed">
{`// 小程序端 JS: 检测到屏幕共享需求时一键复制链接或 web-view 承载
function handleJumpToH5(roomId) {
  const h5Url = \`https://ais-dev-ltokn5rmjcfj2bcfnbvz5c-42294741209.us-east1.run.app?room=\${roomId}\`;
  wx.setClipboardData({
    data: h5Url,
    success: () => {
      wx.showModal({
        title: '屏幕共享与电影原声已就绪',
        content: '由于小程序安全沙盒限制，请在手机或电脑浏览器中粘贴打开此链接，即可享受 4K 屏幕共享与游戏内录！',
        confirmText: '去浏览器打开',
        showCancel: false
      });
    }
  });
}`}
                </pre>
              </div>
            </div>
          )}

          {activeTab === "qrcode" && (
            <div className="py-8 flex flex-col items-center justify-center text-center space-y-4">
              <div className="p-4 bg-white/95 backdrop-blur-md rounded-3xl shadow-[0_10px_35px_rgba(0,0,0,0.5)] flex items-center justify-center border border-white/40">
                <QrCode className="w-36 h-36 text-slate-950" />
              </div>
              <div>
                <h4 className="font-bold text-sm text-white">
                  扫码即可在手机浏览器打开当前陪伴空间
                </h4>
                <p className="text-xs text-slate-300 mt-1 max-w-sm">
                  支持 Chrome、Safari、Edge、微信内置浏览器无插件秒开
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

import React, { useState, useEffect } from "react";
import {
  Sparkles,
  Heart,
  Camera,
  Activity,
  Smile,
  X,
  RefreshCw,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { EmotionAnalysisResult } from "../types";

interface EmotionAnalysisModalProps {
  isOpen: boolean;
  onClose: () => void;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  onShareResultToChat: (analysis: EmotionAnalysisResult) => void;
}

export const EmotionAnalysisModal: React.FC<EmotionAnalysisModalProps> = ({
  isOpen,
  onClose,
  localStream,
  remoteStream,
  onShareResultToChat,
}) => {
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<EmotionAnalysisResult | null>(null);
  const [autoAnalysisInterval, setAutoAnalysisInterval] = useState<boolean>(false);
  const [targetUser, setTargetUser] = useState<"local" | "remote">("local");

  // Capture video frame to base64 safely
  const captureFrame = (stream: MediaStream | null): string | null => {
    try {
      // First try grabbing active video element in the DOM
      const targetVideoSelector =
        targetUser === "local"
          ? "#pip-local-video, video"
          : "#pip-remote-video, #video-room-container video";
      const existingVideo = document.querySelector(targetVideoSelector) as HTMLVideoElement;

      if (existingVideo && existingVideo.videoWidth > 0 && existingVideo.videoHeight > 0) {
        const canvas = document.createElement("canvas");
        canvas.width = Math.min(640, existingVideo.videoWidth);
        canvas.height = Math.min(480, existingVideo.videoHeight);
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(existingVideo, 0, 0, canvas.width, canvas.height);
          return canvas.toDataURL("image/jpeg", 0.7);
        }
      }
    } catch (e) {
      console.warn("Could not capture frame from video element:", e);
    }
    return null;
  };

  const runEmotionAnalysis = async () => {
    setLoading(true);
    try {
      const activeStream = targetUser === "local" ? localStream : remoteStream || localStream;
      const frameBase64 = captureFrame(activeStream);

      const res = await fetch("/api/gemini/emotion-analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: frameBase64,
          transcriptSnippet: "两人正在开心地看剧并轻声笑语",
        }),
      });

      const data = await res.json();
      if (data.success && data.analysis) {
        setAnalysis(data.analysis);
      }
    } catch (err) {
      console.error("Failed to run emotion analysis:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && !analysis) {
      runEmotionAnalysis();
    }
  }, [isOpen]);

  useEffect(() => {
    let timer: any = null;
    if (autoAnalysisInterval && isOpen) {
      timer = setInterval(() => {
        runEmotionAnalysis();
      }, 30000); // Every 30 seconds
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [autoAnalysisInterval, isOpen, targetUser]);

  if (!isOpen) return null;

  return (
    <div
      id="emotion-analysis-modal"
      className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fade-in"
    >
      <div className="bg-slate-900/60 backdrop-blur-2xl border border-white/20 rounded-3xl max-w-lg w-full p-6 shadow-[0_20px_50px_rgba(0,0,0,0.5)] relative text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between mb-5 border-b border-white/10 pb-4">
          <div className="flex items-center space-x-2.5">
            <div className="p-2.5 bg-rose-500/20 text-rose-300 rounded-2xl border border-rose-500/30 backdrop-blur-md">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white flex items-center space-x-2">
                <span>Gemini 3.7 AI 情感感知雷达</span>
                <span className="text-[10px] bg-rose-500/20 text-rose-200 px-2 py-0.5 rounded-full border border-rose-500/30 font-mono">
                  Vision + NLP
                </span>
              </h3>
              <p className="text-xs text-slate-300">
                实时微表情与陪伴氛围分析 · 贴心温情建议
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

        {/* Source Toggle */}
        <div className="flex items-center justify-between bg-slate-950/40 p-1.5 rounded-2xl border border-white/10 mb-5 backdrop-blur-md">
          <div className="flex items-center space-x-1">
            <button
              onClick={() => setTargetUser("local")}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                targetUser === "local"
                  ? "bg-rose-500/30 text-rose-100 border border-rose-500/40 shadow-sm"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              分析自己
            </button>
            <button
              onClick={() => setTargetUser("remote")}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                targetUser === "remote"
                  ? "bg-rose-500/30 text-rose-100 border border-rose-500/40 shadow-sm"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              分析伴侣视讯
            </button>
          </div>

          <label className="flex items-center space-x-2 text-xs text-slate-300 cursor-pointer pr-3">
            <input
              type="checkbox"
              checked={autoAnalysisInterval}
              onChange={(e) => setAutoAnalysisInterval(e.target.checked)}
              className="rounded bg-white/10 border-white/20 text-rose-500 focus:ring-rose-500"
            />
            <span>30秒自动感知</span>
          </label>
        </div>

        {/* Analysis Card Display */}
        {loading ? (
          <div className="py-12 flex flex-col items-center justify-center text-center space-y-3">
            <RefreshCw className="w-8 h-8 text-rose-400 animate-spin" />
            <p className="text-sm font-semibold text-white">
              Gemini 正在细心感知画面中的微表情与心境...
            </p>
            <p className="text-xs text-slate-400">
              结合眼神交互与氛围，提炼温暖贴心的小建议
            </p>
          </div>
        ) : analysis ? (
          <div className="space-y-4">
            {/* Primary Emotion Banner */}
            <div className="bg-gradient-to-r from-rose-500/15 via-pink-500/15 to-purple-500/15 border border-rose-500/30 rounded-2xl p-4 flex items-center justify-between shadow-inner backdrop-blur-md">
              <div className="flex items-center space-x-3.5">
                <span className="text-4xl">{analysis.emoji}</span>
                <div>
                  <div className="text-xs text-rose-300 font-semibold uppercase tracking-wider">
                    感知情绪
                  </div>
                  <div className="text-lg font-bold text-white">
                    {analysis.primaryMood}
                  </div>
                </div>
              </div>

              {/* Happiness Score Meter */}
              <div className="text-right">
                <div className="text-xs text-slate-300 font-mono">甜蜜度评分</div>
                <div className="text-2xl font-black bg-gradient-to-r from-rose-400 via-pink-300 to-white bg-clip-text text-transparent">
                  {analysis.happinessScore}
                  <span className="text-sm font-normal text-slate-400">/100</span>
                </div>
              </div>
            </div>

            {/* Atmosphere & Expression Details */}
            <div className="bg-slate-950/40 p-4 rounded-2xl border border-white/10 space-y-2 text-xs backdrop-blur-md">
              <div>
                <span className="font-bold text-rose-300">💖 专属氛围：</span>
                <span className="text-slate-200 ml-1">
                  {analysis.romanticAtmosphere}
                </span>
              </div>
              {analysis.expressionDetails && (
                <div>
                  <span className="font-bold text-pink-300">👀 眼神细节：</span>
                  <span className="text-slate-200 ml-1">
                    {analysis.expressionDetails}
                  </span>
                </div>
              )}
            </div>

            {/* Couple Tips Box */}
            <div className="bg-rose-500/10 border border-rose-500/25 p-4 rounded-2xl backdrop-blur-md">
              <div className="flex items-center space-x-1.5 text-xs font-bold text-rose-300 mb-1.5">
                <Heart className="w-3.5 h-3.5 fill-rose-400 text-rose-400" />
                <span>AI 情感陪伴秘籍</span>
              </div>
              <p className="text-xs text-slate-200 leading-relaxed">
                {analysis.coupleTips}
              </p>
            </div>
          </div>
        ) : (
          <div className="text-center py-8 text-slate-400 text-xs">
            暂无分析数据，点击下方按钮开始
          </div>
        )}

        {/* Bottom Actions */}
        <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center space-x-1.5 text-[11px] text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>截帧仅用于即时分析，不存云端</span>
          </div>

          <div className="flex items-center space-x-2">
            {analysis && (
              <button
                onClick={() => {
                  onShareResultToChat(analysis);
                  onClose();
                }}
                className="px-3.5 py-2 rounded-2xl bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 text-rose-200 text-xs font-semibold transition-all backdrop-blur-md"
              >
                发送到聊天室 💌
              </button>
            )}
            <button
              onClick={runEmotionAnalysis}
              disabled={loading}
              className="px-4 py-2 rounded-2xl bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white text-xs font-bold transition-all flex items-center space-x-1.5 disabled:opacity-50 shadow-md border border-white/20"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>重新感知</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

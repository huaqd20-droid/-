import React, { useState, useEffect } from "react";
import {
  Heart,
  Sparkles,
  Award,
  Calendar,
  Clock,
  Download,
  Share2,
  X,
  RefreshCw,
  Gift,
} from "lucide-react";
import { SessionMemorySummary } from "../types";

interface SessionSummaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  durationMinutes: number;
}

export const SessionSummaryModal: React.FC<SessionSummaryModalProps> = ({
  isOpen,
  onClose,
  durationMinutes,
}) => {
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState<SessionMemorySummary | null>(null);

  const fetchSummary = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/gemini/smart-summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          durationMinutes: Math.max(1, durationMinutes),
          moodSummary: "温馨甜蜜、心跳同频",
          activities: ["1v1 屏幕共享看剧", "双轨混音连麦", "Gemini 情感陪伴"],
        }),
      });
      const data = await res.json();
      if (data.success && data.summary) {
        setSummary(data.summary);
      }
    } catch (err) {
      console.error("Fetch summary error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && !summary) {
      fetchSummary();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      id="session-summary-modal"
      className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fade-in"
    >
      <div className="bg-slate-900/60 backdrop-blur-2xl border border-white/20 rounded-3xl max-w-lg w-full p-6 shadow-[0_20px_50px_rgba(0,0,0,0.5)] relative text-slate-100 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between mb-4 border-b border-white/10 pb-3.5">
          <div className="flex items-center space-x-2.5">
            <div className="p-2.5 bg-amber-500/20 text-amber-300 rounded-2xl border border-amber-500/30 backdrop-blur-md">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white">
                甜蜜陪伴记忆手账 · 专属结语
              </h3>
              <p className="text-xs text-slate-300">
                Gemini 为你们生成的今晚专属时光纪念卡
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

        {/* Content Card */}
        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center text-center space-y-3">
            <RefreshCw className="w-8 h-8 text-amber-400 animate-spin" />
            <p className="text-xs text-slate-300">
              Gemini 正在细细编织你们今晚的专属陪伴手账...
            </p>
          </div>
        ) : summary ? (
          <div className="space-y-4 flex-1 overflow-y-auto pr-1">
            {/* Keepsake Card Banner */}
            <div className="bg-gradient-to-br from-rose-500/15 via-amber-500/15 to-purple-500/15 border border-amber-500/30 rounded-3xl p-5 shadow-inner relative overflow-hidden backdrop-blur-md">
              <div className="flex items-center justify-between text-xs text-amber-200 font-mono mb-2.5">
                <span className="flex items-center space-x-1 font-semibold">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>
                    {new Date().toLocaleDateString("zh-CN", {
                      month: "long",
                      day: "numeric",
                    })}
                  </span>
                </span>
                <span className="flex items-center space-x-1 bg-amber-500/20 px-2.5 py-0.5 rounded-full border border-amber-500/30 font-semibold">
                  <Clock className="w-3.5 h-3.5" />
                  <span>同频共度 {Math.max(1, durationMinutes)} 分钟</span>
                </span>
              </div>

              <h4 className="text-base font-bold text-white mb-3 flex items-center space-x-1.5">
                <Heart className="w-4 h-4 fill-rose-400 text-rose-400" />
                <span>{summary.title}</span>
              </h4>

              <p className="text-xs text-slate-100 leading-relaxed indent-4 mb-4">
                {summary.diaryText}
              </p>

              {/* Sweet Keywords Tags */}
              <div className="flex flex-wrap gap-1.5 mb-4">
                {summary.sweetKeywords?.map((kw, i) => (
                  <span
                    key={i}
                    className="text-[10px] bg-rose-500/20 text-rose-200 border border-rose-500/30 px-2.5 py-0.5 rounded-full font-semibold"
                  >
                    #{kw}
                  </span>
                ))}
              </div>

              {/* Milestone Achievement */}
              <div className="bg-slate-950/40 border border-amber-500/30 p-3 rounded-2xl flex items-center space-x-3 backdrop-blur-sm">
                <Award className="w-6 h-6 text-amber-400 flex-shrink-0" />
                <div>
                  <div className="text-[10px] text-amber-300 font-semibold">
                    本次解锁情侣成就
                  </div>
                  <div className="text-xs font-bold text-white">
                    {summary.milestoneAward}
                  </div>
                </div>
              </div>
            </div>

            {/* Next Date Suggestion */}
            {summary.nextDateSuggestion && (
              <div className="bg-slate-950/40 border border-white/10 p-4 rounded-2xl text-xs backdrop-blur-md">
                <span className="font-bold text-pink-300">
                  💌 下一次连麦小构想：
                </span>
                <span className="text-slate-200 ml-1">
                  {summary.nextDateSuggestion}
                </span>
              </div>
            )}
          </div>
        ) : null}

        {/* Actions */}
        <div className="mt-4 pt-3.5 border-t border-white/10 flex items-center justify-between">
          <button
            onClick={fetchSummary}
            className="text-xs text-slate-300 hover:text-white flex items-center space-x-1.5 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>重新提炼</span>
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-600 hover:to-rose-600 text-white font-bold text-xs rounded-2xl shadow-lg transition-all border border-white/20"
          >
            珍藏这份记忆 💖
          </button>
        </div>
      </div>
    </div>
  );
};

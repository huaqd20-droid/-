import React, { useState } from "react";
import {
  Film,
  Tv,
  Gamepad2,
  Smile,
  Sparkles,
  Search,
  ExternalLink,
  Heart,
  X,
  Coffee,
  Check,
} from "lucide-react";
import { ContentRecommendation } from "../types";

interface ContentRecommendationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectToChat: (item: ContentRecommendation) => void;
}

export const ContentRecommendationModal: React.FC<ContentRecommendationModalProps> = ({
  isOpen,
  onClose,
  onSelectToChat,
}) => {
  const [category, setCategory] = useState<string>("电影");
  const [mood, setMood] = useState<string>("轻松甜蜜");
  const [preference, setPreference] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [recommendations, setRecommendations] = useState<ContentRecommendation[]>([]);

  const fetchRecommendations = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/gemini/recommendations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, mood, preference }),
      });
      const data = await res.json();
      if (data.success && data.data) {
        setRecommendations(data.data);
      }
    } catch (err) {
      console.error("Fetch recommendations error:", err);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const categories = [
    { label: "浪漫电影", icon: Film, value: "电影" },
    { label: "热门追剧", icon: Tv, value: "追剧" },
    { label: "治愈动漫", icon: Smile, value: "治愈动漫" },
    { label: "双人游戏", icon: Gamepad2, value: "双人联机游戏" },
  ];

  const moods = ["轻松甜蜜", "爆笑解压", "悬疑反转", "温情治愈", "热血冒险"];

  return (
    <div
      id="content-recommendation-modal"
      className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fade-in"
    >
      <div className="bg-slate-900/60 backdrop-blur-2xl border border-white/20 rounded-3xl max-w-2xl w-full p-6 shadow-[0_20px_50px_rgba(0,0,0,0.5)] relative text-slate-100 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between mb-4 border-b border-white/10 pb-3.5">
          <div className="flex items-center space-x-2.5">
            <div className="p-2.5 bg-pink-500/20 text-pink-300 rounded-2xl border border-pink-500/30 backdrop-blur-md">
              <Film className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white flex items-center space-x-2">
                <span>Gemini 智能选片与游戏指南</span>
                <span className="text-[10px] bg-pink-500/25 text-pink-200 px-2 py-0.5 rounded-full border border-pink-500/30 font-semibold">
                  情侣专属
                </span>
              </h3>
              <p className="text-xs text-slate-300">
                拯救选择困难症 · AI 精准定制今晚的同屏片单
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

        {/* Filter Controls */}
        <div className="space-y-3.5 mb-4 bg-slate-950/40 p-4 rounded-2xl border border-white/10 backdrop-blur-md">
          {/* Category Tabs */}
          <div className="flex items-center space-x-2 overflow-x-auto pb-1">
            {categories.map((c) => {
              const Icon = c.icon;
              return (
                <button
                  key={c.value}
                  onClick={() => setCategory(c.value)}
                  className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                    category === c.value
                      ? "bg-gradient-to-r from-rose-500 to-pink-500 text-white shadow-md border border-white/20"
                      : "bg-white/[0.05] border border-white/10 text-slate-300 hover:text-white hover:bg-white/10"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{c.label}</span>
                </button>
              );
            })}
          </div>

          {/* Mood Chips */}
          <div className="flex items-center space-x-1.5 overflow-x-auto pb-1">
            <span className="text-[11px] text-slate-300 font-semibold">心境：</span>
            {moods.map((m) => (
              <button
                key={m}
                onClick={() => setMood(m)}
                className={`text-xs px-3 py-1 rounded-full border transition-all ${
                  mood === m
                    ? "bg-rose-500/25 border-rose-500/50 text-rose-200 font-bold shadow-sm"
                    : "bg-white/[0.04] border-white/10 text-slate-300 hover:border-white/20 hover:text-white"
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          {/* Custom Search Prompt */}
          <div className="flex items-center space-x-2">
            <div className="relative flex-1">
              <input
                type="text"
                value={preference}
                onChange={(e) => setPreference(e.target.value)}
                placeholder="想要什么类型？如: '周星驰经典喜剧' 或 'Switch 治愈联机游戏'..."
                className="w-full bg-white/[0.05] border border-white/15 rounded-2xl pl-8 pr-3 py-2 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-pink-400 focus:ring-1 focus:ring-pink-400 backdrop-blur-md"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            </div>
            <button
              onClick={fetchRecommendations}
              disabled={loading}
              className="px-4 py-2 bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white font-bold text-xs rounded-2xl shadow-md transition-all flex items-center space-x-1.5 disabled:opacity-50 border border-white/20"
            >
              <Sparkles className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>{loading ? "生成中..." : "一键推荐"}</span>
            </button>
          </div>
        </div>

        {/* Results List */}
        <div className="flex-1 overflow-y-auto space-y-3 pr-1">
          {recommendations.length === 0 && !loading && (
            <div className="text-center py-10 text-slate-400 text-xs">
              选择偏好并点击【一键推荐】，Gemini 立即为您生成情侣定制片单 ✨
            </div>
          )}

          {recommendations.map((item, idx) => (
            <div
              key={idx}
              className="bg-white/[0.04] border border-white/10 hover:border-rose-400/40 rounded-2xl p-4 transition-all group relative backdrop-blur-md shadow-sm"
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="font-bold text-sm text-white group-hover:text-pink-300 transition-colors">
                      {item.title}
                    </span>
                    <span className="text-[10px] bg-rose-500/25 text-rose-200 px-2 py-0.5 rounded-full border border-rose-500/30 font-semibold">
                      {item.tag}
                    </span>
                    {item.rating && (
                      <span className="text-[11px] font-mono font-bold text-amber-400">
                        ⭐ {item.rating}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-200 mt-1.5 leading-relaxed">{item.synopsis}</p>
                </div>

                <div className="text-right flex-shrink-0 ml-3">
                  <div className="text-[10px] text-slate-400 font-mono">情侣契合度</div>
                  <div className="text-lg font-black text-rose-400">
                    {item.matchPercentage}%
                  </div>
                </div>
              </div>

              {/* Couple Reason */}
              <div className="mt-3 bg-rose-500/10 border border-rose-500/25 rounded-xl p-2.5 text-[11px] text-rose-200 flex items-start space-x-1.5 backdrop-blur-md">
                <Heart className="w-3.5 h-3.5 fill-rose-400 text-rose-400 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-rose-300">必看理由：</span>
                  <span className="text-slate-200">{item.coupleReason}</span>
                </div>
              </div>

              {/* Snack recommendation & actions */}
              <div className="mt-3 flex items-center justify-between pt-2.5 border-t border-white/10 text-xs">
                {item.recommendedDrinkOrSnack ? (
                  <div className="flex items-center space-x-1 text-slate-300 text-[11px]">
                    <Coffee className="w-3.5 h-3.5 text-amber-400" />
                    <span>搭配建议: {item.recommendedDrinkOrSnack}</span>
                  </div>
                ) : (
                  <div />
                )}

                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => {
                      onSelectToChat(item);
                      onClose();
                    }}
                    className="px-3 py-1.5 bg-white/[0.08] hover:bg-white/[0.15] text-pink-200 border border-white/10 rounded-xl text-xs font-semibold transition-all backdrop-blur-md"
                  >
                    推送到房间 💌
                  </button>

                  <a
                    href={`https://www.bilibili.com/search?keyword=${encodeURIComponent(
                      item.title
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-500/30 rounded-xl text-xs font-semibold flex items-center space-x-1 transition-all backdrop-blur-md"
                  >
                    <span>搜索播放源</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

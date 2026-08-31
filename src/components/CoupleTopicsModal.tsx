import React, { useState } from "react";
import {
  Sparkles,
  Heart,
  HelpCircle,
  Flame,
  Moon,
  Send,
  X,
  RefreshCw,
  Gift,
} from "lucide-react";
import { CoupleTopic } from "../types";

interface CoupleTopicsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onBroadcastTopic: (topic: CoupleTopic) => void;
}

export const CoupleTopicsModal: React.FC<CoupleTopicsModalProps> = ({
  isOpen,
  onClose,
  onBroadcastTopic,
}) => {
  const [topicType, setTopicType] = useState<string>("默契大挑战");
  const [loading, setLoading] = useState<boolean>(false);
  const [topics, setTopics] = useState<CoupleTopic[]>([]);

  const fetchTopics = async (type: string) => {
    setTopicType(type);
    setLoading(true);
    try {
      const res = await fetch("/api/gemini/couple-topics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, currentAtmosphere: "情侣连麦看剧间隙" }),
      });
      const data = await res.json();
      if (data.success && data.topics) {
        setTopics(data.topics);
      }
    } catch (err) {
      console.error("Fetch topics error:", err);
    } finally {
      setLoading(false);
    }
  };

  const topicCategories = [
    { label: "默契大挑战", icon: HelpCircle, value: "默契大挑战" },
    { label: "心动真心话", icon: Heart, value: "心动真心话" },
    { label: "奇思脑洞", icon: Sparkles, value: "奇思妙想脑洞" },
    { label: "深夜碎碎念", icon: Moon, value: "深夜走心碎碎念" },
  ];

  if (!isOpen) return null;

  return (
    <div
      id="couple-topics-modal"
      className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fade-in"
    >
      <div className="bg-slate-900/60 backdrop-blur-2xl border border-white/20 rounded-3xl max-w-lg w-full p-6 shadow-[0_20px_50px_rgba(0,0,0,0.5)] relative text-slate-100 flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between mb-4 border-b border-white/10 pb-3.5">
          <div className="flex items-center space-x-2.5">
            <div className="p-2.5 bg-purple-500/20 text-purple-300 rounded-2xl border border-purple-500/30 backdrop-blur-md">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white flex items-center space-x-2">
                <span>Gemini 情侣默契与互动话题卡</span>
                <span className="text-[10px] bg-purple-500/25 text-purple-200 px-2 py-0.5 rounded-full border border-purple-500/30 font-semibold">
                  即时同步
                </span>
              </h3>
              <p className="text-xs text-slate-300">
                告别尬聊与无话可说 · 甜蜜升温催化剂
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

        {/* Topic Category Chips */}
        <div className="grid grid-cols-4 gap-2 mb-4">
          {topicCategories.map((c) => {
            const Icon = c.icon;
            return (
              <button
                key={c.value}
                onClick={() => fetchTopics(c.value)}
                className={`p-3 rounded-2xl border text-center flex flex-col items-center justify-center transition-all backdrop-blur-md ${
                  topicType === c.value
                    ? "bg-purple-500/25 border-purple-400/60 text-white font-bold shadow-[0_0_20px_rgba(168,85,247,0.3)]"
                    : "bg-white/[0.04] border-white/10 text-slate-300 hover:border-white/20 hover:text-white hover:bg-white/[0.08]"
                }`}
              >
                <Icon className="w-4 h-4 mb-1.5 text-purple-300" />
                <span className="text-xs font-semibold">{c.label}</span>
              </button>
            );
          })}
        </div>

        {/* Topic Cards View */}
        <div className="flex-1 overflow-y-auto space-y-3 pr-1">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center text-center space-y-2">
              <RefreshCw className="w-7 h-7 text-purple-400 animate-spin" />
              <p className="text-xs text-slate-300">
                Gemini 正在为你们定制心动破冰题目...
              </p>
            </div>
          ) : topics.length === 0 ? (
            <div className="text-center py-10 text-slate-400 text-xs">
              点击上方卡片分类，立即生成专属于你们的甜蜜话题卡 💖
            </div>
          ) : (
            topics.map((t, idx) => (
              <div
                key={idx}
                className="bg-white/[0.04] border border-white/10 hover:border-purple-400/40 rounded-2xl p-4 transition-all backdrop-blur-md shadow-sm"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] bg-purple-500/25 text-purple-200 px-2.5 py-0.5 rounded-full font-semibold border border-purple-500/30">
                    {t.type}
                  </span>
                  {t.loveBonus && (
                    <span className="text-[11px] text-rose-300 font-semibold flex items-center space-x-1">
                      <Heart className="w-3 h-3 fill-rose-400 text-rose-400" />
                      <span>{t.loveBonus}</span>
                    </span>
                  )}
                </div>

                <p className="text-sm font-bold text-white mb-2 leading-relaxed">
                  {t.question}
                </p>

                {t.optionA && t.optionB && (
                  <div className="grid grid-cols-2 gap-2 my-2.5">
                    <div className="p-2.5 bg-white/[0.04] border border-white/10 rounded-xl text-xs text-slate-200 text-center font-medium backdrop-blur-sm">
                      🅰️ {t.optionA}
                    </div>
                    <div className="p-2.5 bg-white/[0.04] border border-white/10 rounded-xl text-xs text-slate-200 text-center font-medium backdrop-blur-sm">
                      🅱️ {t.optionB}
                    </div>
                  </div>
                )}

                <p className="text-[11px] text-slate-300 italic mb-3">
                  💡 {t.hint}
                </p>

                <div className="flex items-center justify-end">
                  <button
                    onClick={() => {
                      onBroadcastTopic(t);
                      onClose();
                    }}
                    className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white text-xs font-bold flex items-center space-x-1.5 shadow-md transition-all border border-white/20"
                  >
                    <Send className="w-3 h-3" />
                    <span>同步到双人房间 💌</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

import React, { useState, useRef, useEffect } from "react";
import {
  Send,
  Heart,
  Smile,
  Clock,
  Sparkles,
  MessageCircle,
  Subtitles,
  Volume2,
  ThumbsUp,
  Flame,
  ChevronRight,
  ChevronLeft,
} from "lucide-react";
import confetti from "canvas-confetti";
import { ChatMessage, SubtitleItem, CoupleTopic } from "../types";

interface ChatAndSubtitlesProps {
  messages: ChatMessage[];
  currentSubtitle: SubtitleItem | null;
  activeTopic: CoupleTopic | null;
  onSendMessage: (text: string) => void;
  onSendCoupleAction: (action: string, payload?: any) => void;
  onTopicVote?: (option: "A" | "B") => void;
  topicVotes?: { A: number; B: number; myVote?: "A" | "B" };
}

const QUICK_EMOTES = ["❤️", "🥰", "😭", "🍿", "🎉", "🔥", "抱抱 🤗", "亲亲 💋"];
const QUICK_PHRASES = [
  "3, 2, 1 同时按播放！🎬",
  "等我1分钟，去拿杯奶茶 🧋",
  "这也太甜了吧！🥰",
  "刚才这一幕好感人 🥺",
  "这局我掩护你！🎮",
];

export const ChatAndSubtitles: React.FC<ChatAndSubtitlesProps> = ({
  messages,
  currentSubtitle,
  activeTopic,
  onSendMessage,
  onSendCoupleAction,
  onTopicVote,
  topicVotes = { A: 0, B: 0 } as { A: number; B: number; myVote?: "A" | "B" },
}) => {
  const [inputText, setInputText] = useState("");
  const [isChatOpen, setIsChatOpen] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const prevMessagesLengthRef = useRef(messages.length);

  useEffect(() => {
    if (!isChatOpen) {
      if (messages.length > prevMessagesLengthRef.current) {
        setUnreadCount((prev) => prev + (messages.length - prevMessagesLengthRef.current));
      }
    } else {
      setUnreadCount(0);
    }
    prevMessagesLengthRef.current = messages.length;
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isChatOpen]);

  const handleSend = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const text = inputText.trim();
    if (!text) return;
    onSendMessage(text);
    setInputText("");
  };

  const triggerLoveRain = () => {
    confetti({
      particleCount: 50,
      spread: 70,
      origin: { y: 0.8 },
      colors: ["#f43f5e", "#ec4899", "#d946ef", "#fda4af"],
      shapes: ["circle"],
    });
    onSendCoupleAction("love-burst");
  };

  const triggerCountdown = () => {
    onSendCoupleAction("countdown-321");
    onSendMessage("🎬 发起了【3-2-1 同步播放倒计时】！");
  };

  return (
    <>
      {/* Floating Subtitles Display (Over Video) */}
      {currentSubtitle && currentSubtitle.text && (
        <div
          id="floating-subtitles"
          className="absolute bottom-24 left-1/2 transform -translate-x-1/2 max-w-xl w-full px-4 text-center z-30 pointer-events-none transition-all duration-200"
        >
          <div className="inline-block bg-slate-950/75 backdrop-blur-2xl border border-white/20 text-slate-100 text-sm md:text-base font-medium px-5 py-2.5 rounded-full shadow-[0_10px_35px_rgba(0,0,0,0.5)]">
            <span className="text-rose-400 font-bold mr-2 text-xs">
              {currentSubtitle.sender}:
            </span>
            <span className="text-white drop-shadow-sm">{currentSubtitle.text}</span>
          </div>
        </div>
      )}

      {/* Synced Interactive Topic Card Overlay (if active) */}
      {activeTopic && (
        <div
          id="active-topic-banner"
          className="absolute top-20 left-1/2 transform -translate-x-1/2 max-w-md w-full px-4 z-30 animate-fade-in"
        >
          <div className="bg-slate-900/60 backdrop-blur-2xl border border-white/20 rounded-3xl p-5 shadow-[0_20px_50px_rgba(0,0,0,0.5)] text-slate-100">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] bg-purple-500/25 text-purple-200 font-semibold px-2.5 py-0.5 rounded-full border border-purple-500/30">
                ✨ {activeTopic.type}
              </span>
              <span className="text-xs text-rose-300 font-semibold">
                {activeTopic.loveBonus || "默契加成"}
              </span>
            </div>

            <h4 className="text-sm font-bold text-white mb-2">
              {activeTopic.question}
            </h4>

            {activeTopic.optionA && activeTopic.optionB && (
              <div className="grid grid-cols-2 gap-2 mt-2">
                <button
                  onClick={() => onTopicVote && onTopicVote("A")}
                  className={`p-2.5 rounded-2xl text-xs font-semibold border transition-all text-center backdrop-blur-md ${
                    topicVotes.myVote === "A"
                      ? "bg-rose-500 text-white border-white/30 shadow-[0_0_20px_rgba(244,63,94,0.4)]"
                      : "bg-white/[0.06] text-slate-200 border-white/10 hover:border-white/25 hover:bg-white/[0.12]"
                  }`}
                >
                  🅰️ {activeTopic.optionA}
                  {topicVotes.A > 0 && (
                    <span className="block text-[10px] opacity-80 mt-0.5">
                      {topicVotes.A} 票
                    </span>
                  )}
                </button>

                <button
                  onClick={() => onTopicVote && onTopicVote("B")}
                  className={`p-2.5 rounded-2xl text-xs font-semibold border transition-all text-center backdrop-blur-md ${
                    topicVotes.myVote === "B"
                      ? "bg-pink-500 text-white border-white/30 shadow-[0_0_20px_rgba(236,72,153,0.4)]"
                      : "bg-white/[0.06] text-slate-200 border-white/10 hover:border-white/25 hover:bg-white/[0.12]"
                  }`}
                >
                  🅱️ {activeTopic.optionB}
                  {topicVotes.B > 0 && (
                    <span className="block text-[10px] opacity-80 mt-0.5">
                      {topicVotes.B} 票
                    </span>
                  )}
                </button>
              </div>
            )}

            <p className="text-[10px] text-slate-300 italic mt-2.5 text-center">
              💡 {activeTopic.hint}
            </p>
          </div>
        </div>
      )}

      {/* Floating Toggle Button on Right Edge when Chat is Collapsed/Hidden */}
      {!isChatOpen && (
        <button
          id="expand-chat-btn"
          onClick={() => setIsChatOpen(true)}
          className="fixed right-0 top-1/2 -translate-y-1/2 z-40 bg-slate-900/90 hover:bg-slate-800 text-rose-300 border border-rose-500/30 border-r-0 rounded-l-2xl py-3.5 px-2 shadow-[0_10px_35px_rgba(0,0,0,0.6)] backdrop-blur-xl flex flex-col items-center space-y-1.5 transition-all group hover:pl-3 animate-fade-in"
          title="展开实时伴聊与弹幕"
        >
          <div className="relative">
            <MessageCircle className="w-4 h-4 text-rose-400 group-hover:scale-110 transition-transform" />
            {unreadCount > 0 && (
              <span className="absolute -top-2.5 -right-2.5 bg-rose-500 text-white text-[9px] font-bold rounded-full w-4 h-4 flex items-center justify-center shadow-[0_0_8px_#f43f5e] animate-pulse">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </div>
          <ChevronLeft className="w-3.5 h-3.5 text-slate-400 group-hover:text-white transition-colors" />
          <span className="text-[10px] text-slate-200 font-medium [writing-mode:vertical-lr] tracking-widest pt-1">
            伴聊
          </span>
        </button>
      )}

      {/* Right-Side Real-Time Chat Drawer */}
      <aside
        id="side-chat-panel"
        className={`fixed md:relative right-0 top-14 landscape:top-11 md:top-16 bottom-0 w-80 max-w-[85vw] landscape:w-72 landscape:max-w-[45vw] bg-slate-950/85 md:bg-slate-950/40 backdrop-blur-2xl border-l border-white/10 flex flex-col z-30 transition-all duration-300 ease-in-out shadow-[-10px_0_30px_rgba(0,0,0,0.5)] ${
          isChatOpen
            ? "translate-x-0 md:w-80 opacity-100"
            : "translate-x-full md:w-0 md:translate-x-0 md:border-l-0 opacity-0 pointer-events-none overflow-hidden"
        }`}
      >
        {/* Chat Panel Header */}
        <div className="p-3.5 border-b border-white/10 flex items-center justify-between bg-slate-950/40">
          <div className="flex items-center space-x-2">
            <MessageCircle className="w-4 h-4 text-rose-400" />
            <span className="font-bold text-xs text-white">
              实时伴聊与弹幕
            </span>
          </div>

          <div className="flex items-center space-x-1.5">
            {/* Love Tap Button */}
            <button
              onClick={triggerLoveRain}
              title="发送心动爱心雨"
              className="p-1.5 bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 rounded-xl text-xs font-semibold flex items-center space-x-1 transition-all border border-rose-500/30 backdrop-blur-md"
            >
              <Heart className="w-3.5 h-3.5 fill-rose-400" />
              <span className="hidden sm:inline">心动</span>
            </button>

            {/* Sync 3-2-1 Countdown Button */}
            <button
              onClick={triggerCountdown}
              title="3-2-1 同步倒计时"
              className="p-1.5 bg-pink-500/20 hover:bg-pink-500/30 text-pink-300 rounded-xl text-xs font-semibold flex items-center space-x-1 transition-all border border-pink-500/30 backdrop-blur-md"
            >
              <Clock className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">3-2-1</span>
            </button>

            {/* Minimize / Collapse to Right Button */}
            <button
              id="collapse-chat-btn"
              onClick={() => setIsChatOpen(false)}
              title="向右缩小隐藏伴聊，畅享全屏画面"
              className="p-1.5 bg-white/[0.08] hover:bg-rose-500/20 text-slate-300 hover:text-rose-300 rounded-xl text-xs font-semibold flex items-center space-x-1 transition-all border border-white/15 hover:border-rose-500/30 backdrop-blur-md shadow-sm ml-1"
            >
              <ChevronRight className="w-4 h-4" />
              <span className="text-[11px]">收起</span>
            </button>
          </div>
        </div>

        {/* Messages Scroll Area */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 text-xs">
          {messages.length === 0 && (
            <div className="text-center py-12 text-slate-400">
              <Heart className="w-8 h-8 text-rose-400/40 mx-auto mb-2 animate-pulse" />
              <p>暂无消息，发送一句心动告白吧~</p>
            </div>
          )}

          {messages.map((msg, idx) => {
            const isSystem = msg.type === "system";
            return (
              <div
                key={msg.id ? `${msg.id}-${idx}` : `msg-${idx}`}
                className={`flex flex-col ${
                  isSystem
                    ? "items-center my-1.5"
                    : "items-start bg-white/[0.05] border border-white/10 rounded-2xl p-3 backdrop-blur-md shadow-sm"
                }`}
              >
                {isSystem ? (
                  <span className="text-[10px] text-rose-200 bg-rose-500/20 border border-rose-500/30 px-3 py-0.5 rounded-full backdrop-blur-md">
                    {msg.text}
                  </span>
                ) : (
                  <>
                    <div className="flex items-center justify-between w-full mb-1 text-[11px]">
                      <span className="font-semibold text-rose-300">
                        {msg.sender}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {msg.time}
                      </span>
                    </div>
                    <p className="text-slate-100 leading-relaxed break-words">
                      {msg.text}
                    </p>
                  </>
                )}
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* Quick Emotes & Phrases Bar */}
        <div className="px-3 pt-2.5 border-t border-white/10 bg-slate-950/20">
          <div className="flex items-center space-x-1.5 overflow-x-auto pb-2">
            {QUICK_EMOTES.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => onSendMessage(emoji)}
                className="px-2.5 py-1 bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 rounded-xl text-xs transition-colors flex-shrink-0 backdrop-blur-md"
              >
                {emoji}
              </button>
            ))}
          </div>

          <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 text-[10px]">
            {QUICK_PHRASES.map((phrase) => (
              <button
                key={phrase}
                type="button"
                onClick={() => onSendMessage(phrase)}
                className="px-2.5 py-1 bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-slate-300 hover:text-white rounded-xl transition-colors flex-shrink-0 truncate max-w-[140px] backdrop-blur-md"
              >
                {phrase}
              </button>
            ))}
          </div>
        </div>

        {/* Input Form */}
        <form onSubmit={handleSend} className="p-3 border-t border-white/10 flex items-center space-x-2 bg-slate-950/30">
          <input
            type="text"
            id="chat-input"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="发送弹幕或悄悄话..."
            className="flex-1 bg-white/[0.05] border border-white/15 rounded-2xl px-3.5 py-2 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-rose-400 focus:ring-1 focus:ring-rose-400 backdrop-blur-md"
          />
          <button
            type="submit"
            disabled={!inputText.trim()}
            className="p-2.5 bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white rounded-2xl disabled:opacity-40 transition-all shadow-md flex-shrink-0 border border-white/20"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </aside>
    </>
  );
};


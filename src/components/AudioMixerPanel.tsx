import React, { useState, useEffect } from "react";
import {
  Volume2,
  VolumeX,
  Mic,
  Monitor,
  Headphones,
  Sliders,
  Sparkles,
  X,
  CheckCircle,
} from "lucide-react";
import { AudioVolumes } from "../types";
import { AudioMixer } from "../utils/audioMixer";

interface AudioMixerPanelProps {
  isOpen: boolean;
  onClose: () => void;
  audioMixer: AudioMixer | null;
  volumes: AudioVolumes;
  onVolumeChange: (newVolumes: Partial<AudioVolumes>) => void;
  isHost: boolean;
}

export const AudioMixerPanel: React.FC<AudioMixerPanelProps> = ({
  isOpen,
  onClose,
  audioMixer,
  volumes,
  onVolumeChange,
  isHost,
}) => {
  const [micLevel, setMicLevel] = useState(0);
  const [screenLevel, setScreenLevel] = useState(0);
  const [remoteLevel, setRemoteLevel] = useState(0);

  // Poll audio levels for VU meters
  useEffect(() => {
    if (!isOpen || !audioMixer) return;
    const interval = setInterval(() => {
      setMicLevel(audioMixer.getLevel("mic"));
      setScreenLevel(audioMixer.getLevel("screen"));
      setRemoteLevel(audioMixer.getLevel("remote"));
    }, 80);

    return () => clearInterval(interval);
  }, [isOpen, audioMixer]);

  if (!isOpen) return null;

  const applyPreset = (preset: "movie" | "game" | "whisper") => {
    if (preset === "movie") {
      // Movie focus: screen audio 120%, mic 80%
      onVolumeChange({ screenVolume: 1.2, micVolume: 0.8, peerVolume: 1.0 });
      audioMixer?.setScreenVolume(1.2);
      audioMixer?.setMicVolume(0.8);
    } else if (preset === "game") {
      // Game balance: screen 100%, mic 100%
      onVolumeChange({ screenVolume: 1.0, micVolume: 1.0, peerVolume: 1.0 });
      audioMixer?.setScreenVolume(1.0);
      audioMixer?.setMicVolume(1.0);
    } else if (preset === "whisper") {
      // Night whisper: mic 140%, screen 50%
      onVolumeChange({ screenVolume: 0.5, micVolume: 1.4, peerVolume: 1.2 });
      audioMixer?.setScreenVolume(0.5);
      audioMixer?.setMicVolume(1.4);
    }
  };

  return (
    <div
      id="audio-mixer-modal"
      className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fade-in"
    >
      <div className="bg-slate-900/60 backdrop-blur-2xl border border-white/20 rounded-3xl max-w-md w-full p-6 shadow-[0_20px_50px_rgba(0,0,0,0.5)] relative text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between mb-5 border-b border-white/10 pb-4">
          <div className="flex items-center space-x-2.5">
            <div className="p-2.5 bg-rose-500/20 text-rose-300 rounded-2xl border border-rose-500/30 backdrop-blur-md">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white">
                双轨混音与音量大师
              </h3>
              <p className="text-xs text-slate-300">
                Web Audio API 独立音轨增益与实时电平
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

        {/* Quick Presets */}
        <div className="mb-6">
          <span className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider block mb-2">
            场景预设一键调谐
          </span>
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => applyPreset("movie")}
              className="px-2.5 py-2.5 rounded-2xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 hover:border-rose-400/40 text-xs text-rose-200 font-semibold transition-all text-center backdrop-blur-md"
            >
              🎬 观影沉浸
              <span className="block text-[10px] text-slate-400 mt-0.5">
                剧集声 120%
              </span>
            </button>
            <button
              onClick={() => applyPreset("game")}
              className="px-2.5 py-2.5 rounded-2xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 hover:border-pink-400/40 text-xs text-pink-200 font-semibold transition-all text-center backdrop-blur-md"
            >
              🎮 游戏联机
              <span className="block text-[10px] text-slate-400 mt-0.5">
                均衡混音 100%
              </span>
            </button>
            <button
              onClick={() => applyPreset("whisper")}
              className="px-2.5 py-2.5 rounded-2xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 hover:border-purple-400/40 text-xs text-purple-200 font-semibold transition-all text-center backdrop-blur-md"
            >
              🌙 深夜悄悄话
              <span className="block text-[10px] text-slate-400 mt-0.5">
                人声突出 140%
              </span>
            </button>
          </div>
        </div>

        {/* Channel 1: Host Microphone */}
        <div className="space-y-3.5 mb-6">
          <div className="bg-slate-950/40 p-4 rounded-2xl border border-white/10 backdrop-blur-md">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-2">
                <Mic className="w-4 h-4 text-rose-400" />
                <span className="text-xs font-bold text-slate-200">
                  我的麦克风人声
                </span>
              </div>
              <span className="text-xs font-mono font-bold text-rose-300">
                {Math.round(volumes.micVolume * 100)}%
              </span>
            </div>

            <input
              type="range"
              min="0"
              max="1.5"
              step="0.05"
              value={volumes.micVolume}
              onChange={(e) => {
                const val = parseFloat(e.target.value);
                onVolumeChange({ micVolume: val });
                audioMixer?.setMicVolume(val);
              }}
              className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-rose-500"
            />

            {/* VU Meter */}
            <div className="mt-2.5 flex items-center space-x-2">
              <span className="text-[10px] text-slate-400 font-mono">电平</span>
              <div className="flex-1 bg-white/10 rounded-full h-1.5 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-500 transition-all duration-75"
                  style={{ width: `${micLevel}%` }}
                />
              </div>
            </div>
          </div>

          {/* Channel 2: Screen System Audio */}
          {isHost && (
            <div className="bg-slate-950/40 p-4 rounded-2xl border border-white/10 backdrop-blur-md">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <Monitor className="w-4 h-4 text-pink-400" />
                  <span className="text-xs font-bold text-slate-200">
                    屏幕系统内录原声 (电影/游戏)
                  </span>
                </div>
                <span className="text-xs font-mono font-bold text-pink-300">
                  {Math.round(volumes.screenVolume * 100)}%
                </span>
              </div>

              <input
                type="range"
                min="0"
                max="1.5"
                step="0.05"
                value={volumes.screenVolume}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  onVolumeChange({ screenVolume: val });
                  audioMixer?.setScreenVolume(val);
                }}
                className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-pink-500"
              />

              {/* VU Meter */}
              <div className="mt-2.5 flex items-center space-x-2">
                <span className="text-[10px] text-slate-400 font-mono">内录</span>
                <div className="flex-1 bg-white/10 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-400 via-emerald-400 to-pink-500 transition-all duration-75"
                    style={{ width: `${screenLevel}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Channel 3: Remote Peer Audio */}
          <div className="bg-slate-950/40 p-4 rounded-2xl border border-white/10 backdrop-blur-md">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-2">
                <Headphones className="w-4 h-4 text-purple-400" />
                <span className="text-xs font-bold text-slate-200">
                  伴侣耳机播放音量
                </span>
              </div>
              <span className="text-xs font-mono font-bold text-purple-300">
                {Math.round(volumes.peerVolume * 100)}%
              </span>
            </div>

            <input
              type="range"
              min="0"
              max="1.5"
              step="0.05"
              value={volumes.peerVolume}
              onChange={(e) => {
                const val = parseFloat(e.target.value);
                onVolumeChange({ peerVolume: val });
                audioMixer?.setPeerVolume(val);
              }}
              className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-purple-500"
            />

            {/* VU Meter */}
            <div className="mt-2.5 flex items-center space-x-2">
              <span className="text-[10px] text-slate-400 font-mono">伴侣</span>
              <div className="flex-1 bg-white/10 rounded-full h-1.5 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-indigo-400 via-purple-400 to-rose-400 transition-all duration-75"
                  style={{ width: `${remoteLevel}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Audio Optimization Tips */}
        <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/25 rounded-2xl text-[11px] text-emerald-200 flex items-start space-x-2.5 backdrop-blur-md">
          <CheckCircle className="w-4 h-4 mt-0.5 flex-shrink-0 text-emerald-400" />
          <p className="leading-relaxed">
            已启用 WebRTC 硬件级回声消除与降噪算法。建议房主佩戴耳机，体验更清澈的无啸叫双向混音。
          </p>
        </div>
      </div>
    </div>
  );
};

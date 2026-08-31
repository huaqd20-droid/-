import React, { useState, useRef, useEffect } from "react";
import {
  Maximize2,
  Minimize2,
  Move,
  FlipHorizontal,
  Mic,
  MicOff,
  Video,
  VideoOff,
  Heart,
  Smile,
  Scaling,
} from "lucide-react";

interface PiPVideoProps {
  stream: MediaStream | null;
  nickname: string;
  avatar: string;
  isLocal: boolean;
  isMuted?: boolean;
  isVideoOff?: boolean;
  themeFrame?: "heart" | "cat" | "simple";
  initialPosition?: { x: number; y: number };
  onToggleMute?: () => void;
  onToggleVideo?: () => void;
}

export const PiPVideo: React.FC<PiPVideoProps> = ({
  stream,
  nickname,
  avatar,
  isLocal,
  isMuted = false,
  isVideoOff = false,
  themeFrame = "heart",
  initialPosition,
  onToggleMute,
  onToggleVideo,
}) => {
  // Position coordinates: left & top in pixels
  const [position, setPosition] = useState(() => {
    if (initialPosition) {
      // Convert legacy right/bottom offset if provided, or default cleanly
      const initLeft = window.innerWidth - (initialPosition.x + (isLocal ? 260 : 260));
      const initTop = window.innerHeight - (initialPosition.y + 180);
      return {
        x: Math.max(20, Math.min(window.innerWidth - 280, initLeft)),
        y: Math.max(80, Math.min(window.innerHeight - 200, initTop)),
      };
    }
    return isLocal
      ? { x: Math.max(20, window.innerWidth - 290), y: Math.max(90, window.innerHeight - 240) }
      : { x: Math.max(20, window.innerWidth - 290), y: 90 };
  });

  // Custom dimensions (width in px, height auto-computed 4:3 or 16:9)
  const [width, setWidth] = useState<number>(isLocal ? 240 : 260);
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [isMirrored, setIsMirrored] = useState(isLocal);

  const dragRef = useRef<{ startX: number; startY: number; posX: number; posY: number }>({
    startX: 0,
    startY: 0,
    posX: position.x,
    posY: position.y,
  });

  const resizeRef = useRef<{ startX: number; startWidth: number; direction: string }>({
    startX: 0,
    startWidth: 240,
    direction: "bottom-right",
  });

  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  // Sync stream to video element whenever stream changes or window expands
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (stream) {
      if (video.srcObject !== stream) {
        video.srcObject = stream;
      }

      const ensurePlay = () => {
        const playPromise = video.play();
        if (playPromise !== undefined) {
          playPromise
            .then(() => {
              setIsPlaying(true);
            })
            .catch((err) => {
              console.warn("PiP video autoplay retrying muted:", err);
              video.muted = true;
              video.play()
                .then(() => setIsPlaying(true))
                .catch((e) => console.error("PiP play failed even when muted:", e));
            });
        }
      };

      ensurePlay();

      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack) {
        const handleMute = () => setIsPlaying(false);
        const handleUnmute = () => {
          setIsPlaying(true);
          ensurePlay();
        };
        videoTrack.addEventListener("mute", handleMute);
        videoTrack.addEventListener("unmute", handleUnmute);
        videoTrack.addEventListener("ended", handleMute);

        return () => {
          videoTrack.removeEventListener("mute", handleMute);
          videoTrack.removeEventListener("unmute", handleUnmute);
          videoTrack.removeEventListener("ended", handleMute);
        };
      }
    } else {
      setIsPlaying(false);
    }
  }, [stream, isMinimized]);

  // Dragging logic
  const handleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest("button") || (e.target as HTMLElement).closest(".resize-handle")) return;
    setIsDragging(true);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      posX: position.x,
      posY: position.y,
    };
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if ((e.target as HTMLElement).closest("button") || (e.target as HTMLElement).closest(".resize-handle")) return;
    setIsDragging(true);
    const touch = e.touches[0];
    dragRef.current = {
      startX: touch.clientX,
      startY: touch.clientY,
      posX: position.x,
      posY: position.y,
    };
  };

  // Resize handle logic
  const handleResizeStart = (e: React.MouseEvent | React.TouchEvent, direction: string) => {
    e.stopPropagation();
    setIsResizing(true);
    const clientX = "touches" in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    resizeRef.current = {
      startX: clientX,
      startWidth: width,
      direction,
    };
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging) {
        const dx = e.clientX - dragRef.current.startX;
        const dy = e.clientY - dragRef.current.startY;
        setPosition({
          x: Math.max(0, Math.min(window.innerWidth - 100, dragRef.current.posX + dx)),
          y: Math.max(60, Math.min(window.innerHeight - 80, dragRef.current.posY + dy)),
        });
      } else if (isResizing) {
        const dx = e.clientX - resizeRef.current.startX;
        const newWidth = Math.max(140, Math.min(Math.min(600, window.innerWidth - 40), resizeRef.current.startWidth + dx));
        setWidth(newWidth);
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (isDragging) {
        const touch = e.touches[0];
        const dx = touch.clientX - dragRef.current.startX;
        const dy = touch.clientY - dragRef.current.startY;
        setPosition({
          x: Math.max(0, Math.min(window.innerWidth - 100, dragRef.current.posX + dx)),
          y: Math.max(60, Math.min(window.innerHeight - 80, dragRef.current.posY + dy)),
        });
      } else if (isResizing) {
        const touch = e.touches[0];
        const dx = touch.clientX - resizeRef.current.startX;
        const newWidth = Math.max(140, Math.min(Math.min(600, window.innerWidth - 20), resizeRef.current.startWidth + dx));
        setWidth(newWidth);
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      setIsResizing(false);
    };

    if (isDragging || isResizing) {
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
      window.addEventListener("touchmove", handleTouchMove);
      window.addEventListener("touchend", handleMouseUp);
    }
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", handleMouseUp);
    };
  }, [isDragging, isResizing]);

  // Responsive orientation & resize bounds adjustment
  useEffect(() => {
    const handleWindowResize = () => {
      const isLandscapeMobile = window.innerHeight < 500 && window.innerWidth > window.innerHeight;
      if (isLandscapeMobile && width > 200) {
        setWidth(170);
      }
      setPosition((prev) => ({
        x: Math.max(8, Math.min(window.innerWidth - (isLandscapeMobile ? 180 : 220), prev.x)),
        y: Math.max(45, Math.min(window.innerHeight - (isLandscapeMobile ? 120 : 160), prev.y)),
      }));
    };

    window.addEventListener("resize", handleWindowResize);
    window.addEventListener("orientationchange", handleWindowResize);
    return () => {
      window.removeEventListener("resize", handleWindowResize);
      window.removeEventListener("orientationchange", handleWindowResize);
    };
  }, [width]);

  // Preset size shortcuts
  const presetSizes = [
    { label: "小", w: 160 },
    { label: "中", w: 250 },
    { label: "大", w: 360 },
  ];

  return (
    <div
      id={`pip-video-${isLocal ? "local" : "remote"}`}
      style={{
        position: "fixed",
        left: `${position.x}px`,
        top: `${position.y}px`,
        width: isMinimized ? "auto" : `${width}px`,
        zIndex: 40,
      }}
      className={`select-none transition-shadow rounded-3xl bg-slate-950/75 backdrop-blur-2xl border border-white/20 shadow-[0_20px_50px_rgba(0,0,0,0.6)] ${
        isDragging
          ? "cursor-grabbing shadow-[0_0_30px_rgba(244,63,94,0.4)] ring-2 ring-rose-400"
          : "cursor-grab"
      }`}
    >
      {/* Top Drag Handle & Controls Header */}
      <div
        onMouseDown={handleMouseDown}
        onTouchStart={handleTouchStart}
        className="px-3 py-2 bg-white/[0.06] backdrop-blur-md flex items-center justify-between border-b border-white/10 rounded-t-3xl"
      >
        <div className="flex items-center space-x-1.5 overflow-hidden">
          <Move className="w-3.5 h-3.5 text-rose-400 opacity-90 flex-shrink-0" />
          <span className="text-xs font-bold text-white truncate max-w-[85px]">
            {avatar} {nickname}
          </span>
          <span className="text-[9px] px-1.5 py-0.5 bg-rose-500/25 text-rose-200 rounded font-semibold border border-rose-500/30 flex-shrink-0">
            {isLocal ? "我方" : "伴侣"}
          </span>
        </div>

        <div className="flex items-center space-x-0.5">
          {/* Quick preset buttons */}
          {!isMinimized && (
            <div className="hidden sm:flex items-center bg-black/30 rounded-lg p-0.5 mr-1 border border-white/10">
              {presetSizes.map((preset) => (
                <button
                  key={preset.label}
                  onClick={() => setWidth(preset.w)}
                  title={`设为${preset.label}尺寸 (${preset.w}px)`}
                  className={`px-1.5 py-0.5 rounded text-[9px] font-bold transition-all ${
                    Math.abs(width - preset.w) < 25
                      ? "bg-rose-500 text-white shadow-sm"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          )}

          {/* Mirror button */}
          <button
            onClick={() => setIsMirrored(!isMirrored)}
            title="镜像翻转"
            className="p-1 hover:bg-white/10 rounded-lg text-slate-300 hover:text-white transition-colors"
          >
            <FlipHorizontal className="w-3.5 h-3.5" />
          </button>

          {/* Minimize */}
          <button
            onClick={() => setIsMinimized(!isMinimized)}
            title={isMinimized ? "展开视频" : "最小化小窗"}
            className="p-1 hover:bg-white/10 rounded-lg text-slate-300 hover:text-white transition-colors"
          >
            {isMinimized ? (
              <Maximize2 className="w-3.5 h-3.5" />
            ) : (
              <Minimize2 className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Video Content */}
      <div
        className={`relative w-full aspect-video bg-slate-950 flex items-center justify-center overflow-hidden rounded-b-3xl ${
          isMinimized ? "hidden" : "block"
        }`}
      >
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={isLocal}
          onLoadedMetadata={(e) => {
            const vid = e.currentTarget;
            vid.play().catch(() => {});
          }}
          className={`w-full h-full object-cover ${
            isMirrored ? "scale-x-[-1]" : ""
          } ${!stream || isVideoOff ? "hidden" : "block"}`}
        />

        {(!stream || isVideoOff) && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-slate-950 to-purple-950/40 text-slate-300 p-4 text-center select-none">
            <div className="w-14 h-14 rounded-full bg-rose-500/10 border-2 border-rose-500/30 flex items-center justify-center text-3xl shadow-[0_0_20px_rgba(244,63,94,0.25)] mb-2 animate-pulse">
              {avatar}
            </div>
            <span className="text-xs font-bold text-white mb-0.5">{nickname}</span>
            <span className="text-[10px] text-rose-300/80">
              {isVideoOff ? "摄像头已关闭" : isLocal ? "正在启动机位..." : "等待伴侣画面接入..."}
            </span>
          </div>
        )}

        {/* Heart indicator */}
        <div className="absolute top-2 left-2 flex items-center space-x-1 bg-slate-950/75 backdrop-blur-md px-2 py-0.5 rounded-full text-[9px] text-rose-200 border border-white/15 pointer-events-none shadow-sm">
          <Heart className="w-2.5 h-2.5 fill-rose-400 text-rose-400 animate-pulse" />
          <span className="font-semibold">{Math.round(width)}px</span>
        </div>

        {/* Bottom quick local toggles */}
        {isLocal && (
          <div className="absolute bottom-2 right-6 flex items-center space-x-1 bg-slate-950/75 backdrop-blur-md p-1 rounded-xl border border-white/15 shadow-sm">
            {onToggleMute && (
              <button
                onClick={onToggleMute}
                className={`p-1 rounded-lg border transition-all ${
                  isMuted
                    ? "bg-rose-500/25 text-rose-300 border-rose-500/40"
                    : "text-white hover:bg-white/10 border-transparent"
                }`}
                title={isMuted ? "已静音" : "静音麦克风"}
              >
                {isMuted ? <MicOff className="w-3 h-3" /> : <Mic className="w-3 h-3 text-emerald-400" />}
              </button>
            )}
            {onToggleVideo && (
              <button
                onClick={onToggleVideo}
                className={`p-1 rounded-lg border transition-all ${
                  isVideoOff
                    ? "bg-rose-500/25 text-rose-300 border-rose-500/40"
                    : "text-white hover:bg-white/10 border-transparent"
                }`}
                title={isVideoOff ? "已关闭摄像头" : "关闭摄像头"}
              >
                {isVideoOff ? <VideoOff className="w-3 h-3" /> : <Video className="w-3 h-3 text-pink-400" />}
              </button>
            )}
          </div>
        )}

        {/* Free Resize Handle (Bottom-Right Corner) */}
        <div
          onMouseDown={(e) => handleResizeStart(e, "bottom-right")}
          onTouchStart={(e) => handleResizeStart(e, "bottom-right")}
          title="拖拽右下角自由缩放大小"
          className="resize-handle absolute bottom-1 right-1 p-1 cursor-nwse-resize text-white/50 hover:text-rose-400 hover:scale-125 transition-all z-20"
        >
          <Scaling className="w-3.5 h-3.5" />
        </div>
      </div>
    </div>
  );
};


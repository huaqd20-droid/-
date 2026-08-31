/**
 * Generates an animated Canvas MediaStream as a virtual camera stream.
 * Useful for fallback when physical camera is denied/unavailable,
 * and for 1v1 simulation mode with a dynamic animated partner feed.
 */
export function createVirtualCameraStream(
  nickname: string,
  avatar: string,
  themeColor: string = "#f43f5e"
): { stream: MediaStream; stop: () => void } {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 480;
  const ctx = canvas.getContext("2d")!;

  let animationFrameId: number;
  let t = 0;

  const render = () => {
    t += 0.04;
    const w = canvas.width;
    const h = canvas.height;

    // Background romantic gradient
    const bgGrad = ctx.createLinearGradient(0, 0, w, h);
    bgGrad.addColorStop(0, "#0f172a");
    bgGrad.addColorStop(0.5, "#1e112a");
    bgGrad.addColorStop(1, "#090d16");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Ambient floating heart / light orbs
    for (let i = 0; i < 6; i++) {
      const orbX = w / 2 + Math.cos(t * 0.7 + i * 1.1) * (140 + i * 20);
      const orbY = h / 2 + Math.sin(t * 0.9 + i * 1.3) * (90 + i * 15);
      const orbR = 40 + Math.sin(t + i) * 15;
      const orbGrad = ctx.createRadialGradient(orbX, orbY, 5, orbX, orbY, orbR);
      orbGrad.addColorStop(0, `${themeColor}44`);
      orbGrad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = orbGrad;
      ctx.beginPath();
      ctx.arc(orbX, orbY, orbR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Central avatar circular frame with breathing ring
    const centerX = w / 2;
    const centerY = h / 2 - 20;
    const baseRadius = 85;
    const pulseRadius = baseRadius + Math.sin(t * 2) * 5;

    // Glowing outer ring
    ctx.strokeStyle = themeColor;
    ctx.lineWidth = 4 + Math.sin(t * 3) * 2;
    ctx.beginPath();
    ctx.arc(centerX, centerY, pulseRadius + 8, 0, Math.PI * 2);
    ctx.stroke();

    // Inner circle
    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.arc(centerX, centerY, pulseRadius, 0, Math.PI * 2);
    ctx.fill();

    // Emoji Avatar
    ctx.font = "72px -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(avatar, centerX, centerY + 4);

    // Soundwave / Heartbeat bars below avatar
    const barCount = 12;
    const barWidth = 6;
    const barSpacing = 12;
    const startX = centerX - ((barCount - 1) * barSpacing) / 2;
    const waveY = h / 2 + 95;

    ctx.fillStyle = themeColor;
    for (let i = 0; i < barCount; i++) {
      const barH = 6 + Math.abs(Math.sin(t * 3 + i * 0.5)) * 26;
      ctx.beginPath();
      ctx.roundRect(
        startX + i * barSpacing - barWidth / 2,
        waveY - barH / 2,
        barWidth,
        barH,
        3
      );
      ctx.fill();
    }

    // Nickname & Live Badge
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 22px -apple-system, sans-serif";
    ctx.fillText(nickname, centerX, h - 60);

    ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
    ctx.font = "13px -apple-system, sans-serif";
    ctx.fillText("✨ 1v1 专属同频视讯机位", centerX, h - 35);

    animationFrameId = requestAnimationFrame(render);
  };

  render();

  const stream = canvas.captureStream(30);

  return {
    stream,
    stop: () => {
      cancelAnimationFrame(animationFrameId);
    },
  };
}

/**
 * Creates a high-fidelity animated romantic cinema video + audio stream.
 * Perfect for demoing the synced watch-together cinema, audio mixing,
 * and PiP video functionality across all devices (even in restricted iframes or mobile).
 */
export function createRomanticCinemaStream(): { stream: MediaStream; stop: () => void } {
  const canvas = document.createElement("canvas");
  canvas.width = 1280;
  canvas.height = 720;
  const ctx = canvas.getContext("2d")!;

  let animationFrameId: number;
  let t = 0;

  // Create subtle audio oscillator for ambient background sound
  let audioCtx: AudioContext | null = null;
  let audioDest: MediaStreamAudioDestinationNode | null = null;
  let osc: OscillatorNode | null = null;
  let gain: GainNode | null = null;

  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
      audioDest = audioCtx.createMediaStreamDestination();
      osc = audioCtx.createOscillator();
      gain = audioCtx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(220, audioCtx.currentTime); // A3 warm tone
      gain.gain.setValueAtTime(0.08, audioCtx.currentTime);

      osc.connect(gain);
      gain.connect(audioDest);
      osc.start();
    }
  } catch (e) {
    console.warn("AudioContext init for cinema stream skipped:", e);
  }

  const quotes = [
    "「与你共赏的每一个星夜，都是漫长岁月里最温柔的奇迹」",
    "「在这个世界上，唯有爱与电影不可辜负」",
    "「跨越山海，与你同频心跳」",
    "「你是我永远想要暂停并无限回放的甜蜜画面」",
  ];
  let quoteIndex = 0;

  const render = () => {
    t += 0.025;
    const w = canvas.width;
    const h = canvas.height;

    // Cinematic deep night gradient
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#080b14");
    grad.addColorStop(0.4, "#180d28");
    grad.addColorStop(0.8, "#1a0b1c");
    grad.addColorStop(1, "#07080f");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Starry sparkles
    for (let i = 0; i < 40; i++) {
      const sx = (Math.sin(i * 123.45 + t * 0.1) * 0.5 + 0.5) * w;
      const sy = (Math.cos(i * 678.9 + t * 0.12) * 0.5 + 0.5) * (h * 0.7);
      const sr = 1 + Math.abs(Math.sin(t * 2 + i)) * 2;
      ctx.fillStyle = `rgba(254, 205, 211, ${0.4 + Math.sin(t * 3 + i) * 0.4})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Glowing cinema stage horizon
    const glowY = h * 0.75;
    const radG = ctx.createRadialGradient(w / 2, glowY, 50, w / 2, glowY, w * 0.6);
    radG.addColorStop(0, "rgba(244, 63, 94, 0.35)");
    radG.addColorStop(0.5, "rgba(168, 85, 247, 0.15)");
    radG.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = radG;
    ctx.fillRect(0, 0, w, h);

    // Audio spectrum waves
    ctx.strokeStyle = "rgba(251, 113, 133, 0.8)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 0; x < w; x += 12) {
      const wave = Math.sin(x * 0.015 + t * 2) * 35 + Math.cos(x * 0.03 - t) * 20;
      const y = glowY + wave * Math.sin((x / w) * Math.PI);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Film Frame Header & Title
    ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
    ctx.font = "bold 32px -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("🍿 REMIX 浪漫双人影院 · 4K 示例同频视讯", w / 2, h * 0.32);

    // Dynamic Film Subtitle Line
    if (Math.floor(t * 0.2) !== quoteIndex) {
      quoteIndex = Math.floor(t * 0.2) % quotes.length;
    }
    ctx.fillStyle = "#fda4af";
    ctx.font = "20px -apple-system, sans-serif";
    ctx.fillText(quotes[quoteIndex], w / 2, h * 0.42);

    // Bottom Cinema Info Bar
    ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
    ctx.font = "14px -apple-system, sans-serif";
    ctx.fillText("🎧 双轨音频混音已开启 · 画中画机位已联动 · 支持随时切换为真实电脑录屏或本地视频", w / 2, h * 0.88);

    animationFrameId = requestAnimationFrame(render);
  };

  render();

  const canvasStream = canvas.captureStream(30);
  const tracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];

  if (audioDest) {
    tracks.push(...audioDest.stream.getAudioTracks());
  }

  const stream = new MediaStream(tracks);

  return {
    stream,
    stop: () => {
      cancelAnimationFrame(animationFrameId);
      if (osc) {
        try { osc.stop(); } catch (e) {}
      }
      if (audioCtx && audioCtx.state !== "closed") {
        try { audioCtx.close(); } catch (e) {}
      }
    },
  };
}

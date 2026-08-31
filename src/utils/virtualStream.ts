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

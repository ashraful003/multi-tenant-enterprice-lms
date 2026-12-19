/** Renders the lesson's title card into a short real WebM video (browser-side) for "Download Video". */
export async function recordLessonVideo(title: string, subtitle: string, seconds = 4): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = 1280;
  canvas.height = 720;
  const ctx = canvas.getContext("2d");
  if (!ctx || typeof MediaRecorder === "undefined") throw new Error("Video download isn't supported in this browser.");
  const stream = canvas.captureStream(30);
  const type = MediaRecorder.isTypeSupported("video/webm;codecs=vp9") ? "video/webm;codecs=vp9" : "video/webm";
  const recorder = new MediaRecorder(stream, { mimeType: type });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise<Blob>((resolve) => (recorder.onstop = () => resolve(new Blob(chunks, { type: "video/webm" }))));
  const start = performance.now();
  const draw = () => {
    const t = (performance.now() - start) / 1000;
    const g = ctx.createLinearGradient(0, 0, 1280, 720);
    g.addColorStop(0, "#0b1b3f");
    g.addColorStop(1, "#173a7a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1280, 720);
    ctx.fillStyle = "#1a5cff";
    ctx.fillRect(0, 0, 1280, 64);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 30px sans-serif";
    ctx.fillText("Proshikhon", 40, 43);
    ctx.globalAlpha = Math.min(1, t * 1.5);
    ctx.font = "bold 72px sans-serif";
    ctx.fillText(title, 90, 330);
    ctx.font = "34px sans-serif";
    ctx.fillStyle = "#dbeafe";
    ctx.fillText(subtitle, 90, 400);
    ctx.globalAlpha = 1;
    ctx.fillStyle = "rgba(255,255,255,.25)";
    ctx.fillRect(90, 620, 1100, 8);
    ctx.fillStyle = "#3b82f6";
    ctx.fillRect(90, 620, 1100 * Math.min(1, t / seconds), 8);
    if (t < seconds) requestAnimationFrame(draw);
    else recorder.stop();
  };
  recorder.start();
  draw();
  return done;
}

export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

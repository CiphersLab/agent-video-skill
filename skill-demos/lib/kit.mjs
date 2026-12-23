// Shared kit for the 13 skill demo renderers: caption chunking/highlighting, misc helpers.
import "./fonts.mjs";
import { clamp, lerp, smooth, easeOut, easeInOut, backOut, prog, rr, fillRR, text, wrapLines } from "./draw.mjs";
export * from "./draw.mjs";

export function captionChunks(T, { perLine = 4, maxChars = 24, maxWidth = null, measureFont = null } = {}) {
  const chunks = [];
  for (const sc of T.scenes) {
    const words = sc.words || [];
    let cur = [], chars = 0;
    const flush = () => { if (cur.length) { chunks.push({ scene: sc.id, words: cur }); cur = []; chars = 0; } };
    for (const w of words) {
      const add = w.text.length + (cur.length ? 1 : 0);
      if (cur.length && (cur.length >= perLine || chars + add > maxChars)) flush();
      cur.push(w); chars += w.text.length + (cur.length > 1 ? 1 : 0);
    }
    flush();
  }
  for (let i = 0; i < chunks.length; i++) chunks[i].t0 = Math.max(0, chunks[i].words[0].start - 0.05);
  for (let i = 0; i < chunks.length; i++) {
    const c = chunks[i]; const next = chunks[i + 1];
    c.t1 = next ? Math.max(c.t0 + 0.15, Math.min(next.t0, c.words[c.words.length - 1].end + 0.5)) : c.words[c.words.length - 1].end + 1.2;
  }
  return chunks;
}
export function activeChunkIndex(chunks, t) {
  let lo = 0, hi = chunks.length - 1, ans = -1;
  while (lo <= hi) { const mid = (lo + hi) >> 1; if (chunks[mid].t0 <= t) { ans = mid; lo = mid + 1; } else hi = mid - 1; }
  if (ans < 0) return -1;
  return t <= chunks[ans].t1 ? ans : -1;
}
export function drawCaptionLine(ctx, chunk, t, o = {}) {
  const { x = 540, y = 1700, font = "700 48px Inter7", color = "#fff", bg = "rgba(0,0,0,0.75)", bgStroke = null, hiBg = "#ffd166", hiText = "#101010",
    padX = 24, padY = 14, radius = 16, maxW = 980, uppercase = false, stroke = null, lw = 0, shadow = null, alpha = 1, activeHighlight = true, alignLeft = false } = o;
  if (!chunk) return;
  const words = chunk.words.map(w => ({ ...w, text: uppercase ? w.text.toUpperCase() : w.text }));
  ctx.save(); ctx.font = font;
  const sp = ctx.measureText(" ").width;
  const ws = words.map(w => ctx.measureText(w.text).width);
  const total = ws.reduce((a, b) => a + b, 0) + sp * (words.length - 1);
  const padW = Math.min(1, (maxW - padX * 2) / total);
  // optional wrap to 2 lines if still too wide? keep scale
  const fs = parseFloat((font.match(/(\d+(?:\.\d+)?)px/) || [0, 48])[1]);
  const lineH = fs * 1.12;
  const tw = total * padW;
  const bw = tw + padX * 2, bh = lineH + padY * 2;
  const bx = alignLeft ? x : x - bw / 2, by = y - bh / 2;
  const pop = easeOut(clamp((t - (chunk.words[0].start - 0.05)) / 0.16));
  ctx.globalAlpha *= alpha * pop;
  ctx.translate(0, (1 - pop) * 10);
  if (bg) { if (shadow) { ctx.save(); ctx.shadowColor = shadow; ctx.shadowBlur = 14; ctx.shadowOffsetY = 5; fillRR(ctx, bx, by, bw, bh, radius, bg); ctx.restore(); } else fillRR(ctx, bx, by, bw, bh, radius, bg); }
  if (bgStroke) { rr(ctx, bx, by, bw, bh, radius); ctx.strokeStyle = bgStroke; ctx.lineWidth = 2; ctx.stroke(); }
  ctx.translate(bx + padX, y + fs * 0.36); ctx.scale(padW, padW);
  let cx = 0;
  const active = chunk.words.findIndex(w => t >= w.start - 0.04 && t < w.end + 0.04);
  ctx.textAlign = "left"; ctx.textBaseline = "alphabetic"; ctx.font = font;
  words.forEach((w, i) => {
    if (activeHighlight && i === active) {
      fillRR(ctx, cx - 7, -fs * 0.82, ws[i] + 14, fs * 1.06, Math.max(6, fs * 0.2), hiBg);
      ctx.fillStyle = hiText;
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineJoin = "round"; ctx.strokeText(w.text, cx, 0); }
      ctx.fillText(w.text, cx, 0);
    } else {
      ctx.fillStyle = color;
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineJoin = "round"; ctx.strokeText(w.text, cx, 0); }
      ctx.fillText(w.text, cx, 0);
    }
    cx += ws[i] + sp;
  });
  ctx.restore();
}
export function drawCaptions(ctx, t, chunks, o = {}) {
  const i = activeChunkIndex(chunks, t);
  if (i >= 0) drawCaptionLine(ctx, chunks[i], t, o);
  return i >= 0 ? chunks[i] : null;
}
export function sceneById(T, id) { return T.scenes.find(s => s.id === id); }
export function sceneTimes(T, id) { const s = sceneById(T, id); return s ? [s.start, s.speech_end || (s.start + s.audio_dur)] : [0, 0]; }
export function wordsInScene(T, id) { const s = sceneById(T, id); return s ? s.words : []; }
export function activeWordAt(T, t) { const all = T.words || []; return all.find(w => t >= w.start && t < w.end); }
export function drawProgressDots(ctx, x, y, n, active, color = "#fff", dim = "rgba(255,255,255,0.3)", r = 7, gap = 22) {
  for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.arc(x + (i - (n - 1) / 2) * gap, y, i === active ? r + 2 : r, 0, 6.28); ctx.fillStyle = i === active ? color : dim; ctx.fill(); }
}
export function star(ctx, cx, cy, r, fill, stroke, lw = 2, points = 5, inner = 0.45) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / points; const rr2 = i % 2 ? r * inner : r; const x = cx + Math.cos(a) * rr2, y = cy + Math.sin(a) * rr2; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
  ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
export function arrow(ctx, x1, y1, x2, y2, color, lw = 4, head = 14) {
  ctx.save(); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = lw; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  const a = Math.atan2(y2 - y1, x2 - x1);
  ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - Math.cos(a - 0.42) * head, y2 - Math.sin(a - 0.42) * head); ctx.lineTo(x2 - Math.cos(a + 0.42) * head, y2 - Math.sin(a + 0.42) * head); ctx.closePath(); ctx.fill(); ctx.restore();
}
export function hexA(hex, a) {
  const h = hex.replace("#", ""); const n = h.length === 3 ? h.split("").map(c => c + c).join("") : h;
  const r = parseInt(n.slice(0, 2), 16), g = parseInt(n.slice(2, 4), 16), b = parseInt(n.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${a})`;
}
export function paperNoise(ctx, W, H, alpha = 0.06) {
  // deterministic dotted grain (cheap)
  ctx.save(); ctx.globalAlpha = alpha;
  for (let i = 0; i < 900; i++) { const x = (i * 97.13 + 13) % W, y = (i * 57.71 + 29) % H; ctx.fillStyle = i % 3 ? "#000" : "#fff"; ctx.fillRect(x, y, 2 + (i % 3), 1 + (i % 2)); }
  ctx.restore();
}

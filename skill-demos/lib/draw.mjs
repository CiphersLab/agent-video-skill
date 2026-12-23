// Shared drawing helpers for the native Canvas 2D demo renderer.
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const easeOut = (x) => { x = clamp(x); return 1 - Math.pow(1 - x, 3); };
export const easeIn = (x) => { x = clamp(x); return x * x * x; };
export const easeInOut = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const backOut = (x) => { x = clamp(x); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
export const prog = (t, t0, dur) => clamp((t - t0) / dur);
export const rnd = (seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; });
export function rr(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export function fillRR(ctx, x, y, w, h, r, fill, stroke, lw = 2) {
  rr(ctx, x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
export function strokeRR(ctx, x, y, w, h, r, stroke, lw = 2) { rr(ctx, x, y, w, h, r); ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
export function line(ctx, x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
export function circle(ctx, x, y, r, fill, stroke, lw = 2) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); } }
export function poly(ctx, pts, fill, stroke, lw = 2) {
  ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
export function lin(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([o, c]) => g.addColorStop(o, c)); return g;
}
export function rad(ctx, x0, y0, r0, x1, y1, r1, stops) {
  const g = ctx.createRadialGradient(x0, y0, r0, x1, y1, r1);
  stops.forEach(([o, c]) => g.addColorStop(o, c)); return g;
}
export function wrapLines(ctx, text, maxW) {
  const words = String(text).split(/\s+/); const lines = []; let cur = "";
  for (const w of words) { const test = cur ? cur + " " + w : w; if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; } else cur = test; }
  if (cur) lines.push(cur); return lines;
}
export function text(ctx, str, x, y, { font = "40px Inter7", color = "#fff", align = "left", baseline = "alphabetic", alpha = 1, maxW = null, stroke = null, lw = 0, shadow = null } = {}) {
  ctx.save();
  if (alpha < 1) ctx.globalAlpha *= alpha;
  if (maxW) { let s = parseFloat(font.match(/(\d+(?:\.\d+)?)px/)?.[1] || "40"); while (s > 8 && (ctx.font = font.replace(/\d+(?:\.\d+)?px/, s + "px"), ctx.measureText(str).width) > maxW) s -= 1; }
  ctx.font = font; ctx.textAlign = align; ctx.textBaseline = baseline; ctx.fillStyle = color;
  if (shadow) { ctx.shadowColor = shadow.color || "rgba(0,0,0,0.5)"; ctx.shadowBlur = shadow.blur || 12; ctx.shadowOffsetY = shadow.y || 4; }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineJoin = "round"; ctx.strokeText(str, x, y); }
  ctx.fillText(str, x, y);
  ctx.restore();
}
export function sub(ctx, t, t0, dur) { return prog(t, t0, dur); }
export function pop(t, t0, dur = 0.35) { const p = prog(t, t0, dur); return { p, s: 0.72 + 0.28 * backOut(p), a: clamp(p * 1.8) }; }
export function vignette(ctx, W, H, strength = 0.45) {
  const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.32, W / 2, H / 2, Math.max(W, H) * 0.72);
  g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, `rgba(0,0,0,${strength})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
export function noiseCanvas(W, H, seed = 7, alpha = 0.09, scale = 1) {
  const r = rnd(seed);
  const data = new Uint8ClampedArray(W * H * 4);
  for (let i = 0; i < data.length; i += 4) { const v = 120 + Math.floor(r() * 135); data[i] = data[i + 1] = data[i + 2] = v; data[i + 3] = Math.floor(r() * alpha * 255); }
  return { data, W, H };
}
export function drawStars(ctx, t, W, H, n = 40, seed = 3, alpha = 0.5) {
  const r = rnd(seed);
  for (let i = 0; i < n; i++) { const x = r() * W, y = r() * H * 0.6, s = 1 + r() * 2.4; ctx.globalAlpha = alpha * (0.4 + 0.6 * (0.5 + 0.5 * Math.sin(t * (1 + r() * 2) + i))); ctx.fillStyle = "#eafff8"; ctx.beginPath(); ctx.arc(x, y, s, 0, 6.28); ctx.fill(); }
  ctx.globalAlpha = 1;
}
// word timings helpers
export function wordsForScene(T, id) { const sc = T.scenes.find(s => s.id === id); return sc ? sc.words : []; }
export function sceneStart(T, id) { const sc = T.scenes.find(s => s.id === id); return sc ? sc.start : 0; }
export function sceneEnd(T, id) { const i = T.scenes.findIndex(s => s.id === id); if (i < 0) return T.duration; const s = T.scenes[i]; const nx = T.scenes[i + 1]; return nx ? nx.start : T.duration; }
export function wordTime(T, word, nth = 0) { const all = T.words || T.scenes.flatMap(s => s.words); const lower = word.toLowerCase(); const hits = all.filter(w => w.text.toLowerCase().replace(/[^a-z0-9]/g, "") === lower.replace(/[^a-z0-9]/g, "")); return hits[nth] ? hits[nth].start : 0; }
export function activeWords(T, t) { return (T.words || []).filter(w => t >= w.start - 0.15 && t <= w.end + 0.4); }
export function karaokeLine(ctx, words, t, x, y, { font = "58px Inter8", color = "#07130d", hiBg = "#d9ff53", hiText = "#06130f", bg = "#ffffff", padX = 24, padY = 16, maxW = 1000, radius = 26 } = {}) {
  // words: array of word objects for ONE caption line; draws pill containing them, active word highlighted
  if (!words.length) return;
  ctx.save(); ctx.font = font;
  const space = ctx.measureText(" ").width;
  const widths = words.map(w => ctx.measureText(w.text).width);
  const total = widths.reduce((a, b) => a + b, 0) + space * (words.length - 1);
  const scale = Math.min(1, (maxW - padX * 2) / total);
  const w = total * scale + padX * 2, h = parseFloat(font) * 1.0 * scale + padY * 2;
  fillRR(ctx, x - w / 2, y - h / 2, w, h, radius, bg);
  ctx.translate(x - (total * scale) / 2, y);
  ctx.scale(scale, scale);
  let cx = 0;
  ctx.textBaseline = "middle"; ctx.textAlign = "left"; ctx.font = font;
  const activeIdx = words.findIndex(wd => t >= wd.start - 0.04 && t < wd.end + 0.02);
  words.forEach((wd, i) => {
    const ww = widths[i];
    if (i === activeIdx) {
      fillRR(ctx, cx - 8, -parseFloat(font) * 0.58, ww + 16, parseFloat(font) * 1.1, 12, hiBg);
      ctx.fillStyle = hiText; ctx.fillText(wd.text, cx, 2);
    } else { ctx.fillStyle = color; ctx.fillText(wd.text, cx, 2); }
    cx += ww + space;
  });
  ctx.restore();
}

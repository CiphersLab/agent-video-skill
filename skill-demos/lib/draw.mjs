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
// ------------------------------------------------------- pre-render visual audit
const AUDIT = { active: false, width: 0, height: 0, texts: [], boxes: [], stack: [], clip: [], nextId: 1 };
let lastAudit = null;
function transformOf(ctx) {
  if (typeof ctx.getTransform === "function") { const m = ctx.getTransform(); return { a: m.a, b: m.b, c: m.c, d: m.d, e: m.e, f: m.f }; }
  return { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
}
function mapQuad(m, x, y, w, h) {
  const pts = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(([px, py]) => [m.a * px + m.c * py + m.e, m.b * px + m.d * py + m.f]);
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  return { x1: Math.min(...xs), y1: Math.min(...ys), x2: Math.max(...xs), y2: Math.max(...ys) };
}
export function beginAudit(width = 0, height = 0) {
  AUDIT.active = true; AUDIT.width = width; AUDIT.height = height;
  AUDIT.texts = []; AUDIT.boxes = []; AUDIT.stack = []; AUDIT.clip = []; AUDIT.nextId = 1;
}
export function pushBox(ctx, rect, meta = {}) {
  if (!AUDIT.active) return null;
  const { x, y, w, h } = rect, m = transformOf(ctx), r = mapQuad(m, x, y, w, h);
  const id = AUDIT.nextId++;
  const box = { id, name: meta.name || "box", parent: AUDIT.stack.length ? AUDIT.stack[AUDIT.stack.length - 1] : null,
    pad: meta.pad ?? 0, x1: r.x1, y1: r.y1, x2: r.x2, y2: r.y2,
    sx: Math.hypot(m.a, m.b) || 1, sy: Math.hypot(m.c, m.d) || 1 };
  AUDIT.boxes.push(box); AUDIT.stack.push(id); return id;
}
export function popBox() { if (AUDIT.active) AUDIT.stack.pop(); }
export function pushAuditClip(ctx, x, y, w, h) {
  if (!AUDIT.active) return;
  const r = mapQuad(transformOf(ctx), x, y, w, h);
  const prev = AUDIT.clip[AUDIT.clip.length - 1];
  AUDIT.clip.push(prev ? { x1: Math.max(prev.x1, r.x1), y1: Math.max(prev.y1, r.y1), x2: Math.min(prev.x2, r.x2), y2: Math.min(prev.y2, r.y2) } : r);
}
export function popAuditClip() { if (AUDIT.active) AUDIT.clip.pop(); }
export function auditText(ctx, str, x, y, o = {}) {
  if (!AUDIT.active) return;
  const { font = "40px Inter", align = "left", baseline = "alphabetic", stroke = false, lw = 0 } = o;
  const textStr = String(str ?? ""); if (!textStr.trim()) return;
  const fs = fontSizeOf(font);
  const extra = stroke && lw > 0 ? lw / 2 : 0;
  ctx.save(); ctx.font = font; ctx.textAlign = align; ctx.textBaseline = baseline;
  const m = ctx.measureText(textStr); ctx.restore();
  const hasInk = Number.isFinite(m.actualBoundingBoxAscent) && Number.isFinite(m.actualBoundingBoxDescent) && Number.isFinite(m.actualBoundingBoxLeft) && Number.isFinite(m.actualBoundingBoxRight);
  let x1, x2, top, bottom;
  if (hasInk) { x1 = x - m.actualBoundingBoxLeft - extra; x2 = x + m.actualBoundingBoxRight + extra; top = y - m.actualBoundingBoxAscent - extra; bottom = y + m.actualBoundingBoxDescent + extra; }
  else {
    const w = m.width;
    x1 = align === "center" ? x - w / 2 - extra : align === "right" || align === "end" ? x - w - extra : x - extra;
    x2 = align === "center" ? x + w / 2 + extra : align === "right" || align === "end" ? x + extra : x + w + extra;
    if (baseline === "middle") { top = y - fs * 0.55; bottom = y + fs * 0.45; }
    else if (baseline === "top") { top = y; bottom = y + fs; }
    else if (baseline === "bottom") { top = y - fs; bottom = y; }
    else { top = y - fs * 0.86; bottom = y + fs * 0.3; }
    top -= extra; bottom += extra;
  }
  const r = mapQuad(transformOf(ctx), x1, top, Math.max(0.01, x2 - x1), Math.max(0.01, bottom - top));
  // Text clipped by the active viewport is intentionally cropped (scrolling chat, pull-down screens); skip it.
  const clip = AUDIT.clip[AUDIT.clip.length - 1];
  if (clip && (r.x1 < clip.x1 || r.y1 < clip.y1 || r.x2 > clip.x2 || r.y2 > clip.y2)) return;
  AUDIT.texts.push({ str: textStr, boxId: AUDIT.stack.length ? AUDIT.stack[AUDIT.stack.length - 1] : null,
    x1: r.x1, y1: r.y1, x2: r.x2, y2: r.y2, font, size: fs, alpha: ctx.globalAlpha });
}
export function endAudit() {
  if (!AUDIT.active) return { warnings: [], warningCount: 0, boxCount: 0, textCount: 0 };
  AUDIT.active = false;
  const byId = new Map(AUDIT.boxes.map(b => [b.id, b]));
  const rel = v => Math.round(v * 10) / 10;
  const warnings = [];
  for (const t of AUDIT.texts) {
    if (t.alpha < 0.02) continue;
    const fullyOut = AUDIT.width > 0 && AUDIT.height > 0 && (t.x2 <= 0 || t.x1 >= AUDIT.width || t.y2 <= 0 || t.y1 >= AUDIT.height);
    if (!fullyOut && AUDIT.width > 0 && AUDIT.height > 0 && (t.x1 < 2 || t.y1 < 2 || t.x2 > AUDIT.width - 2 || t.y2 > AUDIT.height - 2)) {
      warnings.push({ kind: "text-offscreen", text: t.str.slice(0, 60), bounds: { x1: rel(t.x1), y1: rel(t.y1), x2: rel(t.x2), y2: rel(t.y2) }, canvas: { w: AUDIT.width, h: AUDIT.height } });
    }
    if (t.size < 8.5) warnings.push({ kind: "text-too-small", box: "canvas", text: t.str.slice(0, 60), size: rel(t.size) });
    if (!t.boxId) continue;
    const b = byId.get(t.boxId); if (!b) continue;
    const px = b.pad * b.sx, py = b.pad * b.sy, x1 = b.x1 + px, x2 = b.x2 - px, y1 = b.y1 + py, y2 = b.y2 - py;
    if (t.x1 < x1 - 0.75 || t.x2 > x2 + 0.75 || t.y1 < y1 - 0.75 || t.y2 > y2 + 0.75) {
      warnings.push({ kind: "text-overflow", box: b.name, text: t.str.slice(0, 60), over: { l: rel(x1 - t.x1), r: rel(t.x2 - x2), t: rel(y1 - t.y1), b: rel(t.y2 - y2) } });
    }
  }
  for (const b of AUDIT.boxes) {
    if (AUDIT.width > 0 && AUDIT.height > 0 && (b.x1 < 2 || b.y1 < 2 || b.x2 > AUDIT.width - 2 || b.y2 > AUDIT.height - 2)) {
      warnings.push({ kind: "box-offscreen", box: b.name, bounds: { x1: rel(b.x1), y1: rel(b.y1), x2: rel(b.x2), y2: rel(b.y2) } });
    }
    if (!b.parent) continue;
    const p = byId.get(b.parent); if (!p) continue;
    const px = p.pad * p.sx, py = p.pad * p.sy;
    if (b.x1 < p.x1 + px - 1 || b.x2 > p.x2 - px + 1 || b.y1 < p.y1 + py - 1 || b.y2 > p.y2 - py + 1) {
      warnings.push({ kind: "box-overflow", box: b.name, parent: p.name });
    }
  }
  const groups = new Map();
  for (const t of AUDIT.texts) {
    if (t.alpha < 0.05) continue;
    const k = t.boxId || "canvas";
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(t);
  }
  for (const [id, list] of groups) {
    const b = byId.get(id);
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], c = list[j];
      const ox = Math.min(a.x2, c.x2) - Math.max(a.x1, c.x1), oy = Math.min(a.y2, c.y2) - Math.max(a.y1, c.y1);
      if (ox > 2 && oy > 2.5) warnings.push({ kind: "text-overlap", box: b?.name || "box", a: a.str.slice(0, 40), b: c.str.slice(0, 40), overlap: { x: rel(ox), y: rel(oy) } });
    }
  }
  const seen = new Set();
  const unique = warnings.filter(w => { const k = JSON.stringify(w); if (seen.has(k)) return false; seen.add(k); return true; });
  lastAudit = { warnings: unique.slice(0, 120), warningCount: unique.length, boxCount: AUDIT.boxes.length, textCount: AUDIT.texts.length };
  return lastAudit;
}
export function getLastAudit() { return lastAudit; }

export function fontSizeOf(font = "") {
  const m = String(font).match(/(\d+(?:\.\d+)?)px/);
  return m ? parseFloat(m[1]) : 40;
}
export function fontWithSize(font, size) {
  return String(font).replace(/\d+(?:\.\d+)?px/, `${size}px`);
}
// Measure actual inked bounds (including overhang, ascenders/descenders and stroke)
// relative to the text anchor. Coordinates are in canvas space: inkLeft/inkRight are
// signed x offsets, ascent is distance above the alphabetic baseline, descent below.
export function measureInk(ctx, str, font, { stroke = false, lw = 0, align = "left" } = {}) {
  const prevFont = ctx.font, prevAlign = ctx.textAlign;
  ctx.font = font; ctx.textAlign = align;
  const m = ctx.measureText(String(str));
  const fs = fontSizeOf(font);
  const half = stroke && lw > 0 ? lw / 2 : 0;
  const abl = Number.isFinite(m.actualBoundingBoxLeft) ? m.actualBoundingBoxLeft : 0;
  const abr = Number.isFinite(m.actualBoundingBoxRight) ? m.actualBoundingBoxRight : m.width;
  const asc = Number.isFinite(m.actualBoundingBoxAscent) ? m.actualBoundingBoxAscent : fs * 0.8;
  const desc = Number.isFinite(m.actualBoundingBoxDescent) ? m.actualBoundingBoxDescent : fs * 0.2;
  ctx.font = prevFont; ctx.textAlign = prevAlign;
  const inkLeft = -abl - half;
  const inkRight = abr + half;
  return {
    width: m.width, inkLeft, inkRight, span: inkRight - inkLeft,
    ascent: asc + half, descent: desc + half, height: asc + desc + half * 2,
  };
}
export function wrapLines(ctx, text, maxW, { font = null, stroke = false, lw = 0 } = {}) {
  const words = String(text).trim().split(/\s+/).filter(Boolean); const lines = []; let cur = "";
  for (const w of words) {
    const test = cur ? cur + " " + w : w;
    if (cur && font) {
      if (measureInk(ctx, test, font, { stroke, lw, align: "left" }).span > maxW) { lines.push(cur); cur = w; } else cur = test;
    } else if (cur && ctx.measureText(test).width > maxW) { lines.push(cur); cur = w; } else cur = test;
  }
  if (cur) lines.push(cur); return lines;
}
// Draw a string inside a fixed rectangle with guaranteed inner padding, wrapping and
// font shrinking as needed. Returns the fitted layout info.
export function boxText(ctx, str, x, y, w, h, o = {}) {
  const {
    font = "600 28px Inter6", color = "#fff", align = "center", valign = "middle",
    padX = 12, padY = 8, stroke = null, lw = 0, minSize = 10,
    lineGap = 0.16, alpha = 1, shadow = null, maxLines = 6,
  } = o;
  const innerW = Math.max(1, w - padX * 2), innerH = Math.max(1, h - padY * 2);
  const baseSize = fontSizeOf(font);
  const build = (size) => {
    const f = fontWithSize(font, size);
    const lines = wrapLines(ctx, str, innerW, { font: f, stroke: !!stroke, lw });
    if (!lines.length || lines.length > maxLines) return null;
    const gap = lineGap * size;
    const metrics = lines.map(ln => measureInk(ctx, ln, f, { stroke: !!stroke, lw, align: "left" }));
    for (const m of metrics) if (m.span > innerW + 0.5) return null;
    const maxAsc = Math.max(...metrics.map(m => m.ascent));
    const maxDesc = Math.max(...metrics.map(m => m.descent));
    const lineH = maxAsc + maxDesc;
    const totalH = lines.length * lineH + gap * (lines.length - 1);
    if (totalH > innerH + 0.5) return null;
    return { font: f, size, lines, metrics, maxAsc, maxDesc, lineH, gap, totalH, maxW: Math.max(...metrics.map(m => m.span)) };
  };
  let lay = build(baseSize), size = baseSize;
  if (!lay) {
    for (let s = Math.floor(baseSize - 1); s >= minSize; s--) { const l = build(s); if (l) { lay = l; size = s; break; } }
  }
  if (!lay) {
    size = Math.min(minSize, baseSize);
    const f = fontWithSize(font, size);
    const lines = wrapLines(ctx, str, innerW, { font: f, stroke: !!stroke, lw });
    if (!lines.length) return null;
    const gap = lineGap * size;
    const metrics = lines.map(ln => measureInk(ctx, ln, f, { stroke: !!stroke, lw, align: "left" }));
    const maxAsc = Math.max(...metrics.map(m => m.ascent));
    const maxDesc = Math.max(...metrics.map(m => m.descent));
    const lineH = maxAsc + maxDesc;
    const totalH = lines.length * lineH + gap * (lines.length - 1);
    lay = { font: f, size, lines, metrics, maxAsc, maxDesc, lineH, gap, totalH, maxW: Math.max(...metrics.map(m => m.span)) };
  }
  const sx = Math.min(1, innerW / Math.max(lay.maxW, 1));
  const sy = Math.min(1, innerH / Math.max(lay.totalH, 1));
  const blockH = lay.totalH * sy;
  let top = y + padY;
  if (valign === "middle") top = y + padY + (innerH - blockH) / 2;
  else if (valign === "bottom") top = y + h - padY - blockH;
  ctx.save();
  pushBox(ctx, { x, y, w, h }, { name: "boxText", pad: Math.min(padX, padY) });
  if (alpha < 1) ctx.globalAlpha *= alpha;
  if (shadow) { ctx.shadowColor = shadow.color || "rgba(0,0,0,0.45)"; ctx.shadowBlur = shadow.blur || 10; ctx.shadowOffsetY = shadow.y || 3; }
  ctx.textBaseline = "alphabetic";
  let curY = top;
  lay.lines.forEach((ln, i) => {
    const m = lay.metrics[i];
    const lineW = m.span * sx;
    let inkLeft = x + padX;
    if (align === "center") inkLeft = x + padX + (innerW - lineW) / 2;
    else if (align === "right") inkLeft = x + w - padX - lineW;
    const baseline = curY + m.ascent * sy;
    // Draw at exact inked bounds so strokes/side-bearings can never exceed the box.
    ctx.save();
    ctx.translate(inkLeft - m.inkLeft * sx, baseline);
    ctx.scale(sx, sy);
    ctx.font = lay.font; ctx.textAlign = "left"; ctx.fillStyle = color;
    auditText(ctx, ln, 0, 0, { font: lay.font, align: "left", baseline: "alphabetic", stroke: !!stroke, lw });
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineJoin = "round"; ctx.strokeText(ln, 0, 0); }
    ctx.fillText(ln, 0, 0);
    ctx.restore();
    curY += (m.ascent + m.descent) * sy + lay.gap * sy;
  });
  ctx.restore();
  popBox();
  return { size: lay.size, lines: lay.lines, width: lay.maxW * sx, height: blockH, top };
}
export function text(ctx, str, x, y, { font = "40px Inter7", color = "#fff", align = "left", baseline = "alphabetic", alpha = 1, maxW = null, stroke = null, lw = 0, shadow = null } = {}) {
  ctx.save();
  if (alpha < 1) ctx.globalAlpha *= alpha;
  let finalFont = font;
  let squeeze = 1, measured = null;
  if (maxW) {
    const baseSize = fontSizeOf(font);
    let s = baseSize;
    // A single short label should stay legible: only shrink moderately, then squeeze.
    const minSize = Math.max(10, Math.round(baseSize * 0.55));
    measured = measureInk(ctx, str, fontWithSize(font, s), { stroke: !!stroke, lw, align: "left" });
    if (measured.span > maxW) {
      s = Math.max(minSize, Math.min(s, Math.floor(s * (maxW / measured.span) * 0.985)));
      while (true) {
        const testFont = fontWithSize(font, s);
        measured = measureInk(ctx, str, testFont, { stroke: !!stroke, lw, align: "left" });
        if (measured.span <= maxW || s <= minSize) { break; }
        s = Math.max(minSize, s - 1);
      }
    }
    finalFont = fontWithSize(font, s);
    if (measured && measured.span > maxW) squeeze = maxW / measured.span;
    ctx.font = finalFont;
    if (squeeze < 1) {
      // Keep the same anchor semantics while compressing horizontally into maxW.
      const mAligned = measureInk(ctx, str, finalFont, { stroke: !!stroke, lw, align });
      const boxLeft = align === "center" ? x - maxW / 2 : align === "right" ? x - maxW : x;
      const drawX = boxLeft - mAligned.inkLeft * squeeze;
      ctx.translate(drawX, y);
      ctx.scale(squeeze, 1);
      ctx.font = finalFont; ctx.textAlign = "left"; ctx.textBaseline = baseline; ctx.fillStyle = color;
      auditText(ctx, str, 0, 0, { font: finalFont, align: "left", baseline, stroke: !!stroke, lw });
      if (shadow) { ctx.shadowColor = shadow.color || "rgba(0,0,0,0.5)"; ctx.shadowBlur = shadow.blur || 12; ctx.shadowOffsetY = shadow.y || 4; }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineJoin = "round"; ctx.strokeText(str, 0, 0); }
      ctx.fillText(str, 0, 0);
      ctx.restore();
      return { font: finalFont, squeeze };
    }
  }
  ctx.font = finalFont; ctx.textAlign = align; ctx.textBaseline = baseline; ctx.fillStyle = color;
  auditText(ctx, str, x, y, { font: finalFont, align, baseline, stroke: !!stroke, lw });
  if (shadow) { ctx.shadowColor = shadow.color || "rgba(0,0,0,0.5)"; ctx.shadowBlur = shadow.blur || 12; ctx.shadowOffsetY = shadow.y || 4; }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineJoin = "round"; ctx.strokeText(str, x, y); }
  ctx.fillText(str, x, y);
  ctx.restore();
  return { font: finalFont, squeeze };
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

// Word-timed karaoke captions driven by kit.palette.caption tokens.
import { clamp, easeOut, rr, fillRR, readableInk } from "./draw.js";

/** Group a scene's words into short 1-2 line chunks (max `perLine` words / `maxChars` chars). */
export function buildCaptionChunks(scenes, { perLine = 4, maxChars = 24 } = {}) {
  const chunks = [];
  for (const sc of scenes) {
    const words = sc.words || [];
    let cur = [];
    let chars = 0;
    const flush = () => {
      if (cur.length) {
        chunks.push({ scene: sc.id, sceneIndex: sc.index, words: cur });
        cur = [];
        chars = 0;
      }
    };
    for (const w of words) {
      const add = w.text.length + (cur.length ? 1 : 0);
      if (cur.length && (cur.length >= perLine || chars + add > maxChars)) flush();
      cur.push(w);
      chars += w.text.length + (cur.length > 1 ? 1 : 0);
    }
    flush();
  }
  for (let i = 0; i < chunks.length; i++) {
    chunks[i].t0 = Math.max(0, chunks[i].words[0].start - 0.05);
  }
  for (let i = 0; i < chunks.length; i++) {
    const c = chunks[i];
    const next = chunks[i + 1];
    const lastEnd = c.words[c.words.length - 1].end;
    c.t1 = next ? Math.max(c.t0 + 0.15, Math.min(next.t0, lastEnd + 0.5)) : lastEnd + 1.2;
  }
  return chunks;
}

/** Binary search for the caption chunk active at time `t` (-1 when between chunks). */
export function activeChunkIndex(chunks, t) {
  let lo = 0;
  let hi = chunks.length - 1;
  let ans = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (chunks[mid].t0 <= t) {
      ans = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  if (ans < 0) return -1;
  return t <= chunks[ans].t1 ? ans : -1;
}

export function drawCaptionLine(ctx, chunk, t, o = {}) {
  if (!chunk) return;
  const {
    x = 540,
    y = 1700,
    font = "700 46px Inter, sans-serif",
    color = "#07130d",
    bg = "#ffffff",
    bgAlpha = 0.94,
    hiBg = "#d9ff53",
    hiText = "#06130f",
    outline = "#020e0b",
    style = "pill",
    padX = 24,
    padY = 14,
    radius = 24,
    maxW = 980,
    shadow = "rgba(10,25,18,0.20)",
  } = o;

  const words = chunk.words;
  ctx.save();
  ctx.font = font;
  const fs = parseFloat((font.match(/(\d+(?:\.\d+)?)px/) || [0, 46])[1]);
  const pop = easeOut(clamp((t - (chunk.words[0].start - 0.08)) / 0.16));
  const active = chunk.words.findIndex((w) => t >= w.start - 0.04 && t < w.end + 0.04);

  if (style === "chip") {
    drawChipLine(ctx, chunk, t, {
      x, y, font, color, bg, hiBg, hiText, outline, maxW, shadow, radius, padX, padY, active, pop,
    });
    ctx.restore();
    return;
  }

  const sp = ctx.measureText(" ").width;
  const ws = words.map((w) => ctx.measureText(w.text).width);
  const total = ws.reduce((a, b) => a + b, 0) + sp * (words.length - 1);
  const padW = Math.min(1, (maxW - padX * 2) / Math.max(total, 1));
  const lineH = fs * 1.12;
  const tw = total * padW;
  const bw = tw + padX * 2;
  const bh = lineH + padY * 2;
  const bx = x - bw / 2;
  const by = y - bh / 2;

  ctx.globalAlpha *= pop;
  ctx.translate(0, (1 - pop) * 10);

  const showBg = style === "pill" && bg;
  if (showBg) {
    ctx.save();
    ctx.shadowColor = shadow;
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    ctx.globalAlpha *= bgAlpha;
    fillRR(ctx, bx, by, bw, bh, radius, bg);
    ctx.restore();
  }

  ctx.translate(bx + padX, y + fs * 0.36);
  ctx.scale(padW, padW);
  const strokeW = Math.max(4, fs * 0.08);
  const activePad = 7;
  let cx = 0;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.font = font;

  words.forEach((w, i) => {
    const isActive = i === active;
    if (isActive) {
      fillRR(ctx, cx - activePad, -fs * 0.82, ws[i] + activePad * 2, fs * 1.06, Math.max(6, fs * 0.2), hiBg);
      ctx.fillStyle = hiText;
      if (style === "outline" && outline) {
        ctx.strokeStyle = outline;
        ctx.lineWidth = strokeW;
        ctx.lineJoin = "round";
        ctx.strokeText(w.text, cx, 0);
      }
      ctx.fillText(w.text, cx, 0);
    } else {
      ctx.fillStyle = color;
      if (style === "outline" && outline) {
        ctx.strokeStyle = outline;
        ctx.lineWidth = strokeW;
        ctx.lineJoin = "round";
        ctx.strokeText(w.text, cx, 0);
      }
      ctx.fillText(w.text, cx, 0);
    }
    cx += ws[i] + sp;
  });
  ctx.restore();
}

/** Per-word boxed caption ("chip" style): each word gets its own outlined chip. */
function drawChipLine(ctx, chunk, t, o) {
  const {
    x, y, font, color, bg, hiBg, hiText, outline, maxW, shadow, radius, padX, padY, active, pop,
  } = o;
  const fs = parseFloat((font.match(/(\d+(?:\.\d+)?)px/) || [0, 46])[1]);
  ctx.save();
  ctx.font = font;
  const sp = ctx.measureText(" ").width * 0.7;
  const chipPadX = Math.max(10, padX * 0.62);
  const chipPadY = Math.max(8, padY * 0.6);
  const chipH = fs * 1.08 + chipPadY * 2;
  const chipGap = fs * 0.16;
  const ws = chunk.words.map((w) => ctx.measureText(w.text).width + chipPadX * 2);

  // Wrap chips to at most 2 lines that fit inside maxW.
  const lines = [];
  let cur = [];
  let curW = 0;
  chunk.words.forEach((w, i) => {
    const add = ws[i] + (cur.length ? chipGap : 0);
    if (cur.length && curW + add > maxW) {
      lines.push({ items: cur, width: curW });
      cur = [];
      curW = 0;
    }
    cur.push(i);
    curW += ws[i] + (cur.length > 1 ? chipGap : 0);
  });
  if (cur.length) lines.push({ items: cur, width: curW });

  const totalW = Math.max(...lines.map((l) => l.width));
  const scale = Math.min(1, maxW / Math.max(totalW, 1));
  const lineH = chipH * scale + chipGap;
  const blockH = lines.length * lineH - chipGap;
  const top = y - blockH / 2;

  ctx.globalAlpha *= pop;
  ctx.translate(0, (1 - pop) * 10);

  lines.forEach((line, li) => {
    let cx = x - (line.width * scale) / 2;
    const cy = top + li * lineH;
    line.items.forEach((wi) => {
      const w = chunk.words[wi];
      const cw = ws[wi] * scale;
      const ch = chipH * scale;
      const isActive = wi === active;
      ctx.save();
      if (isActive) {
        ctx.shadowColor = "rgba(0,0,0,0.28)";
        ctx.shadowBlur = 14;
        ctx.shadowOffsetY = 5;
      }
      fillRR(ctx, cx, cy, cw, ch, Math.max(6, radius * 0.38 * scale), isActive ? hiBg : (bg || "#ffffff"));
      ctx.restore();
      fillRR(ctx, cx, cy, cw, ch, Math.max(6, radius * 0.38 * scale), null, outline || "#020e0b", Math.max(2.5, fs * 0.055));
      ctx.save();
      ctx.font = font;
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = isActive ? hiText : color;
      ctx.fillText(w.text, cx + cw / 2, cy + ch / 2 + fs * 0.36 * scale);
      ctx.restore();
      cx += cw + chipGap * scale;
    });
  });
  ctx.restore();
}

export function drawCaptions(ctx, t, timeline, kit, { W, H }) {
  const idx = activeChunkIndex(timeline.chunks, t);
  if (idx < 0) return null;
  const cap = kit.palette.caption || {};
  const style = cap.style || "pill";
  const s = Math.min(W, H) / 1080;
  const weight = (kit.typography?.display_weight || 700) >= 800 ? 800 : 700;
  const fs = Math.round(46 * s);
  const bg = cap.bg || "#ffffff";
  const hiBg = cap.highlight_bg || "#d9ff53";
  const textColor = cap.text || readableInk(bg, kit.palette.ink);
  const hiText = cap.highlight_text || readableInk(hiBg, kit.palette.ink);
  drawCaptionLine(ctx, timeline.chunks[idx], t, {
    x: W / 2,
    y: H * 0.885,
    font: `${weight} ${fs}px Inter, sans-serif`,
    color: textColor,
    bg,
    bgAlpha: 0.96,
    hiBg,
    hiText,
    outline: cap.outline || "#020e0b",
    style,
    padX: Math.round(24 * s),
    padY: Math.round(14 * s),
    radius: Math.round(24 * s),
    maxW: W * 0.88,
  });
  return timeline.chunks[idx];
}

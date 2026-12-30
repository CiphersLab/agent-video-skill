// Shared kit for the 13 skill demo renderers: caption chunking/highlighting, misc helpers.
import "./fonts.mjs";
import { clamp, lerp, smooth, easeOut, easeInOut, backOut, prog, rr, fillRR, text, boxText, wrapLines, measureInk, fontSizeOf, fontWithSize } from "./draw.mjs";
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
  if (!chunk || !chunk.words || !chunk.words.length) return;
  const rawWords = chunk.words;
  const words = rawWords.map(w => ({ ...w, text: uppercase ? w.text.toUpperCase() : w.text }));
  ctx.save();
  const fs = fontSizeOf(font);
  const hasStroke = !!stroke && lw > 0;
  const FW = ctx.canvas && ctx.canvas.width, FH = ctx.canvas && ctx.canvas.height;
  const availW = Number.isFinite(FW) && FW > 0 ? Math.min(maxW, FW - 16) : maxW;
  ctx.font = font; ctx.textAlign = "left";
  const spaceAdv = ctx.measureText(" ").width;
  const metrics = words.map(w => measureInk(ctx, w.text, font, { stroke: hasStroke, lw, align: "left" }));
  const innerW = Math.max(32, availW - padX * 2);
  const makeLine = (idx) => {
    let pos = 0, inkL = Infinity, inkR = -Infinity, asc = 0, desc = 0;
    const items = [];
    idx.forEach((wi, k) => {
      if (k > 0) pos += spaceAdv;
      const m = metrics[wi];
      items.push({ wi, pos, inkLeft: m.inkLeft, inkRight: m.inkRight });
      inkL = Math.min(inkL, pos + m.inkLeft);
      inkR = Math.max(inkR, pos + m.inkRight);
      asc = Math.max(asc, m.ascent);
      desc = Math.max(desc, m.descent);
      pos += m.width;
    });
    return { items, inkL, inkR, span: Math.max(1, inkR - inkL), asc, desc };
  };
  const allLine = makeLine(words.map((_, i) => i));
  let lines;
  // Single line only when the measured ink (including stroke) actually fits; otherwise wrap.
  if (allLine.span <= innerW) {
    lines = [allLine];
  } else {
    lines = []; let cur = [];
    for (let i = 0; i < words.length; i++) {
      const test = [...cur, i];
      if (cur.length && makeLine(test).span > innerW) { lines.push(makeLine(cur)); cur = [i]; }
      else cur = test;
    }
    if (cur.length) lines.push(makeLine(cur));
  }
  const maxSpan = Math.max(...lines.map(l => l.span));
  let scale = Math.min(1, innerW / Math.max(maxSpan, 1));
  const maxH = Number.isFinite(FH) && FH > 0 ? FH - 16 - padY * 2 : Infinity;
  const rawH = lines.reduce((a, l) => a + l.asc + l.desc, 0) + fs * 0.14 * Math.max(0, lines.length - 1);
  if (rawH * scale > maxH && rawH > 0) scale = Math.max(0.2, maxH / rawH);
  const gap = fs * 0.14 * scale;
  let contentW = 0, contentH = 0;
  lines.forEach((l, i) => {
    l.spanPx = l.span * scale; l.ascPx = l.asc * scale; l.descPx = l.desc * scale;
    contentW = Math.max(contentW, l.spanPx);
    contentH += l.ascPx + l.descPx + (i ? gap : 0);
  });
  const bw = contentW + padX * 2, bh = contentH + padY * 2;
  let bx = alignLeft ? x : x - bw / 2, by = y - bh / 2;
  if (Number.isFinite(FW) && FW > 0) bx = Math.max(8, Math.min(FW - 8 - bw, bx));
  if (Number.isFinite(FH) && FH > 0) by = Math.max(8, Math.min(FH - 8 - bh, by));
  const pop = easeOut(clamp((t - (rawWords[0].start - 0.05)) / 0.16));
  ctx.globalAlpha *= alpha * pop;
  ctx.translate(0, (1 - pop) * 10);
  if (bg) {
    if (shadow) {
      ctx.save(); ctx.shadowColor = shadow; ctx.shadowBlur = 14; ctx.shadowOffsetY = 5;
      fillRR(ctx, bx, by, bw, bh, radius, bg); ctx.restore();
    } else fillRR(ctx, bx, by, bw, bh, radius, bg);
    if (bgStroke) { rr(ctx, bx, by, bw, bh, radius); ctx.strokeStyle = bgStroke; ctx.lineWidth = 2; ctx.stroke(); }
  }
  // Geometry for every line / word in screen coordinates.
  let curTop = by + padY;
  lines.forEach((l, li) => {
    l.top = curTop; l.baseline = curTop + l.ascPx;
    l.left = bx + padX + (alignLeft ? 0 : (contentW - l.spanPx) / 2);
    l.items.forEach(it => {
      it.x0 = l.left + (it.pos + it.inkLeft - l.inkL) * scale;
      it.x1 = l.left + (it.pos + it.inkRight - l.inkL) * scale;
    });
    curTop += l.ascPx + l.descPx + gap;
  });
  const active = rawWords.findIndex(w => t >= w.start - 0.04 && t < w.end + 0.04);
  // Draw all highlights first so no highlight can cover a neighbouring glyph.
  if (activeHighlight && active >= 0 && active < words.length) {
    const guardX = bg ? Math.max(1.5, Math.min(6, padX * 0.25)) : 0;
    const guardY = bg ? Math.max(1.5, Math.min(6, padY * 0.25)) : 0;
    for (const l of lines) {
      const it = l.items.find(i => i.wi === active); if (!it) continue;
      const spacePx = spaceAdv * scale;
      const hiPadX = Math.max(1, Math.min(7, spacePx * 0.42, (bg ? Math.max(padX, 10) : 14) * 0.45));
      const hiPadY = bg ? Math.max(1, Math.min(6, padY * 0.34)) : 4;
      let x0 = it.x0 - hiPadX, x1 = it.x1 + hiPadX;
      let y0 = l.baseline - l.ascPx - hiPadY, y1 = l.baseline + l.descPx + hiPadY;
      if (bg) {
        x0 = Math.max(bx + guardX, x0); x1 = Math.min(bx + bw - guardX, x1);
        y0 = Math.max(by + guardY, y0); y1 = Math.min(by + bh - guardY, y1);
      } else {
        if (Number.isFinite(FW) && FW > 0) { x0 = Math.max(8, x0); x1 = Math.min(FW - 8, x1); }
        if (Number.isFinite(FH) && FH > 0) { y0 = Math.max(8, y0); y1 = Math.min(FH - 8, y1); }
      }
      if (x1 > x0 && y1 > y0) {
        const hr = Math.max(4, Math.min(12, (l.ascPx + l.descPx) * 0.22));
        fillRR(ctx, x0, y0, x1 - x0, y1 - y0, hr, hiBg);
      }
    }
  }
  // Draw glyphs, scaled consistently, positioned by actual inked bounds.
  lines.forEach(l => {
    ctx.save();
    ctx.translate(l.left, l.baseline);
    ctx.scale(scale, scale);
    ctx.font = font; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
    l.items.forEach(it => {
      const drawX = it.pos - l.inkL;
      const isActive = activeHighlight && it.wi === active;
      ctx.fillStyle = isActive ? hiText : color;
      if (hasStroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineJoin = "round"; ctx.strokeText(words[it.wi].text, drawX, 0); }
      ctx.fillText(words[it.wi].text, drawX, 0);
    });
    ctx.restore();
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
// ---------------------------------------------------------------- chip captions
// Every word sits in its own outlined chip; the active word fills with hiBg.
// Unspoken words in the chunk stay dimmed so the line reads as it is spoken.
export function drawChipCaptions(ctx, t, chunks, o = {}) {
  const {
    x = 540, y = 1715, font = "800 46px Inter8", color = "#10281a", bg = "#ffffff",
    hiBg = "#eaff4a", hiText = "#0c2416", outline = "#14321f", maxW = 980,
    radius = 14, alpha = 1, dimAlpha = 0.38, chipPadX = null, chipPadY = null, gap = null,
  } = o;
  const idx = activeChunkIndex(chunks, t);
  if (idx < 0) return null;
  const chunk = chunks[idx];
  const words = chunk.words;
  if (!words.length) return null;
  const fs = fontSizeOf(font);
  const padX = chipPadX ?? fs * 0.34;
  const padY = chipPadY ?? fs * 0.2;
  const chipGap = gap ?? fs * 0.16;
  ctx.save();
  ctx.font = font;
  const spaceW = ctx.measureText(" ").width;
  const adv = words.map(w => ctx.measureText(w.text).width);
  const chipW = adv.map(w => w + padX * 2);
  // Wrap chips into lines that fit maxW.
  const lines = [];
  let cur = [], curW = 0;
  for (let i = 0; i < words.length; i++) {
    const add = chipW[i] + (cur.length ? chipGap : 0);
    if (cur.length && curW + add > maxW) { lines.push({ items: cur, width: curW }); cur = []; curW = 0; }
    cur.push(i); curW += chipW[i] + (cur.length > 1 ? chipGap : 0);
  }
  if (cur.length) lines.push({ items: cur, width: curW });
  const totalW = Math.max(...lines.map(l => l.width));
  const scale = Math.min(1, maxW / Math.max(totalW, 1));
  const chipH = fs * 1.02 + padY * 2;
  const lineH = chipH * scale + chipGap;
  const blockH = lines.length * lineH - chipGap * scale;
  const pop = easeOut(clamp((t - (words[0].start - 0.05)) / 0.16));
  const active = words.findIndex(w => t >= w.start - 0.04 && t < w.end + 0.04);
  ctx.globalAlpha *= alpha * pop;
  ctx.translate(0, (1 - pop) * 10);
  let top = y - blockH / 2;
  const scaledFont = fontWithSize(font, Math.max(10, Math.round(fs * scale)));
  lines.forEach((line) => {
    let cx = x - (line.width * scale) / 2;
    line.items.forEach((wi) => {
      const w = words[wi];
      const cw = chipW[wi] * scale, ch = chipH * scale;
      const isActive = wi === active;
      const spoken = t >= w.start - 0.04;
      ctx.save();
      if (isActive) { ctx.shadowColor = "rgba(8,24,14,0.25)"; ctx.shadowBlur = 12; ctx.shadowOffsetY = 4; }
      fillRR(ctx, cx, top, cw, ch, radius, isActive ? hiBg : bg);
      ctx.restore();
      rr(ctx, cx, top, cw, ch, radius); ctx.strokeStyle = outline; ctx.lineWidth = Math.max(2.5, fs * 0.055); ctx.stroke();
      ctx.save();
      if (!isActive && !spoken) ctx.globalAlpha *= dimAlpha;
      boxText(ctx, w.text, cx, top, cw, ch, {
        font: scaledFont, color: isActive ? hiText : color, align: "center", valign: "middle",
        padX: Math.max(2, 3 * scale), padY: Math.max(2, 3 * scale), minSize: 8, maxLines: 1,
      });
      ctx.restore();
      cx += cw + chipGap * scale;
    });
    top += lineH;
  });
  ctx.restore();
  return chunk;
}

// --------------------------------------------------------------- inline captions
// Plain sentence text with the active/key word boxed inline (no capsule).
export function drawInlineCaptions(ctx, t, chunks, o = {}) {
  const {
    x = 540, y = 1700, font = "800 46px Inter8", color = "#ffffff", hiBg = "#3ee07a",
    hiText = "#06130c", maxW = 960, alpha = 1, futureAlpha = 0.3, padX = 7, padY = 5,
    radius = 9, align = "center", textShadow = null,
  } = o;
  const idx = activeChunkIndex(chunks, t);
  if (idx < 0) return null;
  const chunk = chunks[idx];
  const words = chunk.words;
  if (!words.length) return null;
  ctx.save();
  let fs = fontSizeOf(font);
  ctx.font = fontWithSize(font, fs);
  const spaceW = ctx.measureText(" ").width;
  const mkLines = (size) => {
    const f = fontWithSize(font, size);
    const adv = words.map(w => measureInk(ctx, w.text, f, { align: "left" }).width);
    const sp = spaceW * (size / fs);
    const lines = []; let cur = [], curW = 0;
    for (let i = 0; i < words.length; i++) {
      const add = adv[i] + (cur.length ? sp : 0);
      if (cur.length && curW + add > maxW) { lines.push({ items: cur, width: curW }); cur = []; curW = 0; }
      cur.push(i); curW += adv[i] + (cur.length > 1 ? sp : 0);
    }
    if (cur.length) lines.push({ items: cur, width: curW });
    return { lines, adv, sp, maxLineW: Math.max(...lines.map(l => l.width)) };
  };
  let lay = mkLines(fs);
  if (lay.maxLineW > maxW) {
    fs = Math.max(10, Math.floor(fs * (maxW / lay.maxLineW) * 0.99));
    lay = mkLines(fs);
  }
  const active = words.findIndex(w => t >= w.start - 0.04 && t < w.end + 0.04);
  const lineH = fs * 1.18;
  const pop = easeOut(clamp((t - (words[0].start - 0.05)) / 0.16));
  ctx.globalAlpha *= alpha * pop;
  ctx.translate(0, (1 - pop) * 10);
  const f = fontWithSize(font, fs);
  const topLineY = y - ((lay.lines.length - 1) * lineH) / 2 + fs * 0.36;
  lay.lines.forEach((line, li) => {
    const ly = topLineY + li * lineH;
    let cx = align === "left" ? x : x - line.width / 2;
    line.items.forEach((wi) => {
      const w = words[wi];
      const aw = lay.adv[wi];
      const isActive = wi === active;
      const spoken = t >= w.start - 0.04;
      ctx.save();
      if (!isActive && !spoken) ctx.globalAlpha *= futureAlpha;
      if (isActive) {
        fillRR(ctx, cx - padX, ly - fs * 0.86 - padY, aw + padX * 2, fs * 1.12 + padY * 2, radius, hiBg);
        text(ctx, w.text, cx, ly, { font: f, color: hiText });
      } else {
        text(ctx, w.text, cx, ly, { font: f, color, shadow: textShadow });
      }
      ctx.restore();
      cx += aw + lay.sp;
    });
  });
  ctx.restore();
  return chunk;
}
export function paperNoise(ctx, W, H, alpha = 0.06) {
  // deterministic dotted grain (cheap)
  ctx.save(); ctx.globalAlpha = alpha;
  for (let i = 0; i < 900; i++) { const x = (i * 97.13 + 13) % W, y = (i * 57.71 + 29) % H; ctx.fillStyle = i % 3 ? "#000" : "#fff"; ctx.fillRect(x, y, 2 + (i % 3), 1 + (i % 2)); }
  ctx.restore();
}

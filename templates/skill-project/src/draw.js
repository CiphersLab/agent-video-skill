// Shared Canvas 2D helpers for the skill project starter.
// Keep visuals deterministic: helpers never read wall-clock time or Math.random.

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (x) => {
  x = clamp(x);
  return x * x * (3 - 2 * x);
};
export const easeOut = (x) => {
  x = clamp(x);
  return 1 - Math.pow(1 - x, 3);
};
export const easeInOut = (x) => {
  x = clamp(x);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
export const backOut = (x) => {
  x = clamp(x);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
export const prog = (t, t0, dur) => clamp((t - t0) / Math.max(dur, 1e-6));

export function rr(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function fillRR(ctx, x, y, w, h, r, fill, stroke = null, lw = 2) {
  rr(ctx, x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}

export function circle(ctx, x, y, r, fill, stroke = null, lw = 2) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}

export function line(ctx, x1, y1, x2, y2, color, lw = 2) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.stroke();
  ctx.restore();
}

export function wrapLines(ctx, str, maxW) {
  const words = String(str ?? "").split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = "";
  for (const w of words) {
    const test = cur ? cur + " " + w : w;
    if (cur && ctx.measureText(test).width > maxW) {
      lines.push(cur);
      cur = w;
    } else {
      cur = test;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

// ---------------------------------------------------------- visual QA audit
// Canvas drawing is instrumented so the pre-render QA gate can prove that
// labels/pills/cards/bubbles/captions keep ink inside their container with
// padding and never collide with sibling text. No-op outside the browser.
const AUDIT = { active: false, texts: [], boxes: [], stack: [], nextId: 1 };

function transformOf(ctx) {
  if (typeof ctx.getTransform === "function") {
    const m = ctx.getTransform();
    return { a: m.a, b: m.b, c: m.c, d: m.d, e: m.e, f: m.f };
  }
  return { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
}

function mapQuad(m, x, y, w, h) {
  const pts = [
    [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f],
    [m.a * (x + w) + m.c * y + m.e, m.b * (x + w) + m.d * y + m.f],
    [m.a * (x + w) + m.c * (y + h) + m.e, m.b * (x + w) + m.d * (y + h) + m.f],
    [m.a * x + m.c * (y + h) + m.e, m.b * x + m.d * (y + h) + m.f],
  ];
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  return { x1: Math.min(...xs), y1: Math.min(...ys), x2: Math.max(...xs), y2: Math.max(...ys) };
}

export function beginAudit(width = 0, height = 0) {
  AUDIT.active = true;
  AUDIT.width = width;
  AUDIT.height = height;
  AUDIT.texts = [];
  AUDIT.boxes = [];
  AUDIT.stack = [];
  AUDIT.nextId = 1;
}

export function pushBox(ctx, rect, meta = {}) {
  if (!AUDIT.active) return null;
  const { x, y, w, h } = rect;
  const m = transformOf(ctx);
  const r = mapQuad(m, x, y, w, h);
  const sx = Math.hypot(m.a, m.b) || 1;
  const sy = Math.hypot(m.c, m.d) || 1;
  const id = AUDIT.nextId++;
  const parent = AUDIT.stack.length ? AUDIT.stack[AUDIT.stack.length - 1] : null;
  const box = {
    id, name: meta.name || "box", parent, pad: meta.pad ?? 0,
    x1: r.x1, y1: r.y1, x2: r.x2, y2: r.y2, sx, sy,
  };
  AUDIT.boxes.push(box);
  AUDIT.stack.push(id);
  return id;
}

export function popBox() {
  if (AUDIT.active) AUDIT.stack.pop();
}

export function auditText(ctx, str, x, y, o = {}) {
  if (!AUDIT.active) return;
  const {
    font = "700 40px Inter, sans-serif", align = "left", baseline = "alphabetic",
    stroke = null, lw = 0,
  } = o;
  const textStr = String(str ?? "");
  if (!textStr.trim()) return;
  const fs = parseFloat(String(font).match(/(\d+(?:\.\d+)?)px/)?.[1] || "40");
  const extra = stroke && lw > 0 ? lw / 2 : 0;
  ctx.save();
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  const m = ctx.measureText(textStr);
  ctx.restore();
  let x1, x2, top, bottom;
  const hasInk = Number.isFinite(m.actualBoundingBoxAscent) && Number.isFinite(m.actualBoundingBoxDescent)
    && Number.isFinite(m.actualBoundingBoxLeft) && Number.isFinite(m.actualBoundingBoxRight);
  if (hasInk) {
    x1 = x - m.actualBoundingBoxLeft - extra;
    x2 = x + m.actualBoundingBoxRight + extra;
    top = y - m.actualBoundingBoxAscent - extra;
    bottom = y + m.actualBoundingBoxDescent + extra;
  } else {
    const w = m.width;
    x1 = align === "center" ? x - w / 2 - extra : align === "right" || align === "end" ? x - w - extra : x - extra;
    x2 = align === "center" ? x + w / 2 + extra : align === "right" || align === "end" ? x + extra : x + w + extra;
    if (baseline === "middle") { top = y - fs * 0.55; bottom = y + fs * 0.45; }
    else if (baseline === "top" || baseline === "hanging") { top = y; bottom = y + fs; }
    else if (baseline === "bottom" || baseline === "ideographic") { top = y - fs; bottom = y; }
    else { top = y - fs * 0.86; bottom = y + fs * 0.3; }
    top -= extra; bottom += extra;
  }
  const m2 = transformOf(ctx);
  const r = mapQuad(m2, x1, top, Math.max(0.01, x2 - x1), Math.max(0.01, bottom - top));
  AUDIT.texts.push({
    str: textStr, boxId: AUDIT.stack.length ? AUDIT.stack[AUDIT.stack.length - 1] : null,
    x1: r.x1, y1: r.y1, x2: r.x2, y2: r.y2, font, size: fs,
    advance: m.width,
    alpha: ctx.globalAlpha,
  });
}

export function endAudit() {
  if (!AUDIT.active) return { warnings: [], boxCount: 0, textCount: 0 };
  AUDIT.active = false;
  const byId = new Map(AUDIT.boxes.map((b) => [b.id, b]));
  const warnings = [];
  const rel = (v) => Math.round(v * 10) / 10;
  for (const t of AUDIT.texts) {
    if (t.alpha < 0.02) continue;
    if (AUDIT.width > 0 && AUDIT.height > 0) {
      if (t.x1 < 2 || t.y1 < 2 || t.x2 > AUDIT.width - 2 || t.y2 > AUDIT.height - 2) {
        warnings.push({
          kind: "text-offscreen", text: t.str.slice(0, 60),
          bounds: { x1: rel(t.x1), y1: rel(t.y1), x2: rel(t.x2), y2: rel(t.y2) },
          canvas: { w: AUDIT.width, h: AUDIT.height },
        });
      }
    }
    if (!t.boxId) {
      if (t.size < 8.5) warnings.push({ kind: "text-too-small", box: "canvas", text: t.str.slice(0, 60), size: rel(t.size) });
      continue;
    }
    const b = byId.get(t.boxId);
    if (!b) continue;
    const px = b.pad * b.sx, py = b.pad * b.sy;
    const x1 = b.x1 + px, x2 = b.x2 - px, y1 = b.y1 + py, y2 = b.y2 - py;
    if (t.x1 < x1 - 0.75 || t.x2 > x2 + 0.75 || t.y1 < y1 - 0.75 || t.y2 > y2 + 0.75) {
      warnings.push({
        kind: "text-overflow", box: b.name, text: t.str.slice(0, 60),
        over: { l: rel(x1 - t.x1), r: rel(t.x2 - x2), t: rel(y1 - t.y1), b: rel(t.y2 - y2) },
      });
    }
    if (t.size < 8.5) warnings.push({ kind: "text-too-small", box: b.name, text: t.str.slice(0, 60), size: rel(t.size) });
  }
  // Box inside parent box (nested pills / chips / buttons).
  for (const b of AUDIT.boxes) {
    if (!AUDIT.width && !AUDIT.height) continue;
    if (AUDIT.width > 0 && AUDIT.height > 0 && !b.parent) {
      if (b.x1 < 2 || b.y1 < 2 || b.x2 > AUDIT.width - 2 || b.y2 > AUDIT.height - 2) {
        warnings.push({ kind: "box-offscreen", box: b.name, bounds: { x1: rel(b.x1), y1: rel(b.y1), x2: rel(b.x2), y2: rel(b.y2) } });
      }
    }
    if (!b.parent) continue;
    const p = byId.get(b.parent);
    if (!p || p.name === "phone-screen") continue;
    const px = p.pad * p.sx, py = p.pad * p.sy;
    if (b.x1 < p.x1 + px - 1 || b.x2 > p.x2 - px + 1 || b.y1 < p.y1 + py - 1 || b.y2 > p.y2 - py + 1) {
      warnings.push({ kind: "box-overflow", box: b.name, parent: p.name });
    }
  }
  // Sibling text collisions within the same container (and unboxed canvas text).
  const groups = new Map();
  for (const t of AUDIT.texts) {
    if (t.alpha < 0.05) continue;
    const key = t.boxId || "canvas";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(t);
  }
  for (const [id, list] of groups) {
    const b = byId.get(id);
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i], c = list[j];
        const ox = Math.min(a.x2, c.x2) - Math.max(a.x1, c.x1);
        const oy = Math.min(a.y2, c.y2) - Math.max(a.y1, c.y1);
        if (ox > 1.5 && oy > 1.5) {
          warnings.push({
            kind: "text-overlap", box: b?.name || "box",
            a: a.str.slice(0, 40), b: c.str.slice(0, 40),
            overlap: { x: rel(ox), y: rel(oy) },
          });
        }
      }
    }
  }
  const seen = new Set();
  const unique = warnings.filter((w) => {
    const k = JSON.stringify(w);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  lastAudit = {
    warnings: unique.slice(0, 120),
    warningCount: unique.length,
    boxCount: AUDIT.boxes.length,
    textCount: AUDIT.texts.length,
  };
  return lastAudit;
}

let lastAudit = null;
export function getLastAudit() { return lastAudit; }

export function fitFont(ctx, str, baseFont, maxW, minPx = 10) {
  let size = parseFloat(String(baseFont).match(/(\d+(?:\.\d+)?)px/)?.[1] || "40");
  let useFont = baseFont;
  ctx.save();
  ctx.font = useFont;
  while (size > minPx && ctx.measureText(str).width > maxW) {
    size -= 1;
    useFont = baseFont.replace(/\d+(?:\.\d+)?px/, `${size}px`);
    ctx.font = useFont;
  }
  const width = ctx.measureText(str).width;
  ctx.restore();
  return { font: useFont, size, width };
}

export function text(ctx, str, x, y, opts = {}) {
  const {
    font = "700 40px Inter, sans-serif",
    color = "#fff",
    align = "left",
    baseline = "alphabetic",
    alpha = 1,
    maxW = null,
    stroke = null,
    lw = 0,
    shadow = null,
  } = opts;
  ctx.save();
  if (alpha < 1) ctx.globalAlpha *= alpha;
  let useFont = font;
  if (maxW) {
    const fit = fitFont(ctx, str, font, maxW, 8);
    useFont = fit.font;
  }
  ctx.font = useFont;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillStyle = color;
  if (shadow) {
    ctx.shadowColor = shadow.color || "rgba(0,0,0,0.35)";
    ctx.shadowBlur = shadow.blur || 12;
    ctx.shadowOffsetY = shadow.y || 4;
  }
  auditText(ctx, str, x, y, { font: useFont, align, baseline, stroke, lw });
  if (stroke && lw > 0) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.lineJoin = "round";
    ctx.strokeText(str, x, y);
  }
  ctx.fillText(str, x, y);
  ctx.restore();
}

/** '#rrggbb' + alpha -> rgba(). Returns the input unchanged if not a 6-digit hex. */
export function hexA(hex, alpha = 1) {
  if (typeof hex !== "string" || !/^#[0-9a-fA-F]{6}$/.test(hex)) return hex;
  const h = hex.slice(1);
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${clamp(alpha)})`;
}

function lum(hex) {
  if (typeof hex !== "string" || !/^#[0-9a-fA-F]{6}$/.test(hex)) return 0;
  const h = hex.slice(1);
  const channels = [0, 2, 4].map((i) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

/** Pick `preferred` when it contrasts with `bg`, otherwise a safe light/dark fallback. */
export function readableInk(bg, preferred, light = "#f4fff9", dark = "#08150f") {
  const bgL = lum(bg);
  const prefL = lum(preferred);
  const lightPreferred = bgL < 0.42;
  if (typeof preferred === "string" && (lightPreferred ? prefL > 0.45 : prefL < 0.45)) return preferred;
  if (preferred && /^#[0-9a-fA-F]{6}$/.test(preferred)) {
    // Preferred is close to the background — switch polarity.
    return lightPreferred ? light : dark;
  }
  return lightPreferred ? light : dark;
}

export function easeFade(t, t0, dur = 0.4) {
  const p = prog(t, t0, dur);
  return { p, alpha: easeOut(p), y: (1 - easeOut(p)) * 18 };
}

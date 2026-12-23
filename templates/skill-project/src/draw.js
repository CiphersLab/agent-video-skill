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
    let size = parseFloat(font.match(/(\d+(?:\.\d+)?)px/)?.[1] || "40");
    ctx.font = useFont;
    while (size > 8 && ctx.measureText(str).width > maxW) {
      size -= 1;
      useFont = font.replace(/\d+(?:\.\d+)?px/, `${size}px`);
      ctx.font = useFont;
    }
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

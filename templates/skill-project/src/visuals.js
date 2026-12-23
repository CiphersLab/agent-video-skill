// Default Stage 3 visual for the starter: a brand-kit-driven beat card with
// headline swap, progress, beat dots, CTA pill and karaoke captions.
//
// Every skill project should keep the deterministic signature
//   drawScene(ctx, t, state)
// and replace/extend this file with its own style primer (3D, chat UI, maps...).
// state = { W, H, project, timeline, kit, scenes, chunks }
import { clamp, lerp, smooth, easeOut, backOut, prog, fillRR, circle, line, wrapLines, text, hexA, readableInk } from "./draw.js";
import { drawCaptions } from "./captions.js";

function drawBackdrop(ctx, t, { W, H, kit, scene }) {
  const P = kit.palette;
  const stops = P.backdrop?.scene_overrides?.[scene.id] || P.backdrop?.stops || ["#fcfff4", "#eefbe1", "#dbf5c0", "#c6eda4"];
  const cx = W / 2;
  const cy = H * 0.44;
  const radius = Math.max(W, H) * 0.78;
  const g = ctx.createRadialGradient(cx, cy, Math.min(W, H) * 0.04, cx, cy, radius);
  const positions = stops.length === 4 ? [0, 0.38, 0.72, 1] : stops.map((_, i) => i / Math.max(1, stops.length - 1));
  stops.forEach((c, i) => g.addColorStop(positions[i], c));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Soft drifting orbs in brand accents (deterministic function of t).
  const s = Math.min(W, H) / 1080;
  ctx.save();
  ctx.globalAlpha = 0.12;
  circle(ctx, W * 0.16 + Math.sin(t * 0.35) * 20 * s, H * 0.3 + Math.cos(t * 0.28) * 16 * s, 260 * s, P.primary);
  ctx.globalAlpha = 0.14;
  circle(ctx, W * 0.85 + Math.cos(t * 0.3) * 18 * s, H * 0.68 + Math.sin(t * 0.24) * 22 * s, 220 * s, P.accent);
  ctx.restore();

  // Concentric rings behind the card.
  ctx.save();
  const ink = readableInk(stops[0], P.ink);
  ctx.strokeStyle = hexA(ink, 0.07);
  ctx.lineWidth = 2 * s;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(W / 2, H * 0.48, (280 + i * 110) * s + Math.sin(t * 0.5 + i) * 6 * s, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  return {
    stops,
    ink: readableInk(stops[Math.min(1, stops.length - 1)], P.ink),
    surfaceInk: readableInk(P.surface, "#f4fff9"),
  };
}

function drawHeadline(ctx, t, { W, H, kit, project, scene, ink, s }) {
  const localT = Math.max(0, t - scene.start);
  const alpha = easeOut(clamp(localT / 0.35));
  const dy = (1 - alpha) * 18 * s;

  // Brand tag
  const brandName = String(kit.name || "Brand kit").split(/[(:—]/)[0].trim();
  const topY = H * 0.045;
  ctx.save();
  ctx.globalAlpha = 0.72 * easeOut(clamp((localT + 0.2) / 0.4));
  text(ctx, brandName.toUpperCase(), W / 2, topY + dy, {
    font: `700 ${Math.round(21 * s)}px Inter, sans-serif`,
    color: ink,
    align: "center",
  });
  ctx.restore();

  // Small accent rule above headline
  ctx.save();
  ctx.globalAlpha = alpha * 0.9;
  fillRR(ctx, W / 2 - 26 * s, topY + 16 * s + dy, 52 * s, 5 * s, 2.5 * s, kit.palette.primary);
  ctx.restore();

  // Scene headline (or project title fallback)
  const headline = scene.headline || project.title || "";
  const font = `800 ${Math.round(52 * s)}px Inter, sans-serif`;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = font;
  const maxW = W - 130 * s;
  const lines = wrapLines(ctx, headline, maxW).slice(0, 2);
  const lineH = 60 * s;
  lines.forEach((ln, i) => {
    text(ctx, ln, W / 2, topY + 72 * s + dy + i * lineH, { font, color: ink, align: "center", maxW });
  });
  ctx.restore();
  return lines.length;
}

function drawBeatCard(ctx, t, { W, H, kit, project, timeline, scene, sceneCount, ink, surfaceInk, s }) {
  const P = kit.palette;
  const cw = Math.min(W * 0.78, 900 * s);
  const ch = Math.min(H * 0.35, 430 * s);
  const cx = W / 2;
  const cy = H * 0.485;
  const x = cx - cw / 2;
  const y = cy - ch / 2;

  const enter = easeOut(prog(t, scene.start, 0.45));
  const scale = lerp(0.965, 1, enter);
  const alpha = enter;
  const dy = (1 - enter) * 26 * s;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy + dy);
  ctx.scale(scale, scale);
  ctx.translate(-cx, -cy);

  // Card body
  ctx.save();
  ctx.shadowColor = "rgba(4, 18, 12, 0.28)";
  ctx.shadowBlur = 34 * s;
  ctx.shadowOffsetY = 16 * s;
  fillRR(ctx, x, y, cw, ch, 34 * s, P.surface);
  ctx.restore();
  fillRR(ctx, x, y, cw, ch, 34 * s, null, hexA(P.primary, 0.5), 2.5 * s);

  // Top accent stripe
  ctx.save();
  fillRR(ctx, x + 34 * s, y + 28 * s, 64 * s, 6 * s, 3 * s, P.primary);
  fillRR(ctx, x + 106 * s, y + 28 * s, 24 * s, 6 * s, 3 * s, P.accent);
  ctx.restore();

  // Index badge + scene id
  const badgeFont = `700 ${Math.round(22 * s)}px Inter, sans-serif`;
  const idxLabel = `${String(scene.index + 1).padStart(2, "0")} / ${String(sceneCount).padStart(2, "0")}`;
  ctx.font = badgeFont;
  const badgeW = ctx.measureText(idxLabel).width + 30 * s;
  const bx = x + 36 * s;
  const by = y + 58 * s;
  fillRR(ctx, bx, by, badgeW, 38 * s, 19 * s, P.primary);
  text(ctx, idxLabel, bx + badgeW / 2, by + 26 * s, {
    font: badgeFont,
    color: readableInk(P.primary, P.ink, "#ffffff", "#05140d"),
    align: "center",
  });

  const tagLabel = String(scene.id || "beat").replace(/[_-]+/g, " ").toUpperCase();
  text(ctx, tagLabel, bx + badgeW + 16 * s, by + 26 * s, {
    font: `600 ${Math.round(20 * s)}px Inter, sans-serif`,
    color: hexA(surfaceInk, 0.62),
  });

  // Time range (right)
  const fmt = (sec) => {
    const m = Math.floor(sec / 60);
    const ss = (sec - m * 60).toFixed(1).padStart(4, "0");
    return `${m}:${ss}`;
  };
  text(ctx, `${fmt(scene.start)} – ${fmt(scene.speech_end)}`, x + cw - 36 * s, by + 26 * s, {
    font: `600 ${Math.round(20 * s)}px Inter, sans-serif`,
    color: hexA(surfaceInk, 0.55),
    align: "right",
  });

  // Beat visual note (or narration fallback)
  const body = scene.action || scene.visual || scene.text || "";
  const bodyFont = `700 ${Math.round(40 * s)}px Inter, sans-serif`;
  ctx.save();
  ctx.font = bodyFont;
  const bodyMaxW = cw - 76 * s;
  const lines = wrapLines(ctx, body, bodyMaxW).slice(0, 3);
  const lineH = 52 * s;
  const bodyTop = y + 142 * s;
  lines.forEach((ln, i) => {
    text(ctx, ln, x + 38 * s, bodyTop + i * lineH, {
      font: bodyFont,
      color: surfaceInk,
      maxW: bodyMaxW,
    });
  });
  ctx.restore();

  // Progress bar
  const barX = x + 38 * s;
  const barY = y + ch - 62 * s;
  const barW = cw - 76 * s;
  const barH = 10 * s;
  const span = Math.max(0.4, scene.speech_end - scene.start);
  const p = clamp((t - scene.start) / span);
  fillRR(ctx, barX, barY, barW, barH, barH / 2, hexA(surfaceInk, 0.14));
  if (p > 0.005) {
    const g = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    g.addColorStop(0, P.primary);
    g.addColorStop(1, P.accent);
    fillRR(ctx, barX, barY, Math.max(barH, barW * p), barH, barH / 2, g);
    circle(ctx, barX + Math.max(barH / 2, barW * p), barY + barH / 2, 8 * s, "#ffffff", hexA(P.primary, 0.9), 2 * s);
  }

  // Beat dots under the card
  const dotsY = y + ch + 42 * s;
  const gap = 30 * s;
  const dotsX = cx - ((sceneCount - 1) * gap) / 2;
  for (let i = 0; i < sceneCount; i++) {
    const active = i === scene.index;
    const done = i < scene.index;
    circle(ctx, dotsX + i * gap, dotsY, (active ? 9 : 6) * s, active ? P.primary : done ? hexA(P.primary, 0.55) : hexA(ink, 0.22));
  }

  ctx.restore();
}

function drawCta(ctx, t, { W, H, kit, project, timeline, s, ink }) {
  const scenes = timeline.scenes;
  const last = scenes[scenes.length - 1];
  if (!last) return;
  const appearAt = last.start + Math.max(0.35, (last.speech_end - last.start) * 0.48);
  const p = prog(t, appearAt, 0.4);
  if (p <= 0) return;
  const keyword = project.cta_keyword || kit.defaults?.cta_keyword || "READY";
  const label = `Comment ${keyword}`;
  const font = `800 ${Math.round(34 * s)}px Inter, sans-serif`;
  ctx.save();
  ctx.font = font;
  const tw = ctx.measureText(label).width;
  const padX = 34 * s;
  const bh = 68 * s;
  const bw = tw + padX * 2;
  const cx = W / 2;
  const cy = H * 0.75;
  const pop = backOut(p);
  ctx.globalAlpha = clamp(p * 2.2);
  ctx.translate(cx, cy);
  ctx.scale(lerp(0.78, 1, pop), lerp(0.78, 1, pop));
  ctx.translate(0, (1 - easeOut(p)) * 18 * s);
  ctx.save();
  ctx.shadowColor = "rgba(4, 18, 12, 0.24)";
  ctx.shadowBlur = 22 * s;
  ctx.shadowOffsetY = 9 * s;
  fillRR(ctx, -bw / 2, -bh / 2, bw, bh, bh / 2, kit.palette.highlight || kit.palette.accent);
  ctx.restore();
  fillRR(ctx, -bw / 2, -bh / 2, bw, bh, bh / 2, null, hexA(ink, 0.18), 2 * s);
  text(ctx, label, 0, 12 * s, {
    font,
    color: readableInk(kit.palette.highlight || kit.palette.accent, kit.palette.ink, "#ffffff", "#08150f"),
    align: "center",
  });
  ctx.restore();
}

export function drawScene(ctx, t, state) {
  const { W, H, project, timeline, kit } = state;
  const scene = timeline.sceneAt(t) || timeline.scenes[0];
  if (!scene) return;
  const s = Math.min(W, H) / 1080;

  ctx.save();
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = kit.palette.backdrop?.stops?.[0] || "#ffffff";
  ctx.fillRect(0, 0, W, H);

  const { ink, surfaceInk } = drawBackdrop(ctx, t, { W, H, kit, scene });
  drawHeadline(ctx, t, { W, H, kit, project, scene, ink, s });
  drawBeatCard(ctx, t, {
    W,
    H,
    kit,
    project,
    timeline,
    scene,
    sceneCount: timeline.scenes.length,
    ink,
    surfaceInk,
    s,
  });
  drawCta(ctx, t, { W, H, kit, project, timeline, s, ink });
  drawCaptions(ctx, t, timeline, kit, { W, H });
  ctx.restore();
}

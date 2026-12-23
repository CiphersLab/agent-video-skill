// Zack D. Films-style clean 3D PBR visual explainer — What Happens If You Never Brush Your Teeth? (9:16)
import { clamp, lerp, smooth, easeOut, easeInOut, backOut, prog, rr, fillRR, text, wrapLines, captionChunks, drawCaptions, sceneTimes, wordTime, star, arrow, lin, rad, circle, line, poly, hexA } from "../../lib/kit.mjs";
const W = 1080, H = 1920;
const MINT = "#2be3a4", AMBER = "#ffc24b", INK = "#03140f", CREAM = "#eef7f2";
const CH = [];
function bgStudio(ctx, t, tint = "emerald") {
  const g = ctx.createRadialGradient(540, 720, 60, 540, 900, 1150);
  if (tint === "emerald") { g.addColorStop(0, "#0e4a39"); g.addColorStop(0.42, "#06281e"); g.addColorStop(1, "#020d0a"); }
  else { g.addColorStop(0, "#123a4c"); g.addColorStop(0.45, "#07212b"); g.addColorStop(1, "#020b0e"); }
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // floor glow ellipse
  const fg = ctx.createRadialGradient(540, 1500, 20, 540, 1500, 520); fg.addColorStop(0, hexA(MINT, 0.22)); fg.addColorStop(1, hexA(MINT, 0));
  ctx.save(); ctx.translate(540, 1500); ctx.scale(1, 0.3); ctx.translate(-540, -1500); ctx.fillStyle = fg; ctx.fillRect(0, 900, W, 1400); ctx.restore();
  // bokeh
  for (let i = 0; i < 12; i++) { const x = (i * 211 + 90) % W, y = 250 + ((i * 337) % 1100), r = 18 + (i % 4) * 14; circle(ctx, x + Math.sin(t * 0.3 + i) * 12, y + Math.cos(t * 0.25 + i * 2) * 10, r, hexA(i % 3 ? MINT : "#8fd8ff", 0.06)); }
}
function toothPath(ctx) {
  ctx.beginPath();
  ctx.moveTo(-83, 210); ctx.bezierCurveTo(-120, 165, -138, 70, -118, -10); ctx.bezierCurveTo(-104, -74, -52, -96, -18, -72);
  ctx.quadraticCurveTo(0, -60, 18, -72); ctx.bezierCurveTo(52, -96, 104, -74, 118, -10); ctx.bezierCurveTo(138, 70, 120, 165, 83, 210);
  ctx.bezierCurveTo(64, 226, 48, 200, 42, 140); ctx.bezierCurveTo(36, 74, 20, 26, 0, 26); ctx.bezierCurveTo(-20, 26, -36, 74, -42, 140);
  ctx.bezierCurveTo(-48, 200, -64, 226, -83, 210); ctx.closePath();
}
function toothShape(ctx, x, y, s, { shade = "#f2faf6", dark = "#b8d4c8", topLight = "#ffffff" } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.save(); ctx.shadowColor = "rgba(0,0,0,0.45)"; ctx.shadowBlur = 40; ctx.shadowOffsetY = 26;
  toothPath(ctx);
  const g = ctx.createLinearGradient(-120, -90, 120, 220); g.addColorStop(0, topLight); g.addColorStop(0.45, shade); g.addColorStop(1, dark);
  ctx.fillStyle = g; ctx.fill(); ctx.restore();
  ctx.save(); toothPath(ctx); ctx.clip();
  const rg = ctx.createRadialGradient(-30, -30, 10, -10, -10, 190); rg.addColorStop(0, "rgba(255,255,255,0.9)"); rg.addColorStop(0.3, "rgba(255,255,255,0.12)"); rg.addColorStop(1, "rgba(80,140,120,0.28)");
  ctx.fillStyle = rg; ctx.fillRect(-160, -130, 320, 400);
  ctx.strokeStyle = "rgba(120,160,145,0.4)"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, -58); ctx.quadraticCurveTo(4, -20, 0, 20); ctx.stroke();
  ctx.restore();
  ctx.save(); ctx.strokeStyle = hexA(MINT, 0.55); ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-112, -20); ctx.bezierCurveTo(-98, -80, -48, -98, -16, -74); ctx.stroke(); ctx.restore();
  ctx.restore();
}
function sparkle(ctx, x, y, s, a = 1) { ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.fillStyle = "#fff"; ctx.beginPath(); for (let i = 0; i < 8; i++) { const ang = i * Math.PI / 4, rr2 = i % 2 ? s * 0.25 : s; ctx.lineTo(Math.cos(ang) * rr2, Math.sin(ang) * rr2); } ctx.closePath(); ctx.fill(); ctx.restore(); }
function label(ctx, str, x, y, col = MINT) { ctx.save(); ctx.font = "700 28px Inter8"; const w = ctx.measureText(str).width + 40; fillRR(ctx, x - w / 2, y - 26, w, 52, 26, hexA("#02130e", 0.78), hexA(col, 0.55), 2.5); text(ctx, str, x, y + 10, { font: "700 28px Inter8", color: col, align: "center" }); ctx.restore(); }
export default {
  width: W, height: H,
  draw(ctx, t, T) {
    if (!CH.length) CH.push(...captionChunks(T, { perLine: 2, maxChars: 13 }));
    const [h0, h1] = sceneTimes(T, "hook"), [p0, p1] = sceneTimes(T, "plaque"), [e0, e1] = sceneTimes(T, "erosion"), [f0, f1] = sceneTimes(T, "finish");
    bgStudio(ctx, t, t >= p0 && t < e1 ? "emerald" : "emerald");
    // pedestal + rings
    const pr = 1 + 0.02 * Math.sin(t * 2);
    ctx.save(); ctx.translate(540, 1410); ctx.scale(1, 0.26); ctx.fillStyle = "rgba(0,0,0,0.45)"; ctx.beginPath(); ctx.arc(0, 0, 300, 0, 6.28); ctx.fill(); ctx.restore();
    for (let i = 0; i < 3; i++) { ctx.save(); ctx.strokeStyle = hexA(i === 0 ? MINT : "#7fd8ff", 0.35 - i * 0.08); ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(540, 1400, 230 + i * 120 + Math.sin(t * 1.5 + i) * 10, (230 + i * 120) * 0.28, 0, 0, 6.28); ctx.stroke(); ctx.restore(); }

    if (t < h1 + 0.25) {
      // hero tooth on platform + toothbrush
      const bob = Math.sin(t * 1.6) * 12;
      ctx.save(); ctx.translate(540, 930 + bob); ctx.scale(1.42, 1.42); toothShape(ctx, 0, 0, 1); ctx.restore();
      // toothbrush hero
      ctx.save(); ctx.translate(300 + Math.sin(t * 1.2) * 18, 1180 + Math.cos(t * 1.4) * 10); ctx.rotate(-0.62 + Math.sin(t * 1.1) * 0.05);
      const bh = lin(ctx, -34, 0, 34, 0, [[0, "#d9f7ee"], [0.5, "#ffffff"], [1, "#7fd8c4"]]);
      fillRR(ctx, -34, -230, 68, 520, 34, bh, hexA("#0a3b2e", 0.9), 5);
      fillRR(ctx, -42, 230, 84, 210, 30, lin(ctx, -42, 0, 42, 0, [[0, "#ff9bb3"], [1, "#e84a71"]]), hexA("#5b1530", 0.8), 5);
      // bristles
      for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) { fillRR(ctx, -38 - c * 22 - 12, -210 + r * 66, 20, 54, 8, lin(ctx, 0, -210 + r * 66, 0, -156 + r * 66, [[0, "#f7fffb"], [1, "#8be7ce"]])); }
      ctx.save(); ctx.shadowColor = "rgba(255,255,255,0.5)"; ctx.shadowBlur = 20; fillRR(ctx, -10, -200, 14, 300, 8, "rgba(255,255,255,0.55)"); ctx.restore();
      ctx.restore();
      // sparkles
      sparkle(ctx, 760, 700, 26, 0.6 + 0.4 * Math.sin(t * 3)); sparkle(ctx, 330, 760, 18, 0.5 + 0.5 * Math.sin(t * 2.2 + 1)); sparkle(ctx, 790, 1130, 16, 0.4 + 0.5 * Math.sin(t * 2.6 + 2));
      // clock chip
      fillRR(ctx, 720, 360, 250, 84, 42, hexA("#02130e", 0.8), hexA(MINT, 0.5), 3);
      circle(ctx, 768, 402, 22, null, MINT, 5); line(ctx, 768, 402, 768, 386); ctx.strokeStyle = MINT; ctx.lineWidth = 5; line(ctx, 768, 402, 782, 408); text(ctx, "11:58 PM", 806, 414, { font: "700 30px Inter8", color: CREAM });
      label(ctx, "NIGHT 1 · SKIPPED", 300, 520, AMBER);
    } else if (t < p1 + 0.25) {
      // macro plaque world
      label(ctx, "0 HRS → 24 HRS", 540, 300, MINT);
      // giant tooth surface curve bottom
      const sg = ctx.createLinearGradient(0, 900, 0, 1920); sg.addColorStop(0, "#f4fbf7"); sg.addColorStop(1, "#bcd9cc");
      ctx.fillStyle = sg; ctx.beginPath(); ctx.ellipse(540, 1800, 760, 860, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = hexA("#7fb8a2", 0.6); ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(540, 1800, 740, 840, 0, 0, Math.PI * 2); ctx.stroke();
      // sugar cookie dropping
      const ct = wordTime(T, "cookie");
      const drop = clamp((t - (ct - 2.2)) / 1.6);
      ctx.save(); ctx.translate(540 + Math.sin(t * 2) * 10, lerp(180, 900, easeInOut(drop))); ctx.rotate(t * 0.8);
      circle(ctx, 0, 0, 128, lin(ctx, -90, -90, 90, 90, [[0, "#ffd27a"], [1, "#c9822c"]]), "#6e4212", 8);
      for (const [cx, cy] of [[-50, -36], [36, -50], [50, 44], [-34, 52], [0, 0]]) circle(ctx, cx, cy, 18, "#4a2b12");
      ctx.restore();
      // crack line + crumbs
      for (let i = 0; i < 12; i++) { const ct2 = (t * 0.9 + i * 0.37) % 1; const dx = 540 + Math.sin(i * 3.1) * 160 * ct2, dy = 720 + ct2 * 640; circle(ctx, dx, dy, 6 + (i % 3) * 3, "#e9b25c"); }
      // bacteria colonies glowing
      const grow = easeOut(clamp((t - (wordTime(T, "plaque") - 0.5)) / 8));
      const r = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
      for (let i = 0; i < 26; i++) {
        const ang = r() * 6.28, rad2 = 120 + r() * 380; const x = 540 + Math.cos(ang) * rad2 * (0.8 + 0.4 * r()), y = 1330 - Math.abs(Math.sin(ang)) * 260 * r();
        const on = i < Math.floor(grow * 26); if (!on) continue;
        const br = 16 + r() * 16 + Math.sin(t * 3 + i) * 3;
        ctx.save(); ctx.shadowColor = MINT; ctx.shadowBlur = 28; circle(ctx, x + Math.sin(t * 1.3 + i) * 6, y + Math.cos(t * 1.1 + i) * 5, br, lin(ctx, x - br, y - br, x + br, y + br, [[0, "#b8ffe6"], [1, "#11b286"]])); ctx.restore();
        circle(ctx, x - br * 0.3, y - br * 0.3, br * 0.22, "rgba(255,255,255,0.85)");
      }
      // acid droplets
      const acid = clamp((t - wordTime(T, "acid")) / 3);
      for (let i = 0; i < 9; i++) { const on = i / 9 < acid; if (!on) continue; const ax = 200 + i * 85 + Math.sin(t * 2 + i) * 14, ay = 760 + ((i * 97 + t * 120) % 360); ctx.save(); ctx.translate(ax, ay); ctx.fillStyle = lin(ctx, 0, -22, 0, 22, [[0, "#ffb86b"], [1, "#ff5d3a"]]); ctx.beginPath(); ctx.moveTo(0, -30); ctx.bezierCurveTo(22, -4, 22, 26, 0, 26); ctx.bezierCurveTo(-22, 26, -22, -4, 0, -30); ctx.fill(); ctx.restore(); }
      // acid burn marks on tooth
      for (let i = 0; i < 6; i++) { const on = i / 6 < acid; if (on) circle(ctx, 300 + i * 96, 1130 + Math.sin(i * 2.4) * 90, 18 + i * 2 + Math.sin(t * 4 + i) * 3, hexA("#ff9a5c", 0.35)); }
      // timeline bar
      fillRR(ctx, 120, 1530, 840, 16, 8, hexA("#ffffff", 0.18)); fillRR(ctx, 120, 1530, 840 * clamp((t - p0) / (p1 - p0)), 16, 8, MINT);
      circle(ctx, 120 + 840 * clamp((t - p0) / (p1 - p0)), 1538, 15, "#fff", MINT, 5);
      text(ctx, "PLAQUE BUILD-UP", 120, 1600, { font: "700 24px Inter7", color: hexA("#fff", 0.75) }); text(ctx, "24 HRS+", 960, 1600, { font: "700 24px Inter8", color: MINT, align: "right" });
    } else if (t < e1 + 0.25) {
      // cross-section: enamel + cavity + gums/tartar
      label(ctx, "INSIDE THE TOOTH", 540, 300, MINT);
      // tooth cross-section big rounded block
      fillRR(ctx, 150, 520, 780, 520, 160, lin(ctx, 0, 520, 0, 1040, [[0, "#ffffff"], [1, "#d6e9e1"]]), hexA("#0c3a2d", 0.8), 6);
      // text labels inside layers
      text(ctx, "ENAMEL", 250, 620, { font: "700 28px Inter8", color: "#3c6f60" });
      const cav = easeOut(prog(t, e0 + 2.0, 6));
      // cavity hole growing on top
      ctx.save(); ctx.translate(560, 560); ctx.scale(1 + cav * 0.6, 0.7 + cav * 0.9);
      ctx.fillStyle = rad(ctx, 0, 0, 4, 0, 0, 120, [[0, "#1a0d09"], [0.55, "#4a2417"], [1, "rgba(90,50,30,0)"]]); ctx.beginPath(); ctx.ellipse(0, 0, 130, 110, 0, 0, 6.28); ctx.fill(); ctx.restore();
      label(ctx, "CAVITY", 780, 470, AMBER);
      // arrow to cavity
      ctx.strokeStyle = AMBER; ctx.lineWidth = 4; line(ctx, 760, 500, 650, 565);
      // gums band
      const gumP = easeOut(prog(t, wordTime(T, "gums") - 1.5, 3));
      fillRR(ctx, 150, 1040, 780, 150 * gumP + 4, 60, lin(ctx, 0, 1040, 0, 1190, [[0, "#e36b78"], [1, "#a82a44"]]), hexA("#5a0f22", 0.8), 5);
      // tartar crust
      const tarP = easeOut(prog(t, wordTime(T, "tartar") - 1.0, 2.5));
      ctx.save(); ctx.beginPath(); for (let i = 0; i < 24; i++) { const x = 170 + i * 32; const y = 1030 + Math.sin(i * 1.7) * 20 - (i % 3) * (10 + tarP * 22); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.lineTo(930, 1050); ctx.lineTo(170, 1050); ctx.closePath(); ctx.fillStyle = lin(ctx, 0, 960, 0, 1060, [[0, "#f3d27a"], [1, "#c9942c"]]); ctx.fill(); ctx.strokeStyle = "#8b6115"; ctx.lineWidth = 4; ctx.stroke(); ctx.restore();
      label(ctx, "TARTAR · CAN'T BRUSH OFF", 540, 1280, AMBER);
      // warning strip
      if (t >= wordTime(T, "scary") - 0.2) {
        const p = backOut(prog(t, wordTime(T, "scary") - 0.2, 0.45));
        ctx.save(); ctx.translate(540, 1420); ctx.scale(p, p); ctx.rotate(-0.03);
        fillRR(ctx, -400, -54, 800, 108, 20, hexA("#3a1410", 0.92), "#ff7b5e", 4);
        text(ctx, "ENAMEL DOESN'T GROW BACK", 0, 13, { font: "900 42px Inter9", color: "#ffb199", align: "center" });
        ctx.restore();
      }
      // red swollen indicator arrows
      for (let i = 0; i < 4; i++) { const x = 330 + i * 140; arrow(ctx, x, 1360, x + (i < 2 ? -12 : 12), 1240 - Math.sin(t * 3 + i) * 8, hexA("#ff7b6b", 0.85 * gumP), 4, 12); }
    } else {
      // finish: toothbrush hero + timer ring + bill receipt
      const fe = easeOut(prog(t, f0, 0.6));
      ctx.save(); ctx.globalAlpha = fe;
      // big ring timer 2:00
      const cx = 540, cy = 820, r = 250;
      circle(ctx, cx, cy, r, "rgba(3,22,16,0.55)", hexA(MINT, 0.25), 18);
      const p = easeOut(prog(t, f0 + 0.4, 3.6));
      ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + p * 6.283); ctx.strokeStyle = MINT; ctx.lineWidth = 18; ctx.lineCap = "round"; ctx.stroke();
      text(ctx, "2:00", cx, cy + 36, { font: "900 120px Inter9", color: CREAM, align: "center" });
      text(ctx, "TWICE A DAY", cx, cy + 100, { font: "700 32px Inter8", color: MINT, align: "center" });
      // toothbrush crossing
      ctx.save(); ctx.translate(650, 1170); ctx.rotate(-0.55);
      fillRR(ctx, -28, -190, 56, 430, 28, lin(ctx, -28, 0, 28, 0, [[0, "#e4fff6"], [1, "#9be6d0"]]), hexA("#0a3b2e", 0.8), 4);
      fillRR(ctx, -34, 220, 68, 170, 26, lin(ctx, 0, 220, 0, 390, [[0, "#ff9bb3"], [1, "#e84a71"]]));
      for (let r2 = 0; r2 < 2; r2++) for (let c = 0; c < 4; c++) fillRR(ctx, -34 - c * 20 - 10, -172 + r2 * 60, 18, 48, 7, "#ddfff4");
      ctx.restore();
      // sparkles
      sparkle(ctx, 300, 600, 22, 0.7 + 0.3 * Math.sin(t * 3)); sparkle(ctx, 800, 560, 16, 0.5 + 0.5 * Math.sin(t * 2.4 + 2));
      // tagline bottom card
      ctx.save(); ctx.translate(540, 1480); ctx.rotate(-0.02);
      fillRR(ctx, -340, -72, 680, 144, 36, hexA("#031a13", 0.85), hexA(MINT, 0.5), 3);
      text(ctx, "KEEP THE CREW OUT", 0, -6, { font: "900 44px Inter9", color: AMBER, align: "center" });
      text(ctx, "Brush · Floss · Dentist", 0, 46, { font: "700 32px Inter7", color: CREAM, align: "center" });
      ctx.restore();
      ctx.restore();
    }
    // captions: bold pop-in, 1-2 words
    drawCaptions(ctx, t, CH, { x: 540, y: 1730, font: "900 86px Inter9", color: "#ffffff", bg: null, hiBg: AMBER, hiText: "#1b1206", uppercase: true, padX: 0, padY: 0, stroke: "#02100b", lw: 16, maxW: 1000, shadow: "rgba(0,0,0,0.5)" });
  }
};

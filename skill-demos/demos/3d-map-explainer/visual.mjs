// 3D Map Explainer — The Tiny Island That Sold Its Own Ground (Nauru-inspired, 9:16)
import { clamp, lerp, smooth, easeOut, easeInOut, backOut, prog, rr, fillRR, text, wrapLines, captionChunks, drawCaptions, sceneTimes, wordTime, star, arrow, lin, rad, circle, line, poly, hexA, paperNoise } from "../../lib/kit.mjs";
const W = 1080, H = 1920;
const CYAN = "#67e8f9", AMBER = "#ffc24b", RED = "#ef4444", COBALT = "#0b54b8", INK = "#06131f", WHITE = "#f2fbff";
const CH = [];
function islandPath(ctx, scale = 1, stretch = 1) {
  ctx.beginPath();
  const P = [[-210, -8], [-192, -74], [-132, -116], [-52, -128], [22, -122], [98, -128], [166, -96], [206, -40], [210, 22], [182, 78], [130, 118], [62, 134], [-16, 128], [-94, 120], [-160, 86], [-200, 40]];
  P.forEach(([x, y], i) => { const px = x * scale * stretch, py = y * scale; if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); });
  ctx.closePath();
}
function drawIsland(ctx, speed, mined = 0) {
  // reef glow ring
  ctx.save();
  const rg = ctx.createRadialGradient(0, 0, 180, 0, 0, 330);
  rg.addColorStop(0, "rgba(103,232,249,0.0)"); rg.addColorStop(0.55, "rgba(103,232,249,0.38)"); rg.addColorStop(0.72, "rgba(103,232,249,0.12)"); rg.addColorStop(1, "rgba(103,232,249,0)");
  ctx.fillStyle = rg; ctx.beginPath(); ctx.ellipse(0, 0, 330, 300, 0, 0, 6.28); ctx.fill();
  ctx.restore();
  // reef outline irregular ring
  islandPath(ctx, 1.24, 1.05); ctx.fillStyle = "rgba(11,80,92,0.55)"; ctx.fill(); ctx.strokeStyle = "rgba(103,232,249,0.45)"; ctx.lineWidth = 4; ctx.setLineDash([10, 8]); ctx.stroke(); ctx.setLineDash([]);
  // beach rim
  islandPath(ctx, 1.04, 1); ctx.fillStyle = "#d9c9a3"; ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,0.4)"; ctx.lineWidth = 3; ctx.stroke();
  // vegetation
  islandPath(ctx, 0.94, 0.98); ctx.fillStyle = lin(ctx, -190, -120, 190, 130, [[0, "#2f7d4a"], [0.5, "#1f5e3a"], [1, "#164a2e"]]); ctx.fill();
  // texture speckles
  let seed = 9; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 160; i++) { const x = (r() - 0.5) * 360, y = (r() - 0.5) * 220; ctx.fillStyle = r() > 0.5 ? "rgba(120,180,110,0.35)" : "rgba(10,50,32,0.4)"; ctx.beginPath(); ctx.ellipse(x, y, 8 + r() * 14, 5 + r() * 8, r() * 3, 0, 6.28); ctx.fill(); }
  // phosphate plateau interior (mined shows rocky coral pinnacles)
  ctx.save(); ctx.beginPath(); ctx.ellipse(20, 0, 128, 78, 0.05, 0, 6.28); ctx.clip();
  ctx.fillStyle = mined > 0.05 ? lin(ctx, 0, -90, 0, 90, [[0, "#cdbfa4"], [1, "#9c8b72"]]) : "#35814d"; ctx.fillRect(-160, -100, 360, 200);
  if (mined > 0) { for (let i = 0; i < 46; i++) { const a = i * 2.2, rr2 = (i * 37) % 100; const x = 20 + Math.cos(a) * rr2, y = Math.sin(a) * rr2 * 0.55; ctx.globalAlpha = mined; circle(ctx, x, y, 6 + (i % 4) * 3, "#6f6252"); } ctx.globalAlpha = 1; }
  ctx.restore();
  // coastal road ring
  islandPath(ctx, 0.86, 0.97); ctx.strokeStyle = "rgba(240,230,200,0.6)"; ctx.lineWidth = 3; ctx.stroke();
  // airport runway strip across island
  ctx.save(); ctx.translate(18, -26); ctx.rotate(-0.12);
  fillRR(ctx, -170, -11, 340, 22, 6, "#66727d", "#cbd5e1", 2);
  ctx.setLineDash([18, 16]); ctx.strokeStyle = "#f8fafc"; ctx.lineWidth = 3; line(ctx, -160, 0, 160, 0); ctx.setLineDash([]);
  ctx.restore();
  // tiny town dots
  for (const [x, y] of [[-120, 40], [-80, 58], [-142, 12], [100, 62], [136, 40]]) circle(ctx, x, y, 4, "#fef3c7");
  // marker dot
  const pulse = 0.5 + 0.5 * Math.sin(speed * 4);
  ctx.save(); ctx.shadowColor = RED; ctx.shadowBlur = 24; circle(ctx, 0, 0, 11, RED); ctx.restore();
  ctx.strokeStyle = hexA(RED, 0.55 * (1 - pulse)); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 16 + pulse * 28, 0, 6.28); ctx.stroke();
}
function ocean(ctx, t) {
  const g = lin(ctx, 0, 0, 0, H, [[0, "#0a3a4e"], [0.5, "#072a3a"], [1, "#041a26"]]); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.strokeStyle = "rgba(103,232,249,0.08)"; ctx.lineWidth = 2;
  for (let x = 0; x < W; x += 90) line(ctx, x, 0, x, H); for (let y = 0; y < H; y += 90) line(ctx, 0, y, W, y);
  ctx.restore();
}
function mapWorld(ctx, t, o) {
  // o: {zoom, ox, oy, mined, rotate}
  ctx.save(); ctx.translate(540 + (o.ox || 0), 780 + (o.oy || 0)); ctx.rotate(o.rotate || 0); ctx.scale(o.zoom || 1, o.zoom || 1);
  // bathymetry contours
  for (let i = 3; i >= 0; i--) { ctx.strokeStyle = `rgba(103,232,249,${0.10 - i * 0.015})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, 0, 300 + i * 120, 260 + i * 100, 0, 0, 6.28); ctx.stroke(); }
  drawIsland(ctx, t, o.mined || 0);
  ctx.restore();
  // drifting clouds
  for (let i = 0; i < 6; i++) { const cx = ((i * 230 + t * 14) % (W + 300)) - 150, cy = 300 + i * 210 + Math.sin(t * 0.3 + i) * 20; const cg = ctx.createRadialGradient(cx, cy, 10, cx, cy, 150); cg.addColorStop(0, "rgba(255,255,255,0.16)"); cg.addColorStop(1, "rgba(255,255,255,0)"); ctx.save(); ctx.translate(cx, cy); ctx.scale(1.8, 0.55); ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(0, 0, 150, 0, 6.28); ctx.fill(); ctx.restore(); }
}
function holoLabel(ctx, x, y, title, sub, align = "left", col = CYAN) {
  ctx.save(); ctx.font = "700 30px Inter8"; const w = Math.max(ctx.measureText(title).width, sub ? 24 * sub.length * 0.55 : 0) + 44; const bx = align === "left" ? x : x - w;
  fillRR(ctx, bx, y, w, sub ? 92 : 56, 14, "rgba(4,20,30,0.82)", hexA(col, 0.55), 2.5);
  text(ctx, title, bx + 20, y + 38, { font: "700 30px Inter8", color: "#ffffff" });
  if (sub) text(ctx, sub, bx + 20, y + 74, { font: "500 23px Inter5", color: hexA(col, 0.95) });
  ctx.restore();
}
function markerLabel(ctx, x, y, txt, rot = -0.08) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  text(ctx, txt, 0, 0, { font: "700 46px HandB", color: "#ffe04d", stroke: "rgba(10,25,15,0.85)", lw: 9 });
  ctx.restore();
}
function stamp(ctx, x, y, top, bottom, rot = -0.18, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  fillRR(ctx, -170, -68, 340, 136, 14, "rgba(239,68,68,0.12)", "#ef4444", 8);
  text(ctx, top, 0, -6, { font: "900 50px Archivo", color: "#ef4444", align: "center" });
  text(ctx, bottom, 0, 42, { font: "700 28px Inter8", color: "#ef4444", align: "center" });
  ctx.restore();
}
export default {
  width: W, height: H,
  draw(ctx, t, T) {
    if (!CH.length) CH.push(...captionChunks(T, { perLine: 4, maxChars: 24 }));
    const [h0, h1] = sceneTimes(T, "hook"), [m0, m1] = sceneTimes(T, "map"), [p0, p1] = sceneTimes(T, "problem"), [f0, f1] = sceneTimes(T, "finish");

    if (t < h1 + 0.25) {
      ocean(ctx, t);
      const zoom = lerp(0.92, 1.38, easeInOut(prog(t, h0, h1 - h0 + 0.3)));
      mapWorld(ctx, t, { zoom, oy: lerp(60, -30, prog(t, h0, 10)) });
      // HUD top
      fillRR(ctx, 48, 70, 420, 62, 31, "rgba(4,20,30,0.8)", hexA(CYAN, 0.5), 2.5); circle(ctx, 90, 101, 9, RED);
      text(ctx, "NAURU · PACIFIC OCEAN", 114, 111, { font: "700 27px Inter8", color: "#fff" }); text(ctx, "0°32'S · 166°55'E", 996, 110, { font: "600 24px JBMono", color: hexA(CYAN, 0.9), align: "right" });
      // labels pop in
      const lp = (d) => backOut(prog(t, h0 + d, 0.45));
      let p = lp(0.8); if (p > 0) { ctx.save(); ctx.translate(540, 430); ctx.scale(p, p); text(ctx, "NAURU", 0, 0, { font: "900 106px Archivo", color: "#ffffff", align: "center", stroke: "#041a26", lw: 16 }); ctx.restore(); }
      // marker callout
      p = lp(1.6); if (p > 0) { ctx.save(); ctx.globalAlpha = clamp((t - h0 - 1.6) / 0.3); line(ctx, 592, 900, 720, 990); ctx.strokeStyle = CYAN; ctx.lineWidth = 3; ctx.stroke(); holoLabel(ctx, 716, 980, "YAREN · CAPITAL", "21 km² · ONE ROAD · ONE RUNWAY", "left", AMBER); ctx.restore(); }
      // stats row
      p = lp(3.0); if (p > 0) {
        ctx.save(); ctx.globalAlpha = clamp((t - h0 - 3) / 0.4);
        fillRR(ctx, 70, 1420, 300, 150, 22, "rgba(4,20,30,0.82)", hexA(CYAN, 0.45), 2.5); text(ctx, "21 km²", 96, 1504, { font: "900 56px Archivo", color: "#fff" }); text(ctx, "LAND AREA", 98, 1544, { font: "700 22px Inter7", color: CYAN });
        fillRR(ctx, 390, 1420, 300, 150, 22, "rgba(4,20,30,0.82)", hexA(CYAN, 0.45), 2.5); text(ctx, "1 ROAD", 416, 1504, { font: "900 54px Archivo", color: "#fff" }); text(ctx, "20 KM COAST LOOP", 418, 1544, { font: "700 22px Inter7", color: CYAN });
        fillRR(ctx, 710, 1420, 300, 150, 22, "rgba(4,20,30,0.82)", hexA(CYAN, 0.45), 2.5); text(ctx, "1 RUNWAY", 736, 1504, { font: "900 48px Archivo", color: "#fff" }); text(ctx, "THE ISLAND'S LIFELINE", 738, 1544, { font: "700 22px Inter7", color: CYAN });
        ctx.restore();
      }
    } else if (t < m1 + 0.25) {
      // cobalt blueprint desk with raised map sheet
      ctx.fillStyle = COBALT; ctx.fillRect(0, 0, W, H);
      ctx.save(); ctx.strokeStyle = "rgba(255,255,255,0.10)"; ctx.lineWidth = 1.5; for (let x = 0; x < W; x += 42) line(ctx, x, 0, x, H); for (let y = 0; y < H; y += 42) line(ctx, 0, y, W, y); ctx.restore();
      const dp = easeOut(prog(t, m0, 0.7));
      ctx.save(); ctx.translate(540, 800 + (1 - dp) * 50); ctx.rotate(-0.035);
      ctx.shadowColor = "rgba(0,0,0,0.45)"; ctx.shadowBlur = 44; ctx.shadowOffsetY = 22;
      fillRR(ctx, -410, -480, 820, 900, 26, "#0b3d5e"); ctx.shadowColor = "transparent";
      fillRR(ctx, -410, -480, 820, 900, 26, null, "#e9f8ff", 14);
      ctx.save(); rr(ctx, -396, -466, 792, 872, 18); ctx.clip();
      ctx.fillStyle = lin(ctx, 0, -460, 0, 400, [[0, "#0a4157"], [1, "#062b3c"]]); ctx.fillRect(-396, -466, 792, 872);
      for (let i = 0; i < 4; i++) { ctx.strokeStyle = "rgba(103,232,249,0.10)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, -40, 220 + i * 90, 180 + i * 78, 0, 0, 6.28); ctx.stroke(); }
      ctx.save(); ctx.translate(0, -30); ctx.scale(1.32, 1.32); drawIsland(ctx, t, 0); ctx.restore();
      ctx.restore();
      ctx.restore();
      // paper notes and annotations
      markerLabel(ctx, 120, 420, "21 km² ?!", -0.1);
      markerLabel(ctx, 780, 1190, "bird poop island", -0.06);
      // phosphate layers card left
      const cp = backOut(prog(t, m0 + 0.9, 0.45)); if (cp > 0) {
        ctx.save(); ctx.translate(150, 880); ctx.rotate(-0.04); ctx.scale(cp, cp);
        ctx.shadowColor = "rgba(0,0,0,0.35)"; ctx.shadowBlur = 24; ctx.shadowOffsetY = 12;
        fillRR(ctx, 0, 0, 360, 300, 18, "#fbf7ea"); ctx.shadowColor = "transparent";
        text(ctx, "THE RECIPE", 24, 44, { font: "700 28px Archivo", color: "#0c2a3a" });
        const layers = [["GUANO", "#f2e2b8"], ["PHOSPHATE", "#d9c58e"], ["CORAL ROCK", "#9fb4bd"]];
        layers.forEach(([n, c], i) => { fillRR(ctx, 24, 70 + i * 56, 240, 44, 8, c, "#0c2a3a", 3); text(ctx, n, 38, 102 + i * 56, { font: "700 23px Inter8", color: "#0c2a3a" }); });
        text(ctx, "× 1,000 years", 280, 102, { font: "700 22px HandB", color: "#1d4ed8" });
        text(ctx, "ancient seabird droppings", 24, 266, { font: "600 24px Inter6", color: "#34566b" });
        ctx.restore();
      }
      // export flow card right
      const ep = backOut(prog(t, m0 + 4.5, 0.45)); if (ep > 0) {
        ctx.save(); ctx.translate(640, 1230); ctx.rotate(0.035); ctx.scale(ep, ep);
        fillRR(ctx, 0, 0, 340, 200, 18, "#fbf7ea"); text(ctx, "PERFECT FERTILIZER", 24, 48, { font: "700 26px Archivo", color: "#0c2a3a" });
        text(ctx, "EXPORT → WORLD", 24, 96, { font: "700 32px Inter8", color: "#0b54b8" });
        text(ctx, "phosphate price ↑↑", 24, 142, { font: "700 30px HandB", color: "#16a34a" });
        text(ctx, "1970s–80s boom", 24, 178, { font: "600 23px Inter6", color: "#34566b" });
        ctx.restore();
      }
      // stamp
      const sp = backOut(prog(t, m0 + 8.0, 0.45));
      if (sp > 0) { ctx.save(); ctx.translate(760, 620); ctx.rotate(-0.16); const s = 1.3 * (0.6 + 0.4 * sp); fillRR(ctx, -150 * s / 1.3, -60 * s / 1.3, 300 * s / 1.3, 120 * s / 1.3, 12, "rgba(239,68,68,0.12)", "#ef4444", 8 * s / 1.3); ctx.restore(); ctx.save(); ctx.translate(760, 620); ctx.rotate(-0.16); ctx.scale(1.3, 1.3); text(ctx, "PHOSPHATE", 0, -4, { font: "900 46px Archivo", color: "#ef4444", align: "center" }); text(ctx, "GOLDEN YEARS", 0, 34, { font: "700 24px Inter8", color: "#ef4444", align: "center" }); ctx.restore(); }
      // top HUD
      fillRR(ctx, 60, 120, 470, 58, 29, "rgba(4,20,30,0.85)", hexA(CYAN, 0.5), 2.5); text(ctx, "BLUEPRINT · HOW IT WORKED", 294, 159, { font: "700 26px Inter8", color: "#fff", align: "center" });
      text(ctx, "NAURU · PHOSPHATE", 1020, 158, { font: "700 26px JBMono", color: hexA("#fff", 0.85), align: "right" });
    } else if (t < p1 + 0.25) {
      ocean(ctx, t); oceanOverlay(ctx, t);
      const mined = easeOut(prog(t, p0 + 0.8, 6));
      const zoom = lerp(1.28, 1.72, easeInOut(prog(t, p0, 11)));
      mapWorld(ctx, t, { zoom, oy: 20 - 30 * prog(t, p0, 11), mined });
      // dark data panel left top
      const dp = backOut(prog(t, p0 + 0.5, 0.5));
      if (dp > 0) {
        ctx.save(); ctx.translate(70, 240); ctx.scale(dp, dp);
        fillRR(ctx, 0, 0, 520, 210, 22, "rgba(6,20,32,0.9)", hexA(CYAN, 0.45), 2.5);
        text(ctx, "PHOSPHATE RESERVES", 26, 50, { font: "700 25px Inter8", color: CYAN });
        // bars: peak then down
        const bars = [0.55, 0.82, 1, 0.9, 0.55, 0.22, 0.05]; const drop = clamp((t - p0 - 3.0) / 5.0);
        bars.forEach((h, i) => { const val = h * lerp(1, i > 3 ? 0.05 : 0.55, drop); fillRR(ctx, 30 + i * 64, 172 - val * 95, 44, Math.max(4, val * 95), 6, i >= 5 ? "#ef4444" : i >= 4 ? AMBER : "#38bdf8"); });
        text(ctx, "BOOM", 26, 198, { font: "700 19px Inter7", color: "#7dd3fc" }); text(ctx, "BUST", 430, 198, { font: "700 19px Inter7", color: "#fca5a5" });
        ctx.restore();
      }
      // right labels
      const lp1 = backOut(prog(t, p0 + 3.0, 0.45)); if (lp1 > 0) { ctx.save(); ctx.translate(780, 1080); ctx.scale(lp1, lp1); markerLabel(ctx, 0, 0, "strip-mined!", 0.04); ctx.restore(); }
      const sp = backOut(prog(t, p0 + 5.6, 0.45)); if (sp > 0) { ctx.save(); ctx.translate(800, 1290); ctx.scale(sp, sp); stamp(ctx, 0, 0, "RESERVES: 0", "THE MONEY RAN OUT", -0.12, 1.02); ctx.restore(); }
      holoLabel(ctx, 70, 520, "CORAL PINNACLES", "80% of the interior mined", "left", AMBER);
      // coins draining
      for (let i = 0; i < 7; i++) { const ct = p0 + 1.2 + i * 0.65; const a = clamp((t - ct) / 1.6); if (a <= 0 || a >= 1) continue; ctx.save(); ctx.globalAlpha = 1 - a; ctx.translate(540 + (i - 3) * 120 + a * (i - 3) * 30, 1150 + a * 420 - Math.sin(a * Math.PI) * 120); ctx.rotate(a * 5 + i); circle(ctx, 0, 0, 34, lin(ctx, -30, -30, 30, 30, [[0, "#ffe07a"], [1, "#d99a20"]]), "#8a5b0e", 4); text(ctx, "$", 0, 12, { font: "900 38px Archivo", color: "#8a5b0e", align: "center" }); ctx.restore(); }
      // bottom left stat strip
      fillRR(ctx, 70, 1430, 940, 128, 22, "rgba(6,20,32,0.86)", hexA(CYAN, 0.4), 2.5);
      text(ctx, "PROFIT PEAKED · ISLAND STRIPPED · TRUST FUND SPENT", 540, 1502, { font: "700 30px Inter8", color: "#ffffff", align: "center", maxW: 880 });
    } else {
      // finish: blueprint overview with new chapter lines
      ctx.fillStyle = "#0a2b46"; ctx.fillRect(0, 0, W, H);
      ctx.save(); ctx.strokeStyle = "rgba(255,255,255,0.06)"; ctx.lineWidth = 1.5; for (let x = 0; x < W; x += 46) line(ctx, x, 0, x, H); for (let y = 0; y < H; y += 46) line(ctx, 0, y, W, y); ctx.restore();
      ocean(ctx, t);
      const zoom = lerp(1.4, 1.18, easeOut(prog(t, f0, 5)));
      mapWorld(ctx, t, { zoom, oy: 20, mined: 0.65 });
      // glowing arcs satellite / shipping / aid to edge of globe
      ctx.save(); ctx.translate(540, 780); ctx.scale(zoom, zoom);
      const ap = easeOut(prog(t, f0 + 1.2, 3.5));
      const arcs = [[[80, -80], [420, -380], [640, 100], "#67e8f9", "SATELLITE LINK"], [[-90, 50], [-420, -280], [-650, 160], AMBER, "SHIPPING / AID"], [[40, -100], [-200, -520], [140, -820], "#a78bfa", "NEW PARTNERS"]];
      arcs.forEach(([s, c, e, col, lbl], i) => {
        const q = clamp(ap - i * 0.18); if (q <= 0) return;
        ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.globalAlpha = 0.85; ctx.shadowColor = col; ctx.shadowBlur = 16;
        ctx.beginPath(); ctx.moveTo(s[0], s[1]); const N = 30; for (let k = 1; k <= N * easeOut(q); k++) { const u = k / N; const x = (1 - u) * (1 - u) * s[0] + 2 * (1 - u) * u * c[0] + u * u * e[0]; const y = (1 - u) * (1 - u) * s[1] + 2 * (1 - u) * u * c[1] + u * u * e[1]; ctx.lineTo(x, y); } ctx.stroke(); ctx.restore();
        if (q > 0.85) { const u = 1; const ex = e[0], ey = e[1]; circle(ctx, ex, ey, 8, col); }
      });
      ctx.restore();
      markerLabel(ctx, 110, 380, "second act?", -0.07);
      // top title card
      fillRR(ctx, 80, 130, 920, 130, 30, "rgba(5,22,36,0.88)", hexA(CYAN, 0.5), 3);
      text(ctx, "TINY ISLAND · FINITE CHOICES", 540, 214, { font: "900 48px Archivo", color: "#ffffff", align: "center" });
      // bottom cards
      const cards = [["21 km²", "ONE ROAD · ONE RUNWAY"], ["0", "PHOSPHATE LEFT"], ["?", "WHAT COMES NEXT"]];
      cards.forEach(([a, b], i) => {
        const cp = backOut(prog(t, f0 + 1.5 + i * 0.9, 0.45)); if (cp <= 0) return;
        const x = 70 + i * 318; ctx.save(); ctx.translate(x + 150, 1480); ctx.scale(cp, cp);
        fillRR(ctx, -150, 0, 300, 150, 22, "rgba(4,20,30,0.86)", hexA(i === 1 ? AMBER : CYAN, 0.5), 2.5);
        text(ctx, a, 0, 78, { font: "900 66px Archivo", color: i === 1 ? AMBER : "#ffffff", align: "center" });
        text(ctx, b, 0, 124, { font: "700 20px Inter7", color: hexA(CYAN, 0.9), align: "center" });
        ctx.restore();
      });
      // end tagline
      const tp = easeOut(prog(t, f0 + 3.2, 0.8));
      if (tp > 0) { ctx.save(); ctx.globalAlpha = tp; text(ctx, "Nauru · a case study in easy money", 540, 1720, { font: "600 32px Inter6", color: hexA("#fff", 0.8), align: "center" }); ctx.restore(); }
    }
    drawCaptions(ctx, t, CH, { x: 540, y: 1625, font: "700 46px Inter8", color: "#ffffff", bg: "rgba(5,22,36,0.86)", bgStroke: hexA(CYAN, 0.35), hiBg: AMBER, hiText: "#1b1206", padX: 24, padY: 16, radius: 16, maxW: 980, shadow: "rgba(0,0,0,0.35)" });
  }
};
function oceanOverlay(ctx, t) {
  // vignette warning gradient
  const g = lin(ctx, 0, 0, 0, H, [[0, "rgba(239,68,68,0.12)"], [0.35, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,0.35)"]]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}

// Rick Clips-style 2D-in-3D painted comic — Why Rome Had Traffic Jams 2,000 Years Ago (9:16)
import { clamp, lerp, smooth, easeOut, easeInOut, backOut, prog, rr, fillRR, text, wrapLines, captionChunks, drawCaptions, sceneTimes, wordTime, star, arrow, lin, rad, circle, line, poly, hexA, pushBox, popBox } from "../../lib/kit.mjs";
const W = 1080, H = 1920;
const INK = "#241812", SKY = "#86bccb", TERRA = "#c9764f", OCHRE = "#e3aa61", CREAM = "#f4e8d2", TEAL = "#27565a";
const CH = [];
function inkLine(ctx, pts, w = 6, col = INK) { ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); ctx.restore(); }
function brush(ctx, x, y, w, h, col, alpha = 0.35) { ctx.save(); ctx.globalAlpha *= alpha; ctx.fillStyle = col; for (let i = 0; i < 7; i++) { rr(ctx, x + (i % 3) * w * 0.31, y + Math.floor(i / 3) * h * 0.34, w * 0.42, h * 0.42, 12); ctx.fill(); } ctx.restore(); }
function roman(ctx, x, y, s, mood, armL, armR, t) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 2) * 4); ctx.scale(s, s);
  // legs (noodle)
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  for (const [sx, kx] of [[-1, -34], [1, 34]]) {
    inkLine(ctx, [[kx * 0.5, 130], [kx, 210], [kx + 8, 290]], 22, INK); inkLine(ctx, [[kx * 0.5, 130], [kx, 210], [kx + 8, 290]], 13, "#f1c9a3");
    fillRR(ctx, kx - 16, 276, 50, 22, 11, "#6b3f20", INK, 6);
  }
  // toga body
  ctx.beginPath(); ctx.moveTo(-62, 20); ctx.quadraticCurveTo(-86, 120, -78, 160); ctx.lineTo(78, 160); ctx.quadraticCurveTo(86, 100, 62, 20); ctx.closePath();
  ctx.fillStyle = lin(ctx, -80, 0, 80, 160, [[0, "#fffaf0"], [0.6, CREAM], [1, "#cdbfa4"]]); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.stroke();
  // red stripe sash
  ctx.beginPath(); ctx.moveTo(-30, 22); ctx.quadraticCurveTo(-8, 90, -6, 160); ctx.lineTo(22, 160); ctx.quadraticCurveTo(18, 80, 34, 20); ctx.closePath(); ctx.fillStyle = "#b13b30"; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke();
  // arms (noodle): draw stroke dark then skin
  for (const [side, ang] of [[-1, armL], [1, armR]]) {
    const sx = side * 64, sy = 40; const ex = sx + Math.sin(ang) * 110, ey = sy + Math.cos(ang) * 90 - 30;
    inkLine(ctx, [[sx, sy], [(sx + ex) / 2 + side * 24, (sy + ey) / 2 + 18], [ex, ey]], 22, INK); inkLine(ctx, [[sx, sy], [(sx + ex) / 2 + side * 24, (sy + ey) / 2 + 18], [ex, ey]], 12, "#f1c9a3");
    circle(ctx, ex, ey, 16, "#f1c9a3", INK, 6);
  }
  // head big
  ctx.save(); ctx.translate(0, -52);
  ctx.beginPath(); ctx.ellipse(0, 0, 84, 92, 0, 0, 6.28); ctx.fillStyle = "#f2caa4"; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.stroke();
  // hair curls
  ctx.fillStyle = "#2b1a12"; for (let i = 0; i < 7; i++) { const a = Math.PI + i * 0.42; circle(ctx, Math.cos(a) * 56, -48 + Math.sin(a) * 34, 24, "#2b1a12", INK, 5); }
  // eyes
  const ey = mood === "shock" ? 4 : 8, er = mood === "tired" ? 12 : 15;
  for (const sx of [-30, 30]) { circle(ctx, sx, ey, er, "#fff", INK, 6); circle(ctx, sx + (mood === "shrug" ? 4 : 0), ey + 2, 6, INK); }
  if (mood === "tired") { inkLine(ctx, [[-48, -14], [-14, -8]], 6); inkLine(ctx, [[48, -14], [14, -8]], 6); } else { inkLine(ctx, [[-48, -22], [-14, -30]], 6); inkLine(ctx, [[48, -22], [14, -30]], 6); }
  // big nose
  ctx.beginPath(); ctx.moveTo(0, 6); ctx.quadraticCurveTo(22, 34, 4, 42); ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.lineCap = "round"; ctx.stroke();
  // mouth
  ctx.beginPath();
  if (mood === "shout") { ctx.ellipse(0, 64, 26, 22, 0, 0, 6.28); ctx.fillStyle = "#5a1a14"; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.stroke(); }
  else if (mood === "tired") { ctx.arc(0, 78, 26, 1.15 * Math.PI, 1.85 * Math.PI); ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.stroke(); }
  else { ctx.arc(0, 56, 30, 0.15 * Math.PI, 0.85 * Math.PI); ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.stroke(); }
  // cheek brush
  brush(ctx, -64, 30, 42, 34, "#e08a6a", 0.35);
  ctx.restore();
  ctx.restore();
}
function speech(ctx, x, y, w, h, str, tailTo = [0, 0], rot = -0.03) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  fillRR(ctx, -w / 2, -h / 2, w, h, 26, "#fffdf6", INK, 7);
  ctx.beginPath(); ctx.moveTo(-30, h / 2 - 4); ctx.lineTo(tailTo[0], tailTo[1]); ctx.lineTo(40, h / 2 - 4); ctx.closePath(); ctx.fillStyle = "#fffdf6"; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.stroke();
  ctx.fillStyle = "#fffdf6"; ctx.fillRect(-26, h / 2 - 12, 62, 14);
  pushBox(ctx, { x: -w / 2, y: -h / 2, w, h }, { name: "speech", pad: 8 });
  const lines = wrapLines(ctx, str, w - 50, { font: "700 40px HandB" });
  lines.forEach((ln, i) => text(ctx, ln, 0, (i - (lines.length - 1) / 2) * 44 + 14, { font: "700 40px HandB", color: INK, align: "center", maxW: w - 50 }));
  popBox();
  ctx.restore();
}
function cart(ctx, x, y, s, col = "#8a5a32", amph = true) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  // shadow
  ctx.fillStyle = "rgba(30,20,10,0.25)"; ctx.beginPath(); ctx.ellipse(0, 124, 190, 26, 0, 0, 6.28); ctx.fill();
  // cart body
  fillRR(ctx, -150, -40, 300, 110, 14, lin(ctx, -150, -40, 150, 70, [[0, "#b98251"], [0.5, col], [1, "#5c3a1e"]]), INK, 7);
  inkLine(ctx, [[-140, 0], [140, 0]], 5, "rgba(36,24,18,0.55)"); inkLine(ctx, [[-140, 40], [140, 40]], 5, "rgba(36,24,18,0.55)");
  // wheel
  circle(ctx, 0, 86, 88, "#5d3c20", INK, 9); circle(ctx, 0, 86, 64, "#9a6a3d", INK, 6); circle(ctx, 0, 86, 16, "#3b2413", INK, 5);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; inkLine(ctx, [[Math.cos(a) * 16, 86 + Math.sin(a) * 16], [Math.cos(a) * 64, 86 + Math.sin(a) * 64]], 6, "#4b2e17"); }
  // handles
  inkLine(ctx, [[-150, -20], [-230, -70]], 12, INK); inkLine(ctx, [[-150, -20], [-230, -70]], 6, "#7a4c28");
  if (amph) for (let i = 0; i < 3; i++) { const ax = -88 + i * 70; ctx.save(); ctx.translate(ax, -58); ctx.fillStyle = lin(ctx, -34, 0, 34, 0, [[0, "#c7664f"], [0.5, "#e59a72"], [1, "#8f3e2e"]]); ctx.beginPath(); ctx.ellipse(0, 0, 34, 52, 0, 0, 6.28); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.stroke(); fillRR(ctx, -14, -70, 28, 22, 6, "#e59a72", INK, 5); inkLine(ctx, [[-32, -14], [32, -14]], 5, "rgba(36,24,18,0.5)"); ctx.restore(); }
  ctx.restore();
}
function alley(ctx, t, night) {
  // painterly sky
  const sg = lin(ctx, 0, 0, 0, 760, [[0, night ? "#101c32" : "#7db6c8"], [0.6, night ? "#1b2f4a" : "#d6c38f"], [1, night ? "#1b2a3e" : "#e7bd86"]]);
  ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H);
  // distant rooftops
  ctx.fillStyle = night ? "#15263a" : "#9a6f52";
  for (let i = 0; i < 9; i++) { const x = i * 140 - 40, h = 120 + (i % 3) * 60; ctx.fillRect(x, 470 - h, 120, h + 30); poly(ctx, [[x - 8, 470 - h], [x + 60, 430 - h], [x + 128, 470 - h]], night ? "#1c3048" : "#7e5a44"); }
  // left building wall
  ctx.fillStyle = lin(ctx, 0, 0, 520, 0, [[0, night ? "#3e2d2a" : "#b96945"], [1, night ? "#5b3e31" : "#d4895c"]]); ctx.fillRect(0, 0, 430, H);
  ctx.fillStyle = lin(ctx, 820, 0, W, 0, [[0, night ? "#5b3e31" : "#d4895c"], [1, night ? "#3e2d2a" : "#b96945"]]); ctx.fillRect(820, 0, 260, H);
  // brush strokes
  brush(ctx, 20, 200, 380, 260, night ? "#7a4b3a" : "#e8a06f", 0.35); brush(ctx, 40, 900, 340, 320, night ? "#4a332c" : "#b76544", 0.35); brush(ctx, 840, 300, 240, 420, night ? "#7a4b3a" : "#e8a06f", 0.3);
  // wall edges ink contour
  inkLine(ctx, [[430, 120], [424, 720], [400, 1240], [430, 1920]], 9); inkLine(ctx, [[820, 90], [828, 760], [850, 1240], [820, 1920]], 9);
  // windows with warm light
  const win = (x, y, w, h, lit) => { fillRR(ctx, x, y, w, h, 14, lit ? "#ffd98a" : "#3a2b25", INK, 8); inkLine(ctx, [[x + w / 2, y + 4], [x + w / 2, y + h - 4]], 6); inkLine(ctx, [[x + 6, y + h / 2], [x + w - 6, y + h / 2]], 6); fillRR(ctx, x - 10, y + h, w + 20, 16, 6, "#8b5a3c", INK, 6); };
  win(80, 360, 150, 210, night ? true : false); win(270, 660, 120, 170, night ? false : false); win(860, 300, 150, 210, night ? true : false); win(846, 700, 130, 170, night ? true : false);
  // awning left
  ctx.save(); ctx.translate(60, 560); poly(ctx, [[0, 0], [300, 20], [330, 110], [20, 96]], night ? "#7a3d36" : "#c0473c", INK, 8);
  for (let i = 0; i < 5; i++) inkLine(ctx, [[i * 64 + 8, 8 + i * 4], [i * 66 + 22, 98 + i * 2]], 5, "rgba(255,240,220,0.5)");
  ctx.restore();
  // cobblestone street
  const rg = lin(ctx, 0, 1100, 0, H, [[0, night ? "#2a2e3a" : "#9b7b5c"], [0.5, night ? "#252a36" : "#b08d6a"], [1, night ? "#171b25" : "#84664a"]]);
  ctx.fillStyle = rg; ctx.fillRect(0, 1180, W, H - 1180);
  // perspective stones
  for (let i = 0; i < 6; i++) { const y = 1240 + i * i * 26; const w = 160 + i * 70; for (let x = -40 + (i % 2) * 40; x < W; x += w + 24) { ctx.fillStyle = `rgba(36,24,18,${0.16 + i * 0.025})`; rr(ctx, x, y, w, 26 + i * 6, 12); ctx.fill(); ctx.strokeStyle = "rgba(36,24,18,0.55)"; ctx.lineWidth = 4; rr(ctx, x, y, w, 26 + i * 6, 12); ctx.stroke(); } }
  // ink lines converging
  inkLine(ctx, [[0, 1180], [320, 1560]], 7); inkLine(ctx, [[1080, 1180], [760, 1560]], 7);
  // night overlay & moon
  if (night) {
    ctx.fillStyle = "rgba(10,18,42,0.42)"; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.shadowColor = "#ffe9a8"; ctx.shadowBlur = 60; circle(ctx, 830, 210, 78, "#ffe9b0"); ctx.restore(); circle(ctx, 860, 186, 66, "#16233a");
    for (let i = 0; i < 30; i++) { const x = (i * 173) % W, y = 60 + (i * 97) % 520; circle(ctx, x, y, 2 + (i % 3), `rgba(255,245,210,${0.35 + 0.35 * Math.sin(t * 2 + i)})`); }
  } else {
    // sun haze
    const g = rad(ctx, 560, 380, 40, 560, 380, 520, [[0, "rgba(255,236,190,0.55)"], [1, "rgba(255,236,190,0)"]]); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 900);
  }
}
export default {
  width: W, height: H,
  draw(ctx, t, T) {
    if (!CH.length) CH.push(...captionChunks(T, { perLine: 4, maxChars: 22 }));
    const [h0, h1] = sceneTimes(T, "hook"), [b0, b1] = sceneTimes(T, "body"), [b2_0, b2_1] = sceneTimes(T, "body2"), [f0, f1] = sceneTimes(T, "finish");
    const night = t >= f0 - 0.15;
    const push = 1 + 0.035 * Math.sin(clamp(t / 60) * Math.PI);
    ctx.save(); ctx.translate(540, 1100); ctx.scale(push, push); ctx.translate(-540, -1100);
    alley(ctx, t, night);

    if (t < h1 + 0.25) {
      // jammed carts and shouting merchant
      cart(ctx, 420, 1330, 1.05, "#8a5a32"); cart(ctx, 700, 1290, 0.92, "#6f4a2a");
      roman(ctx, 280, 1080, 1.6, "shout", -0.9 + Math.sin(t * 8) * 0.25, 0.7 + Math.sin(t * 8 + 1) * 0.3, t);
      const sp = backOut(prog(t, h0 + 2.2, 0.4));
      if (sp > 0) { ctx.save(); ctx.translate(660, 620); ctx.scale(sp, sp); speech(ctx, 0, 0, 300, 130, "MOVE!", [-90, 150], -0.05); ctx.restore(); }
      // jam tally
      const jp = easeOut(prog(t, h0 + 4.2, 0.5));
      if (jp > 0) { ctx.save(); ctx.globalAlpha = jp; fillRR(ctx, 330, 250, 420, 80, 40, hexA("#fff3d9", 0.92), INK, 6); text(ctx, "ROME · 1ST CENTURY AD", 540, 303, { font: "700 32px Inter8", color: INK, align: "center" }); ctx.restore(); }
    } else if (t < b1 + 0.25) {
      // carts + population card
      cart(ctx, 330, 1330, 1.0, "#8a5a32"); cart(ctx, 760, 1300, 0.9, "#6f4a2a");
      roman(ctx, 540, 1100, 1.45, "shrug", -0.5 + Math.sin(t * 3) * 0.1, 0.8, t);
      const pp = backOut(prog(t, b0 + 1.5, 0.5));
      if (pp > 0) { ctx.save(); ctx.translate(320, 520); ctx.scale(pp, pp); ctx.rotate(-0.05); fillRR(ctx, -230, -130, 460, 260, 26, "#fdf4df", INK, 8); text(ctx, "POPULATION", 0, -70, { font: "700 30px Inter8", color: "#8a4a2b", align: "center" }); text(ctx, "1,000,000+", 0, -8, { font: "900 62px Archivo", color: INK, align: "center" }); text(ctx, "and lots of carts", 0, 52, { font: "600 28px HandB", color: "#8a4a2b", align: "center" }); for (let i = 0; i < 16; i++) circle(ctx, -196 + (i % 8) * 56, 96 + Math.floor(i / 8) * 20, 8, "#c9764f"); ctx.restore(); }
      // marble block being hauled
      const mp = backOut(prog(t, b0 + 4.2, 0.5));
      if (mp > 0) { ctx.save(); ctx.translate(810, 980); ctx.scale(mp, mp); fillRR(ctx, -90, -70, 180, 140, 16, lin(ctx, -90, -70, 90, 70, [[0, "#f4f1ea"], [1, "#c9c2b7"]]), INK, 8); inkLine(ctx, [[-52, -30], [30, -34]], 5, "rgba(36,24,18,0.35)"); inkLine(ctx, [[-30, 10], [58, 6]], 5, "rgba(36,24,18,0.35)"); text(ctx, "MARBLE", 0, 116, { font: "700 26px Inter8", color: "#f8ecd8", align: "center", stroke: INK, lw: 8 }); ctx.restore(); }
    } else if (t < b2_1 + 0.25) {
      // decree scroll unrolls
      cart(ctx, 250, 1400, 0.75, "#8a5a32"); cart(ctx, 830, 1380, 0.7, "#6f4a2a");
      roman(ctx, 540, 1100, 1.42, "tired", -0.2, 1.7, t);
      // hand on forehead facepalm for body2 second half
      const up = easeOut(prog(t, b2_0, 0.7));
      const sw = 560, sx = 540, sy = 330 - (1 - up) * 520;
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(-0.02);
      ctx.shadowColor = "rgba(0,0,0,0.35)"; ctx.shadowBlur = 30; ctx.shadowOffsetY = 14;
      fillRR(ctx, -sw / 2, -300, sw, 620, 12, "#f1e2c2", INK, 9); ctx.shadowColor = "transparent";
      fillRR(ctx, -sw / 2 + 22, -300, 22, 620, 11, "#d9c397", INK, 6); fillRR(ctx, sw / 2 - 44, -300, 22, 620, 11, "#d9c397", INK, 6);
      text(ctx, "BY ORDER OF CAESAR", 0, -232, { font: "700 30px Inter8", color: "#8a2f25", align: "center" });
      ["NO WHEELED CARTS", "INSIDE THE CITY", "DURING DAYLIGHT", "HOURS."].forEach((ln, i) => text(ctx, ln, 0, -130 + i * 70, { font: "700 44px Archivo", color: INK, align: "center", maxW: sw - 90 }));
      // seal
      circle(ctx, 150, 196, 52, "#b13b30", INK, 7); circle(ctx, 150, 196, 36, null, "rgba(255,220,190,0.6)", 4); text(ctx, "SPQR", 150, 207, { font: "700 24px SerifB", color: "#f8e6c3", align: "center" });
      ctx.restore();
      if (t > b2_0 + 4.4) { ctx.save(); ctx.globalAlpha = clamp((t - b2_0 - 4.4) / 0.4); fillRR(ctx, 300, 690, 480, 56, 20, "rgba(255,247,225,0.9)", INK, 5); text(ctx, "DAYLIGHT = NO CARTS", 540, 728, { font: "700 28px Inter8", color: "#8a2f25", align: "center", maxW: 430 }); ctx.restore(); }
    } else {
      // night: carts sneak back, noise, tired citizens
      const c1 = 220 + Math.sin(t * 1.6) * 14, c2 = 820 + Math.cos(t * 1.4) * 12;
      cart(ctx, c1, 1380, 0.85, "#6f4a2a"); cart(ctx, c2, 1350, 0.8, "#5c3d22");
      // lantern glows
      for (const lx of [c1 - 90, c2 + 90]) { const g = rad(ctx, lx, 1290, 4, lx, 1290, 130, [[0, "rgba(255,200,90,0.7)"], [1, "rgba(255,200,90,0)"]]); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lx, 1290, 130, 0, 6.28); ctx.fill(); circle(ctx, lx, 1290, 16, "#ffe2a0", INK, 5); }
      // noise SFX
      const np = backOut(prog(t, f0 + 1.8, 0.4));
      if (np > 0) {
        ctx.save(); ctx.translate(390, 330); ctx.rotate(-0.12); ctx.scale(np, np);
        text(ctx, "CLANK!", 0, 0, { font: "900 76px Archivo", color: "#ffe2a0", stroke: INK, lw: 14 });
        text(ctx, "CLANK!", 210, -110, { font: "900 64px Archivo", color: "#ffc24b", stroke: INK, lw: 12 });
        text(ctx, "RATTLE!", 100, 130, { font: "900 56px Archivo", color: "#ffd98a", stroke: INK, lw: 12 });
        ctx.restore();
      }
      // tired citizen in window right
      const tp = easeOut(prog(t, f0 + 3.2, 0.6));
      if (tp > 0) {
        ctx.save(); ctx.globalAlpha = tp; ctx.translate(884, 486);
        // pillow
        fillRR(ctx, -54, -46, 108, 86, 26, "#fdf3df", INK, 6);
        // face peeking over pillow
        circle(ctx, 0, -20, 38, "#f2caa4", INK, 6); inkLine(ctx, [[-20, -26], [-8, -22]], 5); inkLine(ctx, [[20, -26], [8, -22]], 5); inkLine(ctx, [[-10, -4], [10, -4]], 6);
        // hands holding pillow
        circle(ctx, -54, 0, 18, "#f2caa4", INK, 6); circle(ctx, 54, 0, 18, "#f2caa4", INK, 6);
        ctx.restore();
      }
      // final character shrug bottom center
      const cp = backOut(prog(t, f0 + 5.0, 0.5));
      if (cp > 0) {
        ctx.save(); ctx.translate(540, 1100); ctx.scale(cp, cp);
        roman(ctx, 0, 0, 1.35, "tired", -1.0 + Math.sin(t * 2) * 0.1, 1.0 - Math.sin(t * 2) * 0.1, t);
        speech(ctx, 0, -300, 560, 170, "NO TRAFFIC. NO SLEEP.", [20, 220], 0.02);
        ctx.restore();
      }
    }
    // painterly texture overlay
    for (let i = 0; i < 16; i++) { const x = (i * 263 + 50) % W, y = (i * 197 + 120) % H; ctx.fillStyle = i % 2 ? "rgba(255,235,200,0.05)" : "rgba(20,20,30,0.06)"; rr(ctx, x, y, 130, 70, 18); ctx.fill(); }
    ctx.restore();
    // dark vignette
    const vg = rad(ctx, 540, 900, 420, 540, 960, 1150, [[0, "rgba(0,0,0,0)"], [1, "rgba(10,8,6,0.5)"]]); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    drawCaptions(ctx, t, CH, { x: 540, y: 1690, font: "700 48px Inter8", color: "#ffffff", bg: "rgba(24,16,12,0.8)", bgStroke: hexA("#f4d8a8", 0.35), hiBg: "#ffd166", hiText: "#1b1206", padX: 24, padY: 15, radius: 16, maxW: 980, shadow: "rgba(0,0,0,0.4)" });
  }
};

// Engineered Within 3D-style cutaway — How a Ballpoint Pen Actually Works (9:16)
import { clamp, lerp, smooth, easeOut, easeInOut, backOut, prog, rr, fillRR, text, wrapLines, captionChunks, drawCaptions, sceneTimes, wordTime, star, arrow, lin, rad, circle, line, poly, hexA } from "../../lib/kit.mjs";
const W = 1080, H = 1920;
const BG = "#081321", CYAN = "#38e1ff", AMBER = "#ffb454", INK = "#eaf4ff", MUT = "#7f9bb8";
const CH = [];
function bg(ctx, t) {
  ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
  const g = rad(ctx, 540, 880, 80, 540, 880, 1050, [[0, "rgba(30,80,130,0.55)"], [0.5, "rgba(10,30,55,0.25)"], [1, "rgba(4,10,18,0)"]]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.strokeStyle = "rgba(80,150,220,0.10)"; ctx.lineWidth = 1.5;
  for (let x = 0; x < W; x += 54) line(ctx, x, 0, x, H); for (let y = 0; y < H; y += 54) line(ctx, 0, y, W, y);
  ctx.strokeStyle = "rgba(80,150,220,0.06)"; for (let x = 0; x < W; x += 54) for (let y = 0; y < H; y += 54) { line(ctx, x + 8, y, x + 22, y); }
  ctx.restore();
  // vignette
  const vg = rad(ctx, 540, 900, 500, 540, 960, 1200, [[0, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,0.55)"]]); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
}
function metalGrad(ctx, x0, x1) { return lin(ctx, x0, 0, x1, 0, [[0, "#6f8298"], [0.28, "#f1f7ff"], [0.55, "#b9cbdd"], [0.8, "#eef6ff"], [1, "#5c6f84"]]); }
function springPath(ctx, cx, y0, y1, turns, rad2, col, lw) {
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.shadowColor = col; ctx.shadowBlur = 8;
  ctx.beginPath(); const n = turns * 16;
  for (let i = 0; i <= n; i++) { const u = i / n, y = lerp(y0, y1, u); const x = cx + Math.sin(u * turns * Math.PI * 2) * rad2; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
  ctx.stroke(); ctx.restore();
}
function drawPen(ctx, x, y, s, press, t, opts = {}) {
  // press 0..1; local pen spans y -430..470, width ~150
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.rotate((opts.rot || 0));
  // shadow/glow behind
  ctx.save(); ctx.shadowColor = hexA(CYAN, 0.35); ctx.shadowBlur = 60; fillRR(ctx, -82, -360, 164, 720, 82, "rgba(20,60,90,0.55)"); ctx.restore();
  // click button cap
  const capY = -438 + press * 44;
  fillRR(ctx, -34, capY, 68, 90, 24, metalGrad(ctx, -34, 34), "#2b3d52", 3);
  fillRR(ctx, -20, capY + 10, 12, 60, 6, "rgba(255,255,255,0.55)");
  // top barrel
  fillRR(ctx, -78, -352, 156, 210, 40, lin(ctx, -78, 0, 78, 0, [[0, "rgba(120,160,200,0.35)"], [0.25, "rgba(230,245,255,0.45)"], [0.55, "rgba(110,150,190,0.3)"], [0.82, "rgba(235,248,255,0.5)"], [1, "rgba(80,120,160,0.35)"]]), "#8fc4e8", 3);
  // cam mechanism (visible inside)
  const camY = -300 + press * 56;
  ctx.save(); ctx.translate(0, camY);
  fillRR(ctx, -38, 0, 76, 84, 12, lin(ctx, -38, 0, 38, 0, [[0, "#8c9db0"], [0.4, "#f7fbff"], [1, "#6a7c90"]]), "#31465c", 3);
  ctx.strokeStyle = AMBER; ctx.lineWidth = 5; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-26, 26); ctx.lineTo(0, 10); ctx.lineTo(24, 34); ctx.lineTo(2, 60); ctx.stroke();
  ctx.restore();
  // barrel body (ghost / cutaway)
  ctx.save(); rr(ctx, -74, -352, 148, 710, 60); ctx.clip();
  ctx.fillStyle = "rgba(8,24,40,0.72)"; ctx.fillRect(-74, -150, 148, 510);
  // ink cartridge moving down with press
  const cartShift = press * 62;
  // cartridge tube
  const cartTop = -190 + cartShift;
  fillRR(ctx, -26, cartTop, 52, 500, 16, lin(ctx, -26, 0, 26, 0, [[0, "#1b4f9c"], [0.4, "#4a9df2"], [0.7, "#1e63b8"], [1, "#123a78"]]), "#0c2e63", 3);
  fillRR(ctx, -16, cartTop + 22, 10, 420, 5, "rgba(255,255,255,0.35)");
  // ink bubbles when pressing
  if (opts.flow) { for (let i = 0; i < 6; i++) { const u = ((t * 0.8 + i / 6) % 1); circle(ctx, -8 + (i % 3) * 10, cartTop + 90 + u * 380, 4, "rgba(160,220,255,0.75)"); } }
  // spring around lower cartridge
  const sprTop = 30 + cartShift * 0.35, sprBot = 210 - press * 0;
  springPath(ctx, 0, sprTop, sprBot, 10, 40, "#ffcc7a", 6);
  // barrel overlay sides (to feel glassy)
  ctx.fillStyle = lin(ctx, -74, 0, 0, 0, [[0, "rgba(180,220,255,0.28)"], [1, "rgba(180,220,255,0)"]]); ctx.fillRect(-74, -150, 40, 510);
  ctx.restore();
  // barrel outline
  rr(ctx, -74, -352, 148, 710, 60); ctx.strokeStyle = "rgba(180,225,255,0.55)"; ctx.lineWidth = 4; ctx.stroke();
  // grip ridges
  for (let i = 0; i < 7; i++) { ctx.strokeStyle = "rgba(255,255,255,0.18)"; ctx.lineWidth = 3; bez(ctx, -66, 100 + i * 24, 66, 100 + i * 24); }
  // tip cone
  const tipTop = 300;
  poly(ctx, [[-74, tipTop], [74, tipTop], [34, 420], [17, 438], [-17, 438], [-34, 420]], lin(ctx, -74, 0, 74, 0, [[0, "#7d8fa4"], [0.3, "#eaf4ff"], [0.6, "#9fb4c8"], [0.85, "#f4faff"], [1, "#5d7085"]]), "#2e4257", 4);
  // socket & ball
  const ballY = 452 + press * 6;
  circle(ctx, 0, ballY, 21, rad(ctx, -6, ballY - 8, 2, 0, ballY, 26, [[0, "#ffffff"], [0.5, "#c8d8e6"], [1, "#6d8296"]]), "#23364a", 4);
  // ink line drawn from ball when flow (macro)
  if (opts.write) { ctx.save(); ctx.strokeStyle = "#2f7ee6"; ctx.lineWidth = 7; ctx.lineCap = "round"; line(ctx, 0, ballY + 24, 0, ballY + 24 + 90 * opts.write); ctx.restore(); }
  ctx.restore();
}
function bez(ctx, x0, y0, x1, y1) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(0, (y0 + y1) / 2 + 8, x1, y1); ctx.stroke(); }
function callout(ctx, x, y, tx, ty, title, sub, side = 1, p = 1) {
  if (p <= 0) return; ctx.save(); ctx.globalAlpha = clamp(p * 1.5);
  ctx.strokeStyle = CYAN; ctx.lineWidth = 3; ctx.shadowColor = CYAN; ctx.shadowBlur = 10;
  ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(lerp(tx, x, 0.45), y); ctx.lineTo(lerp(tx, x, easeOut(p)), y); ctx.stroke(); ctx.shadowBlur = 0;
  circle(ctx, tx, ty, 6, CYAN);
  const bx = side > 0 ? x : x - 330;
  fillRR(ctx, bx, y - 46, 330, 92, 14, "rgba(6,22,38,0.88)", hexA(CYAN, 0.5), 2.5);
  text(ctx, title, bx + 18, y - 8, { font: "700 26px Inter8", color: INK });
  text(ctx, sub, bx + 18, y + 26, { font: "600 21px JBMono", color: CYAN });
  ctx.restore();
}
function chip(ctx, x, y, n, label, col = CYAN) {
  fillRR(ctx, x - 150, y - 34, 300, 68, 34, "rgba(6,22,38,0.85)", hexA(col, 0.55), 2.5);
  circle(ctx, x - 116, y, 20, col); text(ctx, String(n), x - 116, y + 8, { font: "700 24px Archivo", color: "#04121e", align: "center" });
  text(ctx, label, x - 84, y + 9, { font: "700 27px Inter8", color: INK });
}
export default {
  width: W, height: H,
  draw(ctx, t, T) {
    if (!CH.length) CH.push(...captionChunks(T, { perLine: 4, maxChars: 24 }));
    bg(ctx, t);
    const [h0, h1] = sceneTimes(T, "hook"), [b0, b1] = sceneTimes(T, "body"), [b2_0, b2_1] = sceneTimes(T, "body2"), [f0, f1] = sceneTimes(T, "finish");
    // header chip
    fillRR(ctx, 54, 64, 386, 58, 29, "rgba(6,22,38,0.82)", hexA(CYAN, 0.45), 2.5); circle(ctx, 92, 93, 8, CYAN); text(ctx, "ENGINEERED WITHIN · EP 04", 114, 102, { font: "700 24px Inter8", color: "#fff" });

    if (t < h1 + 0.25) {
      const click1 = Math.max(0, Math.sin(clamp((t - 0.6) / 0.5) * Math.PI));
      const click2 = Math.max(0, Math.sin(clamp((t - 1.5) / 0.5) * Math.PI));
      const press = Math.max(click1, click2);
      drawPen(ctx, 540, 830, 1.32, press, t, { rot: Math.sin(t * 0.8) * 0.04 });
      // arrow callouts
      callout(ctx, 620, 380, 600, 470, "SPRING", "stores the click energy", 1, easeOut(prog(t, h0 + 2.2, 0.5)));
      callout(ctx, 460, 640, 520, 600, "CAM", "rotates each press", -1, easeOut(prog(t, h0 + 3.4, 0.5)));
      callout(ctx, 640, 1220, 560, 1240, "BALL TIP", "rolls ink onto paper", 1, easeOut(prog(t, h0 + 4.6, 0.5)));
      // click ripples
      for (const ct of [0.85, 1.75]) { const u = clamp((t - ct) / 0.45); if (u > 0 && u < 1) { ctx.strokeStyle = hexA(CYAN, 0.6 * (1 - u)); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(540, 300, 40 + u * 90, 0, 6.28); ctx.stroke(); } }
    } else if (t < b1 + 0.25) {
      const press = smooth(prog(t, b0 + 0.8, 1.2));
      drawPen(ctx, 430, 840, 1.18, press, t, { flow: true, write: clamp((t - b0 - 3.5) / 3) });
      // ink flow label and arrows
      const fp = easeOut(prog(t, b0 + 1.2, 0.5));
      if (fp > 0) {
        ctx.save(); ctx.globalAlpha = fp;
        text(ctx, "INK FLOW", 760, 900, { font: "700 26px Inter8", color: CYAN });
        arrow(ctx, 690, 980, 590, 1090, CYAN, 4, 14);
        text(ctx, "cartridge pushed down", 690, 1040, { font: "600 24px Inter6", color: MUT });
        // paper strip right
        fillRR(ctx, 760, 1180, 250, 340, 16, "#f4f1e8"); ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = 2; rr(ctx, 760, 1180, 250, 340, 16); ctx.stroke();
        ctx.strokeStyle = "#2f7ee6"; ctx.lineWidth = 7; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(800, 1330); ctx.bezierCurveTo(850, 1260, 900, 1400, 960, 1310); ctx.stroke();
        text(ctx, "PAPER", 885, 1560, { font: "700 22px Inter8", color: MUT, align: "center" });
        ctx.restore();
      }
      callout(ctx, 700, 520, 520, 600, "CAM + GROOVES", "guided like a rail", 1, easeOut(prog(t, b0 + 2.8, 0.5)));
      callout(ctx, 380, 1040, 470, 940, "SPRING", "compressed, loaded", -1, easeOut(prog(t, b0 + 1.5, 0.5)));
      callout(ctx, 720, 1340, 520, 1330, "BALL + SOCKET", "rolls to release ink", 1, easeOut(prog(t, b0 + 4.2, 0.5)));
      text(ctx, "SECTION A–A · X-RAY VIEW", 540, 1690, { font: "600 24px JBMono", color: MUT, align: "center" });
    } else if (t < b2_1 + 0.25) {
      const press = 1 - smooth(prog(t, b2_0 + 0.8, 1.0));
      drawPen(ctx, 420, 840, 1.12, press, t, {});
      // cam profile rotating wheel right
      const cx = 790, cy = 560, r = 150; const rot = (t - b2_0) * 1.6;
      ctx.save(); ctx.translate(cx, cy);
      circle(ctx, 0, 0, r + 26, "rgba(6,22,38,0.85)", hexA(CYAN, 0.45), 3);
      ctx.save(); ctx.rotate(rot);
      ctx.beginPath(); for (let i = 0; i < 64; i++) { const a = i / 64 * 6.283; const rr2 = r * (0.82 + 0.12 * Math.cos(a * 3) + 0.06 * Math.sin(a * 5)); ctx.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); } ctx.closePath();
      ctx.fillStyle = lin(ctx, -r, -r, r, r, [[0, "#dbeafe"], [0.5, "#60a5fa"], [1, "#1e3a8a"]]); ctx.fill(); ctx.strokeStyle = "#0b2545"; ctx.lineWidth = 5; ctx.stroke();
      circle(ctx, 0, 0, 34, "#0b2545", CYAN, 4); circle(ctx, 36, -20, 26, "rgba(255,255,255,0.35)");
      ctx.restore();
      text(ctx, "CAM PROFILE", cx, cy + r + 74, { font: "700 26px Inter8", color: INK, align: "center" });
      text(ctx, "rotates into the groove", cx, cy + r + 108, { font: "600 22px Inter6", color: MUT, align: "center" });
      ctx.restore();
      // sealed badge
      const sp = backOut(prog(t, b2_0 + 3.4, 0.45));
      if (sp > 0) { ctx.save(); ctx.translate(790, 880); ctx.scale(sp, sp); fillRR(ctx, -150, -44, 300, 88, 44, "rgba(6,22,38,0.9)", AMBER, 3); text(ctx, "BALL SEATED · SEALED", 0, 10, { font: "700 24px Inter8", color: AMBER, align: "center" }); ctx.restore(); }
      callout(ctx, 360, 500, 380, 560, "CAM ROTATES", "into the locking groove", -1, easeOut(prog(t, b2_0 + 0.8, 0.5)));
      callout(ctx, 680, 1140, 470, 950, "SPRING RETURNS", "lifts cartridge back up", 1, easeOut(prog(t, b2_0 + 2.2, 0.5)));
      callout(ctx, 380, 1340, 430, 1280, "TIP SEALS", "no dry-out, no leaks", -1, easeOut(prog(t, b2_0 + 4.0, 0.5)));
    } else {
      // finish assembled pen + recap
      const spin = Math.sin((t - f0) * 0.6) * 0.08;
      drawPen(ctx, 540, 760, 1.05, 0, t, { rot: spin });
      text(ctx, "3 MECHANISMS. ONE CLICK.", 540, 1430, { font: "900 50px Archivo", color: INK, align: "center", maxW: 940 });
      const cp = easeOut(prog(t, f0 + 0.8, 0.5));
      ctx.save(); ctx.globalAlpha = cp;
      chip(ctx, 240, 1520, 1, "SPRING", CYAN); chip(ctx, 840, 1520, 2, "CAM", AMBER); chip(ctx, 540, 1604, 3, "BALL TIP", "#a78bfa");
      text(ctx, "The best design is the one you never notice.", 540, 1710, { font: "600 32px Inter6", color: MUT, align: "center", maxW: 900 });
      ctx.restore();
      // faint floating dots
      for (let i = 0; i < 14; i++) circle(ctx, 120 + (i * 173) % 840, 300 + ((i * 251 + (t - f0) * 22) % 1100), 2.5, hexA(CYAN, 0.35));
    }
    drawCaptions(ctx, t, CH, { x: 540, y: 1760, font: "700 46px Inter8", color: "#ffffff", bg: "rgba(6,20,34,0.86)", bgStroke: hexA(CYAN, 0.35), hiBg: CYAN, hiText: "#04121e", padX: 24, padY: 15, radius: 16, maxW: 980 });
  }
};

// Paint Explainer — 3 Heists Ruined by Tiny Mistakes (MS-Paint comic listicle, 16:9)
import { clamp, lerp, smooth, easeOut, easeInOut, backOut, prog, rr, fillRR, text, wrapLines, captionChunks, drawCaptions, sceneTimes, wordTime, star, arrow, lin, rad, circle, line, poly } from "../../lib/kit.mjs";
const W = 1920, H = 1080, OUT = "#111111", YEL = "#FFE14D", RED = "#EF3B2D", BLUE = "#2F7DE1", GREEN = "#3DBB4A", SKIN = "#FFC9A3";
const CH = [];
const BANNERS = { hook: ["3 HEISTS RUINED BY TINY MISTAKES", "0 / 3"], list1: ["HEIST #1 · THE VAULT", "1 / 3"], list2: ["HEIST #2 · THE PAINTING", "2 / 3"], list3: ["HEIST #3 · THE SELFIE", "3 / 3"], finish: ["THE LESSON", "3 / 3"] };
const banner = (ctx, t, T) => {
  const sc = T.scenes.find(s => t >= s.start && t < (s.end || 99)) || T.scenes[T.scenes.length - 1];
  let cur = T.scenes[0]; for (const s of T.scenes) if (t >= s.start) cur = s;
  const [title, badge] = BANNERS[cur.id] || BANNERS.hook;
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, 104);
  ctx.strokeStyle = OUT; ctx.lineWidth = 8; line(ctx, 0, 104, W, 104);
  fillRR(ctx, 40, 18, 74, 68, 14, YEL, OUT, 7); text(ctx, badge, 77, 66, { font: "700 30px Archivo", color: OUT, align: "center" });
  text(ctx, title, 140, 68, { font: "700 46px Archivo", color: OUT, maxW: 1600 });
};
function head(ctx, x, y, s, mode = "smile", skin = SKIN, hair = "#3B2A1A") {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  // neck + thin body
  ctx.strokeStyle = OUT; ctx.lineWidth = 8; ctx.lineCap = "round";
  ctx.fillStyle = BLUE; ctx.beginPath(); ctx.moveTo(-38, 78); ctx.lineTo(38, 78); ctx.lineTo(52, 210); ctx.lineTo(-52, 210); ctx.closePath(); ctx.fill(); ctx.stroke();
  // head
  ctx.beginPath(); ctx.ellipse(0, 0, 92, 104, 0, 0, 6.28); ctx.fillStyle = skin; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 9; ctx.stroke();
  // hair cap
  ctx.beginPath(); ctx.moveTo(-92, -22); ctx.bezierCurveTo(-86, -120, 60, -140, 92, -30); ctx.bezierCurveTo(44, -64, -20, -48, -92, -22); ctx.closePath(); ctx.fillStyle = hair; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 8; ctx.stroke();
  // ears
  circle(ctx, -94, 8, 16, skin, OUT, 6); circle(ctx, 94, 8, 16, skin, OUT, 6);
  // eyes
  const ey = mode === "shock" ? 30 : 20, er = mode === "shock" ? 27 : 21;
  for (const sx of [-36, 36]) { circle(ctx, sx, -8, er, "#fff", OUT, 6); circle(ctx, sx + (mode === "smug" ? 5 : 0), -6, 9, OUT); }
  // brows
  ctx.strokeStyle = OUT; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(-62, -46); ctx.lineTo(-14, mode === "shock" ? -66 : -40); ctx.moveTo(62, -46); ctx.lineTo(14, mode === "shock" ? -66 : -40); ctx.stroke();
  // mouth
  ctx.beginPath();
  if (mode === "shock") { ctx.ellipse(0, 58, 26, 34, 0, 0, 6.28); ctx.fillStyle = "#5B1A1A"; ctx.fill(); ctx.stroke(); }
  else if (mode === "smile") { ctx.arc(0, 38, 48, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); }
  else if (mode === "smug") { ctx.arc(8, 40, 42, 0.1 * Math.PI, 0.72 * Math.PI); ctx.stroke(); }
  else { ctx.arc(0, 70, 40, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke(); }
  ctx.restore();
}
function robber(ctx, x, y, s, mask = true) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.strokeStyle = OUT; ctx.lineWidth = 8; ctx.lineCap = "round";
  // body
  ctx.fillStyle = "#2B2B2B"; ctx.beginPath(); ctx.moveTo(-34, 20); ctx.lineTo(34, 20); ctx.lineTo(44, 140); ctx.lineTo(-44, 140); ctx.closePath(); ctx.fill(); ctx.stroke();
  // legs/arms
  line(ctx, -22, 140, -30, 210); line(ctx, 22, 140, 30, 210);
  line(ctx, -40, 40, -86, 96); line(ctx, 40, 40, 88, 84);
  // head mask
  circle(ctx, 0, -24, 58, "#222", OUT, 8);
  fillRR(ctx, -52, -44, 104, 34, 14, "#fff", OUT, 6);
  circle(ctx, -20, -27, 8, OUT); circle(ctx, 20, -27, 8, OUT);
  ctx.restore();
}
function burstLabel(ctx, x, y, label, color = RED, rot = -0.07, size = 44, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  const w = Math.max(230, ctx.measureText ? 0 : 0);
  ctx.beginPath();
  const pts = []; for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; const r = (i % 2 ? 170 : 205); pts.push([Math.cos(a) * r, Math.sin(a) * r * 0.55]); }
  poly(ctx, pts, color, OUT, 9);
  ctx.font = `700 ${size}px Archivo`; let fs = size; while (ctx.measureText(label).width > 290 && fs > 20) { fs -= 2; ctx.font = `700 ${fs}px Archivo`; }
  text(ctx, label, 0, fs * 0.34, { font: `700 ${fs}px Archivo`, color: "#fff", align: "center" });
  ctx.restore();
}
function paintBg(ctx, color = "#FBF7EE") { ctx.fillStyle = color; ctx.fillRect(0, 0, W, H); }
export default {
  width: W, height: H,
  draw(ctx, t, T) {
    if (!CH.length) CH.push(...captionChunks(T, { perLine: 6, maxChars: 34 }));
    paintBg(ctx);
    const [h0, h1] = sceneTimes(T, "hook"), [l10, l11] = sceneTimes(T, "list1"), [l20, l21] = sceneTimes(T, "list2"), [l30, l31] = sceneTimes(T, "list3"), [f0, f1] = sceneTimes(T, "finish");
    const tail = () => { drawCaptions(ctx, t, CH, { x: 960, y: 1008, font: "700 44px LSansB", color: "#fff", bg: OUT, bgStroke: null, hiBg: YEL, hiText: OUT, padX: 22, padY: 12, radius: 12, maxW: 1780, stroke: OUT, lw: 0, uppercase: true, shadow: "rgba(0,0,0,0.3)" }); ctx.save(); banner(ctx, t, T); ctx.restore(); };

    if (t < h1 + 0.25) {
      // hook: big yellow starburst + 3 robbers + money
      star(ctx, 960, 560, 300, YEL, OUT, 10, 16, 0.78);
      text(ctx, "3 HEISTS", 960, 510, { font: "700 132px Archivo", color: OUT, align: "center", stroke: "#fff", lw: 0 });
      text(ctx, "ALMOST PERFECT...", 960, 620, { font: "700 72px Archivo", color: RED, align: "center" });
      robber(ctx, 250, 560, 1.5); robber(ctx, 1670, 560, 1.5);
      // money bag
      ctx.save(); ctx.translate(960, 850); ctx.fillStyle = "#C89B3C"; ctx.strokeStyle = OUT; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.ellipse(0, 20, 90, 78, 0, 0, 6.28); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-30, -50); ctx.lineTo(30, -50); ctx.lineTo(42, -94); ctx.lineTo(-42, -94); ctx.closePath(); ctx.fill(); ctx.stroke();
      text(ctx, "$", 0, 52, { font: "700 86px Archivo", color: GREEN, align: "center", stroke: OUT, lw: 6 });
      ctx.restore();
      burstLabel(ctx, 1520, 860, "ALMOST!", YEL, 0.05, 40, 0.82);
      text(ctx, "ALMOST.", 380, 840, { font: "700 110px Archivo", color: OUT, align: "center" });
      tail(); return;
    }
    if (t < l11 + 0.2) {
      // vault scene
      const a = prog(t, l10, 0.6);
      // bank building
      fillRR(ctx, 300, 300, 780, 470, 10, "#D9D2C3", OUT, 9);
      ctx.fillStyle = "#C8BFAE"; ctx.fillRect(300, 300, 780, 90); ctx.strokeRect(300, 300, 780, 90);
      text(ctx, "BANK", 690, 372, { font: "700 64px Archivo", color: OUT, align: "center" });
      for (let i = 0; i < 4; i++) fillRR(ctx, 360 + i * 175, 430, 70, 310, 6, "#EDE7DA", OUT, 7);
      // vault door
      circle(ctx, 690, 600, 150, "#8E949C", OUT, 10); circle(ctx, 690, 600, 96, "#6E747C", OUT, 8);
      for (let i = 0; i < 6; i++) { const ang = i / 6 * 6.28; line(ctx, 690, 600, 690 + Math.cos(ang) * 130, 600 + Math.sin(ang) * 130); }
      circle(ctx, 690, 600, 26, "#C7CBD0", OUT, 6);
      // drill
      ctx.save(); ctx.translate(1150, 610); ctx.rotate(Math.sin(t * 20) * 0.02);
      fillRR(ctx, -40, -34, 170, 68, 14, RED, OUT, 8);
      fillRR(ctx, -110, -16, 74, 32, 8, "#BFC5CC", OUT, 7);
      poly(ctx, [[-150, -12], [-190, 0], [-150, 12]], "#FFE08A", OUT, 6);
      ctx.restore();
      robber(ctx, 1320, 640, 1.25);
      // cash pile
      for (let i = 0; i < 5; i++) fillRR(ctx, 1440 + i * 20, 830 - i * 20, 210, 54, 12, "#8FD48F", OUT, 7);
      // mistake bubble: keys locked in car
      const kt = wordTime(T, "locks");
      if (t > kt - 0.2) {
        const s = backOut(clamp((t - kt + 0.2) / 0.4));
        ctx.save(); ctx.translate(360, 850); ctx.scale(s, s);
        // car
        fillRR(ctx, -240, -70, 440, 140, 34, "#F2C14E", OUT, 9);
        fillRR(ctx, -140, -140, 230, 90, 26, "#F2C14E", OUT, 9);
        fillRR(ctx, -112, -122, 88, 58, 12, "#BFE3FF", OUT, 6); fillRR(ctx, -12, -122, 82, 58, 12, "#BFE3FF", OUT, 6);
        circle(ctx, -140, 74, 46, "#333", OUT, 8); circle(ctx, 140, 74, 46, "#333", OUT, 8);
        // keys in window
        ctx.save(); ctx.translate(-60, -90); ctx.rotate(0.4);
        circle(ctx, -22, -14, 18, null, OUT, 8); fillRR(ctx, 0, -10, 66, 14, 6, OUT); fillRR(ctx, 44, 2, 10, 22, 4, OUT); fillRR(ctx, 24, 2, 10, 16, 4, OUT);
        ctx.restore();
        burstLabel(ctx, 230, -190, "THE KEYS?!", RED, -0.08, 42, 0.72);
        ctx.restore();
      }
      head(ctx, 1560, 500, 1.05, "shock", SKIN, "#2B2B2B");
      text(ctx, "THE GETAWAY CAR", 360, 1000, { font: "700 28px Inter8", color: OUT, align: "center" });
      tail(); return;
    }
    if (t < l21 + 0.2) {
      // painting + mom
      // wall strip
      ctx.fillStyle = "#8CD0E8"; ctx.fillRect(0, 104, W, 600);
      ctx.fillStyle = "#C98D5A"; ctx.fillRect(0, 700, W, 380);
      ctx.strokeStyle = OUT; ctx.lineWidth = 8; line(ctx, 0, 700, W, 700);
      // painting frame
      ctx.save(); ctx.translate(620, 380); ctx.rotate(Math.sin(t * 0.8) * 0.015);
      fillRR(ctx, -260, -190, 520, 380, 8, "#D9A43A", OUT, 10);
      fillRR(ctx, -208, -140, 416, 280, 4, "#7FC8E8", OUT, 6);
      // abstract priceless painting: sky + mountain + sun
      ctx.save(); rr(ctx, -208, -140, 416, 280, 4); ctx.clip();
      ctx.fillStyle = "#7FC8E8"; ctx.fillRect(-208, -140, 416, 280);
      poly(ctx, [[-208, 140], [-80, -40], [20, 80], [100, -10], [208, 120], [208, 140]], "#6FAE62", OUT, 5);
      circle(ctx, 110, -70, 34, "#FFE14D", OUT, 5);
      ctx.restore();
      ctx.restore();
      // gap where painting was cut? scissors + rolled canvas
      // mom head with glasses & phone
      head(ctx, 1420, 500, 1.15, "shock", "#FFD3B0", "#B8B8C0");
      // glasses
      for (const sx of [-36, 36]) { circle(ctx, 1420 + sx * 1.15, 500 - 8 * 1.15, 38, null, OUT, 7); }
      // phone in hand
      ctx.save(); ctx.translate(1240, 700); ctx.rotate(-0.15);
      fillRR(ctx, -44, -78, 88, 156, 16, "#222", OUT, 8); fillRR(ctx, -34, -64, 68, 112, 8, "#DFF6FF", OUT, 4);
      text(ctx, "911", 0, 10, { font: "700 34px Archivo", color: RED, align: "center" });
      ctx.restore();
      // speech bubble
      ctx.save(); ctx.translate(1030, 250);
      fillRR(ctx, -260, -90, 520, 150, 40, "#fff", OUT, 8);
      poly(ctx, [[160, 56], [220, 120], [110, 58]], "#fff", OUT, 8);
      ctx.fillStyle = "#fff"; ctx.fillRect(126, 40, 108, 24);
      text(ctx, "I FOUND IT, OFFICER!", 0, 5, { font: "700 34px Archivo", color: OUT, align: "center" });
      ctx.restore();
      burstLabel(ctx, 1560, 900, "MOM CALLED THE COPS", RED, -0.03, 34, 0.95);
      // rolled painting behind couch
      fillRR(ctx, 1690, 760, 190, 170, 20, "#7A4BA8", OUT, 8);
      tail(); return;
    }
    if (t < l31 + 0.2) {
      // plane selfie scene
      ctx.fillStyle = "#BFE6FF"; ctx.fillRect(0, 104, W, 976);
      // clouds
      for (const [cx, cy, s] of [[260, 300, 1.2], [1600, 420, 1.4], [900, 240, 1]]) { ctx.fillStyle = "#fff"; for (let i = 0; i < 4; i++) circle(ctx, cx + (i - 1.5) * 46 * s, cy + (i % 2) * 18 * s, 50 * s, "#fff"); }
      // plane window frame
      fillRR(ctx, 520, 210, 880, 700, 70, "#E8EDF2", OUT, 12); fillRR(ctx, 590, 280, 740, 560, 50, "#6EC6F2", OUT, 8);
      // seat rows
      for (const sx of [150, 1620]) { fillRR(ctx, sx, 360, 150, 520, 34, "#33507A", OUT, 9); fillRR(ctx, sx + 18, 390, 114, 220, 22, "#496B9C", OUT, 6); }
      // selfie guy + phone
      head(ctx, 880, 540, 1.5, "smug", SKIN, "#1F1F1F");
      // selfie arm + phone
      ctx.save(); ctx.translate(1250, 560); ctx.rotate(0.12);
      fillRR(ctx, -90, -150, 180, 300, 26, "#222", OUT, 10); fillRR(ctx, -74, -126, 148, 250, 12, "#DFF6FF", OUT, 5);
      circle(ctx, 0, -12, 54, SKIN, OUT, 7); ctx.fillStyle = SKIN; ctx.fillRect(-42, -54, 84, 30);
      circle(ctx, -22, -14, 8, OUT); circle(ctx, 22, -14, 8, OUT); ctx.strokeStyle = OUT; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 10, 30, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      ctx.restore();
      // money suitcase
      fillRR(ctx, 1520, 730, 300, 190, 24, "#C89B3C", OUT, 9); fillRR(ctx, 1520, 770, 300, 26, 4, "#B0842F", OUT, 6);
      for (let i = 0; i < 4; i++) fillRR(ctx, 1560 + i * 56, 690 + (i % 2) * 16, 120, 46, 8, "#8FD48F", OUT, 6);
      // social post bubble
      const pt = wordTime(T, "posts");
      if (t > pt - 0.2) {
        const s = backOut(clamp((t - pt + 0.2) / 0.4));
        ctx.save(); ctx.translate(340, 520); ctx.scale(s, s); ctx.rotate(-0.06);
        fillRR(ctx, -230, -190, 460, 380, 36, "#fff", OUT, 9);
        circle(ctx, -150, -112, 46, SKIN, OUT, 7); text(ctx, "REAL NAME", -80, -100, { font: "700 36px Archivo", color: OUT });
        fillRR(ctx, -190, -36, 380, 180, 16, "#BFE6FF", OUT, 6);
        // tiny face in post
        circle(ctx, 0, 54, 54, SKIN, OUT, 6); circle(ctx, -18, 44, 7, OUT); circle(ctx, 18, 44, 7, OUT);
        text(ctx, "LIKES: 12.4K", 0, 180, { font: "700 30px Inter8", color: RED, align: "center" });
        ctx.restore();
      }
      burstLabel(ctx, 1610, 240, "POSTED ONLINE", RED, 0.06, 42, 0.95);
      tail(); return;
    }
    // finish scene
    const fe = easeOut(prog(t, f0, 0.5));
    ctx.save(); ctx.globalAlpha = fe;
    text(ctx, "CAUGHT BY THEMSELVES", W / 2, 300, { font: "700 92px Archivo", color: OUT, align: "center" });
    for (let i = 0; i < 3; i++) {
      const x = 350 + i * 610;
      fillRR(ctx, x - 220, 390, 440, 330, 26, "#fff", OUT, 9);
      // cross drawn first so it only marks the portrait area and never covers text
      ctx.save(); ctx.strokeStyle = RED; ctx.lineWidth = 14; ctx.lineCap = "round"; line(ctx, x - 175, 545, x + 175, 700); line(ctx, x + 175, 545, x - 175, 700); ctx.restore();
      circle(ctx, x - 176, 430, 32, [RED, BLUE, GREEN][i], OUT, 6); text(ctx, String(i + 1), x - 176, 443, { font: "700 36px Archivo", color: "#fff", align: "center" });
      text(ctx, ["KEYS IN CAR", "MOM FOUND IT", "SELFIE POSTED"][i], x, 502, { font: "700 34px Archivo", color: OUT, align: "center", maxW: 360 });
      head(ctx, x, 620, 0.72, ["shock", "shock", "smug"][i], SKIN, ["#2B2B2B", "#B8B8C0", "#1F1F1F"][i]);
    }
    fillRR(ctx, 560, 790, 800, 130, 30, YEL, OUT, 9);
    text(ctx, "3 CRIMES · 3 TINY MISTAKES", 960, 870, { font: "700 48px Archivo", color: OUT, align: "center" });
    ctx.restore();
    tail();
  }
};

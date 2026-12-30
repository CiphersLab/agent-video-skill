// Chapter Listicle Explainer — "6 Jobs an AI Agent Can Do in Your Restaurant" (9:16, 60s)
import {
  clamp, lerp, easeOut, easeInOut, backOut, prog, rr, fillRR, text, boxText,
  captionChunks, drawChipCaptions, star, arrow, hexA, circle, line, poly,
} from "../../lib/kit.mjs";

const W = 1080, H = 1920;
const INK = "#143d25", DARK = "#0f2e1c", GREEN = "#1e7a45", MID = "#2fb968";
const LIME = "#f6ff5c", BRIGHT = "#eaff4a", PAPER = "#f7fbf3", WHITE = "#ffffff";
const RED = "#e0463c", REDSOFT = "#ffe3de";
const CARD = { x: 70, y: 540, w: 940, h: 740 };

const SCENES = {
  hook: { n: 0, strip: "AI AGENT · RESTAURANT", lines: [] },
  ch1: { n: 1, strip: "ANSWERS MESSAGES", lines: ["BOOKS", "THE TABLE"] },
  ch2: { n: 2, strip: "TAKES ORDERS", lines: ["SENDS IT", "TO THE KITCHEN"] },
  ch3: { n: 3, strip: "READS REVIEWS", lines: ["REPLIES", "IN YOUR VOICE"] },
  ch4: { n: 4, strip: "CHECKS STOCK", lines: ["TEXTS YOU", "BEFORE THE RUSH"] },
  ch5: { n: 5, strip: "SCREENS STAFF", lines: ["BOOKS THE", "INTERVIEW"] },
  ch6: { n: 6, strip: "FOLLOWS UP", lines: ["BRINGS GUESTS", "BACK IN"] },
  finish: { n: 7, strip: "GET STARTED · FREE STARTER MENU", lines: ["SIX JOBS.", "ONE AGENT."] },
};
const ORDER = ["hook", "ch1", "ch2", "ch3", "ch4", "ch5", "ch6", "finish"];
const CH = [];

/* ------------------------------------------------------------------ chrome */
function drawBg(ctx) {
  const g = ctx.createLinearGradient(0, 0, W * 0.3, H);
  g.addColorStop(0, "#e4ff9e");
  g.addColorStop(0.35, "#cbf676");
  g.addColorStop(0.7, "#b7ef5f");
  g.addColorStop(1, "#9fe54e");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const rg = ctx.createRadialGradient(540, 430, 40, 540, 430, 780);
  rg.addColorStop(0, "rgba(255,255,255,0.45)");
  rg.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.fillStyle = "rgba(20,61,37,0.07)";
  for (let y = 40; y < H; y += 46) {
    const ox = (Math.floor(y / 46) % 2) * 23;
    for (let x = 0; x < W; x += 46) { ctx.beginPath(); ctx.arc(x + ox, y, 2.2, 0, 6.283); ctx.fill(); }
  }
  ctx.restore();
  const b = ctx.createLinearGradient(0, H - 420, 0, H);
  b.addColorStop(0, "rgba(20,61,37,0)");
  b.addColorStop(1, "rgba(20,61,37,0.20)");
  ctx.fillStyle = b;
  ctx.fillRect(0, H - 420, W, 420);
}

function strip(ctx, label) {
  ctx.save();
  ctx.shadowColor = "rgba(10,35,20,0.25)";
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 5;
  fillRR(ctx, 220, 84, 640, 66, 33, DARK);
  ctx.restore();
  fillRR(ctx, 226, 90, 628, 54, 27, null, hexA(LIME, 0.22), 2);
  boxText(ctx, label, 240, 92, 600, 50, { font: "800 27px Inter8", color: BRIGHT, align: "center", padX: 10, padY: 6 });
}

function numBadge(ctx, n, x, y, s = 152) {
  ctx.save();
  ctx.shadowColor = "rgba(10,35,20,0.28)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 8;
  fillRR(ctx, x, y, s, s, 38, DARK);
  ctx.restore();
  fillRR(ctx, x + 9, y + 9, s - 18, s - 18, 30, GREEN);
  fillRR(ctx, x + 15, y + 15, s - 30, s - 30, 24, null, hexA(LIME, 0.45), 3);
  boxText(ctx, String(n).padStart(2, "0"), x + 16, y + 16, s - 32, s - 32, { font: "900 86px Inter9", color: LIME, align: "center", padX: 8, padY: 8 });
}

function headline(ctx, lines, x, y, o = {}) {
  const { size = 98, color = INK, align = "center", maxW = 760, gap = 1.16 } = o;
  lines.forEach((ln, i) => {
    const f = `900 ${size}px Inter9`;
    if (align === "center") text(ctx, ln, x, y + i * size * gap, { font: f, color, align: "center", maxW });
    else text(ctx, ln, x, y + i * size * gap, { font: f, color, maxW });
  });
}

function progress(ctx, curId, t) {
  const idx = Math.max(0, ORDER.indexOf(curId));
  const isFinish = curId === "finish";
  const isHook = curId === "hook";
  const label = isHook ? "SIX JOBS · ONE AGENT" : isFinish ? "COMMENT JOBS · GET THE STARTER MENU" : `JOB ${idx} OF 6`;
  text(ctx, label, 540, 1712, { font: "800 25px Inter8", color: hexA(INK, 0.72), align: "center" });
  const n = 6, bw = 66, gap = 18;
  const totalW = n * bw + (n - 1) * gap;
  const x0 = 540 - totalW / 2;
  for (let i = 0; i < n; i++) {
    const active = !isHook && !isFinish && i === idx - 1;
    const done = !isHook && (isFinish || i < idx - 1);
    const x = x0 + i * (bw + gap);
    let w = bw;
    if (active) { w = bw + 18; }
    fillRR(ctx, x, 1752, w, 16, 8, active ? LIME : done ? GREEN : "rgba(20,61,37,0.18)", active ? DARK : null, 3);
  }
}

/* ------------------------------------------------------------- mini pieces */
function labelBox(ctx, str, x, y, w, h, o = {}) {
  const { bg = WHITE, color = DARK, font = "700 26px Inter7", radius = 18, stroke = "#cfe3d2", lw = 3, align = "center", padX = 12, padY = 8 } = o;
  if (bg || stroke) fillRR(ctx, x, y, w, h, radius, bg, stroke, lw);
  boxText(ctx, str, x, y, w, h, { font, color, align, padX, padY });
}

function card(ctx) {
  ctx.save();
  ctx.shadowColor = "rgba(12,48,26,0.22)";
  ctx.shadowBlur = 34;
  ctx.shadowOffsetY = 16;
  fillRR(ctx, CARD.x, CARD.y, CARD.w, CARD.h, 52, PAPER);
  ctx.restore();
  fillRR(ctx, CARD.x, CARD.y, CARD.w, CARD.h, 52, PAPER, DARK, 7);
  // inner top highlight
  fillRR(ctx, CARD.x + 18, CARD.y + 14, CARD.w - 36, 10, 5, "rgba(255,255,255,0.85)");
}

function phone(ctx, x, y, w, h, title, sub) {
  ctx.save();
  ctx.shadowColor = "rgba(10,35,20,0.25)";
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 10;
  fillRR(ctx, x, y, w, h, 44, DARK);
  ctx.restore();
  fillRR(ctx, x + 9, y + 9, w - 18, h - 18, 36, "#eef7ef");
  ctx.save();
  rr(ctx, x + 9, y + 9, w - 18, h - 18, 36);
  ctx.clip();
  ctx.fillStyle = GREEN;
  ctx.fillRect(x + 9, y + 9, w - 18, 98);
  ctx.fillStyle = "#177a48";
  ctx.fillRect(x + 9, y + 88, w - 18, 19);
  ctx.restore();
  circle(ctx, x + 52, y + 57, 24, WHITE);
  circle(ctx, x + 52, y + 50, 10, GREEN);
  ctx.beginPath(); ctx.arc(x + 52, y + 70, 13, Math.PI, 0); ctx.fillStyle = GREEN; ctx.fill();
  boxText(ctx, title, x + 88, y + 26, w - 118, 34, { font: "800 26px Inter8", color: WHITE, align: "left", padX: 2, padY: 2 });
  boxText(ctx, sub, x + 88, y + 62, w - 118, 28, { font: "600 19px Inter6", color: "rgba(255,255,255,0.88)", align: "left", padX: 2, padY: 2 });
  return { x: x + 18, y: y + 118, w: w - 36 };
}

function thumbsMascot(ctx, cx, cy, s = 1, shirt = GREEN, skin = "#ffd2ae", hair = "#3a2a1c", wave = false) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  // shadow
  ctx.save(); ctx.shadowColor = "rgba(10,35,20,0.20)"; ctx.shadowBlur = 18; ctx.shadowOffsetY = 8;
  fillRR(ctx, -74, 46, 148, 156, 60, shirt);
  ctx.restore();
  if (wave) {
    ctx.save(); ctx.translate(62, 76); ctx.rotate(-0.62);
    fillRR(ctx, -14, -8, 28, 96, 14, shirt, DARK, 5);
    circle(ctx, 0, 98, 19, skin, DARK, 5);
    ctx.restore();
  }
  ctx.fillStyle = skin;
  ctx.fillRect(-16, 22, 32, 40);
  circle(ctx, 0, -16, 66, skin, DARK, 5);
  ctx.beginPath();
  ctx.arc(0, -20, 68, Math.PI * 1.04, Math.PI * 1.96);
  ctx.closePath();
  ctx.fillStyle = hair;
  ctx.fill();
  circle(ctx, -22, -16, 7, DARK);
  circle(ctx, 22, -16, 7, DARK);
  ctx.strokeStyle = DARK; ctx.lineWidth = 5; ctx.lineCap = "round";
  ctx.beginPath(); ctx.arc(0, 2, 24, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  circle(ctx, -40, 6, 9, "rgba(255,120,100,0.32)");
  circle(ctx, 40, 6, 9, "rgba(255,120,100,0.32)");
  ctx.restore();
}

function checkMark(ctx, cx, cy, r, col = DARK, lw = 6) {
  ctx.save();
  ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.45, cy + r * 0.02);
  ctx.lineTo(cx - r * 0.1, cy + r * 0.38);
  ctx.lineTo(cx + r * 0.5, cy - r * 0.36);
  ctx.stroke();
  ctx.restore();
}

function bellIcon(ctx, cx, cy, s, col) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(-26, 20); ctx.quadraticCurveTo(-20, 10, -20, -8); ctx.arc(0, -8, 20, Math.PI, 0);
  ctx.quadraticCurveTo(20, 10, 26, 20); ctx.closePath(); ctx.fill();
  ctx.fillRect(-32, 20, 64, 10);
  circle(ctx, 0, 40, 9, col);
  ctx.fillRect(-5, -34, 10, 10);
  ctx.restore();
}

/* ----------------------------------------------------------------- scenes */
function sceneHook(ctx, t, s0) {
  const tiles = [
    ["ANSWERS", "chat"], ["ORDERS", "ticket"], ["REVIEWS", "star"],
    ["STOCK", "box"], ["HIRING", "person"], ["FOLLOW-UP", "heart"],
  ];
  const tw = 262, th = 312, gx = 40, gy = 44;
  tiles.forEach(([lab, kind], i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = 104 + col * (tw + gx), y = 590 + row * (th + gy);
    const p = easeOut(prog(t, s0 + 0.12 + i * 0.12, 0.4));
    if (p <= 0) return;
    ctx.save();
    ctx.globalAlpha *= p;
    ctx.translate(0, (1 - p) * 18);
    ctx.save();
    ctx.shadowColor = "rgba(10,35,20,0.18)"; ctx.shadowBlur = 14; ctx.shadowOffsetY = 6;
    fillRR(ctx, x, y, tw, th, 32, WHITE);
    ctx.restore();
    fillRR(ctx, x, y, tw, th, 32, WHITE, DARK, 5);
    // number chip
    fillRR(ctx, x + 18, y + 18, 58, 58, 18, DARK);
    boxText(ctx, String(i + 1), x + 18, y + 18, 58, 58, { font: "900 32px Inter9", color: LIME, align: "center", padX: 6, padY: 6 });
    // icon area
    const ix = x + tw / 2, iy = y + 152;
    if (kind === "chat") {
      fillRR(ctx, ix - 62, iy - 44, 124, 74, 20, GREEN);
      poly(ctx, [[ix - 34, iy + 28], [ix - 34, iy + 54], [ix - 6, iy + 28]], GREEN);
      for (let d = 0; d < 3; d++) circle(ctx, ix - 30 + d * 30, iy - 6, 7, LIME);
    } else if (kind === "ticket") {
      fillRR(ctx, ix - 58, iy - 50, 116, 100, 14, "#fff", DARK, 5);
      ctx.save(); ctx.strokeStyle = DARK; ctx.lineWidth = 4; ctx.setLineDash([8, 8]);
      line(ctx, ix - 44, iy - 14, ix + 44, iy - 14); ctx.restore();
      line(ctx, ix - 36, iy + 8, ix + 22, iy + 8);
      line(ctx, ix - 36, iy + 26, ix + 6, iy + 26);
    } else if (kind === "star") {
      star(ctx, ix, iy, 46, "#ffd43b", DARK, 5);
      checkMark(ctx, ix, iy + 2, 30, DARK, 6);
    } else if (kind === "box") {
      fillRR(ctx, ix - 52, iy - 34, 104, 84, 12, "#ffd9a8", DARK, 5);
      ctx.fillStyle = GREEN; ctx.fillRect(ix - 6, iy - 34, 12, 84);
      poly(ctx, [[ix - 60, iy - 34], [ix - 34, iy - 62], [ix, iy - 40], [ix + 34, iy - 62], [ix + 60, iy - 34]], GREEN, DARK, 4);
    } else if (kind === "person") {
      circle(ctx, ix, iy - 26, 28, "#ffd2ae", DARK, 5);
      ctx.beginPath(); ctx.arc(ix, iy - 30, 29, Math.PI, 0); ctx.fillStyle = "#3a2a1c"; ctx.fill();
      ctx.beginPath(); ctx.arc(ix, iy + 62, 50, Math.PI, 0); ctx.closePath(); ctx.fillStyle = GREEN; ctx.fill(); ctx.strokeStyle = DARK; ctx.lineWidth = 5; ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(ix, iy + 42);
      ctx.bezierCurveTo(ix - 72, iy - 4, ix - 42, iy - 58, ix, iy - 22);
      ctx.bezierCurveTo(ix + 42, iy - 58, ix + 72, iy - 4, ix, iy + 42);
      ctx.closePath();
      ctx.fillStyle = "#ff7a70"; ctx.fill(); ctx.strokeStyle = DARK; ctx.lineWidth = 5; ctx.stroke();
    }
    labelBox(ctx, lab, x + 16, y + th - 74, tw - 32, 56, { bg: "#eef7e6", stroke: null, radius: 16, font: "800 25px Inter8", color: DARK });
    ctx.restore();
  });
}

function sceneCh1(ctx, t, s0) {
  const { x: px, y: py, w: pw } = phone(ctx, 530, 588, 396, 622, "Casa Verde", "replies in seconds");
  const b = (str, x, y, w, h, out, a) => {
    ctx.save(); ctx.globalAlpha *= a;
    fillRR(ctx, x, y, w, h, 20, out ? "#d7f8c8" : WHITE, out ? "#9fd89a" : "#d5e5d8", 3);
    boxText(ctx, str, x + 12, y + 8, w - 24, h - 16, { font: "700 25px Inter7", color: DARK, align: "left", padX: 6, padY: 6 });
    ctx.restore();
  };
  b("Table for 2 tonight?", 550, 722, 300, 64, false, easeOut(prog(t, s0 + 0.35, 0.35)));
  b("Booked · 7:30 PM", 650, 804, 252, 62, true, easeOut(prog(t, s0 + 1.0, 0.35)));
  b("Perfect, thank you!", 550, 884, 286, 60, false, easeOut(prog(t, s0 + 1.7, 0.35)));
  b("See you at 7:30!", 650, 962, 252, 60, true, easeOut(prog(t, s0 + 2.3, 0.35)));
  // time chip (midnight)
  ctx.save(); ctx.globalAlpha *= easeOut(prog(t, s0 + 0.6, 0.35));
  fillRR(ctx, px + 8, py + 408, 150, 44, 22, DARK);
  boxText(ctx, "11:58 PM", px + 8, py + 408, 150, 44, { font: "800 21px Inter8", color: LIME, align: "center", padX: 8, padY: 5 });
  ctx.restore();

  const m = easeOut(prog(t, s0 + 0.2, 0.4));
  ctx.save(); ctx.globalAlpha *= m; ctx.translate(0, (1 - m) * 16);
  thumbsMascot(ctx, 252, 700, 1.22, GREEN, "#ffd2ae", "#3a2a1c", false);
  ctx.restore();

  const c = easeOut(prog(t, s0 + 1.15, 0.4));
  ctx.save(); ctx.globalAlpha *= c; ctx.translate(0, (1 - c) * 18);
  fillRR(ctx, 104, 946, 336, 248, 30, WHITE, DARK, 5);
  fillRR(ctx, 104, 946, 336, 62, 30, GREEN);
  ctx.fillStyle = GREEN; ctx.fillRect(104, 980, 336, 28);
  boxText(ctx, "TONIGHT", 120, 952, 304, 50, { font: "800 26px Inter8", color: WHITE, align: "left", padX: 8, padY: 5 });
  boxText(ctx, "7:30 PM", 120, 1016, 304, 86, { font: "900 66px Inter9", color: DARK, align: "left", padX: 6, padY: 6 });
  boxText(ctx, "TABLE 2 · WINDOW", 120, 1110, 304, 44, { font: "700 24px Inter7", color: GREEN, align: "left", padX: 6, padY: 5 });
  circle(ctx, 394, 1180, 30, LIME, DARK, 4);
  checkMark(ctx, 394, 1180, 30, DARK, 5);
  ctx.restore();
}

function sceneCh2(ctx, t, s0) {
  const { y: py } = phone(ctx, 104, 588, 372, 622, "Casa Verde", "takes the order");
  const b = (str, x, y, w, h, out, a) => {
    ctx.save(); ctx.globalAlpha *= a;
    fillRR(ctx, x, y, w, h, 20, out ? "#d7f8c8" : WHITE, out ? "#9fd89a" : "#d5e5d8", 3);
    boxText(ctx, str, x + 12, y + 8, w - 24, h - 16, { font: "700 25px Inter7", color: DARK, align: "left", padX: 6, padY: 6 });
    ctx.restore();
  };
  b("2 tacos + fries", 248, 722, 200, 60, true, easeOut(prog(t, s0 + 0.35, 0.35)));
  b("Just water", 278, 796, 170, 58, true, easeOut(prog(t, s0 + 0.85, 0.35)));
  b("Got it — sending to kitchen", 124, 868, 332, 96, false, easeOut(prog(t, s0 + 1.35, 0.35)));

  // arrow
  const a = easeOut(prog(t, s0 + 1.8, 0.4));
  ctx.save(); ctx.globalAlpha *= a;
  arrow(ctx, 498, 700, 566, 700, DARK, 12, 26);
  ctx.restore();

  // kitchen ticket
  const k = easeOut(prog(t, s0 + 1.95, 0.45));
  ctx.save(); ctx.globalAlpha *= k; ctx.translate(0, (1 - k) * 22);
  ctx.save(); ctx.shadowColor = "rgba(10,35,20,0.22)"; ctx.shadowBlur = 20; ctx.shadowOffsetY = 10;
  fillRR(ctx, 580, 606, 386, 574, 26, WHITE);
  ctx.restore();
  fillRR(ctx, 580, 606, 386, 574, 26, WHITE, DARK, 5);
  // top green band
  fillRR(ctx, 580, 606, 386, 92, 26, GREEN);
  ctx.fillStyle = GREEN; ctx.fillRect(580, 660, 386, 38);
  boxText(ctx, "ORDER #42", 596, 620, 354, 62, { font: "900 44px Inter9", color: WHITE, align: "left", padX: 8, padY: 6 });
  // line items
  const rows = [["2 × TACOS", "$14"], ["1 × FRIES", "$5"], ["2 × WATER", "$0"]];
  rows.forEach(([a, b], i) => {
    const y = 726 + i * 76;
    labelBox(ctx, a, 606, y, 210, 56, { bg: "#f1f8ea", stroke: null, radius: 14, font: "700 25px Inter7", color: DARK, align: "left", padX: 14 });
    labelBox(ctx, b, 836, y, 104, 56, { bg: "#f1f8ea", stroke: null, radius: 14, font: "700 25px Inter7", color: GREEN, align: "right", padX: 14 });
  });
  ctx.save(); ctx.strokeStyle = "#b9cfbd"; ctx.lineWidth = 3; ctx.setLineDash([10, 9]);
  line(ctx, 606, 978, 940, 978); ctx.restore();
  boxText(ctx, "TABLE 7 · NO NUTS", 606, 992, 334, 42, { font: "700 22px Inter7", color: "#55735f", align: "left", padX: 6, padY: 4 });
  const st = easeOut(prog(t, s0 + 2.6, 0.35));
  ctx.save(); ctx.globalAlpha *= st;
  fillRR(ctx, 606, 1052, 334, 72, 22, LIME, DARK, 4);
  boxText(ctx, "SENT TO KITCHEN", 618, 1062, 282, 52, { font: "800 27px Inter8", color: DARK, align: "center", padX: 6, padY: 6 });
  circle(ctx, 908, 1088, 22, DARK);
  checkMark(ctx, 908, 1088, 22, LIME, 5);
  ctx.restore();
  ctx.restore();
}

function sceneCh3(ctx, t, s0) {
  // five-star review + reply
  const a = easeOut(prog(t, s0 + 0.25, 0.4));
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(0, (1 - a) * 18);
  fillRR(ctx, 100, 586, 600, 320, 30, WHITE, DARK, 5);
  circle(ctx, 164, 652, 36, "#ffd2ae", DARK, 4);
  ctx.beginPath(); ctx.arc(164, 648, 37, Math.PI, 0); ctx.fillStyle = "#5b3a24"; ctx.fill();
  boxText(ctx, "Maria G.", 214, 616, 220, 44, { font: "800 28px Inter8", color: DARK, align: "left", padX: 4, padY: 4 });
  for (let i = 0; i < 5; i++) star(ctx, 146 + i * 38, 700, 15, "#ffc61a", DARK, 3);
  boxText(ctx, "Best tacos in town!", 128, 734, 544, 56, { font: "700 31px Inter7", color: DARK, align: "left", padX: 6, padY: 6 });
  fillRR(ctx, 128, 806, 544, 72, 20, "#d7f8c8", "#9fd89a", 3);
  labelBox(ctx, "↳", 140, 816, 44, 52, { bg: null, stroke: null, font: "800 28px Inter8", color: GREEN, padX: 4, padY: 4 });
  boxText(ctx, "Thanks Maria — see you Friday!", 188, 816, 470, 52, { font: "700 25px Inter7", color: DARK, align: "left", padX: 6, padY: 6 });
  ctx.restore();

  // flagged low review
  const b = easeOut(prog(t, s0 + 1.6, 0.4));
  ctx.save(); ctx.globalAlpha *= b; ctx.translate(0, (1 - b) * 18);
  fillRR(ctx, 140, 936, 560, 252, 30, WHITE, "#e9a79f", 5);
  for (let i = 0; i < 2; i++) star(ctx, 178 + i * 38, 984, 15, "#ffc61a", DARK, 3);
  for (let i = 0; i < 3; i++) star(ctx, 254 + i * 38, 984, 15, "#e3ece4", "#9db4a3", 3);
  labelBox(ctx, "FLAGGED", 508, 954, 168, 48, { bg: REDSOFT, stroke: "#e9a79f", radius: 24, font: "800 22px Inter8", color: RED });
  boxText(ctx, "Slow service tonight…", 168, 1022, 500, 56, { font: "700 29px Inter7", color: DARK, align: "left", padX: 6, padY: 6 });
  labelBox(ctx, "SENT TO YOU BEFORE IT GOES PUBLIC", 168, 1094, 504, 54, { bg: DARK, stroke: null, radius: 18, font: "800 21px Inter8", color: LIME });
  ctx.restore();

  // mascot with headset
  const m = easeOut(prog(t, s0 + 0.5, 0.45));
  ctx.save(); ctx.globalAlpha *= m; ctx.translate(0, (1 - m) * 18);
  thumbsMascot(ctx, 838, 830, 1.35, "#2c8f52", "#ffd2ae", "#2a1d14", false);
  // headset arc + mic
  ctx.strokeStyle = DARK; ctx.lineWidth = 10; ctx.lineCap = "round";
  ctx.beginPath(); ctx.arc(838, 806, 88, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  fillRR(ctx, 748, 800, 26, 54, 12, LIME, DARK, 5);
  fillRR(ctx, 902, 800, 26, 54, 12, LIME, DARK, 5);
  ctx.beginPath(); ctx.arc(838, 886, 46, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
  circle(ctx, 838, 932, 12, DARK);
  ctx.restore();
}

function sceneCh4(ctx, t, s0) {
  // clipboard
  const a = easeOut(prog(t, s0 + 0.2, 0.4));
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(0, (1 - a) * 18);
  fillRR(ctx, 104, 590, 552, 614, 30, WHITE, DARK, 5);
  fillRR(ctx, 320, 566, 120, 54, 18, LIME, DARK, 5);
  boxText(ctx, "MORNING STOCK", 136, 634, 488, 56, { font: "900 38px Inter9", color: DARK, align: "left", padX: 6, padY: 6 });
  const rows = [["Tortillas · 12", "LOW", true], ["Limes · 40", "OK", false], ["Salsa · 3 jars", "LOW", true]];
  rows.forEach(([name, status, low], i) => {
    const y = 716 + i * 150;
    const rp = easeOut(prog(t, s0 + 0.55 + i * 0.42, 0.35));
    ctx.save(); ctx.globalAlpha *= rp;
    fillRR(ctx, 130, y, 500, 112, 22, low ? "#fff4f1" : "#f1f8ea", low ? "#f0c6bd" : "#cfe3d2", 3);
    boxText(ctx, name, 150, y + 22, 300, 44, { font: "700 29px Inter7", color: DARK, align: "left", padX: 6, padY: 5 });
    boxText(ctx, low ? "reorder today" : "enough for now", 150, y + 66, 300, 30, { font: "600 20px Inter6", color: "#5a7764", align: "left", padX: 6, padY: 3 });
    labelBox(ctx, status, 462, y + 30, 146, 52, { bg: low ? RED : GREEN, stroke: null, radius: 26, font: "800 24px Inter8", color: WHITE });
    ctx.restore();
  });
  ctx.restore();

  // alert card
  const b = easeOut(prog(t, s0 + 1.75, 0.45));
  ctx.save(); ctx.globalAlpha *= b; ctx.translate(0, (1 - b) * 20);
  ctx.save(); ctx.shadowColor = "rgba(10,35,20,0.22)"; ctx.shadowBlur = 22; ctx.shadowOffsetY = 10;
  fillRR(ctx, 694, 626, 282, 512, 34, WHITE);
  ctx.restore();
  fillRR(ctx, 694, 626, 282, 512, 34, WHITE, DARK, 5);
  fillRR(ctx, 694, 626, 282, 100, 34, LIME);
  ctx.fillStyle = LIME; ctx.fillRect(694, 690, 282, 36);
  bellIcon(ctx, 744, 678, 0.85, DARK);
  boxText(ctx, "STOCK ALERT", 782, 650, 178, 44, { font: "800 24px Inter8", color: DARK, align: "left", padX: 4, padY: 4 });
  boxText(ctx, "2", 716, 756, 238, 110, { font: "900 86px Inter9", color: DARK, align: "center", padX: 6, padY: 6 });
  boxText(ctx, "items low", 716, 866, 238, 52, { font: "800 32px Inter8", color: DARK, align: "center", padX: 6, padY: 5 });
  fillRR(ctx, 718, 940, 234, 2, 1, "#d5e5d8");
  boxText(ctx, "Order before 4 PM", 716, 962, 238, 66, { font: "700 26px Inter7", color: GREEN, align: "center", padX: 8, padY: 6 });
  labelBox(ctx, "TEXTED TO YOU", 722, 1058, 226, 52, { bg: DARK, stroke: null, radius: 26, font: "800 20px Inter8", color: LIME });
  ctx.restore();
}

function sceneCh5(ctx, t, s0) {
  const people = [["Maya R.", "WEEKENDS ✓", true], ["Leo T.", "EVENINGS", false], ["Ana P.", "WEEKENDS ✓", true]];
  people.forEach(([name, tag, ok], i) => {
    const y = 594 + i * 194;
    const p = easeOut(prog(t, s0 + 0.25 + i * 0.28, 0.4));
    ctx.save(); ctx.globalAlpha *= p; ctx.translate((1 - p) * -14, 0);
    fillRR(ctx, 104, y, 566, 170, 28, WHITE, DARK, 5);
    circle(ctx, 168, y + 85, 40, ok ? "#d7f8c8" : "#e7efe8", DARK, 4);
    // tiny avatar
    circle(ctx, 168, y + 78, 15, "#ffd2ae", DARK, 3);
    ctx.beginPath(); ctx.arc(168, y + 74, 16, Math.PI, 0); ctx.fillStyle = ["#3a2a1c", "#1f1f1f", "#6b3f22"][i]; ctx.fill();
    ctx.beginPath(); ctx.arc(168, y + 116, 25, Math.PI, 0); ctx.closePath(); ctx.fillStyle = ok ? GREEN : "#8ba595"; ctx.fill();
    boxText(ctx, name, 226, y + 24, 250, 46, { font: "800 31px Inter8", color: DARK, align: "left", padX: 6, padY: 5 });
    labelBox(ctx, tag, 226, y + 86, 216, 46, { bg: ok ? "#eef7e6" : "#eef1ee", stroke: ok ? "#bfe0b4" : "#cbd7cd", radius: 23, font: "700 22px Inter7", color: ok ? GREEN : "#55735f" });
    if (ok) {
      circle(ctx, 616, y + 85, 26, LIME, DARK, 4);
      checkMark(ctx, 616, y + 85, 26, DARK, 5);
    }
    ctx.restore();
  });

  // interview calendar card
  const c = easeOut(prog(t, s0 + 1.35, 0.45));
  ctx.save(); ctx.globalAlpha *= c; ctx.translate(0, (1 - c) * 20);
  ctx.save(); ctx.shadowColor = "rgba(10,35,20,0.22)"; ctx.shadowBlur = 22; ctx.shadowOffsetY = 10;
  fillRR(ctx, 712, 616, 264, 360, 32, WHITE);
  ctx.restore();
  fillRR(ctx, 712, 616, 264, 360, 32, WHITE, DARK, 5);
  fillRR(ctx, 712, 616, 264, 88, 32, GREEN);
  ctx.fillStyle = GREEN; ctx.fillRect(712, 670, 264, 34);
  boxText(ctx, "INTERVIEW", 728, 638, 232, 44, { font: "800 25px Inter8", color: WHITE, align: "center", padX: 6, padY: 4 });
  boxText(ctx, "TUE", 728, 722, 232, 96, { font: "900 80px Inter9", color: DARK, align: "center", padX: 6, padY: 6 });
  boxText(ctx, "10:00 AM", 728, 826, 232, 56, { font: "800 38px Inter8", color: GREEN, align: "center", padX: 6, padY: 5 });
  labelBox(ctx, "Maya R.", 756, 898, 176, 50, { bg: "#eef7e6", stroke: null, radius: 25, font: "700 24px Inter7", color: DARK });
  ctx.restore();
}

function sceneCh6(ctx, t, s0) {
  const { y: py } = phone(ctx, 104, 588, 372, 622, "Casa Verde", "follows up");
  const b = (str, x, y, w, h, out, a) => {
    ctx.save(); ctx.globalAlpha *= a;
    fillRR(ctx, x, y, w, h, 20, out ? "#d7f8c8" : WHITE, out ? "#9fd89a" : "#d5e5d8", 3);
    boxText(ctx, str, x + 12, y + 8, w - 24, h - 16, { font: "700 24px Inter7", color: DARK, align: "left", padX: 6, padY: 6 });
    ctx.restore();
  };
  b("Thanks for visiting!", 124, 722, 286, 60, false, easeOut(prog(t, s0 + 0.35, 0.35)));
  b("Come back Friday — 20% off", 182, 796, 282, 112, true, easeOut(prog(t, s0 + 0.95, 0.35)));
  b("See you then!", 228, 922, 236, 58, false, easeOut(prog(t, s0 + 1.6, 0.35)));

  // coupon card
  const c = easeOut(prog(t, s0 + 0.9, 0.45));
  ctx.save(); ctx.globalAlpha *= c; ctx.translate(0, (1 - c) * 20);
  ctx.save(); ctx.shadowColor = "rgba(10,35,20,0.22)"; ctx.shadowBlur = 20; ctx.shadowOffsetY = 10;
  fillRR(ctx, 520, 606, 446, 280, 32, LIME);
  ctx.restore();
  fillRR(ctx, 520, 606, 446, 280, 32, LIME, DARK, 5);
  boxText(ctx, "FRIDAY · RETURNING GUEST", 544, 624, 398, 40, { font: "800 22px Inter8", color: GREEN, align: "left", padX: 6, padY: 4 });
  boxText(ctx, "20% OFF", 544, 676, 398, 122, { font: "900 96px Inter9", color: DARK, align: "left", padX: 6, padY: 6 });
  fillRR(ctx, 544, 812, 398, 3, 1, hexA(DARK, 0.25));
  boxText(ctx, "Table booked for Friday 8 PM", 544, 828, 398, 44, { font: "700 24px Inter7", color: DARK, align: "left", padX: 6, padY: 5 });
  ctx.restore();

  // return card
  const d = easeOut(prog(t, s0 + 2.0, 0.45));
  ctx.save(); ctx.globalAlpha *= d; ctx.translate(0, (1 - d) * 20);
  fillRR(ctx, 536, 928, 416, 216, 30, WHITE, DARK, 5);
  labelBox(ctx, "2 WEEKS LATER", 560, 948, 204, 44, { bg: "#eef7e6", stroke: null, radius: 22, font: "800 21px Inter8", color: GREEN });
  boxText(ctx, "Booked again", 560, 1010, 368, 62, { font: "900 44px Inter9", color: DARK, align: "left", padX: 6, padY: 5 });
  circle(ctx, 900, 1052, 28, LIME, DARK, 4);
  checkMark(ctx, 900, 1052, 28, DARK, 5);
  ctx.restore();

  const e = easeOut(prog(t, s0 + 2.5, 0.4));
  ctx.save(); ctx.globalAlpha *= e;
  fillRR(ctx, 536, 1174, 416, 62, 31, DARK);
  boxText(ctx, "RETURNING GUEST ✓", 552, 1184, 384, 42, { font: "800 26px Inter8", color: LIME, align: "center", padX: 6, padY: 5 });
  ctx.restore();
}

function sceneFinish(ctx, t, s0) {
  const p = easeOut(prog(t, s0 + 0.05, 0.45));
  ctx.save(); ctx.globalAlpha *= p; ctx.translate(0, (1 - p) * 22);
  ctx.save();
  ctx.shadowColor = "rgba(6,24,14,0.4)"; ctx.shadowBlur = 36; ctx.shadowOffsetY = 18;
  fillRR(ctx, 70, 540, 940, 740, 52, DARK);
  ctx.restore();
  fillRR(ctx, 70, 540, 940, 740, 52, DARK, LIME, 8);
  fillRR(ctx, 100, 572, 880, 676, 38, null, hexA(LIME, 0.18), 2);
  // sparkles
  star(ctx, 150, 640, 22, LIME, null);
  star(ctx, 930, 660, 16, LIME, null);
  star(ctx, 902, 1190, 22, LIME, null);
  star(ctx, 160, 1180, 14, LIME, null);
  labelBox(ctx, "THE STARTER MENU", 330, 606, 420, 56, { bg: GREEN, stroke: null, radius: 28, font: "800 27px Inter8", color: WHITE });
  boxText(ctx, "Comment", 240, 700, 600, 110, { font: "800 90px Inter8", color: WHITE, align: "center", padX: 8, padY: 8 });
  ctx.save();
  ctx.shadowColor = hexA(LIME, 0.35); ctx.shadowBlur = 30;
  boxText(ctx, "JOBS", 200, 826, 680, 236, { font: "900 196px Inter9", color: LIME, align: "center", padX: 10, padY: 10 });
  ctx.restore();
  fillRR(ctx, 360, 1092, 360, 4, 2, hexA(LIME, 0.4));
  boxText(ctx, "We'll send you the starter menu.", 220, 1116, 640, 60, { font: "700 31px Inter7", color: WHITE, align: "center", padX: 8, padY: 6 });
  ctx.restore();
}

/* ------------------------------------------------------------------- draw */
export default {
  width: W,
  height: H,
  draw(ctx, t, T) {
    if (!CH.length) CH.push(...captionChunks(T, { perLine: 5, maxChars: 28 }));
    drawBg(ctx);

    // current scene
    let cur = T.scenes[0];
    for (const s of T.scenes) if (t >= s.start) cur = s;
    const info = SCENES[cur.id] || SCENES.hook;
    const s0 = cur.start;

    strip(ctx, info.strip);

    if (cur.id === "finish") {
      headline(ctx, info.lines, 540, 344, { size: 100, gap: 1.18, maxW: 860 });
    } else if (cur.id === "hook") {
      const hp = easeOut(prog(t, s0 + 0.05, 0.45));
      ctx.save(); ctx.globalAlpha *= hp;
      text(ctx, "6 JOBS", 540, 320, { font: "900 116px Inter9", color: INK, align: "center", maxW: 880 });
      text(ctx, "AN AI AGENT CAN DO", 540, 420, { font: "900 72px Inter9", color: DARK, align: "center", maxW: 900 });
      fillRR(ctx, 300, 456, 480, 54, 16, GREEN);
  boxText(ctx, "IN YOUR RESTAURANT", 300, 456, 480, 54, { color: WHITE, font: "800 28px Inter8", padX: 14, padY: 6 });
      ctx.restore();
    } else {
      const hp = easeOut(prog(t, s0 + 0.05, 0.4));
      ctx.save(); ctx.globalAlpha *= hp; ctx.translate((1 - hp) * -18, 0);
      numBadge(ctx, info.n, 86, 236, 158);
      headline(ctx, info.lines, 282, 318, { size: 96, align: "left", maxW: 740, gap: 1.18 });
      ctx.restore();
    }

    card(ctx);
    if (cur.id === "hook") sceneHook(ctx, t, s0);
    else if (cur.id === "ch1") sceneCh1(ctx, t, s0);
    else if (cur.id === "ch2") sceneCh2(ctx, t, s0);
    else if (cur.id === "ch3") sceneCh3(ctx, t, s0);
    else if (cur.id === "ch4") sceneCh4(ctx, t, s0);
    else if (cur.id === "ch5") sceneCh5(ctx, t, s0);
    else if (cur.id === "ch6") sceneCh6(ctx, t, s0);
    else sceneFinish(ctx, t, s0);

    progress(ctx, cur.id, t);

    drawChipCaptions(ctx, t, CH, {
      x: 540, y: 1572, font: "800 49px Inter8", maxW: 920,
      color: DARK, bg: WHITE, hiBg: BRIGHT, hiText: DARK, outline: DARK, radius: 18,
    });
  },
};

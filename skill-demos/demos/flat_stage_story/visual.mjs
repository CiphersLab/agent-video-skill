// Flat Stage Story — "Sell a move-out system to a moving company for $2,500" (9:16, 60s)
import {
  clamp, lerp, easeOut, easeInOut, backOut, prog, rr, fillRR, text, boxText,
  captionChunks, drawInlineCaptions, star, arrow, hexA, circle, line, poly,
} from "../../lib/kit.mjs";

const W = 1080, H = 1920;
const SKY0 = "#e9f5ff", SKY1 = "#d3e9fa", INK = "#0f1b2d", ROAD = "#33414f";
const GREEN = "#4bd46d", GREEN_D = "#2f9e44", YEL = "#ffe45c", RED = "#e8554a";
const MUTED = "#5d7188", WHITE = "#ffffff", PAPER = "#fbfdff";
const ROAD_Y = 1400;
const CH = [];

/* ------------------------------------------------------------------ helpers */
function drawBg(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, ROAD_Y);
  g.addColorStop(0, SKY0);
  g.addColorStop(0.7, "#dceefc");
  g.addColorStop(1, SKY1);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, ROAD_Y);
  // sun
  circle(ctx, 928, 150, 74, "#fff3b0");
  circle(ctx, 928, 150, 54, "#ffe680");
  // slow drifting clouds
  const clouds = [[210, 238, 1.0, 0.6], [640, 200, 0.78, 0.9], [880, 330, 0.62, 1.2], [360, 400, 0.55, 0.8]];
  clouds.forEach(([cx, cy, s, spd], i) => {
    const x = ((cx + t * 18 * spd) % (W + 300)) - 150;
    ctx.save();
    ctx.globalAlpha = 0.92;
    const puff = (px, py, r) => circle(ctx, px, py, r, "#ffffff");
    puff(x, cy, 46 * s); puff(x + 52 * s, cy - 18 * s, 58 * s); puff(x + 112 * s, cy, 44 * s); puff(x + 56 * s, cy + 16 * s, 50 * s);
    ctx.restore();
  });
  // distant city silhouette behind the road
  const blds = [[-20, 120, 150], [110, 80, 200], [210, 140, 120], [370, 70, 230], [470, 150, 130], [640, 90, 190], [750, 130, 110], [900, 100, 170], [1010, 90, 140]];
  ctx.fillStyle = "#c3dbee";
  blds.forEach(([x, w, h]) => {
    ctx.fillRect(x, ROAD_Y - h, w, h);
    // windows hint
    ctx.fillStyle = "#d5e7f5";
    for (let wy = ROAD_Y - h + 18; wy < ROAD_Y - 20; wy += 30) {
      for (let wx = x + 14; wx < x + w - 16; wx += 28) ctx.fillRect(wx, wy, 10, 14);
    }
    ctx.fillStyle = "#c3dbee";
  });
}

function drawRoad(ctx, t, loaded) {
  ctx.fillStyle = ROAD;
  ctx.fillRect(0, ROAD_Y, W, H - ROAD_Y);
  ctx.fillStyle = "#4c5d6e";
  ctx.fillRect(0, ROAD_Y, W, 10);
  ctx.fillStyle = "#2a3642";
  ctx.fillRect(0, ROAD_Y + 10, W, 6);
  // moving center dashes
  const off = (t * 230) % 170;
  for (let x = -off - 30; x < W + 60; x += 170) {
    fillRR(ctx, x, ROAD_Y + 238, 96, 14, 7, "#e7edf2");
  }
  // truck loop
  const travel = W + 860;
  const tx = -470 + ((t * 190 + 120) % travel);
  drawTruck(ctx, tx, ROAD_Y + 356, t, loaded);
}

function drawTruck(ctx, x, groundY, t, loaded) {
  ctx.save();
  ctx.translate(x, groundY + Math.sin(t * 9) * 1.6);
  // ground shadow
  ctx.save(); ctx.globalAlpha *= 0.28;
  ctx.beginPath(); ctx.ellipse(235, 6, 250, 22, 0, 0, 6.283); ctx.fillStyle = "#17222e"; ctx.fill();
  ctx.restore();
  // chassis
  fillRR(ctx, -4, -66, 470, 28, 10, "#26323f", INK, 5);
  // cargo box
  fillRR(ctx, 0, -224, 330, 170, 20, "#f4f8fb", INK, 6);
  // cargo stripes + logo shapes (no text on moving truck)
  ctx.save();
  rr(ctx, 6, -218, 318, 158, 16); ctx.clip();
  ctx.fillStyle = "#dcebf7"; ctx.fillRect(6, -140, 318, 24);
  ctx.fillStyle = GREEN; ctx.fillRect(6, -120, 318, 16);
  circle(ctx, 86, -172, 28, GREEN, INK, 5);
  fillRR(ctx, 132, -196, 132, 18, 9, INK);
  fillRR(ctx, 132, -168, 96, 18, 9, "#9fb6cb");
  ctx.restore();
  // optional loaded boxes poking out top
  if (loaded) {
    fillRR(ctx, 44, -276, 86, 62, 10, "#e0b57e", INK, 5);
    fillRR(ctx, 82, -276, 6, 62, 2, "#b98a51");
    fillRR(ctx, 168, -292, 96, 78, 10, "#e8c28e", INK, 5);
    fillRR(ctx, 212, -292, 6, 78, 2, "#b98a51");
  }
  // cab
  ctx.beginPath();
  ctx.moveTo(330, -66);
  ctx.lineTo(330, -186);
  ctx.quadraticCurveTo(332, -204, 352, -204);
  ctx.lineTo(404, -204);
  ctx.quadraticCurveTo(420, -204, 432, -188);
  ctx.lineTo(462, -130);
  ctx.lineTo(472, -118);
  ctx.quadraticCurveTo(482, -108, 482, -92);
  ctx.lineTo(482, -66);
  ctx.closePath();
  ctx.fillStyle = GREEN;
  ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.lineJoin = "round"; ctx.stroke();
  // window
  ctx.beginPath();
  ctx.moveTo(382, -184); ctx.lineTo(416, -184);
  ctx.quadraticCurveTo(424, -184, 430, -174);
  ctx.lineTo(450, -132); ctx.lineTo(382, -132);
  ctx.closePath();
  ctx.fillStyle = "#bfe6ff"; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke();
  // door line + handle
  line(ctx, 372, -132, 372, -78);
  fillRR(ctx, 384, -116, 22, 8, 4, INK);
  // headlight
  fillRR(ctx, 468, -102, 16, 20, 6, YEL, INK, 4);
  // bumper
  fillRR(ctx, 322, -72, 166, 16, 8, "#26323f", INK, 4);
  // wheels (spokes rotate)
  for (const wx of [86, 398]) {
    circle(ctx, wx, -34, 46, "#1d2732", INK, 6);
    circle(ctx, wx, -34, 24, "#c8d5e0", INK, 4);
    ctx.save();
    ctx.translate(wx, -34);
    ctx.rotate(t * 5.2);
    ctx.strokeStyle = "#5d7188"; ctx.lineWidth = 6; ctx.lineCap = "round";
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 21, Math.sin(a) * 21); ctx.stroke();
    }
    ctx.restore();
    circle(ctx, wx, -34, 6, INK);
  }
  ctx.restore();
}

function wcard(ctx, x, y, w, h, fn, o = {}) {
  const { fill = WHITE, radius = 28, lw = 5, shadow = true, accent = null } = o;
  if (shadow) {
    ctx.save();
    ctx.fillStyle = "rgba(15,27,45,0.16)";
    rr(ctx, x + 4, y + 10, w, h, radius);
    ctx.fill();
    ctx.restore();
  }
  fillRR(ctx, x, y, w, h, radius, fill, INK, lw);
  if (accent) {
    // top accent bar clipped to the rounded card
    ctx.save();
    rr(ctx, x, y, w, h, radius); ctx.clip();
    ctx.fillStyle = accent; ctx.fillRect(x, y, w, 12);
    ctx.restore();
    fillRR(ctx, x, y, w, h, radius, null, INK, lw);
  }
  if (fn) fn();
}

function popped(ctx, t, t0, cx, cy, fn, o = {}) {
  const { dur = 0.42, base = 0.86 } = o;
  const p = prog(t, t0, dur);
  if (p <= 0) return;
  const s = base + (1 - base) * backOut(p);
  const a = clamp(p * 2.4);
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.translate(-cx, -cy);
  fn();
  ctx.restore();
}

function check(ctx, cx, cy, r, col, lw = 5) {
  ctx.save();
  ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.48, cy + r * 0.02);
  ctx.lineTo(cx - r * 0.12, cy + r * 0.38);
  ctx.lineTo(cx + r * 0.5, cy - r * 0.34);
  ctx.stroke();
  ctx.restore();
}

function flag(ctx, str, x, y, w, h, o = {}) {
  const { fill = RED, color = "#ffffff", font = "800 24px Inter8", radius = 16 } = o;
  fillRR(ctx, x, y, w, h, radius, fill, INK, 4);
  boxText(ctx, str, x, y, w, h, { font, color, align: "center", padX: 10, padY: 6 });
}

function drawHouse(ctx, cx, cy, s = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  // ground
  ctx.fillStyle = "#cfe8cf";
  ctx.beginPath(); ctx.ellipse(0, 132, 170, 24, 0, 0, 6.283); ctx.fill();
  // chimney
  fillRR(ctx, 62, -128, 28, 70, 6, "#b9694f", INK, 5);
  // walls
  fillRR(ctx, -100, -42, 200, 156, 10, "#f7ead2", INK, 6);
  // roof
  poly(ctx, [[-130, -40], [0, -146], [130, -40]], "#e8684a", INK, 6);
  // door
  fillRR(ctx, -26, 30, 52, 84, 8, "#7a4a2b", INK, 5);
  circle(ctx, 14, 74, 4, YEL);
  // windows
  fillRR(ctx, -78, -10, 44, 44, 6, "#bfe6ff", INK, 5);
  fillRR(ctx, 34, -10, 44, 44, 6, "#bfe6ff", INK, 5);
  line(ctx, -56, -10, -56, 34); line(ctx, -78, 12, -34, 12);
  line(ctx, 56, -10, 56, 34); line(ctx, 34, 12, 78, 12);
  // step
  fillRR(ctx, -36, 112, 72, 14, 6, "#d7c4a6", INK, 4);
  ctx.restore();
}

function drawMover(ctx, cx, cy, s, shirt, cap) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  // body
  ctx.save(); ctx.shadowColor = "rgba(15,27,45,0.14)"; ctx.shadowBlur = 10; ctx.shadowOffsetY = 5;
  fillRR(ctx, -56, 36, 112, 116, 40, shirt, INK, 5);
  ctx.restore();
  // neck
  ctx.fillStyle = "#ffd2ae"; ctx.fillRect(-12, 12, 24, 32);
  // head
  circle(ctx, 0, -24, 46, "#ffd2ae", INK, 5);
  // cap
  ctx.beginPath(); ctx.arc(0, -30, 47, Math.PI, 0); ctx.closePath(); ctx.fillStyle = cap; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke();
  fillRR(ctx, -44, -38, 96, 15, 7, cap, INK, 4);
  // face
  circle(ctx, -15, -16, 5, INK); circle(ctx, 15, -16, 5, INK);
  ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineCap = "round";
  ctx.beginPath(); ctx.arc(0, -2, 15, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  ctx.restore();
}

/* ------------------------------------------------------------------ header */
const HEADS = {
  hook: { badge: "GO", label: "AI MOVE-OUT SYSTEM · $2,500", foot: "A 60-SECOND PITCH FOR MOVING COMPANIES" },
  step1: { badge: "1", label: "THE LEAK · THE DATE IS KNOWN", foot: "STEP 1 OF 4 · FIND THE LEAK" },
  step2: { badge: "2", label: "THE GAP · 3 MOVERS GO QUIET", foot: "STEP 2 OF 4 · SHOW THE MISSING REPLIES" },
  step3: { badge: "3", label: "THE FIX · 4-NODE WORKFLOW", foot: "STEP 3 OF 4 · MAP THE AUTOMATION" },
  step4: { badge: "4", label: "THE CLOSE · QUOTE APPROVED", foot: "STEP 4 OF 4 · SEND THE QUOTE" },
  finish: { badge: "GO", label: "THE PITCH · $2,500 SETUP", foot: "COMMENT MOVING · GET THE PITCH" },
};

function header(ctx, id, t, s0) {
  const h = HEADS[id] || HEADS.hook;
  const p = easeOut(prog(t, s0, 0.3));
  ctx.save();
  ctx.globalAlpha *= 0.35 + 0.65 * p;
  ctx.fillStyle = "rgba(15,27,45,0.16)";
  rr(ctx, 78, 78, 96, 96, 24); ctx.fill();
  rr(ctx, 194, 88, 700, 76, 22); ctx.fill();
  ctx.restore();
  fillRR(ctx, 74, 70, 96, 96, 24, GREEN, INK, 5);
  boxText(ctx, h.badge, 74, 70, 96, 96, { font: "900 42px Inter9", color: INK, align: "center", padX: 6, padY: 8 });
  fillRR(ctx, 190, 80, 700, 76, 22, WHITE, INK, 4);
  boxText(ctx, h.label, 206, 84, 668, 68, { font: "800 26px Inter8", color: INK, align: "left", padX: 8, padY: 6 });
}

/* -------------------------------------------------------------------- hook */
function sceneHook(ctx, t, s0) {
  const p = easeOut(prog(t, s0 + 0.1, 0.45));
  ctx.save(); ctx.globalAlpha *= p; ctx.translate(0, (1 - p) * 16);
  text(ctx, "SELL THIS TO A", 540, 296, { font: "900 78px Inter9", color: INK, align: "center", maxW: 940 });
  text(ctx, "MOVING COMPANY", 540, 392, { font: "900 78px Inter9", color: INK, align: "center", maxW: 940 });
  fillRR(ctx, 200, 428, 680, 116, 26, YEL, INK, 5);
  boxText(ctx, "FOR $2,500", 200, 428, 680, 116, { font: "900 80px Inter9", color: INK, align: "center", padX: 10, padY: 8 });
  ctx.restore();

  popped(ctx, t, s0 + 0.75, 310, 840, () => {
    wcard(ctx, 110, 630, 400, 420, () => {
      drawHouse(ctx, 310, 808, 1.06);
      boxText(ctx, "THE HOUSE", 140, 962, 340, 40, { font: "800 22px Inter8", color: MUTED, align: "center", padX: 6, padY: 5 });
    });
  });
  popped(ctx, t, s0 + 1.05, 760, 850, () => {
    wcard(ctx, 560, 630, 400, 440, () => {
      fillRR(ctx, 560, 630, 400, 74, 28, GREEN, INK, 5);
      ctx.fillStyle = GREEN; ctx.fillRect(560, 676, 400, 28);
      boxText(ctx, "MOVE-OUT CALENDAR", 576, 642, 368, 52, { font: "800 25px Inter8", color: INK, align: "center", padX: 8, padY: 5 });
      boxText(ctx, "30", 590, 716, 150, 150, { font: "900 132px Inter9", color: INK, align: "left", padX: 6, padY: 6 });
      boxText(ctx, "DAYS TO GO", 744, 770, 200, 46, { font: "800 24px Inter8", color: GREEN_D, align: "left", padX: 6, padY: 5 });
      boxText(ctx, "The clock starts early.", 590, 880, 340, 44, { font: "600 23px Inter6", color: MUTED, align: "left", padX: 4, padY: 4 });
      // calendar grid
      for (let r = 0; r < 2; r++) for (let c = 0; c < 7; c++) {
        const x = 590 + c * 48, y = 940 + r * 48;
        fillRR(ctx, x, y, 38, 38, 8, (r === 1 && c === 3) ? GREEN : "#e8f0f7", INK, 3);
      }
    });
  });
}

/* ------------------------------------------------------------------- step 1 */
function sceneStep1(ctx, t, s0) {
  popped(ctx, t, s0 + 0.25, 320, 520, () => {
    wcard(ctx, 100, 300, 440, 440, () => {
      drawHouse(ctx, 320, 494, 1.16);
      boxText(ctx, "THE HOUSE", 130, 686, 380, 36, { font: "800 20px Inter8", color: MUTED, align: "center", padX: 6, padY: 4 });
    });
  });
  popped(ctx, t, s0 + 0.65, 780, 510, () => {
    wcard(ctx, 580, 310, 400, 420, () => {
      fillRR(ctx, 580, 310, 400, 74, 28, GREEN, INK, 5);
      ctx.fillStyle = GREEN; ctx.fillRect(580, 356, 400, 28);
      boxText(ctx, "MOVE OUT · 30 DAYS", 596, 322, 368, 52, { font: "800 25px Inter8", color: INK, align: "center", padX: 8, padY: 5 });
      boxText(ctx, "30", 606, 396, 190, 150, { font: "900 132px Inter9", color: INK, align: "left", padX: 6, padY: 6 });
      boxText(ctx, "DAYS NOTICE", 800, 452, 160, 76, { font: "800 23px Inter8", color: GREEN_D, align: "left", padX: 4, padY: 5 });
      for (let r = 0; r < 2; r++) for (let c = 0; c < 7; c++) {
        const x = 604 + c * 50, y = 566 + r * 50;
        fillRR(ctx, x, y, 40, 40, 9, (r === 1 && c === 4) ? GREEN : "#e8f0f7", INK, 3);
      }
      boxText(ctx, "The date is booked.", 604, 676, 352, 36, { font: "600 22px Inter6", color: MUTED, align: "left", padX: 4, padY: 4 });
    });
  });
  popped(ctx, t, s0 + 1.3, 540, 920, () => {
    wcard(ctx, 120, 800, 840, 280, () => {
      boxText(ctx, "The date is known.", 160, 826, 720, 66, { font: "900 46px Inter9", color: INK, align: "left", padX: 6, padY: 6 });
      boxText(ctx, "The crew is not.", 160, 894, 720, 66, { font: "900 46px Inter9", color: INK, align: "left", padX: 6, padY: 6 });
      flag(ctx, "CREW FINDS OUT LATE", 160, 982, 390, 62, { font: "800 26px Inter8" });
      circle(ctx, 866, 1004, 36, "#ffe3df", INK, 4);
      circle(ctx, 866, 1004, 19, null, RED, 5);
      line(ctx, 866, 992, 866, 1006); circle(ctx, 866, 1015, 2.6, RED);
    });
  });
}

/* ------------------------------------------------------------------- step 2 */
function sceneStep2(ctx, t, s0) {
  const movers = [["A", "#ffd166", "#3a6ea5"], ["B", "#ff8fa3", "#6a4c93"], ["C", "#8ee6ff", "#e76f51"]];
  movers.forEach(([letter, cap, shirt], i) => {
    const x = 90 + i * 310;
    popped(ctx, t, s0 + 0.3 + i * 0.28, x + 140, 590, () => {
      wcard(ctx, x, 340, 280, 480, () => {
        circle(ctx, x + 54, 392, 30, GREEN, INK, 4);
        boxText(ctx, letter, x + 24, 362, 60, 60, { font: "900 32px Inter9", color: INK, align: "center", padX: 4, padY: 6 });
        boxText(ctx, `MOVER ${letter}`, x + 98, 370, 172, 44, { font: "800 23px Inter8", color: INK, align: "left", padX: 4, padY: 4 });
        drawMover(ctx, x + 140, 498, 1.0, shirt, cap);
        boxText(ctx, "NEW ADDRESS", x + 20, 658, 240, 42, { font: "700 20px Inter7", color: MUTED, align: "center", padX: 6, padY: 4 });
        boxText(ctx, "3 FLIGHTS · PIANO", x + 20, 704, 240, 42, { font: "700 20px Inter7", color: MUTED, align: "center", padX: 6, padY: 4 });
        flag(ctx, "NO REPLY", x + 46, 756, 188, 46, { font: "800 22px Inter8", radius: 23 });
      });
    });
  });
  popped(ctx, t, s0 + 1.5, 540, 980, () => {
    wcard(ctx, 120, 860, 840, 240, () => {
      boxText(ctx, "Three movers.", 156, 880, 500, 66, { font: "900 46px Inter9", color: INK, align: "left", padX: 6, padY: 6 });
      boxText(ctx, "Zero replies.", 156, 948, 500, 66, { font: "900 46px Inter9", color: RED, align: "left", padX: 6, padY: 6 });
      flag(ctx, "3 × QUIET", 640, 926, 280, 64, { fill: INK, color: WHITE, font: "800 28px Inter8" });
      boxText(ctx, "Every unanswered text is a lost job.", 156, 1024, 760, 46, { font: "600 25px Inter6", color: MUTED, align: "left", padX: 4, padY: 5 });
    });
  });
}

/* ------------------------------------------------------------------- step 3 */
function sceneStep3(ctx, t, s0) {
  const nodes = [
    { x: 120, y: 322, t: "1 · New booking", s: "Form, DMs, calls", green: false },
    { x: 580, y: 322, t: "2 · Qualify job", s: "Rooms, stairs, date", green: false },
    { x: 580, y: 606, t: "3 · Send quote", s: "Priced in 2 minutes", green: true },
    { x: 120, y: 606, t: "4 · Follow up", s: "Until approved", green: false },
  ];
  nodes.forEach((n, i) => {
    popped(ctx, t, s0 + 0.28 + i * 0.34, n.x + 190, n.y + 88, () => {
      wcard(ctx, n.x, n.y, 380, 176, () => {
        fillRR(ctx, n.x, n.y, 380, 176, 28, n.green ? GREEN : WHITE, INK, 5);
        fillRR(ctx, n.x + 20, n.y + 20, 54, 54, 15, n.green ? INK : GREEN, INK, 4);
        boxText(ctx, String(i + 1), n.x + 20, n.y + 20, 54, 54, { font: "900 28px Inter9", color: n.green ? GREEN : INK, align: "center", padX: 4, padY: 5 });
        boxText(ctx, n.t.slice(4), n.x + 88, n.y + 22, 276, 50, { font: "800 28px Inter8", color: INK, align: "left", padX: 4, padY: 5 });
        boxText(ctx, n.s, n.x + 24, n.y + 104, 332, 46, { font: "600 24px Inter6", color: n.green ? "#0c4a22" : MUTED, align: "left", padX: 4, padY: 5 });
      });
    });
  });
  const ap = easeOut(prog(t, s0 + 0.62, 0.35));
  ctx.save(); ctx.globalAlpha *= ap;
  arrow(ctx, 506, 410, 572, 410, INK, 9, 22);
  arrow(ctx, 770, 506, 770, 598, INK, 9, 22);
  arrow(ctx, 572, 694, 510, 694, INK, 9, 22);
  ctx.restore();
  popped(ctx, t, s0 + 1.7, 540, 970, () => {
    wcard(ctx, 120, 844, 840, 300, () => {
      fillRR(ctx, 156, 872, 300, 46, 23, GREEN, INK, 4);
      boxText(ctx, "ONE WORKFLOW · 4 NODES", 168, 876, 276, 38, { font: "800 20px Inter8", color: INK, align: "center", padX: 6, padY: 4 });
      boxText(ctx, "New booking in. Quote out in 2 minutes.", 156, 938, 768, 62, { font: "800 34px Inter8", color: INK, align: "left", padX: 6, padY: 6 });
      boxText(ctx, "Follow-up runs until the customer approves.", 156, 1006, 768, 46, { font: "600 24px Inter6", color: MUTED, align: "left", padX: 4, padY: 5 });
      for (let i = 0; i < 4; i++) {
        circle(ctx, 180 + i * 44, 1090, 15, GREEN, INK, 4);
        check(ctx, 180 + i * 44, 1090, 15, INK, 4);
      }
      boxText(ctx, "booked · qualified · quoted · approved", 350, 1068, 570, 44, { font: "700 22px Inter7", color: GREEN_D, align: "left", padX: 4, padY: 5 });
    });
  });
}

/* ------------------------------------------------------------------- step 4 */
function sceneStep4(ctx, t, s0) {
  popped(ctx, t, s0 + 0.25, 335, 560, () => {
    wcard(ctx, 100, 320, 470, 470, () => {
      boxText(ctx, "MOVING QUOTE", 130, 338, 410, 40, { font: "800 24px Inter8", color: MUTED, align: "left", padX: 4, padY: 4 });
      fillRR(ctx, 130, 386, 410, 3, 1, "#dfe8f0");
      boxText(ctx, "3 movers · 2 bed", 130, 402, 410, 46, { font: "700 28px Inter7", color: INK, align: "left", padX: 4, padY: 5 });
      boxText(ctx, "Fri 14 · 8:00 AM · 4 hrs", 130, 452, 410, 42, { font: "600 24px Inter6", color: MUTED, align: "left", padX: 4, padY: 4 });
      boxText(ctx, "$1,645", 130, 502, 410, 116, { font: "900 94px Inter9", color: INK, align: "left", padX: 6, padY: 6 });
      flag(ctx, "VALID 7 DAYS", 130, 634, 280, 58, { fill: GREEN, color: INK, font: "800 25px Inter8" });
      circle(ctx, 496, 714, 34, GREEN, INK, 5);
      check(ctx, 496, 714, 34, INK, 6);
    });
  });

  popped(ctx, t, s0 + 0.6, 795, 620, () => {
    // phone
    ctx.save(); ctx.shadowColor = "rgba(15,27,45,0.22)"; ctx.shadowBlur = 22; ctx.shadowOffsetY = 12;
    fillRR(ctx, 620, 300, 350, 640, 48, INK);
    ctx.restore();
    fillRR(ctx, 632, 312, 326, 616, 38, "#f1f7fc", INK, 4);
    ctx.save();
    rr(ctx, 632, 312, 326, 616, 38); ctx.clip();
    ctx.fillStyle = GREEN; ctx.fillRect(632, 312, 326, 86);
    ctx.restore();
    circle(ctx, 672, 356, 22, "#ffffff", INK, 3);
    circle(ctx, 672, 350, 8, GREEN); ctx.beginPath(); ctx.arc(672, 366, 10, Math.PI, 0); ctx.fillStyle = GREEN; ctx.fill();
    boxText(ctx, "ACME MOVERS", 704, 334, 238, 44, { font: "800 24px Inter8", color: INK, align: "left", padX: 4, padY: 5 });
    // bubbles
    fillRR(ctx, 650, 420, 256, 66, 20, WHITE, INK, 4);
    boxText(ctx, "Quote looks good.", 662, 428, 232, 50, { font: "700 25px Inter7", color: INK, align: "left", padX: 6, padY: 6 });
    fillRR(ctx, 688, 500, 252, 66, 20, "#d7f7df", INK, 4);
    boxText(ctx, "Lock Friday please.", 700, 508, 228, 50, { font: "700 25px Inter7", color: INK, align: "left", padX: 6, padY: 6 });
    // approval card
    fillRR(ctx, 650, 598, 290, 260, 26, WHITE, GREEN, 5);
    circle(ctx, 795, 662, 36, GREEN, INK, 4);
    check(ctx, 795, 662, 36, INK, 6);
    boxText(ctx, "APPROVED", 660, 712, 270, 62, { font: "900 42px Inter9", color: GREEN_D, align: "center", padX: 6, padY: 6 });
    boxText(ctx, "Fri · 8:00 AM", 660, 784, 270, 44, { font: "700 26px Inter7", color: MUTED, align: "center", padX: 6, padY: 5 });
  });

  const metrics = [["2 min", "QUOTE SENT"], ["0", "PHONE CALLS"], ["$2,500", "YOUR SETUP FEE"]];
  metrics.forEach(([val, lab], i) => {
    const x = 100 + i * 305;
    popped(ctx, t, s0 + 1.35 + i * 0.25, x + 135, 1070, () => {
      wcard(ctx, x, 994, 270, 160, () => {
        boxText(ctx, val, x + 12, 1010, 246, 86, { font: "900 58px Inter9", color: i === 2 ? GREEN_D : INK, align: "center", padX: 6, padY: 6 });
        boxText(ctx, lab, x + 12, 1094, 246, 40, { font: "800 20px Inter8", color: MUTED, align: "center", padX: 4, padY: 4 });
      });
    });
  });
}

/* ------------------------------------------------------------------ finish */
function sceneFinish(ctx, t, s0) {
  const p = easeOut(prog(t, s0 + 0.05, 0.45));
  ctx.save(); ctx.globalAlpha *= p; ctx.translate(0, (1 - p) * 22);
  ctx.save();
  ctx.fillStyle = "rgba(15,27,45,0.18)";
  rr(ctx, 94, 312, 900, 760, 44); ctx.fill();
  ctx.restore();
  fillRR(ctx, 90, 300, 900, 760, 44, GREEN, INK, 6);
  boxText(ctx, "COMMENT", 200, 336, 680, 124, { font: "900 96px Inter9", color: INK, align: "center", padX: 8, padY: 8 });
  fillRR(ctx, 160, 472, 760, 250, 38, WHITE, INK, 6);
  boxText(ctx, "MOVING", 180, 478, 720, 238, { font: "900 164px Inter9", color: INK, align: "center", padX: 10, padY: 10 });
  boxText(ctx, "We'll send you the pitch.", 220, 744, 640, 64, { font: "700 34px Inter7", color: INK, align: "center", padX: 8, padY: 6 });
  const tickets = [["1 · FIND THE LEAK", 150, 840], ["2 · SHOW THE GAP", 560, 840], ["3 · MAP THE NODES", 150, 924], ["4 · CLOSE THE QUOTE", 560, 924]];
  tickets.forEach(([str, x, y]) => {
    fillRR(ctx, x, y, 370, 66, 18, WHITE, INK, 4);
    boxText(ctx, str, x, y, 370, 66, { font: "800 24px Inter8", color: INK, align: "center", padX: 8, padY: 6 });
  });
  boxText(ctx, "REPLY TO THIS VIDEO · NO CALL NEEDED", 220, 1010, 640, 40, { font: "800 21px Inter8", color: "#0c4a22", align: "center", padX: 6, padY: 4 });
  ctx.restore();
}

/* -------------------------------------------------------------------- draw */
export default {
  width: W,
  height: H,
  draw(ctx, t, T) {
    if (!CH.length) CH.push(...captionChunks(T, { perLine: 6, maxChars: 32 }));
    drawBg(ctx, t);

    let cur = T.scenes[0];
    for (const s of T.scenes) if (t >= s.start) cur = s;
    const s0 = cur.start;

    header(ctx, cur.id, t, s0);

    if (cur.id === "hook") sceneHook(ctx, t, s0);
    else if (cur.id === "step1") sceneStep1(ctx, t, s0);
    else if (cur.id === "step2") sceneStep2(ctx, t, s0);
    else if (cur.id === "step3") sceneStep3(ctx, t, s0);
    else if (cur.id === "step4") sceneStep4(ctx, t, s0);
    else sceneFinish(ctx, t, s0);

    drawRoad(ctx, t, cur.id === "finish");

    // inline captions on the sky band above the road
    drawInlineCaptions(ctx, t, CH, {
      x: 540, y: 1268, font: "800 47px Inter8", maxW: 960,
      color: INK, hiBg: INK, hiText: WHITE, futureAlpha: 0.38, radius: 12, padX: 9, padY: 7,
    });

    const foot = (HEADS[cur.id] || HEADS.hook).foot;
    text(ctx, foot, 540, 1852, { font: "700 22px Inter7", color: "rgba(255,255,255,0.78)", align: "center" });
  },
};

// Desktop Workflow Explainer — "5 free skills to add before you sell an automation" (9:16, 60s)
import {
  clamp, lerp, easeOut, easeInOut, backOut, prog, rr, fillRR, text, boxText,
  captionChunks, drawInlineCaptions, star, arrow, hexA, circle, line, poly,
} from "../../lib/kit.mjs";

const W = 1080, H = 1920;
const BG = "#0b1320", PANEL = "#111c31", CARD = "#16233c", BORDER = "#2a3d63";
const GREEN = "#3ee07a", RED = "#e8285a", WHITE = "#f2f7ff", MUTED = "#8fa3bf", DARK = "#06120b";
const CH = [];

const STEPS = [
  { n: 1, chip: "MAP", head: "Map the process first", win: "process-map · 1 page" },
  { n: 2, chip: "AUDIT", head: "Audit their website", win: "website-audit · 3 flags" },
  { n: 3, chip: "CALL", head: "Role-play the sales call", win: "call-roleplay · price objection" },
  { n: 4, chip: "PRICE", head: "Build a price calculator", win: "price-calculator · payback" },
  { n: 5, chip: "PROPOSAL", head: "Write the proposal", win: "proposal-acme · ready to send" },
];

/* ------------------------------------------------------------------ helpers */
function drawBg(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#122036");
  g.addColorStop(0.45, "#0b1320");
  g.addColorStop(1, "#070c16");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const rg = ctx.createRadialGradient(540, 520, 40, 540, 520, 720);
  rg.addColorStop(0, "rgba(62,224,122,0.14)");
  rg.addColorStop(1, "rgba(62,224,122,0)");
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.strokeStyle = "rgba(120,160,220,0.055)";
  ctx.lineWidth = 1.5;
  for (let x = 0; x <= W; x += 60) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y <= H; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.restore();
  const b = ctx.createLinearGradient(0, H - 380, 0, H);
  b.addColorStop(0, "rgba(4,8,14,0)");
  b.addColorStop(1, "rgba(4,8,14,0.65)");
  ctx.fillStyle = b;
  ctx.fillRect(0, H - 380, W, 380);
}

function pill(ctx, str, x, y, w, h, o = {}) {
  const { fill = CARD, stroke = BORDER, color = WHITE, font = "700 26px Inter7", radius = 16, lw = 2, align = "center", padX = 12, padY = 8 } = o;
  if (fill || stroke) fillRR(ctx, x, y, w, h, radius, fill, stroke, lw);
  boxText(ctx, str, x, y, w, h, { font, color, align, padX, padY });
}

function check(ctx, cx, cy, r, col, lw = 5) {
  ctx.save();
  ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.5, cy + r * 0.02);
  ctx.lineTo(cx - r * 0.12, cy + r * 0.4);
  ctx.lineTo(cx + r * 0.52, cy - r * 0.36);
  ctx.stroke();
  ctx.restore();
}

function cross(ctx, cx, cy, r, col, lw = 5) {
  ctx.save();
  ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.42, cy - r * 0.42); ctx.lineTo(cx + r * 0.42, cy + r * 0.42);
  ctx.moveTo(cx + r * 0.42, cy - r * 0.42); ctx.lineTo(cx - r * 0.42, cy + r * 0.42);
  ctx.stroke();
  ctx.restore();
}

function personIcon(ctx, cx, cy, s, col) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  circle(ctx, 0, -12, 15, col);
  ctx.beginPath(); ctx.arc(0, 40, 26, Math.PI, 0); ctx.closePath(); ctx.fillStyle = col; ctx.fill();
  ctx.restore();
}

function stepper(ctx, cur) {
  const labels = ["MAP", "AUDIT", "CALL", "PRICE", "PROPOSAL"];
  const bw = 184, gap = 12, x0 = 56, y = 72, h = 76;
  labels.forEach((lab, i) => {
    const x = x0 + i * (bw + gap);
    const n = i + 1;
    const done = cur > n || cur === 6;
    const active = cur === n;
    const fill = done ? GREEN : active ? "#ffffff" : PANEL;
    const stroke = done ? GREEN : active ? GREEN : BORDER;
    const col = done ? DARK : active ? BG : MUTED;
    fillRR(ctx, x, y, bw, h, 20, fill, stroke, 3);
    circle(ctx, x + 36, y + h / 2, 19, done ? DARK : active ? GREEN : "#1b2b47");
    boxText(ctx, String(n), x + 17, y + 21, 38, 38, { font: "800 23px Inter8", color: done ? GREEN : active ? DARK : "#9fb3d1", align: "center", padX: 4, padY: 4 });
    boxText(ctx, lab, x + 62, y + 16, bw - 72, h - 32, { font: "800 21px Inter8", color: col, align: "left", padX: 4, padY: 4 });
  });
}

function headlineChip(ctx, n, head) {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.45)"; ctx.shadowBlur = 26; ctx.shadowOffsetY = 10;
  fillRR(ctx, 70, 174, 940, 118, 28, "#ffffff");
  ctx.restore();
  fillRR(ctx, 88, 191, 86, 84, 20, GREEN);
  boxText(ctx, String(n).padStart(2, "0"), 88, 191, 86, 84, { font: "900 40px Inter9", color: DARK, align: "center", padX: 6, padY: 8 });
  boxText(ctx, head, 190, 186, 800, 94, { font: "800 46px Inter8", color: BG, align: "left", padX: 8, padY: 8 });
}

function windowFrame(ctx, label) {
  const x = 70, y = 324, w = 940, h = 958;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.55)"; ctx.shadowBlur = 36; ctx.shadowOffsetY = 18;
  fillRR(ctx, x, y, w, h, 30, PANEL);
  ctx.restore();
  fillRR(ctx, x, y, w, h, 30, PANEL, BORDER, 4);
  fillRR(ctx, x + 5, y + 5, w - 10, 62, 26, "#0c1527");
  ctx.fillStyle = "#0c1527"; ctx.fillRect(x + 5, y + 38, w - 10, 29);
  circle(ctx, x + 40, y + 36, 9, RED);
  circle(ctx, x + 70, y + 36, 9, "#f0b429");
  circle(ctx, x + 100, y + 36, 9, GREEN);
  pill(ctx, label, x + 280, y + 15, w - 560, 42, { fill: "#16233c", stroke: "#24365a", color: "#9fb3d1", font: "700 20px Inter7", radius: 21, padX: 10, padY: 4 });
  fillRR(ctx, x + 24, y + 84, w - 48, h - 106, 18, "#0d1629", "#1e3052", 2);
}

function footer(ctx, str) {
  text(ctx, str, 540, 1808, { font: "700 22px Inter7", color: "rgba(143,163,191,0.85)", align: "center" });
}

/* -------------------------------------------------------------------- hook */
function sceneHook(ctx, t, s0) {
  const p1 = easeOut(prog(t, s0 + 0.05, 0.4));
  ctx.save(); ctx.globalAlpha *= p1;
  pill(ctx, "5 FREE SKILLS · BEFORE YOU SELL", 290, 82, 500, 60, { fill: PANEL, stroke: GREEN, color: GREEN, font: "800 24px Inter8", radius: 30 });
  ctx.restore();

  // NEVER stamp
  const sp = easeOut(prog(t, s0 + 0.15, 0.45));
  if (sp > 0) {
    ctx.save();
    ctx.globalAlpha *= sp;
    ctx.translate(540, 306);
    ctx.rotate(-0.075);
    const sc = 1 + (1 - sp) * 0.5;
    ctx.scale(sc, sc);
    ctx.save(); ctx.shadowColor = "rgba(232,40,90,0.45)"; ctx.shadowBlur = 44; ctx.shadowOffsetY = 10;
    fillRR(ctx, -286, -98, 572, 196, 34, RED);
    ctx.restore();
    fillRR(ctx, -268, -80, 536, 160, 24, null, "rgba(255,255,255,0.6)", 4);
    boxText(ctx, "NEVER", -240, -74, 480, 148, { font: "900 118px Inter9", color: "#ffffff", align: "center", padX: 8, padY: 8 });
    ctx.restore();
  }

  const tp = easeOut(prog(t, s0 + 0.35, 0.45));
  ctx.save(); ctx.globalAlpha *= tp; ctx.translate(0, (1 - tp) * 18);
  text(ctx, "SELL AN AUTOMATION", 540, 568, { font: "900 84px Inter9", color: WHITE, align: "center", maxW: 940 });
  text(ctx, "UNTIL YOU ADD", 540, 672, { font: "900 84px Inter9", color: WHITE, align: "center", maxW: 940 });
  fillRR(ctx, 108, 712, 864, 122, 28, GREEN);
  boxText(ctx, "THESE 5 FREE SKILLS", 108, 712, 864, 122, { font: "900 68px Inter9", color: DARK, align: "center", padX: 12, padY: 10 });
  ctx.restore();

  // stack preview card
  const cp = easeOut(prog(t, s0 + 0.7, 0.5));
  ctx.save(); ctx.globalAlpha *= cp; ctx.translate(0, (1 - cp) * 24);
  ctx.save(); ctx.shadowColor = "rgba(0,0,0,0.5)"; ctx.shadowBlur = 30; ctx.shadowOffsetY = 16;
  fillRR(ctx, 70, 882, 940, 440, 30, PANEL);
  ctx.restore();
  fillRR(ctx, 70, 882, 940, 440, 30, PANEL, BORDER, 4);
  const skills = ["Map the process", "Audit the website", "Role-play the sales call", "Build a price calculator", "Write the proposal"];
  skills.forEach((lab, i) => {
    const rp = easeOut(prog(t, s0 + 0.85 + i * 0.12, 0.35));
    if (rp <= 0) return;
    const y = 904 + i * 78;
    ctx.save(); ctx.globalAlpha *= rp; ctx.translate((1 - rp) * 26, 0);
    fillRR(ctx, 96, y, 888, 68, 18, CARD, "#24365a", 2);
    fillRR(ctx, 108, y + 10, 48, 48, 13, GREEN);
    boxText(ctx, String(i + 1), 108, y + 10, 48, 48, { font: "900 26px Inter9", color: DARK, align: "center", padX: 4, padY: 4 });
    boxText(ctx, lab, 176, y + 10, 640, 48, { font: "700 28px Inter7", color: WHITE, align: "left", padX: 6, padY: 6 });
    boxText(ctx, "FREE", 884, y + 14, 80, 40, { font: "800 20px Inter8", color: GREEN, align: "right", padX: 4, padY: 4 });
    ctx.restore();
  });
  ctx.restore();
}

/* ------------------------------------------------------------------- step 1 */
function step1(ctx, t, s0) {
  boxText(ctx, "ONE PAGE · CLIENT JOURNEY", 118, 436, 560, 44, { font: "800 24px Inter8", color: GREEN, align: "left", padX: 4, padY: 4 });
  const node = (x, y, w, h, str, a, accent = false) => {
    const p = easeOut(prog(t, s0 + 0.3 + a * 0.14, 0.35));
    ctx.save(); ctx.globalAlpha *= p; ctx.translate(0, (1 - p) * 14);
    fillRR(ctx, x, y, w, h, 20, accent ? GREEN : CARD, accent ? GREEN : "#2f4a78", 3);
    boxText(ctx, str, x, y, w, h, { font: "700 26px Inter7", color: accent ? DARK : WHITE, align: "center", padX: 10, padY: 8 });
    ctx.restore();
  };
  node(118, 500, 240, 104, "New enquiry", 0);
  node(420, 500, 180, 104, "AI agent", 1, true);
  node(662, 500, 236, 104, "Booked call", 2);
  node(118, 736, 220, 104, "Invoice", 5);
  node(392, 736, 224, 104, "Crew sheet", 4);
  node(662, 736, 236, 104, "Calendar + SMS", 3);

  const ap = easeOut(prog(t, s0 + 0.8, 0.4));
  ctx.save(); ctx.globalAlpha *= ap;
  arrow(ctx, 364, 552, 414, 552, GREEN, 6, 14);
  arrow(ctx, 606, 552, 656, 552, GREEN, 6, 14);
  arrow(ctx, 780, 610, 780, 730, GREEN, 6, 14);
  arrow(ctx, 656, 788, 622, 788, GREEN, 6, 14);
  arrow(ctx, 386, 788, 344, 788, GREEN, 6, 14);
  ctx.restore();

  // stat cards
  const sp = easeOut(prog(t, s0 + 1.6, 0.45));
  if (sp > 0) {
    ctx.save(); ctx.globalAlpha *= sp; ctx.translate(0, (1 - sp) * 20);
    fillRR(ctx, 118, 940, 402, 208, 24, CARD, BORDER, 3);
    boxText(ctx, "12", 142, 952, 180, 106, { font: "900 92px Inter9", color: GREEN, align: "left", padX: 6, padY: 6 });
    boxText(ctx, "handoffs mapped", 142, 1064, 350, 50, { font: "700 28px Inter7", color: WHITE, align: "left", padX: 6, padY: 5 });
    fillRR(ctx, 548, 940, 402, 208, 24, CARD, BORDER, 3);
    boxText(ctx, "0", 572, 952, 160, 106, { font: "900 92px Inter9", color: WHITE, align: "left", padX: 6, padY: 6 });
    boxText(ctx, "missed steps", 572, 1064, 350, 50, { font: "700 28px Inter7", color: WHITE, align: "left", padX: 6, padY: 5 });
    const tp = easeOut(prog(t, s0 + 2.1, 0.4));
    ctx.globalAlpha *= tp;
    pill(ctx, "Every tool, every handoff — on one page.", 118, 1180, 832, 62, { fill: "#132a1e", stroke: GREEN, color: GREEN, font: "700 27px Inter7", radius: 20 });
    ctx.restore();
  }
}

/* ------------------------------------------------------------------- step 2 */
function step2(ctx, t, s0) {
  const wp = easeOut(prog(t, s0 + 0.25, 0.45));
  ctx.save(); ctx.globalAlpha *= wp; ctx.translate(0, (1 - wp) * 16);
  // mini website
  fillRR(ctx, 118, 446, 470, 452, 20, "#f4f7fb", "#d7e0ee", 2);
  fillRR(ctx, 138, 466, 430, 44, 12, "#e6edf7");
  circle(ctx, 160, 488, 12, GREEN);
  boxText(ctx, "ACME", 178, 472, 90, 32, { font: "900 20px Inter9", color: BG, align: "left", padX: 3, padY: 3 });
  for (let i = 0; i < 3; i++) fillRR(ctx, 330 + i * 62, 482, 48, 10, 5, "#b7c4d8");
  boxText(ctx, "MOVING QUOTES", 140, 524, 300, 30, { font: "800 18px Inter8", color: "#5c6d86", align: "left", padX: 3, padY: 3 });
  boxText(ctx, "Get a quote in 60 seconds", 140, 556, 420, 78, { font: "900 34px Inter9", color: BG, align: "left", padX: 4, padY: 4 });
  fillRR(ctx, 140, 642, 190, 50, 16, GREEN);
  boxText(ctx, "GET A QUOTE", 140, 642, 190, 50, { font: "800 20px Inter8", color: DARK, align: "center", padX: 8, padY: 6 });
  // contact form block
  fillRR(ctx, 140, 714, 426, 162, 16, "#ffffff", "#d7e0ee", 2);
  boxText(ctx, "CONTACT FORM", 156, 724, 200, 30, { font: "800 18px Inter8", color: "#5c6d86", align: "left", padX: 3, padY: 3 });
  fillRR(ctx, 156, 760, 180, 28, 8, "#e9eff7");
  fillRR(ctx, 348, 760, 200, 28, 8, "#e9eff7");
  fillRR(ctx, 156, 800, 394, 28, 8, "#e9eff7");
  fillRR(ctx, 156, 838, 120, 26, 9, "#c9d5e6");
  ctx.restore();

  // red flags on the site
  const flag = (str, x, y, w, a) => {
    const p = easeOut(prog(t, s0 + a, 0.35));
    if (p <= 0) return;
    ctx.save(); ctx.globalAlpha *= p; ctx.translate(0, (1 - p) * 12);
    fillRR(ctx, x, y, w, 50, 14, RED);
    boxText(ctx, str, x, y, w, 50, { font: "800 22px Inter8", color: "#ffffff", align: "center", padX: 8, padY: 5 });
    ctx.restore();
  };
  flag("6.2s LOAD", 372, 464, 190, 0.9);
  flag("FORM: 0 REPLIES", 330, 768, 232, 1.5);
  flag("MOBILE CTA HIDDEN", 118, 912, 300, 2.1);

  // audit report card
  const rp = easeOut(prog(t, s0 + 0.55, 0.45));
  ctx.save(); ctx.globalAlpha *= rp; ctx.translate((1 - rp) * 20, 0);
  fillRR(ctx, 620, 446, 350, 516, 24, CARD, BORDER, 3);
  boxText(ctx, "SITE AUDIT", 642, 462, 300, 38, { font: "800 22px Inter8", color: GREEN, align: "left", padX: 4, padY: 4 });
  boxText(ctx, "3", 642, 500, 110, 118, { font: "900 104px Inter9", color: RED, align: "left", padX: 6, padY: 6 });
  boxText(ctx, "fixes found", 766, 540, 190, 60, { font: "700 27px Inter7", color: WHITE, align: "left", padX: 4, padY: 5 });
  const fixes = ["Slow home page", "No mobile CTA", "Form → dead inbox", "Broken booking link"];
  fixes.forEach((str, i) => {
    const fp = easeOut(prog(t, s0 + 0.85 + i * 0.32, 0.3));
    const y = 650 + i * 62;
    ctx.save(); ctx.globalAlpha *= Math.max(0.25, fp);
    circle(ctx, 654, y + 24, 9, fp > 0.5 ? RED : "#31456b");
    boxText(ctx, str, 678, y, 280, 48, { font: "600 24px Inter6", color: fp > 0.5 ? WHITE : "#5c7196", align: "left", padX: 4, padY: 5 });
    ctx.restore();
  });
  pill(ctx, "EMAIL THIS AUDIT", 642, 918, 306, 56, { fill: GREEN, stroke: null, color: DARK, font: "800 24px Inter8", radius: 18 });
  ctx.restore();

  // pitch line card
  const pp = easeOut(prog(t, s0 + 2.2, 0.45));
  if (pp > 0) {
    ctx.save(); ctx.globalAlpha *= pp; ctx.translate(0, (1 - pp) * 18);
    fillRR(ctx, 118, 1010, 852, 214, 24, CARD, GREEN, 3);
    boxText(ctx, "SAY IT LIKE THIS", 142, 1026, 400, 38, { font: "800 22px Inter8", color: GREEN, align: "left", padX: 4, padY: 4 });
    boxText(ctx, "“Your form has no owner. That is where leads leak.”", 142, 1070, 804, 130, { font: "700 32px Inter7", color: WHITE, align: "left", padX: 6, padY: 8 });
    ctx.restore();
  }
}

/* ------------------------------------------------------------------- step 3 */
function step3(ctx, t, s0) {
  boxText(ctx, "LIVE ROLE-PLAY · OBJECTION: PRICE", 118, 434, 700, 44, { font: "800 24px Inter8", color: GREEN, align: "left", padX: 4, padY: 4 });

  const p1 = easeOut(prog(t, s0 + 0.3, 0.4));
  ctx.save(); ctx.globalAlpha *= p1; ctx.translate(0, (1 - p1) * 16);
  fillRR(ctx, 118, 492, 852, 132, 24, CARD, BORDER, 3);
  circle(ctx, 184, 558, 38, "#24365a");
  personIcon(ctx, 184, 562, 0.9, "#9fb3d1");
  boxText(ctx, "PROSPECT", 240, 504, 260, 32, { font: "700 20px Inter7", color: MUTED, align: "left", padX: 4, padY: 4 });
  fillRR(ctx, 240, 540, 600, 68, 18, "#e9eef7");
  boxText(ctx, "Too expensive. Your competitor quoted less.", 254, 548, 572, 52, { font: "700 26px Inter7", color: BG, align: "left", padX: 6, padY: 6 });
  ctx.restore();

  const p2 = easeOut(prog(t, s0 + 1.05, 0.4));
  ctx.save(); ctx.globalAlpha *= p2; ctx.translate(0, (1 - p2) * 16);
  fillRR(ctx, 118, 644, 852, 132, 24, CARD, GREEN, 3);
  fillRR(ctx, 146, 670, 76, 76, 20, GREEN);
  boxText(ctx, "AI", 146, 670, 76, 76, { font: "900 30px Inter9", color: DARK, align: "center", padX: 4, padY: 6 });
  boxText(ctx, "AI SETTER", 240, 656, 260, 32, { font: "700 20px Inter7", color: GREEN, align: "left", padX: 4, padY: 4 });
  fillRR(ctx, 240, 692, 660, 68, 18, "#12331f", GREEN, 2);
  boxText(ctx, "What is one missed booking worth to you?", 254, 700, 632, 52, { font: "700 26px Inter7", color: "#b8ffcf", align: "left", padX: 6, padY: 6 });
  ctx.restore();

  // scorecard
  const p3 = easeOut(prog(t, s0 + 1.8, 0.45));
  if (p3 > 0) {
    ctx.save(); ctx.globalAlpha *= p3; ctx.translate(0, (1 - p3) * 20);
    fillRR(ctx, 118, 798, 852, 310, 24, CARD, BORDER, 3);
    boxText(ctx, "SELF-SCORE", 142, 814, 260, 36, { font: "700 20px Inter7", color: MUTED, align: "left", padX: 4, padY: 4 });
    boxText(ctx, "4/10", 142, 856, 270, 136, { font: "900 104px Inter9", color: RED, align: "left", padX: 6, padY: 6 });
    boxText(ctx, "Objection handling: weak", 142, 1002, 300, 56, { font: "700 24px Inter7", color: WHITE, align: "left", padX: 4, padY: 5 });
    const bars = [["Opening", 0.8], ["Objection", 0.35], ["Close", 0.2]];
    bars.forEach(([lab, pct], i) => {
      const y = 856 + i * 72;
      boxText(ctx, lab, 440, y, 160, 40, { font: "700 23px Inter7", color: MUTED, align: "left", padX: 4, padY: 4 });
      fillRR(ctx, 608, y + 8, 330, 24, 12, "#24365a");
      fillRR(ctx, 608, y + 8, Math.max(24, 330 * pct), 24, 12, pct < 0.5 ? RED : GREEN);
    });
    pill(ctx, "COACH · Ask the cost question earlier.", 142, 1062, 804, 42, { fill: "#132a1e", stroke: null, color: GREEN, font: "700 23px Inter7", radius: 14, align: "left", padX: 10 });
    ctx.restore();
  }
}

/* ------------------------------------------------------------------- step 4 */
function step4(ctx, t, s0) {
  const a = easeOut(prog(t, s0 + 0.3, 0.4));
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(0, (1 - a) * 16);
  fillRR(ctx, 118, 450, 380, 262, 24, CARD, BORDER, 3);
  boxText(ctx, "ONE-TIME BUILD", 140, 466, 336, 36, { font: "700 21px Inter7", color: MUTED, align: "left", padX: 4, padY: 4 });
  boxText(ctx, "$13,000", 140, 506, 336, 112, { font: "900 78px Inter9", color: WHITE, align: "left", padX: 6, padY: 6 });
  boxText(ctx, "done in 3 weeks", 140, 630, 336, 46, { font: "700 25px Inter7", color: GREEN, align: "left", padX: 4, padY: 5 });
  ctx.restore();

  const b = easeOut(prog(t, s0 + 0.6, 0.4));
  ctx.save(); ctx.globalAlpha *= b; ctx.translate(0, (1 - b) * 16);
  fillRR(ctx, 582, 450, 380, 262, 24, CARD, RED, 3);
  boxText(ctx, "COST OF WAITING", 604, 466, 336, 36, { font: "700 21px Inter7", color: RED, align: "left", padX: 4, padY: 4 });
  boxText(ctx, "$3,000/mo", 604, 512, 336, 106, { font: "900 66px Inter9", color: WHITE, align: "left", padX: 6, padY: 6 });
  boxText(ctx, "leaked leads + admin", 604, 630, 336, 46, { font: "700 24px Inter7", color: MUTED, align: "left", padX: 4, padY: 5 });
  ctx.restore();

  const v = easeOut(prog(t, s0 + 0.45, 0.35));
  ctx.save(); ctx.globalAlpha *= v;
  circle(ctx, 540, 582, 42, BG, BORDER, 4);
  boxText(ctx, "VS", 500, 552, 80, 60, { font: "800 28px Inter8", color: WHITE, align: "center", padX: 6, padY: 6 });
  ctx.restore();

  const c = easeOut(prog(t, s0 + 1.25, 0.45));
  if (c > 0) {
    ctx.save(); ctx.globalAlpha *= c; ctx.translate(0, (1 - c) * 20);
    fillRR(ctx, 118, 744, 852, 410, 24, CARD, BORDER, 3);
    boxText(ctx, "PAYBACK TIMELINE", 142, 760, 420, 36, { font: "800 22px Inter8", color: GREEN, align: "left", padX: 4, padY: 4 });
    pill(ctx, "PAID BACK IN 12 WEEKS", 142, 808, 520, 76, { fill: GREEN, stroke: null, color: DARK, font: "900 34px Inter9", radius: 24 });
    const n = 12, bw = 56, gap = 8;
    for (let i = 0; i < n; i++) {
      const bp = easeOut(prog(t, s0 + 1.55 + i * 0.05, 0.25));
      if (bp <= 0) continue;
      const x = 142 + i * (bw + gap);
      ctx.save(); ctx.globalAlpha *= bp;
      fillRR(ctx, x, 922, bw, 66, 12, i < 4 ? "#2f4a78" : GREEN);
      ctx.restore();
    }
    boxText(ctx, "WEEK 1 · BUILD", 142, 1002, 260, 36, { font: "600 21px Inter6", color: MUTED, align: "left", padX: 4, padY: 4 });
    boxText(ctx, "WEEK 12 · PAID BACK", 640, 1002, 306, 36, { font: "700 21px Inter7", color: GREEN, align: "right", padX: 4, padY: 4 });
    boxText(ctx, "Build cost recovered by week 12.", 142, 1052, 700, 46, { font: "700 26px Inter7", color: WHITE, align: "left", padX: 4, padY: 5 });
    ctx.restore();
  }
  const d = easeOut(prog(t, s0 + 2.2, 0.4));
  if (d > 0) {
    ctx.save(); ctx.globalAlpha *= d;
    boxText(ctx, "Show the math. Let the numbers do the closing.", 118, 1170, 852, 52, { font: "600 26px Inter6", color: MUTED, align: "center", padX: 4, padY: 5 });
    ctx.restore();
  }
}

/* ------------------------------------------------------------------- step 5 */
function step5(ctx, t, s0) {
  const a = easeOut(prog(t, s0 + 0.25, 0.45));
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(0, (1 - a) * 20);
  ctx.save(); ctx.shadowColor = "rgba(0,0,0,0.5)"; ctx.shadowBlur = 26; ctx.shadowOffsetY = 12;
  fillRR(ctx, 150, 448, 780, 668, 26, "#f7faff");
  ctx.restore();
  fillRR(ctx, 150, 448, 780, 668, 26, "#f7faff", "#d7e0ee", 2);
  boxText(ctx, "PROPOSAL · ACME MOVING", 186, 468, 470, 38, { font: "800 22px Inter8", color: "#5c6d86", align: "left", padX: 4, padY: 4 });
  boxText(ctx, "Move-out automation", 186, 512, 620, 78, { font: "900 46px Inter9", color: BG, align: "left", padX: 4, padY: 6 });
  fillRR(ctx, 186, 600, 150, 8, 4, GREEN);
  boxText(ctx, "SCOPE", 186, 628, 220, 32, { font: "800 20px Inter8", color: "#5c6d86", align: "left", padX: 4, padY: 4 });
  const scope = ["AI replies to every move-out enquiry", "Quote + booking link in 5 minutes", "Crew checklist on approval"];
  scope.forEach((str, i) => {
    const y = 670 + i * 58;
    circle(ctx, 202, y + 24, 15, GREEN);
    check(ctx, 202, y + 24, 15, DARK, 4);
    boxText(ctx, str, 232, y, 610, 48, { font: "700 26px Inter7", color: BG, align: "left", padX: 6, padY: 5 });
  });
  const phases = ["WEEK 1 · MAP", "WEEK 2 · BUILD", "WEEK 3 · LAUNCH"];
  phases.forEach((str, i) => {
    pill(ctx, str, 186 + i * 222, 856, 204, 52, { fill: "#e2f9e9", stroke: "#9be3b5", color: "#0f5e31", font: "800 19px Inter8", radius: 14, padX: 8, padY: 5 });
  });
  fillRR(ctx, 186, 932, 708, 2, 1, "#d7e0ee");
  boxText(ctx, "$8,500", 186, 954, 300, 90, { font: "900 70px Inter9", color: BG, align: "left", padX: 6, padY: 6 });
  boxText(ctx, "one-time · 50% upfront", 470, 976, 230, 50, { font: "600 20px Inter6", color: "#5c6d86", align: "left", padX: 4, padY: 5 });
  ctx.restore();

  const bp = easeOut(prog(t, s0 + 1.6, 0.4));
  if (bp > 0) {
    ctx.save(); ctx.globalAlpha *= bp; ctx.translate(0, (1 - bp) * 14);
    pill(ctx, "READY TO SEND", 676, 420, 250, 52, { fill: GREEN, stroke: null, color: DARK, font: "800 23px Inter8", radius: 26 });
    ctx.restore();
  }
  const dp = easeOut(prog(t, s0 + 2.0, 0.4));
  if (dp > 0) {
    ctx.save(); ctx.globalAlpha *= dp;
    fillRR(ctx, 716, 950, 198, 82, 24, GREEN);
    boxText(ctx, "APPROVE", 716, 950, 198, 82, { font: "900 28px Inter9", color: DARK, align: "center", padX: 10, padY: 8 });
    ctx.restore();
  }
  const ep = easeOut(prog(t, s0 + 2.3, 0.4));
  if (ep > 0) {
    ctx.save(); ctx.globalAlpha *= ep;
    boxText(ctx, "One clean document. Same-day approval.", 150, 1140, 780, 60, { font: "600 27px Inter6", color: MUTED, align: "center", padX: 4, padY: 6 });
    ctx.restore();
  }
}

/* ------------------------------------------------------------------ finish */
function sceneFinish(ctx, t, s0) {
  const p = easeOut(prog(t, s0 + 0.05, 0.45));
  ctx.save(); ctx.globalAlpha *= p; ctx.translate(0, (1 - p) * 24);
  ctx.save(); ctx.shadowColor = "rgba(62,224,122,0.35)"; ctx.shadowBlur = 46; ctx.shadowOffsetY = 16;
  fillRR(ctx, 70, 326, 940, 950, 46, GREEN);
  ctx.restore();
  fillRR(ctx, 70, 326, 940, 950, 46, GREEN, "#b9ffd2", 4);
  boxText(ctx, "COMMENT", 200, 370, 680, 136, { font: "900 100px Inter9", color: DARK, align: "center", padX: 8, padY: 8 });
  fillRR(ctx, 150, 518, 780, 254, 38, "#ffffff");
  boxText(ctx, "STACK", 176, 524, 728, 242, { font: "900 184px Inter9", color: DARK, align: "center", padX: 10, padY: 10 });
  boxText(ctx, "5 FREE SKILLS · 1 CHECKLIST", 220, 796, 640, 50, { font: "800 28px Inter8", color: DARK, align: "center", padX: 6, padY: 5 });
  const tk = [["1 · MAP", 160, 884], ["2 · AUDIT", 410, 884], ["3 · CALL", 660, 884], ["4 · PRICE", 285, 962], ["5 · PROPOSAL", 535, 962]];
  tk.forEach(([str, x, y], i) => {
    const tp = easeOut(prog(t, s0 + 0.3 + i * 0.1, 0.32));
    if (tp <= 0) return;
    ctx.save(); ctx.globalAlpha *= tp; ctx.translate(0, (1 - tp) * 12);
    fillRR(ctx, x, y, 236, 60, 16, "#ffffff", DARK, 3);
    boxText(ctx, str, x, y, 236, 60, { font: "800 24px Inter8", color: DARK, align: "center", padX: 8, padY: 6 });
    ctx.restore();
  });
  boxText(ctx, "We'll send you the exact checklist.", 200, 1068, 680, 64, { font: "700 31px Inter7", color: DARK, align: "center", padX: 8, padY: 6 });
  boxText(ctx, "NO CALL REQUIRED · REPLY TO THIS VIDEO", 220, 1152, 640, 44, { font: "800 22px Inter8", color: "#0c5c30", align: "center", padX: 6, padY: 4 });
  ctx.restore();
}

/* -------------------------------------------------------------------- draw */
export default {
  width: W,
  height: H,
  draw(ctx, t, T) {
    if (!CH.length) CH.push(...captionChunks(T, { perLine: 6, maxChars: 34 }));
    drawBg(ctx, t);

    let cur = T.scenes[0];
    for (const s of T.scenes) if (t >= s.start) cur = s;
    const s0 = cur.start;
    const stepIdx = STEPS.findIndex((s) => `step${s.n}` === cur.id) + 1;
    const step = stepIdx ? STEPS[stepIdx - 1] : null;

    if (cur.id !== "hook") stepper(ctx, cur.id === "finish" ? 6 : stepIdx);

    if (cur.id === "hook") sceneHook(ctx, t, s0);
    else {
      if (step) headlineChip(ctx, step.n, step.head);
      windowFrame(ctx, step ? step.win : "checklist · 5 free skills");
      if (cur.id === "step1") step1(ctx, t, s0);
      else if (cur.id === "step2") step2(ctx, t, s0);
      else if (cur.id === "step3") step3(ctx, t, s0);
      else if (cur.id === "step4") step4(ctx, t, s0);
      else if (cur.id === "step5") step5(ctx, t, s0);
      else sceneFinish(ctx, t, s0);
    }

    const foot = cur.id === "hook"
      ? "5 FREE SKILLS · BEFORE YOU SELL AN AUTOMATION"
      : cur.id === "finish"
        ? "COMMENT STACK · GET THE CHECKLIST"
        : `STEP ${step.n} OF 5 · ${step.chip}`;
    footer(ctx, foot);

    drawInlineCaptions(ctx, t, CH, {
      x: 540, y: 1630, font: "800 48px Inter8", maxW: 960,
      color: "#ffffff", hiBg: GREEN, hiText: DARK, futureAlpha: 0.32, radius: 10, padX: 8, padY: 6,
    });
  },
};

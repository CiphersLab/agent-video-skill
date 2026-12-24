// Chat Flow Explainer — How dental clinics book patients on WhatsApp with an AI agent
// Brand-kit driven (lime-studio preset), channel-agnostic chat UI mock built in Canvas 2D.
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { clamp, lerp, smooth, easeOut, easeInOut, backOut, prog, rr, fillRR, text, wrapLines, captionChunks, drawCaptions, sceneTimes, wordTime, star, arrow, lin, rad, circle, line, poly, hexA, pushAuditClip, popAuditClip } from "../../lib/kit.mjs";

const W = 1080, H = 1920;
const __dir = path.dirname(fileURLToPath(import.meta.url));
const KIT = JSON.parse(fs.readFileSync(path.join(__dir, "..", "..", "..", "brand-kits", "_presets", "lime-studio.json"), "utf8"));
const P = KIT.palette;
const INK = P.ink, PRIMARY = P.primary, ACCENT = P.accent, HI = P.caption.highlight_bg, CHAT = P.chat;
const CH = [];

function backdrop(ctx, t) {
  const st = P.backdrop.stops;
  ctx.fillStyle = "#f6fbea"; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.translate(W / 2, 700); ctx.scale(1, 1.25);
  const g = ctx.createRadialGradient(0, 0, 40, 0, 0, 780);
  g.addColorStop(0, st[0]); g.addColorStop(0.38, st[1]); g.addColorStop(0.72, st[2]); g.addColorStop(1, st[3]);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 790, 0, 6.28); ctx.fill();
  ctx.restore();
  // faint rings
  ctx.save(); ctx.globalAlpha = 0.18; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(540, 770, 380 + i * 120 + Math.sin(t * 0.5 + i) * 8, 0, 6.28); ctx.stroke(); }
  ctx.restore();
}
function sticker(ctx, t, x, y, popAt, rot, size, drawFn) {
  const p = prog(t, popAt, 0.38); if (p <= 0) return;
  const sc = backOut(p) * (0.94 + 0.06 * Math.sin(t * 1.5 + x));
  ctx.save(); ctx.translate(x, y + Math.sin(t * 1.3 + x * 0.05) * 5); ctx.rotate(rot + Math.sin(t * 0.9 + y) * 0.02); ctx.scale(sc, sc);
  ctx.shadowColor = "rgba(20,50,25,0.22)"; ctx.shadowBlur = 22; ctx.shadowOffsetY = 10;
  ctx.fillStyle = "#ffffff"; rr(ctx, -size / 2, -size / 2, size, size, size * 0.26); ctx.fill();
  ctx.shadowColor = "transparent"; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  drawFn(ctx, size);
  ctx.restore();
}
function heart(ctx, x, y, s, c) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, 10); ctx.bezierCurveTo(-22, -8, -12, -24, 0, -12); ctx.bezierCurveTo(12, -24, 22, -8, 0, 10); ctx.fill(); ctx.restore(); }
function toothIcon(ctx, cx, cy, s, fill = "#0b8f70") {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s / 100, s / 100); ctx.fillStyle = fill;
  ctx.beginPath(); ctx.moveTo(0, -28); ctx.bezierCurveTo(-16, -40, -38, -28, -34, -6); ctx.bezierCurveTo(-32, 10, -22, 18, -18, 34); ctx.bezierCurveTo(-15, 46, -4, 44, -2, 30);
  ctx.bezierCurveTo(-1, 22, 1, 22, 2, 30); ctx.bezierCurveTo(4, 44, 15, 46, 18, 34); ctx.bezierCurveTo(22, 18, 32, 10, 34, -6); ctx.bezierCurveTo(38, -28, 16, -40, 0, -28); ctx.closePath(); ctx.fill(); ctx.restore();
}
function stickerProps(ctx, t, S) {
  // S = scene start map
  sticker(ctx, t, 122, 470, S.body + 0.2, -0.1, 150, (c) => { toothIcon(c, 0, 4, 96, "#0e9c7c"); });
  sticker(ctx, t, 954, 478, S.body2 + 4.3, 0.09, 150, (c) => {
    fillRR(c, -44, -40, 88, 82, 14, "#f4faf5", "#0b8f70", 5); fillRR(c, -44, -40, 88, 26, 12, "#0e9c7c");
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) circle(c, -25 + i * 17, -4 + j * 19, 4, i === 1 && j === 0 ? "#0b8f70" : "#9fd9c5");
    circle(c, -15, -14, 4.5, HI);
  });
  sticker(ctx, t, 118, 900, S.body2 + 9.9, 0.08, 156, (c) => {
    fillRR(c, -54, -34, 108, 68, 14, "#0d1b14"); fillRR(c, -54, -20, 108, 12, 2, "#1fa64a");
    text(c, "AED 100", 0, 16, { font: "700 23px Inter8", color: "#fff", align: "center" }); text(c, "DEPOSIT", -34, -24, { font: "700 12px Inter8", color: HI });
  });
  sticker(ctx, t, 958, 908, S.body3 + 1.9, -0.08, 150, (c) => {
    ctx.save(); ctx.fillStyle = "#ffb84d"; ctx.beginPath(); ctx.moveTo(-30, 10); ctx.quadraticCurveTo(-30, -30, 0, -30); ctx.quadraticCurveTo(30, -30, 30, 10); ctx.closePath(); ctx.fill();
    c.fillStyle = "#ffb84d"; c.beginPath(); c.arc(0, 26, 8, 0, 6.28); c.fill(); c.fillStyle = "#fff"; c.fillRect(-10, -22, 5, 18); c.fillRect(6, -22, 5, 18); c.restore();
  });
  sticker(ctx, t, 120, 1180, S.body3 + 5.6, -0.07, 128, (c) => { circle(c, 0, 0, 34, "#d9ff53"); c.strokeStyle = "#123"; c.lineWidth = 6; c.beginPath(); c.moveTo(-16, 0); c.lineTo(-4, 12); c.lineTo(18, -12); c.stroke(); });
  // tiny sparkles
  for (const [x, y, s, ph] of [[980, 1150, 12, 1], [90, 690, 9, 2], [1010, 720, 8, 0]]) { const a = 0.5 + 0.5 * Math.sin(t * 2.4 + ph); ctx.save(); ctx.globalAlpha = 0.8 * a; star(ctx, x, y, s + a * 4, "#1fa64a", null, 0, 4, 0.35); ctx.restore(); }
}

function buildEvents(S) {
  return [
    // hook — unanswered
    { t: S.hook + 0.8, type: "user", text: "Hi! Do you have an appointment tomorrow? 🦷" },
    { t: S.hook + 3.2, type: "system", text: "Delivered · no reply yet", icon: "clock" },
    { t: S.hook + 5.0, type: "system", text: "Clinic closed until 9 AM", icon: "moon" },
    { t: S.hook + 6.6, type: "system", text: "She books somewhere else 😕", icon: "x", bad: true },
    // body — AI receptionist
    { t: S.body + 0.4, type: "user", text: "Hi 👋" },
    { t: S.body + 1.6, type: "ai", text: "Welcome to Bright Smile Dental 🦷 How can I help?" },
    { t: S.body + 3.2, type: "buttons", options: ["Book appointment", "Prices", "Emergency"], tapAt: S.body + 4.8, sel: 0 },
    { t: S.body + 6.0, type: "list", title: "Choose a service", items: [["Checkup", "30 min · AED 150"], ["Cleaning", "45 min · AED 250"], ["Whitening", "60 min · AED 600"], ["Implants", "Consultation"]], tapAt: S.body + 11.2, sel: 1 },
    { t: S.body + 12.3, type: "system", text: "Cleaning selected ✓", icon: "check" },
    // body2 — availability + deposit
    { t: S.body2 + 0.4, type: "ai", text: "Are you a new or existing patient?" },
    { t: S.body2 + 1.8, type: "buttons", options: ["New patient", "Existing patient"], tapAt: S.body2 + 2.8, sel: 1 },
    { t: S.body2 + 3.6, type: "ai", text: "Dr. Sara has these slots open this week:" },
    { t: S.body2 + 4.9, type: "chips", options: ["Mon 4:30", "Tue 10:00", "Tue 2:15", "Wed 9:00"], tapAt: S.body2 + 7.2, sel: 1 },
    { t: S.body2 + 8.7, type: "ai", text: "Perfect — Tue 10:00 AM with Dr. Sara. Secure it with a deposit:" },
    { t: S.body2 + 10.2, type: "payment", title: "Deposit · Cleaning", amount: "AED 100", paidAt: S.body2 + 11.7 },
    // body3 — paid, confirmed, reminded, rescheduled
    { t: S.body3 + 0.2, type: "system", text: "Deposit paid · AED 100 ✓", icon: "check", good: true },
    { t: S.body3 + 1.3, type: "calendar", title: "Appointment confirmed", line1: "Tue · 10:00 AM", line2: "Dr. Sara · Cleaning" },
    { t: S.body3 + 2.8, type: "system", text: "Reminder scheduled · 1 day before", icon: "bell" },
    { t: S.body3 + 4.7, type: "user", text: "Can we move it to 4 PM?" },
    { t: S.body3 + 6.0, type: "ai", text: "Done! Moved to Tue · 4:00 PM ✓" },
    { t: S.body3 + 7.1, type: "calendar", title: "Appointment updated", line1: "Tue · 4:00 PM", line2: "Dr. Sara · Cleaning", updated: true },
    { t: S.body3 + 8.9, type: "system", text: "Reminder updated · Tue 4:00 PM", icon: "bell" },
  ];
}
const FONT_MSG = "600 25px Inter6";
function wrap(ctx, textStr, maxW) { ctx.font = FONT_MSG; return wrapLines(ctx, textStr, maxW); }
function blockHeight(ctx, e) {
  if (e.type === "user" || e.type === "ai") { const lines = wrap(ctx, e.text, e.type === "user" ? 322 : 300); return lines.length * 32 + 26; }
  if (e.type === "system") return 46;
  if (e.type === "buttons") return e.options.length * 56 + (e.options.length - 1) * 8 + 8;
  if (e.type === "list") return 44 + e.items.length * 62 + 8;
  if (e.type === "chips") return 108;
  if (e.type === "payment") return 152;
  if (e.type === "calendar") return 148;
  return 40;
}
function drawBlockAt(ctx, e, t, x0, y, w) {
  // x0,y in screen-local coords; returns height via blockHeight
  ctx.save();
  ctx.font = FONT_MSG; ctx.textBaseline = "alphabetic";
  if (e.type === "user") {
    const lines = wrap(ctx, e.text, 322); ctx.font = FONT_MSG;
    const tw = Math.max(...lines.map(l => ctx.measureText(l).width)); const bw = tw + 30, bh = lines.length * 32 + 26;
    const bx = x0 + w - 16 - bw;
    fillRR(ctx, bx, y, bw, bh, 20, "#d7f7cf", "#b7e6ab", 2);
    ctx.fillStyle = "#10241b"; ctx.font = FONT_MSG; ctx.textAlign = "left";
    lines.forEach((ln, i) => ctx.fillText(ln, bx + 15, y + 31 + i * 32));
    text(ctx, "9:41 PM ✓✓", bx + bw - 6, y + bh + 18, { font: "500 17px Inter5", color: "#6c8a7d", align: "right" });
  } else if (e.type === "ai") {
    const lines = wrap(ctx, e.text, 300); ctx.font = FONT_MSG;
    const tw = Math.max(...lines.map(l => ctx.measureText(l).width)); const bw = tw + 30, bh = lines.length * 32 + 26;
    const bx = x0 + 54;
    // avatar
    circle(ctx, x0 + 26, y + 24, 19, "#0b8f70"); text(ctx, "A", x0 + 26, y + 31, { font: "700 22px Inter8", color: "#fff", align: "center" });
    fillRR(ctx, bx, y, bw, bh, 20, "#ffffff", "#d8e6de", 2);
    ctx.fillStyle = "#10241b"; ctx.font = FONT_MSG; ctx.textAlign = "left";
    lines.forEach((ln, i) => ctx.fillText(ln, bx + 15, y + 31 + i * 32));
  } else if (e.type === "system") {
    // pill card
    const txt = e.text; ctx.font = "600 21px Inter6"; const tw = ctx.measureText(txt).width;
    const bw = Math.min(w - 30, tw + 76), bx = x0 + (w - bw) / 2;
    const bgc = e.good ? "#0e9c7c" : e.bad ? "#fff1e6" : "#ffffff";
    const tc = e.good ? "#ffffff" : e.bad ? "#b45309" : "#23483a";
    fillRR(ctx, bx, y + 4, bw, 38, 19, bgc, e.good ? "#0b7f66" : "#d6e5dd", 2);
    const ix = bx + 28;
    if (e.icon === "check") { ctx.strokeStyle = e.good ? "#fff" : "#0e9c7c"; ctx.lineWidth = 4.5; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(ix - 8, y + 24); ctx.lineTo(ix - 2, y + 30); ctx.lineTo(ix + 9, y + 17); ctx.stroke(); }
    else if (e.icon === "x") { ctx.strokeStyle = "#d97706"; ctx.lineWidth = 4.5; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(ix - 7, y + 15); ctx.lineTo(ix + 7, y + 31); ctx.moveTo(ix + 7, y + 15); ctx.lineTo(ix - 7, y + 31); ctx.stroke(); }
    else if (e.icon === "bell") { ctx.fillStyle = "#e89b1c"; ctx.beginPath(); ctx.arc(ix, y + 23, 9, Math.PI, 0); ctx.lineTo(ix + 12, y + 30); ctx.lineTo(ix - 12, y + 30); ctx.closePath(); ctx.fill(); circle(ctx, ix, y + 33, 3.5, "#e89b1c"); }
    else { ctx.fillStyle = e.good ? "#fff" : "#7c9a8d"; ctx.beginPath(); ctx.arc(ix, y + 23, 9, 0, 6.28); ctx.fill(); ctx.fillStyle = "#fff"; ctx.fillRect(ix - 1.5, y + 16, 3, 8); ctx.fillRect(ix - 1.5, y + 26, 3, 3); }
    text(ctx, txt, bx + 48, y + 31, { font: "600 21px Inter6", color: tc });
  } else if (e.type === "buttons") {
    e.options.forEach((opt, i) => {
      const by = y + 4 + i * 64, bw = 300, bx = x0 + 54;
      const tapped = e.tapAt != null && t >= e.tapAt && e.sel === i;
      const press = e.tapAt != null && t >= e.tapAt && t < e.tapAt + 0.25 && e.sel === i;
      const sc = press ? 0.97 : 1;
      ctx.save(); ctx.translate(bx + bw / 2, by + 26); ctx.scale(sc, sc); ctx.translate(-(bx + bw / 2), -(by + 26));
      fillRR(ctx, bx, by, bw, 52, 26, tapped ? "#0e9c7c" : "#ffffff", tapped ? "#0b7f66" : "#9fd0bf", 2.5);
      text(ctx, opt, bx + bw / 2, by + 34, { font: "700 23px Inter7", color: tapped ? "#ffffff" : "#0b7f66", align: "center" });
      ctx.restore();
    });
  } else if (e.type === "list") {
    const bx = x0 + 54, bw = w - 54 - 20; const rows = e.items.length; const bh = 44 + rows * 62 + 8;
    fillRR(ctx, bx, y, bw, bh, 18, "#ffffff", "#d8e6de", 2.5);
    // header
    fillRR(ctx, bx, y, bw, 44, 18, "#0e9c7c"); ctx.fillStyle = "#0e9c7c"; ctx.fillRect(bx, y + 22, bw, 22);
    text(ctx, e.title, bx + 18, y + 30, { font: "700 22px Inter7", color: "#ffffff" });
    e.items.forEach(([name, sub], i) => {
      const ry = y + 44 + i * 62;
      const sel = e.tapAt != null && t >= e.tapAt && e.sel === i;
      const press = sel && t < e.tapAt + 0.25;
      if (sel) fillRR(ctx, bx + 8, ry + 5, bw - 16, 52, 12, "#e7f7f0");
      circle(ctx, bx + 36, ry + 31, 16, i === 0 ? "#dff4ec" : "#e8f6ee"); text(ctx, String(i + 1), bx + 36, ry + 38, { font: "700 19px Inter8", color: "#0e7c63", align: "center" });
      text(ctx, name, bx + 64, ry + 28, { font: "700 23px Inter7", color: "#10241b" });
      text(ctx, sub, bx + 64, ry + 51, { font: "500 17px Inter5", color: "#6c8a7d" });
      if (sel) { circle(ctx, bx + bw - 34, ry + 31, 13, "#0e9c7c"); ctx.strokeStyle = "#fff"; ctx.lineWidth = 4; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(bx + bw - 40, ry + 31); ctx.lineTo(bx + bw - 35, ry + 36); ctx.lineTo(bx + bw - 27, ry + 26); ctx.stroke(); }
      else { ctx.strokeStyle = "#8fb5a7"; ctx.lineWidth = 3.5; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(bx + bw - 32, ry + 24); ctx.lineTo(bx + bw - 25, ry + 31); ctx.lineTo(bx + bw - 32, ry + 38); ctx.stroke(); }
    });
  } else if (e.type === "chips") {
    const bx = x0 + 54;
    e.options.forEach((opt, i) => {
      const col = i % 2, row = Math.floor(i / 2); const cw = 160, ch = 44, cx = bx + col * 168, cy = y + 6 + row * 54;
      const sel = e.tapAt != null && t >= e.tapAt && e.sel === i;
      const press = sel && t < e.tapAt + 0.25;
      ctx.save(); if (press) ctx.globalAlpha *= 0.75;
      fillRR(ctx, cx, cy, cw, ch, 22, sel ? "#0e9c7c" : "#ffffff", sel ? "#0b7f66" : "#9fd0bf", 2.5);
      if (sel) { circle(ctx, cx + 22, cy + 22, 9, "#ffffff"); ctx.strokeStyle = "#0e9c7c"; ctx.lineWidth = 3.5; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(cx + 18, cy + 22); ctx.lineTo(cx + 21, cy + 26); ctx.lineTo(cx + 27, cy + 18); ctx.stroke(); }
      text(ctx, opt, cx + (sel ? 40 : 20), cy + 29, { font: "700 20px Inter7", color: sel ? "#ffffff" : "#0b7f66" });
      ctx.restore();
    });
  } else if (e.type === "payment") {
    const bx = x0 + 54, bw = w - 54 - 20;
    fillRR(ctx, bx, y, bw, 146, 18, "#ffffff", "#d8e6de", 2.5);
    text(ctx, e.title, bx + 18, y + 34, { font: "700 22px Inter7", color: "#10241b" });
    text(ctx, e.amount, bx + 18, y + 86, { font: "700 44px Inter9", color: "#0b1f17" });
    const paid = t >= e.paidAt;
    fillRR(ctx, bx + bw - 142, y + 52, 124, 52, 26, paid ? "#dff5ec" : "#0e9c7c", paid ? "#8ecfb8" : null, 2);
    text(ctx, paid ? "Paid ✓" : "Pay now", bx + bw - 80, y + 86, { font: "700 23px Inter7", color: paid ? "#0b7f66" : "#ffffff", align: "center" });
    // fill bar shows paying status
    fillRR(ctx, bx + 18, y + 112, bw - 36, 8, 4, "#e4efe9");
    const pp = clamp((t - (e.paidAt - 0.8)) / 0.8);
    fillRR(ctx, bx + 18, y + 112, (bw - 36) * pp, 8, 4, "#1fa64a");
    text(ctx, "Secure checkout · Apple Pay · Card", bx + 18, y + 138, { font: "500 15px Inter5", color: "#7a998c" });
  } else if (e.type === "calendar") {
    const bx = x0 + 54, bw = w - 54 - 20;
    fillRR(ctx, bx, y, bw, 142, 18, "#ffffff", "#cfe6da", 2.5);
    fillRR(ctx, bx, y, 10, 142, 5, "#0e9c7c");
    text(ctx, e.title, bx + 28, y + 34, { font: "700 21px Inter7", color: "#0b7f66" });
    text(ctx, e.line1, bx + 28, y + 78, { font: "700 36px Inter9", color: "#10241b" });
    text(ctx, e.line2, bx + 28, y + 112, { font: "500 21px Inter5", color: "#5e7d70" });
    circle(ctx, bx + bw - 50, y + 70, 28, "#e7f7f0");
    // calendar icon
    fillRR(ctx, bx + bw - 68, y + 54, 36, 34, 7, "#0e9c7c"); fillRR(ctx, bx + bw - 68, y + 60, 36, 6, 2, "#ffffff"); text(ctx, "T", bx + bw - 50, y + 82, { font: "700 20px Inter8", color: "#fff", align: "center" });
    if (e.updated) { fillRR(ctx, bx + bw - 112, y + 14, 92, 32, 16, "#d9ff53"); text(ctx, "UPDATED", bx + bw - 66, y + 36, { font: "700 15px Inter8", color: "#183018", align: "center" }); }
  }
  ctx.restore();
}

export default {
  width: W, height: H, channel: "whatsapp",
  draw(ctx, t, T) {
    if (!CH.length) CH.push(...captionChunks(T, { perLine: 4, maxChars: 22 }));
    backdrop(ctx, t);
    const S = Object.fromEntries(T.scenes.map(s => [s.id, s.start]));
    const E = T.scenes[T.scenes.length - 1].start + 0.3;
    // top headline per scene
    const headlines = [[0, "9:41 PM · New message"], [S.body, "Meet your AI front desk"], [S.body2, "Live calendar. Real slots."], [S.body3, "Paid · booked · reminded"], [S.finish, "Comment READY for your clinic"]];
    let hi = 0; for (let i = 0; i < headlines.length; i++) if (t >= headlines[i][0]) hi = i;
    const hp = easeOut(prog(t, headlines[hi][0], 0.45));
    ctx.save(); ctx.globalAlpha = clamp(hp * 1.5); ctx.translate(0, (1 - hp) * 14);
    fillRR(ctx, 540 - 330, 96, 660, 70, 35, "rgba(255,255,255,0.72)", "rgba(31,166,74,0.35)", 2.5);
    // small lime dot/brand kicker
    circle(ctx, 250, 131, 9, "#1fa64a");
    text(ctx, headlines[hi][1], 540 + 12, 143, { font: "700 42px Inter8", color: INK, align: "center", maxW: 560 });
    ctx.restore();
    // eyebrow brand
    text(ctx, "AVA · AI FRONT DESK", 54, 70, { font: "700 22px Inter8", color: hexA(INK, 0.6) });
    text(ctx, "WHATSAPP · 24/7", W - 54, 70, { font: "700 22px Inter7", color: hexA(INK, 0.6), align: "right" });

    // phone
    const tilt = Math.sin(t * 0.8) * 0.012;
    const bounce = Math.sin(t * 1.5) * 5;
    ctx.save(); ctx.translate(540, 790 + bounce); ctx.rotate(tilt);
    // phone shadow
    ctx.save(); ctx.shadowColor = "rgba(18,50,28,0.35)"; ctx.shadowBlur = 60; ctx.shadowOffsetY = 34;
    fillRR(ctx, -286, -566, 572, 1132, 76, "#0f231b"); ctx.restore();
    fillRR(ctx, -286, -566, 572, 1132, 76, lin(ctx, -286, -566, 286, 566, [[0, "#1b3a2d"], [1, "#0a1712"]]));
    // side buttons
    fillRR(ctx, 284, -300, 14, 96, 6, "#1f8f70"); fillRR(ctx, -298, -230, 14, 130, 6, "#1f8f70");
    // screen
    ctx.save(); rr(ctx, -258, -538, 516, 1076, 52); ctx.clip();
    ctx.fillStyle = "#f4f7f4"; ctx.fillRect(-258, -538, 516, 1076);
    // header
    const hg = ctx.createLinearGradient(-258, -538, 258, -400); hg.addColorStop(0, CHAT.header_from); hg.addColorStop(1, CHAT.header_to);
    ctx.fillStyle = hg; ctx.fillRect(-258, -538, 516, 138);
    // avatar
    circle(ctx, -204, -476, 30, "#ffffff"); toothIcon(ctx, -204, -472, 44, "#0b8f70");
    text(ctx, "Ava", -160, -470, { font: "700 28px Inter8", color: "#ffffff" });
    circle(ctx, -154, -446, 5, "#8cffd8"); text(ctx, "Bright Smile Dental · online", -142, -438, { font: "500 18px Inter5", color: "rgba(255,255,255,0.9)" });
    fillRR(ctx, 150, -502, 78, 36, 18, "rgba(255,255,255,0.18)", "rgba(255,255,255,0.4)", 2); text(ctx, "24/7", 189, -476, { font: "700 19px Inter8", color: "#fff", align: "center" });
    // status bar
    text(ctx, "9:41", -242, -510, { font: "700 19px Inter7", color: "rgba(255,255,255,0.95)" });
    // chat background dots
    ctx.fillStyle = "rgba(15,110,86,0.05)"; for (let yy = -390; yy < 470; yy += 34) for (let xx = -240 + ((yy / 34) % 2) * 17; xx < 250; xx += 34) { ctx.beginPath(); ctx.arc(xx, yy, 1.8, 0, 6.3); ctx.fill(); }
    // chat blocks
    const events = buildEvents(S).filter(e => e.t <= t);
    const blocks = []; let total = 0; const GAP = 12;
    for (const e of events) { const h = blockHeight(ctx, e); blocks.push({ e, h, y: total }); total += h + GAP; }
    const VIEW_TOP = -400, VIEW_BOT = 452, VIEW_H = VIEW_BOT - VIEW_TOP;
    const target = Math.max(0, total - VIEW_H + 14);
    let scroll = target;
    const last = events[events.length - 1];
    if (last && t - last.t < 0.38) {
      const prevTotal = total - (blocks[blocks.length - 1].h + GAP);
      scroll = lerp(Math.max(0, prevTotal - VIEW_H + 14), target, smooth((t - last.t) / 0.38));
    }
    // clip chat viewport (already clipped to screen; clip to view)
    ctx.save(); ctx.beginPath(); ctx.rect(-258, VIEW_TOP, 516, VIEW_H); ctx.clip();
    pushAuditClip(ctx, -258, VIEW_TOP, 516, VIEW_H);
    for (const b of blocks) {
      const e = b.e; const since = t - e.t; const a = clamp(since / 0.16); const slide = (1 - easeOut(clamp(since / 0.28))) * 24;
      let y = VIEW_TOP + b.y - scroll + slide + 8;
      // subtle fade when big jumps happen? simple alpha
      // For the first hook event, pin it at top if few blocks (since scroll makes it float to bottom). Add bottom anchoring looks odd with few msgs; start at top when total < viewH.
      if (total < VIEW_H) y = VIEW_TOP + 16 + b.y;
      ctx.save(); ctx.globalAlpha *= a; drawBlockAt(ctx, e, t, -258, y, 516); ctx.restore();
    }
    popAuditClip();
    // end fade at top of viewport
    const hfade = ctx.createLinearGradient(0, -400, 0, -360); hfade.addColorStop(0, "#f4f7f4"); hfade.addColorStop(1, "rgba(244,247,244,0)");
    ctx.fillStyle = hfade; ctx.fillRect(-258, VIEW_TOP, 516, 40);
    ctx.restore();
    // input bar
    ctx.fillStyle = "#ffffff"; ctx.fillRect(-258, 452, 516, 86);
    fillRR(ctx, -238, 464, 420, 50, 25, "#f0f5f2", "#d6e4dc", 2); text(ctx, "Message Ava…", -216, 498, { font: "500 21px Inter5", color: "#8aa69a" });
    circle(ctx, 214, 489, 24, "#0e9c7c"); ctx.strokeStyle = "#fff"; ctx.lineWidth = 4.5; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(205, 489); ctx.lineTo(224, 489); ctx.moveTo(217, 480); ctx.lineTo(224, 489); ctx.lineTo(217, 498); ctx.stroke();
    // closing scene overlay: dark tint + CTA? keep phone visible
    ctx.restore();
    ctx.restore(); // phone

    // stickers around phone
    stickerProps(ctx, t, S);

    // hook extra overlay badge "no reply"
    if (t < S.body) {
      const p = backOut(prog(t, S.hook + 4.5, 0.4));
      if (p > 0) {
        ctx.save(); ctx.translate(540, 1500); ctx.scale(p, p); ctx.rotate(-0.03);
        fillRR(ctx, -270, -40, 540, 80, 40, "#0d1b14"); circle(ctx, -222, 0, 14, "#ff6b5e");
        text(ctx, "9:41 PM — still no reply…", -196, 11, { font: "700 30px Inter7", color: "#ffffff" });
        ctx.restore();
      }
    }
    // finish CTA
    if (t >= S.finish - 0.2) {
      const p = backOut(prog(t, S.finish + 0.1, 0.45));
      ctx.save(); ctx.translate(540, 1490); ctx.scale(p, p);
      text(ctx, "Want this for your clinic?", 0, -92, { font: "700 38px Inter8", color: INK, align: "center" });
      fillRR(ctx, -292, -58, 584, 112, 56, "#0d1b14");
      fillRR(ctx, -270, -42, 196, 80, 40, "rgba(255,255,255,0.12)");
      text(ctx, "Comment", -172, 10, { font: "700 34px Inter7", color: "#ffffff", align: "center" });
      fillRR(ctx, -62, -42, 196, 80, 40, HI);
      text(ctx, KIT.defaults.cta_keyword, 36, 12, { font: "900 46px Inter9", color: "#0b1f17", align: "center" });
      // chevron
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 6; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(176, -8); ctx.lineTo(202, 0); ctx.lineTo(176, 8); ctx.stroke();
      text(ctx, "and we'll set it up for your clinic", 0, 106, { font: "700 32px Inter7", color: INK, align: "center" });
      ctx.restore();
    }
    // karaoke captions (brand-kit caption colors)
    drawCaptions(ctx, t, CH, { x: 540, y: 1715, font: "700 46px Inter8", color: P.caption.text, bg: P.caption.bg, hiBg: P.caption.highlight_bg, hiText: P.caption.highlight_text, padX: 24, padY: 15, radius: 30, maxW: 990, shadow: "rgba(15,50,25,0.25)" });
    // bottom small brand
    text(ctx, "AI FRONT DESK · DEMO", W / 2, 1880, { font: "700 22px Inter7", color: hexA(INK, 0.55), align: "center" });
  }
};

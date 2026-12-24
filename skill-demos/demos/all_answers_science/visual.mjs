// All Answers Science — The Three-Door Problem (blueprint vector proof)
import { clamp, lerp, smooth, easeOut, easeInOut, backOut, prog, rr, fillRR, text, boxText, wrapLines, captionChunks, drawCaptions, sceneTimes, wordTime, hexA, star, arrow, lin, rad, circle, line, poly } from "../../lib/kit.mjs";

const W = 1080, H = 1920;
const PAPER = "#F4F8FF", INK = "#13285B", BLUE = "#2563EB", SKY = "#DBEAFE", ORANGE = "#F97316", GREEN = "#16A34A", RED = "#DC2626", MUT = "#5B6B8C";
const CH = [];

function door(ctx, x, y, w, h, n, open = 0, selected = false, hot = false) {
  ctx.save();
  const k = smooth(open);
  const dw = w * (1 - 0.72 * k); // door swings inward/left as it opens
  // frame
  fillRR(ctx, x - 14, y - 14, w + 28, h + 28, 16, "#fff", INK, 6);
  // interior
  ctx.save(); rr(ctx, x, y, w, h, 8); ctx.clip();
  ctx.fillStyle = selected ? hexA(BLUE, 0.10) : "#EEF4FF"; ctx.fillRect(x, y, w, h);
  // bricks / blueprint hatch
  ctx.strokeStyle = hexA(BLUE, 0.12); ctx.lineWidth = 2;
  for (let i = 0; i < h; i += 34) { line(ctx, x, y + i, x + w, y + i); }
  ctx.restore();
  // door panel
  const px = x + (w - dw), py = y + (h - h) / 2;
  fillRR(ctx, px, y, dw, h, 10, selected ? "#3B82F6" : "#60A5FA", INK, 6);
  if (dw > 48) {
    fillRR(ctx, px + dw * 0.14, y + h * 0.1, dw * 0.72, h * 0.34, 8, null, hexA("#fff", 0.55), 4);
    fillRR(ctx, px + dw * 0.14, y + h * 0.54, dw * 0.72, h * 0.34, 8, null, hexA("#fff", 0.55), 4);
    circle(ctx, px + dw * 0.82, y + h * 0.52, 7, "#FDE68A", INK, 3);
    text(ctx, String(n), px + dw / 2, y + h * 0.56, { font: "700 82px Archivo", color: "#fff", align: "center", stroke: INK, lw: 10 });
  }
  ctx.restore();
}
function car(ctx, cx, cy, s = 1) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
  poly(ctx, [[-150, 20], [-132, -34], [-64, -42], [-22, -92], [66, -92], [112, -40], [160, -28], [166, 24]], "#EF4444", INK, 7);
  poly(ctx, [[-10, -80], [52, -80], [88, -42], [-30, -42]], "#BFDBFE", INK, 5);
  circle(ctx, -86, 28, 30, "#1F2937", INK, 6); circle(ctx, -86, 28, 12, "#9CA3AF");
  circle(ctx, 88, 28, 30, "#1F2937", INK, 6); circle(ctx, 88, 28, 12, "#9CA3AF");
  circle(ctx, -126, -18, 9, "#FDE68A", INK, 3);
  ctx.restore();
}
function goat(ctx, cx, cy, s = 1) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
  // body
  ctx.beginPath(); ctx.ellipse(0, 10, 86, 54, 0, 0, 6.28); ctx.fillStyle = "#F8FAFC"; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.stroke();
  // legs
  for (const lx of [-52, -26, 28, 54]) { fillRR(ctx, lx - 9, 44, 18, 54, 8, "#F1F5F9", INK, 5); }
  // head
  ctx.beginPath(); ctx.ellipse(72, -42, 42, 32, -0.2, 0, 6.28); ctx.fillStyle = "#F8FAFC"; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.stroke();
  // horns
  ctx.beginPath(); ctx.arc(56, -78, 24, Math.PI * 1.05, Math.PI * 1.85); ctx.strokeStyle = "#92400E"; ctx.lineWidth = 9; ctx.lineCap = "round"; ctx.stroke();
  ctx.beginPath(); ctx.arc(94, -74, 18, Math.PI * 1.15, Math.PI * 1.8); ctx.stroke();
  // ear & eye
  ctx.beginPath(); ctx.ellipse(38, -50, 18, 9, -0.6, 0, 6.28); ctx.fillStyle = "#E2E8F0"; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
  circle(ctx, 88, -48, 6, INK);
  circle(ctx, 112, -36, 5, "#FDA4AF");
  ctx.restore();
}
function burst(ctx, cx, cy, r, textStr, fill = ORANGE, rot = -0.08) {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
  ctx.beginPath(); for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283; const rr2 = i % 2 ? r * 0.88 : r; ctx.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2 * 0.55); } ctx.closePath();
  ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.stroke();
  text(ctx, textStr, 0, 14, { font: "700 46px Archivo", color: "#fff", align: "center", maxW: r * 1.5 });
  ctx.restore();
}

export default {
  width: W, height: H,
  draw(ctx, t, T) {
    if (!CH.length) { const c = captionChunks(T, { perLine: 5, maxChars: 30 }); CH.push(...c); }
    // background blueprint
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.strokeStyle = hexA(BLUE, 0.07); ctx.lineWidth = 2;
    for (let x = 0; x < W; x += 54) line(ctx, x, 0, x, H);
    for (let y = 0; y < H; y += 54) line(ctx, 0, y, W, y);
    ctx.restore();
    // header
    fillRR(ctx, 54, 62, 430, 62, 31, "#fff", INK, 4);
    circle(ctx, 92, 93, 14, ORANGE, INK, 3);
    boxText(ctx, "ALL ANSWERS · LOGIC", 116, 66, 348, 54, { font: "700 27px Inter8", color: INK, align: "left", padX: 8, padY: 5, lineGap: 0.04, maxLines: 1 });
    text(ctx, "EP 07", 1002, 100, { font: "700 26px JBMono", color: MUT, align: "right" });

    const [h0, h1] = sceneTimes(T, "hook"), [t0, t1] = sceneTimes(T, "trap"), [p0, p1] = sceneTimes(T, "proof"), [f0, f1] = sceneTimes(T, "finish");
    const wt = (w, n = 0) => wordTime(T, w, n);

    if (t < h1 + 0.25) {
      const e = easeOut(prog(t, h0, 0.7));
      ctx.save(); ctx.globalAlpha = e; ctx.translate(0, (1 - e) * 30);
      text(ctx, "THE THREE-DOOR PROBLEM", W / 2, 232, { font: "700 66px Archivo", color: INK, align: "center", maxW: 950 });
      text(ctx, "Should you switch?", W / 2, 296, { font: "700 36px Inter6", color: MUT, align: "center" });
      ctx.restore();
      // stage card
      fillRR(ctx, 60, 350, 960, 960, 34, "#fff", INK, 4);
      const openT = wt("opens"); // host opens door 3
      const d3open = smooth(prog(t, openT - 0.1, 0.55));
      const d1sel = t > wt("pick") - 0.2 || true;
      door(ctx, 120, 500, 210, 380, 1, 0, true);
      door(ctx, 435, 500, 210, 380, 2, 0, false);
      door(ctx, 750, 500, 210, 380, 3, d3open, false);
      // labels
      fillRR(ctx, 150, 902, 160, 46, 23, BLUE);
      boxText(ctx, "YOUR PICK", 150, 902, 160, 46, { font: "700 22px Inter8", color: "#fff", align: "center", padX: 16, padY: 6, lineGap: 0.04, maxLines: 1 });
      if (d3open > 0.55) {
        ctx.save(); ctx.globalAlpha = clamp((d3open - 0.55) * 3);
        goat(ctx, 760, 760, 0.86);
        text(ctx, "GOAT", 855, 900, { font: "700 26px Inter8", color: ORANGE, align: "center" });
        ctx.restore();
      }
      // host reply + switch button
      const qT = wt("switch");
      if (t > qT - 0.2) {
        const qp = backOut(prog(t, qT - 0.2, 0.4));
        ctx.save(); ctx.translate(540, 1130); ctx.scale(0.6 + 0.4 * qp, 0.6 + 0.4 * qp);
        fillRR(ctx, -230, -52, 460, 104, 26, "#FEF3C7", INK, 5);
        boxText(ctx, "SWITCH  →  or STAY?", -230, -52, 460, 104, { font: "700 40px Archivo", color: INK, align: "center", padX: 26, padY: 12, lineGap: 0.04, maxLines: 1 });
        ctx.restore();
      }
      // mini odds
      const oT = wt("one-third");
      if (t > oT) { ctx.save(); ctx.globalAlpha = clamp((t - oT) / 0.4); text(ctx, "stay = 1/3  ·  switch = 2/3", W / 2, 1250, { font: "700 32px JBMono", color: BLUE, align: "center" }); ctx.restore(); }
    } else if (t < t1 + 0.25) {
      ctx.save(); ctx.globalAlpha = easeOut(prog(t, t0, 0.4));
      text(ctx, "THE NAIVE TRAP", 70, 240, { font: "700 62px Archivo", color: INK });
      fillRR(ctx, 70, 270, 240, 10, 5, ORANGE);
      ctx.restore();
      // left card 50/50
      fillRR(ctx, 70, 360, 440, 480, 30, "#fff", INK, 4);
      boxText(ctx, "“IT'S 50 / 50”", 70, 378, 440, 86, { font: "700 40px Inter8", color: INK, align: "center", padX: 26, padY: 8, lineGap: 0.04, maxLines: 1 });
      boxText(ctx, "50%", 70, 500, 220, 140, { font: "700 78px Archivo", color: MUT, align: "center", padX: 16, padY: 8, lineGap: 0.04, maxLines: 1 });
      boxText(ctx, "50%", 290, 500, 220, 140, { font: "700 78px Archivo", color: MUT, align: "center", padX: 16, padY: 8, lineGap: 0.04, maxLines: 1 });
      const xT = wt("trap");
      const xp = easeOut(prog(t, xT, 0.4));
      if (xp > 0) { ctx.save(); ctx.strokeStyle = RED; ctx.lineWidth = 16 * xp; ctx.lineCap = "round"; line(ctx, 130, 530, 450, 700); line(ctx, 450, 530, 130, 700); ctx.restore(); }
      // right card
      fillRR(ctx, 570, 360, 440, 480, 30, "#fff", INK, 4);
      // host eye icon
      ctx.save(); ctx.translate(790, 470);
      ctx.beginPath(); ctx.ellipse(0, 0, 84, 50, 0, 0, 6.28); ctx.fillStyle = "#E0ECFF"; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.stroke();
      circle(ctx, 0, 0, 34, BLUE, INK, 5); circle(ctx, 0, 0, 14, INK); circle(ctx, 12, -12, 8, "#fff");
      ctx.restore();
      boxText(ctx, "THE HOST KNOWS", 570, 580, 440, 66, { font: "700 40px Archivo", color: INK, align: "center", padX: 28, padY: 8, lineGap: 0.04, maxLines: 1 });
      boxText(ctx, "He never opens the car door.", 590, 646, 400, 54, { font: "600 28px Inter6", color: MUT, align: "center", padX: 12, padY: 4, lineGap: 0.04, maxLines: 1 });
      boxText(ctx, "He never opens it by accident.", 590, 700, 400, 54, { font: "600 28px Inter6", color: MUT, align: "center", padX: 12, padY: 4, lineGap: 0.04, maxLines: 1 });
      // bottom odds strip
      fillRR(ctx, 70, 920, 940, 210, 28, "#EEF4FF", INK, 4);
      boxText(ctx, "NOT ALL DOORS ARE EQUAL", 70, 932, 940, 58, { font: "700 30px Inter8", color: MUT, align: "center", padX: 30, padY: 8, lineGap: 0.04, maxLines: 1 });
      [["1", "1/3", BLUE], ["2", "1/3", MUT], ["3", "1/3", MUT]].forEach(([n, p, c], i) => {
        const bx = 250 + i * 240;
        fillRR(ctx, bx - 82, 1010, 164, 100, 16, "#fff", c, 4);
        boxText(ctx, "DOOR " + n, bx - 82, 1014, 164, 42, { font: "700 24px Inter8", color: c, align: "center", padX: 12, padY: 4, lineGap: 0.04, maxLines: 1 });
        boxText(ctx, p, bx - 82, 1054, 164, 50, { font: "700 34px JBMono", color: c, align: "center", padX: 12, padY: 4, lineGap: 0.04, maxLines: 1 });
      });
    } else if (t < p1 + 0.25) {
      const pe = prog(t, p0, 0.5);
      text(ctx, "THE PROOF", 70, 236, { font: "700 62px Archivo", color: INK });
      fillRR(ctx, 70, 264, 160, 10, 5, BLUE);
      // probability bar
      const bx = 90, by = 360, bw = 900, bh = 190;
      fillRR(ctx, bx, by, bw, bh, 26, "#fff", INK, 4);
      const seg = bw / 3;
      ctx.save(); rr(ctx, bx, by, bw, bh, 26); ctx.clip();
      ctx.fillStyle = SKY; ctx.fillRect(bx, by, seg, bh);
      ctx.fillStyle = "#FFE7D1"; ctx.fillRect(bx + seg, by, bw - seg, bh);
      ctx.strokeStyle = INK; ctx.lineWidth = 4; line(ctx, bx + seg, by, bx + seg, by + bh);
      ctx.restore();
      boxText(ctx, "DOOR 1", bx, by + 8, seg, 58, { font: "700 30px Archivo", color: INK, align: "center", padX: 18, padY: 6, lineGap: 0.04, maxLines: 1 });
      boxText(ctx, "1/3", bx, by + 72, seg, 90, { font: "700 62px Archivo", color: BLUE, align: "center", padX: 18, padY: 8, lineGap: 0.04, maxLines: 1 });
      boxText(ctx, "DOORS 2 + 3", bx + seg, by + 8, bw - seg, 58, { font: "700 30px Archivo", color: INK, align: "center", padX: 24, padY: 6, lineGap: 0.04, maxLines: 1 });
      boxText(ctx, "2/3", bx + seg, by + 72, bw - seg, 90, { font: "700 62px Archivo", color: ORANGE, align: "center", padX: 24, padY: 8, lineGap: 0.04, maxLines: 1 });
      text(ctx, "Your first pick", bx + seg / 2, by + bh + 46, { font: "600 28px Inter6", color: MUT, align: "center", maxW: seg - 20 });
      text(ctx, "Everything else", bx + seg + (bw - seg) / 2, by + bh + 46, { font: "600 28px Inter6", color: MUT, align: "center", maxW: bw - seg - 20 });
      // collapse animation: group folds onto door 2
      const ct = wordTime(T, "collapses");
      const cp = smooth(prog(t, ct - 0.2, 0.9));
      // two mini door chips
      const dx = lerp(700, 590, cp), dx2 = lerp(770, 590, cp), dy = lerp(720, 720, cp);
      const chip = (x, y, label, col) => { fillRR(ctx, x - 62, y - 78, 124, 156, 16, "#fff", col, 5); text(ctx, label[0], x, y - 10, { font: "700 58px Archivo", color: col, align: "center" }); text(ctx, label[1], x, y + 46, { font: "700 30px JBMono", color: INK, align: "center" }); };
      chip(290, 720, ["1", "STAY"], BLUE);
      if (cp < 0.55) { ctx.save(); ctx.globalAlpha = 1 - cp * 1.6; chip(dx2, dy, ["3", "GOAT"], MUT); ctx.restore(); }
      chip(dx, dy, ["2", "CAR?"], ORANGE);
      // arrow from door1 chip to switch chip
      arrow(ctx, 360, 720, 510, 720, BLUE, 7, 20);
      text(ctx, "SWITCH", 435, 690, { font: "700 24px Inter8", color: BLUE, align: "center" });
      // counters
      const cnt = easeOut(clamp((t - ct) / 1.2));
      fillRR(ctx, 90, 900, 440, 190, 26, "#fff", INK, 4);
      boxText(ctx, "STAY", 90, 912, 440, 50, { font: "700 28px Inter8", color: MUT, align: "left", padX: 40, padY: 5, lineGap: 0.04, maxLines: 1 });
      boxText(ctx, "33.3%", 90, 960, 440, 110, { font: "700 72px Archivo", color: BLUE, align: "left", padX: 40, padY: 8, lineGap: 0.04, maxLines: 1 });
      fillRR(ctx, 550, 900, 440, 190, 26, INK, INK, 4);
      boxText(ctx, "SWITCH", 550, 912, 440, 50, { font: "700 28px Inter8", color: "#FDBA74", align: "left", padX: 40, padY: 5, lineGap: 0.04, maxLines: 1 });
      boxText(ctx, (33.3 + 33.4 * cnt).toFixed(1) + "%", 550, 960, 440, 110, { font: "700 72px Archivo", color: "#FDBA74", align: "left", padX: 40, padY: 8, lineGap: 0.04, maxLines: 1 });
      // 100-door mini explanation
      const gridP = clamp((t - ct - 1.3) / 0.8);
      if (gridP > 0) {
        ctx.save(); ctx.globalAlpha = gridP;
        fillRR(ctx, 90, 1130, 900, 190, 24, "#EEF4FF", INK, 4);
        for (let i = 0; i < 100; i++) { const c = i === 41 ? BLUE : (i % 3 === 0 ? ORANGE : "#CBD5E1"); ctx.fillStyle = c; ctx.globalAlpha = gridP * (0.35 + 0.65 * clamp((t - ct - 1.3) / 0.8)); rr(ctx, 118 + (i % 25) * 34, 1160 + Math.floor(i / 25) * 34, 26, 26, 5); ctx.fill(); }
        ctx.restore();
      }
    } else {
      const fe = easeOut(prog(t, f0, 0.6));
      ctx.save(); ctx.globalAlpha = fe;
      fillRR(ctx, 90, 330, 900, 620, 40, "#fff", INK, 4);
      boxText(ctx, "SWITCH WINS", 90, 350, 900, 110, { font: "700 76px Archivo", color: INK, align: "center", padX: 40, padY: 10, lineGap: 0.04, maxLines: 1 });
      // ring 66.7%
      const cx = 340, cy = 650, r = 130;
      const pct = easeOut(clamp((t - f0 - 0.3) / 1.6)) * 0.667;
      circle(ctx, cx, cy, r, null, "#E2E8F0", 30);
      ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2); ctx.strokeStyle = GREEN; ctx.lineWidth = 30; ctx.lineCap = "round"; ctx.stroke();
      boxText(ctx, Math.round(pct * 100) + "%", cx - 95, cy - 45, 190, 90, { font: "700 66px Archivo", color: INK, align: "center", padX: 6, padY: 6, lineGap: 0.04, maxLines: 1 });
      door(ctx, 575, 500, 150, 260, 2, 1, false);
      car(ctx, 760, 700, 0.85);
      boxText(ctx, "ALWAYS SWITCH", 90, 975, 900, 88, { font: "700 68px Archivo", color: ORANGE, align: "center", padX: 40, padY: 8, lineGap: 0.04, maxLines: 1 });
      boxText(ctx, "Probability doesn't care what feels fair.", 90, 1070, 900, 68, { font: "700 34px Inter6", color: INK, align: "center", padX: 30, padY: 8, lineGap: 0.04, maxLines: 1 });
      ctx.restore();
      // confetti
      for (let i = 0; i < 36; i++) {
        const a = i * 2.4 + f0, x = 540 + Math.sin(a) * (300 + (i % 5) * 60), y = 640 + Math.cos(a * 1.3) * (220 + (i % 4) * 55) + ((t - f0) * 20 * (i % 3));
        ctx.save(); ctx.translate(x, y); ctx.rotate(t * (i % 3 ? 2 : -2) + i); ctx.fillStyle = [BLUE, ORANGE, GREEN, "#FDE68A"][i % 4]; ctx.globalAlpha = 0.75 * clamp((t - f0 - 0.4) / 0.5); ctx.fillRect(-7, -4, 14, 8); ctx.restore();
      }
    }
    // footer brand
    text(ctx, "ALL ANSWERS", 54, 1842, { font: "700 24px Inter8", color: MUT });
    text(ctx, "probability · visual proof", 1026, 1842, { font: "600 22px Inter6", color: MUT, align: "right" });
    drawCaptions(ctx, t, CH, { x: 540, y: 1700, font: "700 46px Inter8", color: INK, bg: "#ffffff", bgStroke: INK, hiBg: BLUE, hiText: "#fff", padX: 26, padY: 18, radius: 20, maxW: 960, shadow: "rgba(19,40,91,0.18)" });
  }
};

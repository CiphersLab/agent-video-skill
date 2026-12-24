// MinutePhysics-style whiteboard explainer — The Two-Fuse 45-Minute Timer (16:9)
import { clamp, lerp, smooth, easeOut, easeInOut, backOut, prog, rr, fillRR, text, wrapLines, captionChunks, drawCaptions, sceneTimes, wordTime, wordsInScene, star, arrow, lin, rad, circle, line, poly, hexA, paperNoise } from "../../lib/kit.mjs";
const W = 1920, H = 1080;
const INK = "#1d1d1b", RED = "#e63946", BLUE = "#1d6fd6", YEL = "#ffe27a", PAPER = "#f3eee0";
const CH = [];
const P = (x, y) => [x, y];
function sketch(ctx, pts, p = 1, color = INK, lw = 7, wob = 1.6, closed = false) {
  // draw polyline progressively with slight hand wobble
  if (p <= 0) return; ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = "round"; ctx.lineJoin = "round";
  const segs = []; let totalLen = 0;
  const all = closed ? [...pts, pts[0]] : pts;
  for (let i = 0; i < all.length - 1; i++) { const d = Math.hypot(all[i + 1][0] - all[i][0], all[i + 1][1] - all[i][1]); segs.push(d); totalLen += d; }
  let target = totalLen * clamp(p), drawn = 0;
  for (let i = 0; i < all.length - 1 && drawn < target; i++) {
    const [x0, y0] = all[i], [x1, y1] = all[i + 1]; const len = segs[i]; const f = Math.min(1, (target - drawn) / Math.max(len, 1e-3));
    const steps = Math.max(2, Math.ceil(len / 26));
    for (let k = 0; k <= steps; k++) {
      const u = (k / steps) * f; const x = lerp(x0, x1, u), y = lerp(y0, y1, u);
      const w = Math.sin(i * 12.9 + k * 7.3 + x * 0.04) * wob;
      if (i === 0 && k === 0) { ctx.beginPath(); ctx.moveTo(x, y + w); } else ctx.lineTo(x, y + w);
    }
    drawn += len;
  }
  ctx.stroke(); ctx.restore();
}
function curvePts(x0, y0, x1, y1, n = 14, amp = 0) {
  const pts = []; for (let i = 0; i <= n; i++) { const u = i / n; pts.push([lerp(x0, x1, u), lerp(y0, y1, u) + Math.sin(u * Math.PI) * amp]); } return pts;
}
function arrowSketch(ctx, x0, y0, x1, y1, p, color = INK, lw = 6) {
  sketch(ctx, [[x0, y0], [x1, y1]], p, color, lw);
  if (p > 0.9) { const a = Math.atan2(y1 - y0, x1 - x0); sketch(ctx, [[x1 - Math.cos(a - 0.5) * 26, y1 - Math.sin(a - 0.5) * 26], [x1, y1], [x1 - Math.cos(a + 0.5) * 26, y1 - Math.sin(a + 0.5) * 26]], 1, color, lw); }
}
function flame(ctx, x, y, t, s = 1) {
  const f = Math.sin(t * 22 + x) * 0.15 + 1;
  ctx.save(); ctx.translate(x, y); ctx.scale(s * f, s * f);
  ctx.fillStyle = "#ff9f1c"; ctx.beginPath(); ctx.moveTo(0, 22); ctx.bezierCurveTo(-24, 8, -18, -22, 0, -44); ctx.bezierCurveTo(18, -22, 24, 8, 0, 22); ctx.fill();
  ctx.fillStyle = "#ffe066"; ctx.beginPath(); ctx.moveTo(0, 16); ctx.bezierCurveTo(-12, 4, -9, -12, 0, -26); ctx.bezierCurveTo(9, -12, 12, 4, 0, 16); ctx.fill();
  ctx.restore();
}
function fuse(ctx, x0, y0, x1, y1, burnL, burnR, t, label) {
  // burns fractions 0..1 from each end; remaining rope drawn; flames at burn points
  const xa = lerp(x0, x1, clamp(burnL)), xb = lerp(x1, x0, clamp(burnR));
  if (burnL < 1 && burnR < 1 && xb > xa) {
    // rope shadow
    sketch(ctx, curvePts(xa, y0, xb, y0, 18, 8), 1, "#b9a98a", 16, 1.0);
    sketch(ctx, curvePts(xa, y0, xb, y0, 18, 8), 1, "#7c5a3a", 9, 2.0);
    sketch(ctx, curvePts(xa, y0, xb, y0, 18, 8), 1, "#a8794f", 5, 2.6);
    // small hash marks
    for (let i = 1; i < 8; i++) { const u = i / 8; if (u > burnL + 0.03 && u < 1 - burnR - 0.03) { const x = lerp(x0, x1, u), yy = y0 + Math.sin(u * Math.PI) * 8; sketch(ctx, [[x - 7, yy - 9], [x + 7, yy + 9]], 1, "#5d4026", 4, 0.5); } }
  }
  if (burnL > 0 && burnL < 1) flame(ctx, xa - 6, y0, t, 0.8);
  if (burnR > 0 && burnR < 1) flame(ctx, xb + 6, y0, t, 0.8);
  if (burnL >= 1 || burnR >= 1 || xa >= xb) { /* fully burnt */ }
  if (label) text(ctx, label, x0, y0 - 86, { font: "600 42px HandB", color: INK });
}
function panel(ctx) { ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H); paperNoise(ctx, W, H, 0.045); }
export default {
  width: W, height: H,
  draw(ctx, t, T) {
    if (!CH.length) CH.push(...captionChunks(T, { perLine: 6, maxChars: 34 }));
    panel(ctx);
    const [h0, h1] = sceneTimes(T, "hook"), [b0, b1] = sceneTimes(T, "body"), [p0, p1] = sceneTimes(T, "proof"), [f0, f1] = sceneTimes(T, "finish");
    // persistent title top-left
    text(ctx, "THE TWO-FUSE TIMER", 96, 116, { font: "700 58px HandB", color: INK });
    sketch(ctx, [[102, 138], [660, 132], [640, 148]], prog(t, 0.2, 0.6), RED, 8, 2.5);

    if (t < h1 + 0.2) {
      const p = prog(t, h0 + 0.4, 1.2);
      fuse(ctx, 300, 430, 1620, 430, 0, 0, t, "FUSE A · exactly 1 hour");
      fuse(ctx, 300, 680, 1620, 680, 0, 0, t, "FUSE B · exactly 1 hour");
      const pq = backOut(prog(t, h0 + 3.6, 0.5));
      if (pq > 0) {
        ctx.save(); ctx.translate(960, 860); ctx.scale(pq, pq);
        text(ctx, "How do you measure", 0, -22, { font: "700 60px HandB", color: BLUE, align: "center" });
        text(ctx, "45 MINUTES?", 0, 72, { font: "700 76px HandB", color: RED, align: "center" });
        ctx.restore();
      }
      // doodles: clock + question
      sketch(ctx, curvePts(1690, 330, 1800, 330, 12), 0, INK, 6);
      text(ctx, "?", 1740, 380, { font: "700 130px HandB", color: RED, align: "center" });
      if (t > h0 + 5.5) {
        ctx.save(); ctx.globalAlpha = clamp((t - h0 - 5.5) / 0.5);
        sketch(ctx, [[210, 560], [260, 590], [210, 560]], 1, INK, 6);
        text(ctx, "they don't burn evenly!", 1550, 580, { font: "700 38px HandB", color: MUT(), align: "right" });
        ctx.restore();
      }
    } else if (t < b1 + 0.2) {
      const p = prog(t, b0, 0.8);
      text(ctx, "The trap:", 200, 300, { font: "700 52px HandB", color: BLUE });
      // cut fuse in half
      fuse(ctx, 240, 470, 900, 470, 0, 0, t);
      sketch(ctx, [[570, 420], [560, 520]], 1, RED, 8, 1);
      // scissors
      sketch(ctx, [[520, 360], [620, 470]], 1, INK, 7); sketch(ctx, [[620, 360], [520, 470]], 1, INK, 7);
      // red X over half
      if (t > b0 + 4) { sketch(ctx, [[360, 590], [560, 760]], prog(t, b0 + 4, 0.4), RED, 12, 2); sketch(ctx, [[560, 590], [360, 760]], prog(t, b0 + 4, 0.4), RED, 12, 2); }
      text(ctx, "half a fuse ≠ half an hour", 300, 840, { font: "700 54px HandB", color: RED, maxW: 760 });
      // right side: think both ends
      const p2 = easeOut(prog(t, b0 + 3.2, 0.9));
      sketch(ctx, [[1080, 360], [1080, 780]], p2, INK, 5, 1.5);
      text(ctx, "Think about", 1140, 430, { font: "700 54px HandB", color: BLUE, maxW: 600 });
      text(ctx, "BOTH ENDS", 1140, 530, { font: "700 82px HandB", color: RED });
      text(ctx, "at once.", 1140, 640, { font: "700 62px HandB", color: INK });
      // small doodle fuse burning both sides
      fuse(ctx, 1180, 760, 1660, 760, 0.35 + 0.1 * Math.sin(t * 2), 0.35 + 0.1 * Math.sin(t * 2), t);
      text(ctx, "(time ÷ 2)", 1700, 776, { font: "600 36px HandB", color: MUT(), align: "right" });
    } else if (t < p1 + 0.2) {
      const tMeetA = Math.max(p0 + 3.0, wordTime(T, "finishes", 0) || (p0 + 6));
      const tFifteen = Math.max(tMeetA + 3.5, wordTime(T, "fifteen", 0) || (p0 + 14));
      const aStart = p0 + 1.0;
      // Fuse A burns both ends from aStart → gone at tMeetA
      const pA = clamp((t - aStart) / (tMeetA - aStart));
      text(ctx, "STEP 1", 140, 268, { font: "700 34px HandB", color: BLUE });
      text(ctx, "Fuse A → light BOTH ends", 300, 268, { font: "700 44px HandB", color: INK });
      if (t < tMeetA + 0.45) {
        fuse(ctx, 280, 420, 960, 420, pA, pA, t);
        if (pA >= 1 || t > tMeetA - 0.25) { /* poof */ }
      } else {
        text(ctx, "GONE in 30 min ✓", 620, 420, { font: "700 54px HandB", color: RED, align: "center" });
      }
      // Fuse B burns one end from aStart → half gone at tMeetA, then both ends → gone at tFifteen
      const bL = t <= tMeetA ? 0.5 * clamp((t - aStart) / (tMeetA - aStart)) : 0.5 + 0.5 * clamp((t - tMeetA) / (tFifteen - tMeetA));
      const bR = t <= tMeetA ? 0 : 0.5 * clamp((t - tMeetA) / (tFifteen - tMeetA));
      text(ctx, "Fuse B → light ONE end", 300, 566, { font: "700 44px HandB", color: INK });
      if (t < tFifteen + 0.45) fuse(ctx, 280, 710, 960, 710, bL, bR, t);
      else text(ctx, "GONE in 15 more min ✓", 620, 710, { font: "700 50px HandB", color: RED, align: "center" });
      if (t >= tMeetA - 0.1 && t < tMeetA + 3.0) {
        const lbl = "30:00"; ctx.save(); ctx.globalAlpha = clamp((t - tMeetA + 0.1) / 0.3); text(ctx, lbl, 1080, 420, { font: "700 96px HandB", color: RED }); text(ctx, "elapsed", 1430, 492, { font: "600 40px HandB", color: MUT() }); ctx.restore();
      }
      if (t >= tMeetA - 0.2) {
        // light second end callout at tMeetA
        if (t < tFifteen + 0.6) { arrowSketch(ctx, 1200, 640, 1020, 705, prog(t, tMeetA, 0.5), BLUE, 7); text(ctx, "light the OTHER end!", 1220, 650, { font: "700 46px HandB", color: BLUE, maxW: 520 }); }
      }
      if (t >= tFifteen + 0.2) {
        const ep = easeOut(clamp((t - tFifteen - 0.2) / 0.9));
        ctx.save(); ctx.globalAlpha = ep;
        text(ctx, "15:00", 1080, 720, { font: "700 96px HandB", color: RED });
        text(ctx, "more", 1420, 720, { font: "600 44px HandB", color: MUT() });
        text(ctx, "30 + 15 = 45 MIN", 1060, 880, { font: "700 84px HandB", color: BLUE, maxW: 800 });
        sketch(ctx, [[1060, 906], [1760, 900], [1730, 922]], ep, RED, 9, 2.5);
        ctx.restore();
      }
      // right-side clock doodle
      ctx.save(); ctx.globalAlpha = 0.9; sketch(ctx, Array.from({ length: 25 }, (_, i) => [1770 + Math.cos(i / 24 * 6.283) * 105, 420 + Math.sin(i / 24 * 6.283) * 105]), 1, INK, 6, 2, true);
      sketch(ctx, [[1770, 420], [1770, 355]], 1, INK, 6, 1); sketch(ctx, [[1770, 420], [1830, 452]], 1, INK, 6, 1); circle(ctx, 1770, 420, 7, INK); ctx.restore();
    } else {
      // finish summary
      const fe = easeOut(prog(t, f0, 0.6));
      ctx.save(); ctx.globalAlpha = fe;
      text(ctx, "30 + 15 = 45", 960, 430, { font: "700 176px HandB", color: INK, align: "center" });
      sketch(ctx, [[400, 476], [1000, 470], [1500, 478], [1480, 496]], 1, RED, 12, 3);
      text(ctx, "MINUTES ✓", 960, 590, { font: "700 78px HandB", color: RED, align: "center" });
      text(ctx, "Stop measuring LENGTH.", 700, 760, { font: "700 54px HandB", color: MUT(), align: "center" });
      sketch(ctx, [[360, 730], [620, 750]], 1, RED, 9, 2); sketch(ctx, [[620, 730], [360, 750]], 1, RED, 9, 2);
      text(ctx, "Start measuring TIME.", 700, 850, { font: "700 58px HandB", color: BLUE, align: "center" });
      // mini fuse doodle both ends burning right side
      fuse(ctx, 1180, 720, 1740, 720, 0.25 + 0.05 * Math.sin(t * 2), 0.25 + 0.05 * Math.sin(t * 2), t);
      text(ctx, "two fuses. one match.", 1460, 840, { font: "600 40px HandB", color: MUT(), align: "center" });
      ctx.restore();
    }
    drawCaptions(ctx, t, CH, { x: 960, y: 990, font: "700 35px HandB", color: INK, bg: "rgba(255,252,240,0.92)", bgStroke: "#2b2a27", hiBg: YEL, hiText: INK, padX: 22, padY: 12, radius: 16, maxW: 1740 });
  }
};
function MUT() { return "#6b6a64"; }

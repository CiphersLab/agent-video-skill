// Vox-style editorial mixed-media explainer — Why Airplane Seats Keep Getting Smaller (16:9)
import { clamp, lerp, smooth, easeOut, easeInOut, backOut, prog, rr, fillRR, text, wrapLines, captionChunks, drawCaptions, sceneTimes, wordTime, star, arrow, lin, rad, circle, line, poly, hexA, paperNoise } from "../../lib/kit.mjs";
const W = 1920, H = 1080;
const PAPER = "#EFE7D8", INK = "#13213C", YEL = "#FFE600", RED = "#C8102E", TEAL = "#0F766E", BLUE = "#1D4ED8", MUT = "#5B6475";
const CH = [];
function highlighter(ctx, x, y, w, h, p) { if (p <= 0) return; ctx.save(); ctx.globalAlpha = 0.9; ctx.fillStyle = YEL; rr(ctx, x, y, w * easeOut(p), h, 8); ctx.fill(); ctx.restore(); }
function tornCard(ctx, x, y, w, h, fill, rot = 0, shadow = true) {
  ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.rotate(rot);
  if (shadow) { ctx.shadowColor = "rgba(20,25,40,0.22)"; ctx.shadowBlur = 26; ctx.shadowOffsetY = 12; }
  const pts = []; const n = 14;
  for (let i = 0; i <= n; i++) pts.push([-w / 2 + (i / n) * w, -h / 2 + (i % 2 ? 5 : -4)]);
  for (let i = 0; i <= n; i++) pts.push([w / 2 + (i % 2 ? -4 : 4), -h / 2 + (i / n) * h]);
  for (let i = 0; i <= n; i++) pts.push([w / 2 - (i / n) * w, h / 2 + (i % 2 ? -5 : 4)]);
  for (let i = 0; i <= n; i++) pts.push([-w / 2 + (i % 2 ? 4 : -4), h / 2 - (i / n) * h]);
  poly(ctx, pts, fill); ctx.restore();
}
function seat(ctx, x, y, s, color = "#2563EB") {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  fillRR(ctx, -120, -190, 240, 250, 34, color, "#0f172a", 6.5);
  fillRR(ctx, -86, -160, 172, 120, 22, "rgba(255,255,255,0.16)");
  fillRR(ctx, -132, 30, 264, 92, 26, color, "#0f172a", 6.5);
  fillRR(ctx, 96, -130, 40, 70, 14, "#0f172a"); fillRR(ctx, -152, 86, 304, 28, 14, "#0f172a");
  ctx.restore();
}
function planeCutout(ctx, x, y, s, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.shadowColor = "rgba(20,25,40,0.28)"; ctx.shadowBlur = 20; ctx.shadowOffsetY = 10;
  ctx.fillStyle = "#fff"; const body = [[-150, 10], [-40, -34], [60, -40], [140, -28], [210, -8], [140, 22], [40, 40], [-60, 36]];
  ctx.beginPath(); body.forEach(([a, b], i) => i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)); ctx.closePath(); ctx.fill();
  ctx.shadowColor = "transparent"; ctx.fillStyle = "#13213C"; ctx.beginPath(); ctx.moveTo(-20, -10); ctx.lineTo(60, -120); ctx.lineTo(104, -112); ctx.lineTo(50, -16); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-30, 12); ctx.lineTo(-80, 100); ctx.lineTo(-30, 94); ctx.lineTo(20, 22); ctx.closePath(); ctx.fill();
  circle(ctx, 130, -14, 7, "#fff"); ctx.restore();
}
export default {
  width: W, height: H,
  draw(ctx, t, T) {
    if (!CH.length) CH.push(...captionChunks(T, { perLine: 7, maxChars: 38 }));
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H); paperNoise(ctx, W, H, 0.05);
    const [h0, h1] = sceneTimes(T, "hook"), [b0, b1] = sceneTimes(T, "history"), [c0, c1] = sceneTimes(T, "charts"), [f0, f1] = sceneTimes(T, "finish");
    // header bar
    ctx.fillStyle = INK; ctx.fillRect(0, 0, W, 74);
    fillRR(ctx, 64, 17, 122, 40, 6, YEL); text(ctx, "VOX", 125, 48, { font: "900 26px Inter9", color: INK, align: "center" });
    text(ctx, "EXPLAINER", 204, 48, { font: "700 24px Inter8", color: "#fff" });
    text(ctx, "AIR TRAVEL · SEAT ECONOMICS", W - 64, 48, { font: "600 21px Inter6", color: hexA("#fff", 0.78), align: "right" });

    if (t < h1 + 0.25) {
      // headline block left
      ctx.save(); ctx.translate(80, 150);
      text(ctx, "Why airplane seats", 0, 0, { font: "700 76px SerifB", color: INK });
      const hl = prog(t, h0 + 2.2, 0.8);
      highlighter(ctx, -12, 32, 430, 74, hl);
      text(ctx, "keep getting", 0, 96, { font: "700 76px SerifB", color: INK });
      highlighter(ctx, -12, 178, 520, 84, prog(t, h0 + 3.4, 0.8) * 0.95);
      text(ctx, "smaller.", 0, 250, { font: "700 96px SerifB", color: INK });
      ctx.restore();
      // subhead
      const sp = easeOut(prog(t, h0 + 1.2, 0.5));
      ctx.save(); ctx.globalAlpha = sp; fillRR(ctx, 84, 420, 760, 70, 12, "#fff", INK, 3); text(ctx, "The seats aren't shrinking. The space is.", 104, 466, { font: "600 32px Inter6", color: INK }); ctx.restore();
      // cabin cutout right
      ctx.save(); ctx.rotate(0.015);
      fillRR(ctx, 980, 190, 840, 500, 26, "#fff", INK, 4);
      // window
      fillRR(ctx, 1040, 240, 240, 170, 24, "#BFE3FF", INK, 4); circle(ctx, 1130, 320, 34, "#fff"); poly(ctx, [[1040, 410], [1140, 330], [1280, 410]], "#8BC6E8", INK, 3);
      // floor
      ctx.fillStyle = "#D9D2C4"; ctx.fillRect(980, 640, 840, 50);
      // seats row shifting (pitch shrinking)
      const shrink = prog(t, h0 + 2.0, 6.5);
      const pitch = lerp(250, 178, easeInOut(shrink));
      for (let i = 0; i < 4; i++) { const sx = 1210 + i * pitch; seat(ctx, sx, 520, 0.78, i === 1 ? "#0F766E" : "#2563EB"); }
      // pitch arrow
      ctx.strokeStyle = RED; ctx.lineWidth = 5; line(ctx, 1130, 760, 1130 + pitch, 760); line(ctx, 1130, 740, 1130, 780); line(ctx, 1130 + pitch, 740, 1130 + pitch, 780);
      text(ctx, "PITCH", 1130 + pitch / 2, 796, { font: "700 21px Inter8", color: RED, align: "center" });
      ctx.restore();
      // corner badge
      ctx.save(); ctx.translate(1670, 180); ctx.rotate(0.14); fillRR(ctx, -135, -38, 270, 76, 38, RED); text(ctx, "THE SQUEEZE", 0, 11, { font: "700 26px Inter8", color: "#fff", align: "center" }); ctx.restore();
      planeCutout(ctx, 300, 640, 0.8, -0.15);
      // paper screenshot caption
      fillRR(ctx, 84, 560, 250, 50, 8, "#fff", INK, 3); text(ctx, "ILLUSTRATION", 104, 593, { font: "700 19px Inter8", color: MUT });
    } else if (t < b1 + 0.25) {
      text(ctx, "Four inches, forty years", 80, 168, { font: "700 64px SerifB", color: INK });
      // timeline
      ctx.strokeStyle = INK; ctx.lineWidth = 4; line(ctx, 120, 320, 1800, 320);
      const years = ["1980", "1995", "2005", "2015", "2024"];
      years.forEach((yr, i) => { const x = 170 + i * 380; circle(ctx, x, 320, 15, i === 4 ? YEL : "#fff", INK, 4); text(ctx, yr, x, 372, { font: "700 30px CondB", color: INK, align: "center" }); });
      // whiteboard card left: seat width stays 18"
      tornCard(ctx, 110, 430, 540, 420, "#fff", -0.012);
      text(ctx, "SEAT WIDTH", 160, 490, { font: "700 24px CondB", color: TEAL });
      text(ctx, "18 in", 160, 610, { font: "700 120px SerifB", color: INK });
      text(ctx, "basically flat since the 1980s", 160, 670, { font: "500 30px Inter5", color: MUT });
      // bar flat
      fillRR(ctx, 160, 730, 440, 22, 11, "#D8D1C3"); fillRR(ctx, 160, 730, 440, 22, 11, TEAL);
      circle(ctx, 600, 741, 22, YEL, INK, 4);
      // seat pitch card right
      tornCard(ctx, 720, 430, 620, 420, "#F9F4E8", 0.012);
      text(ctx, "SEAT PITCH (KNEE ROOM)", 770, 490, { font: "700 24px CondB", color: RED });
      const grow = easeOut(prog(t, b0 + 2.5, 3.5));
      text(ctx, lerp(34, 30, grow).toFixed(1) + " in", 770, 610, { font: "700 120px SerifB", color: INK });
      // pitch bars
      fillRR(ctx, 770, 700, 230, 24, 12, "#D8D1C3"); fillRR(ctx, 770, 700, 94, 24, 12, RED); text(ctx, "30 in", 1016, 721, { font: "700 24px Inter7", color: RED });
      fillRR(ctx, 770, 744, 230, 24, 12, "#E7E1D4"); fillRR(ctx, 770, 744, 122, 24, 12, TEAL); text(ctx, "34 in", 1016, 765, { font: "700 24px Inter7", color: TEAL });
      // dotted band
      fillRR(ctx, 770, 792, 520, 36, 8, hexA(YEL, 0.85)); text(ctx, "−4 INCHES OF KNEE ROOM", 792, 818, { font: "700 24px Inter8", color: INK });
      // diagram: side seat profiles 34 vs 30
      seat(ctx, 1480, 700, 0.7, "#2563EB"); arrow(ctx, 1510, 790, 1420, 790, RED, 4, 12); text(ctx, "30 in", 1470, 840, { font: "700 24px Inter8", color: RED, align: "center" });
      planeCutout(ctx, 1690, 200, 0.65, 0.1);
      text(ctx, "Source: illustrative industry averages", 120, 930, { font: "500 23px Inter5", color: MUT });
    } else if (t < c1 + 0.25) {
      text(ctx, "The word is “unbundling”", 80, 168, { font: "700 62px SerifB", color: INK });
      highlighter(ctx, 786, 118, 306, 56, prog(t, c0 + 2.4, 0.7));
      // chart card
      fillRR(ctx, 90, 230, 1080, 640, 18, "#fff", INK, 3.5);
      text(ctx, "AIRLINE REVENUE MIX (INDEXED, ILLUSTRATIVE)", 130, 286, { font: "700 22px CondB", color: MUT });
      // axes
      ctx.strokeStyle = INK; ctx.lineWidth = 3; line(ctx, 170, 320, 170, 780); line(ctx, 170, 780, 1120, 780);
      for (let i = 1; i <= 4; i++) { ctx.strokeStyle = hexA(INK, 0.1); ctx.lineWidth = 2; line(ctx, 170, 780 - i * 110, 1120, 780 - i * 110); }
      const years = ["2000", "2006", "2012", "2018", "2024"];
      const grow = easeOut(prog(t, c0 + 0.6, 2.2));
      years.forEach((yr, i) => {
        const x = 250 + i * 195; const h1v = (150 + i * 22) * grow; const h2v = (40 + i * i * 15.5 + i * 28) * grow;
        fillRR(ctx, x - 44, 780 - h1v, 70, h1v, 6, "#1D4ED8");
        fillRR(ctx, x - 44, 780 - h1v - 10 - h2v, 70, h2v, 6, YEL, INK, 2.5);
        text(ctx, yr, x, 818, { font: "600 21px Inter5", color: MUT, align: "center" });
      });
      // legend
      fillRR(ctx, 860, 330, 22, 22, 5, "#1D4ED8"); text(ctx, "Bare ticket fare", 892, 350, { font: "600 22px Inter6", color: INK });
      fillRR(ctx, 860, 368, 22, 22, 5, YEL, INK, 2); text(ctx, "Ancillary fees", 892, 388, { font: "600 22px Inter6", color: INK });
      // annotation arrow
      const ap = easeOut(prog(t, c0 + 8.0, 0.6));
      if (ap > 0) { ctx.save(); ctx.globalAlpha = ap; arrow(ctx, 880, 560, 1020, 660, RED, 5, 16); fillRR(ctx, 700, 520, 300, 50, 10, RED); text(ctx, "FEES MOVE UP", 850, 554, { font: "700 24px Inter8", color: "#fff", align: "center" }); ctx.restore(); }
      // right cards: 3 extras
      const cards = [["SEAT SELECTION", "$15–$60", TEAL], ["CHECKED BAG", "$35–$70", RED], ["MEAL / WIFI", "$8–$25", BLUE]];
      cards.forEach(([a, b, col], i) => {
        const cp = backOut(prog(t, c0 + 5.0 + i * 1.2, 0.45)); if (cp <= 0) return;
        const y = 290 + i * 190;
        ctx.save(); ctx.translate(1400, y + 76); ctx.rotate(i % 2 ? 0.025 : -0.02); ctx.scale(cp, cp);
        fillRR(ctx, -190, -76, 380, 152, 14, "#fff", INK, 3.5);
        fillRR(ctx, -190, -76, 16, 152, 8, col);
        text(ctx, a, -154, -18, { font: "700 26px CondB", color: MUT });
        text(ctx, b, -154, 44, { font: "700 52px SerifB", color: INK });
        ctx.restore();
      });
      text(ctx, "Bare fares fell — extras became the profit.", 120, 930, { font: "600 28px Inter6", color: INK });
    } else {
      // finish: quote card
      tornCard(ctx, 200, 240, 1520, 570, "#fff", -0.006);
      text(ctx, "“", 250, 430, { font: "700 190px SerifB", color: YEL });
      text(ctx, "You're not sitting in a smaller seat.", 340, 430, { font: "700 66px SerifB", color: INK });
      highlighter(ctx, 320, 520, 640, 78, prog(t, f0 + 2.2, 0.9));
      text(ctx, "You're sitting in a cheaper ticket —", 340, 588, { font: "700 66px SerifB", color: INK });
      text(ctx, "with your knees picking up the difference.", 340, 676, { font: "700 60px SerifB", color: RED });
      // seat stamp
      ctx.save(); ctx.translate(1620, 300); ctx.rotate(0.2); fillRR(ctx, -100, -46, 200, 92, 10, hexA(RED, 0.12), RED, 5); text(ctx, "ROW 24", 0, 12, { font: "700 34px Archivo", color: RED, align: "center" }); ctx.restore();
      seat(ctx, 1680, 700, 0.62, "#0F766E");
      planeCutout(ctx, 250, 860, 0.55, -0.1);
      text(ctx, "Source: illustrative industry data · Vox-style explainer demo", 140, 930, { font: "500 22px Inter5", color: MUT });
    }
    drawCaptions(ctx, t, CH, { x: 960, y: 1005, font: "700 38px Inter7", color: "#ffffff", bg: hexA(INK, 0.92), hiBg: YEL, hiText: INK, padX: 22, padY: 12, radius: 8, maxW: 1720 });
  }
};

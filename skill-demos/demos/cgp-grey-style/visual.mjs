// CGP Grey-style deadpan infotainment — Why Airport Codes Make No Sense (16:9)
import { clamp, lerp, smooth, easeOut, easeInOut, backOut, prog, rr, fillRR, text, boxText, wrapLines, captionChunks, drawCaptions, sceneTimes, wordTime, star, arrow, lin, rad, circle, line, poly, hexA, paperNoise } from "../../lib/kit.mjs";
const W = 1920, H = 1080;
const BG = "#F3F0E8", INK = "#1E232B", SKIN = "#F2CFA7", HAIR = "#6B4A2F", SWEATER = "#4B5D73", YEL = "#FFD84D", RED = "#D1493F", BLUE = "#3B6EA5", GREEN = "#4E8D5B";
const CH = [];
function host(ctx, t, x, y, s = 1, mood = "deadpan", arm = 0) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 1.6) * 4); ctx.scale(s, s);
  // shadow
  ctx.fillStyle = "rgba(30,35,43,0.10)"; ctx.beginPath(); ctx.ellipse(0, 322, 130, 22, 0, 0, 6.28); ctx.fill();
  // legs / body
  fillRR(ctx, -78, 120, 64, 190, 20, "#2E3642", INK, 6); fillRR(ctx, 14, 120, 64, 190, 20, "#2E3642", INK, 6);
  fillRR(ctx, -92, -30, 184, 180, 44, SWEATER, INK, 7);
  // arms
  ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.lineCap = "round";
  // left arm resting
  fillRR(ctx, -132, 0, 46, 150, 22, SWEATER, INK, 7);
  // right arm gesturing
  ctx.save(); ctx.translate(108, 16); ctx.rotate(arm); fillRR(ctx, -20, -16, 46, 150, 22, SWEATER, INK, 7); circle(ctx, 2, 136, 26, SKIN, INK, 7); ctx.restore();
  // neck & head
  fillRR(ctx, -28, -54, 56, 44, 14, SKIN, INK, 6);
  fillRR(ctx, -98, -246, 196, 210, 78, SKIN, INK, 7.5);
  // hair
  ctx.fillStyle = HAIR; ctx.beginPath(); ctx.moveTo(-102, -170); ctx.bezierCurveTo(-110, -268, 40, -288, 98, -214); ctx.bezierCurveTo(40, -236, -30, -216, -102, -170); ctx.closePath(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.stroke();
  // glasses
  for (const sx of [-44, 44]) { fillRR(ctx, sx - 34, -152, 68, 48, 16, "rgba(255,255,255,0.55)", INK, 7); circle(ctx, sx + (mood === "thinking" ? 6 : 0), -128, 10, INK); }
  ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-10, -128); ctx.lineTo(10, -128); ctx.stroke();
  // brows
  if (mood === "raised") { ctx.beginPath(); ctx.moveTo(-74, -172); ctx.lineTo(-20, -182); ctx.moveTo(20, -158); ctx.lineTo(74, -166); ctx.stroke(); }
  else if (mood === "thinking") { ctx.beginPath(); ctx.moveTo(-72, -170); ctx.lineTo(-20, -160); ctx.moveTo(20, -160); ctx.lineTo(72, -170); ctx.stroke(); }
  // mouth
  ctx.beginPath();
  if (mood === "o") { ctx.ellipse(0, -46, 16, 20, 0, 0, 6.28); ctx.fillStyle = "#7A3E37"; ctx.fill(); ctx.stroke(); }
  else if (mood === "smile") { ctx.arc(0, -66, 34, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke(); }
  else { ctx.moveTo(-26, -50); ctx.lineTo(26, -50); ctx.stroke(); }
  ctx.restore();
}
function screenBoard(ctx, x, y, w, h, down = 1) {
  // pull-down lecture screen from ceiling
  const vis = h * down; ctx.save(); ctx.beginPath(); ctx.rect(x - 20, y, w + 40, vis); ctx.clip();
  fillRR(ctx, x, y, w, h, 14, "#FCFCF8", INK, 6);
  fillRR(ctx, x, y, w, 34, 14, "#2D3440", INK, 5);
  ctx.restore();
  ctx.strokeStyle = "#9AA3AD"; ctx.lineWidth = 4; line(ctx, x + 40, 0, x + 40, y); line(ctx, x + w - 40, 0, x + w - 40, y);
}
function codeTile(ctx, x, y, code, color = "#20252D", fg = "#fff", s = 1, sub = null) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  fillRR(ctx, -6, -6, 212, 150, 16, "rgba(20,25,35,0.15)"); fillRR(ctx, 0, 0, 200, 140, 14, color, INK, 5);
  boxText(ctx, code, 0, 0, 200, 140, { font: "700 76px Archivo", color: fg, align: "center", padX: 14, padY: 10, lineGap: 0.04, maxLines: 1 });
  if (sub) boxText(ctx, sub, 0, 150, 200, 44, { font: "700 25px Inter7", color: INK, align: "center", padX: 4, padY: 4, lineGap: 0.04, maxLines: 1 });
  ctx.restore();
}
export default {
  width: W, height: H,
  draw(ctx, t, T) {
    if (!CH.length) CH.push(...captionChunks(T, { perLine: 7, maxChars: 38 }));
    ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H); paperNoise(ctx, W, H, 0.035);
    const [h0, h1] = sceneTimes(T, "hook"), [b0, b1] = sceneTimes(T, "body"), [b2_0, b2_1] = sceneTimes(T, "body2"), [f0, f1] = sceneTimes(T, "finish");
    // top kicker
    fillRR(ctx, 70, 56, 320, 48, 24, "#fff", INK, 4);
    boxText(ctx, "GREY EXPLAINS · AIRPORTS", 70, 56, 320, 48, { font: "700 21px Inter8", color: INK, align: "center", padX: 18, padY: 6, lineGap: 0.04, maxLines: 1 });

    if (t < h1 + 0.25) {
      // big departures board with XWQ
      fillRR(ctx, 760, 220, 900, 420, 26, "#1E232B", INK, 6);
      fillRR(ctx, 800, 260, 380, 150, 10, "#0F1318"); fillRR(ctx, 1220, 260, 380, 150, 10, "#0F1318");
      boxText(ctx, "DEPARTURES", 800, 226, 380, 44, { font: "700 24px Inter8", color: YEL, align: "left", padX: 14, padY: 4, lineGap: 0.04, maxLines: 1 });
      boxText(ctx, "XWQ", 800, 262, 380, 146, { font: "700 104px Archivo", color: YEL, align: "center", padX: 26, padY: 8, lineGap: 0.04, maxLines: 1 });
      // flipping split flap tiles
      for (let i = 0; i < 3; i++) { const fx = 1240 + i * 122, ch = ["X", "W", "Q"][Math.floor((t * 6 + i * 3) % 3)]; fillRR(ctx, fx, 278, 104, 114, 8, "#242A33", "#3A424E", 3); boxText(ctx, ch, fx, 278, 104, 114, { font: "700 82px Archivo", color: "#fff", align: "center", padX: 8, padY: 8, lineGap: 0.04, maxLines: 1 }); line(ctx, fx + 6, 334, fx + 98, 334); }
      boxText(ctx, "GATE 4 · NOW BOARDING", 920, 430, 580, 44, { font: "700 26px CondB", color: "#A9B4C0", align: "center", padX: 20, padY: 4, lineGap: 0.04, maxLines: 1 });
      fillRR(ctx, 800, 520, 820, 60, 12, "#2B323C");
      boxText(ctx, "Pronounced: definitely not how you think", 800, 520, 820, 60, { font: "600 26px Inter6", color: "#E8EDF2", align: "center", padX: 30, padY: 6, lineGap: 0.04, maxLines: 1 });
      host(ctx, t, 380, 610, 1.05, t > h0 + 2.5 ? "raised" : "deadpan", -0.15 + Math.sin(t * 2.2) * 0.05);
      text(ctx, "X-W-Q.", 760, 760, { font: "700 98px Archivo", color: INK, maxW: 900 });
      text(ctx, "…is a real airport code.", 760, 840, { font: "600 38px Inter6", color: "#57616D" });
    } else if (t < b1 + 0.25) {
      // pull-down screen
      const down = easeOut(prog(t, b0, 0.7));
      fillRR(ctx, 640, 140, 1200, 760, 20, null);
      screenBoard(ctx, 660, 170, 1140, 700, down);
      // ceiling mounts
      fillRR(ctx, 700, 90, 16, 90, 4, "#9AA3AD"); fillRR(ctx, 1740, 90, 16, 90, 4, "#9AA3AD");
      host(ctx, t, 300, 640, 1.0, "thinking", -0.35 + Math.sin(t * 1.8) * 0.08);
      // pointer
      ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.lineCap = "round"; line(ctx, 380, 560, 690, 560);
      if (down > 0.85) {
        const a = easeOut(prog(t, b0 + 1.0, 0.6));
        ctx.save(); ctx.globalAlpha = a;
        text(ctx, "THREE-LETTER AIRPORT CODES", 720, 248, { font: "700 30px CondB", color: "#57616D", maxW: 1020 });
        // left column London Ontario
        codeTile(ctx, 730, 300, "LON", "#20252D", YEL, 0.95, "LONDON, ONTARIO");
        fillRR(ctx, 730, 500, 470, 250, 18, "#fff", INK, 4.5);
        boxText(ctx, "Most codes follow the city:", 730, 512, 470, 52, { font: "600 26px Inter6", color: "#57616D", align: "left", padX: 30, padY: 4, lineGap: 0.04, maxLines: 1 });
        boxText(ctx, "LON  →  London", 730, 576, 470, 66, { font: "700 42px Archivo", color: INK, align: "left", padX: 30, padY: 4, lineGap: 0.04, maxLines: 1 });
        boxText(ctx, "First three letters. Simple.", 730, 652, 470, 80, { font: "500 26px Inter5", color: "#57616D", align: "left", padX: 30, padY: 4, lineGap: 0.08, maxLines: 2 });
        // right column London England LHR
        const p2 = easeOut(prog(t, b0 + 8.0, 0.6));
        ctx.save(); ctx.globalAlpha *= p2;
        codeTile(ctx, 1320, 300, "LHR", "#D1493F", "#fff", 0.95, "LONDON, ENGLAND");
        fillRR(ctx, 1320, 500, 430, 250, 18, "#fff", INK, 4.5);
        boxText(ctx, "…but LON was already taken.", 1320, 512, 430, 52, { font: "600 26px Inter6", color: "#57616D", align: "left", padX: 26, padY: 4, lineGap: 0.04, maxLines: 1 });
        boxText(ctx, "So England got LHR.", 1320, 576, 430, 66, { font: "700 38px Archivo", color: INK, align: "left", padX: 26, padY: 4, lineGap: 0.04, maxLines: 1 });
        boxText(ctx, "And that's when things get weird.", 1320, 650, 430, 90, { font: "500 25px Inter5", color: "#57616D", align: "left", padX: 26, padY: 4, lineGap: 0.12, maxLines: 2 });
        // little plane doodle
        ctx.save(); ctx.translate(1540, 390); ctx.rotate(-0.2); poly(ctx, [[-34, 8], [0, -8], [36, -2], [6, 10]], "#fff", INK, 4); ctx.restore();
        ctx.restore();
        ctx.restore();
      }
    } else if (t < b2_1 + 0.25) {
      text(ctx, "Where do the weird ones come from?", 110, 170, { font: "700 62px Archivo", color: INK, maxW: 1700 });
      host(ctx, t, 270, 690, 0.95, "deadpan", -0.2 + Math.sin(t * 1.8) * 0.1);
      const cards = [
        ["THE FOUNDER", "Named after the person who built it.", "e.g. CDG · JFK · LHR", "#3B6EA5"],
        ["THE RIVAL", "Named after the person who opposed the founder.", "politics never sleeps", "#D1493F"],
        ["THE NEIGHBOUR", "Promoted from the town next door because the airline lobby got there first.", "lobbying works", "#4E8D5B"],
      ];
      cards.forEach(([title, body, tag, col], i) => {
        const p = backOut(prog(t, b0 + 0 + (b2_0 - b0) + 2.2 + i * 3.0, 0.5)); if (p <= 0) return;
        const x = 560 + i * 430, y = 300;
        ctx.save(); ctx.translate(x + 190, y + 260); ctx.rotate((i - 1) * 0.025); ctx.scale(p, p);
        fillRR(ctx, -190, -260, 380, 520, 22, "#fff", INK, 5.5);
        fillRR(ctx, -190, -260, 380, 92, 22, col, INK, 5.5); ctx.fillStyle = col; ctx.fillRect(-190, -190, 380, 24);
        boxText(ctx, title, -190, -260, 380, 76, { font: "700 34px Archivo", color: "#fff", align: "center", padX: 24, padY: 8, lineGap: 0.04, maxLines: 1 });
        // icon silhouette
        circle(ctx, 0, -40, 54, hexA(col, 0.22), INK, 5); circle(ctx, 0, -56, 24, INK); poly(ctx, [[-42, 30], [-24, 2], [0, -8], [24, 2], [42, 30]], INK);
        if (i === 1) { ctx.strokeStyle = RED; ctx.lineWidth = 9; ctx.lineCap = "round"; line(ctx, -60, -100, 60, 20); line(ctx, 60, -100, -60, 20); }
        boxText(ctx, body, -170, 32, 340, 174, { font: "600 26px Inter6", color: INK, align: "center", padX: 12, padY: 10, lineGap: 0.22, maxLines: 4 });
        boxText(ctx, tag, -170, 212, 340, 40, { font: "700 22px Inter7", color: col, align: "center", padX: 18, padY: 4, lineGap: 0.04, maxLines: 1 });
        ctx.restore();
      });
    } else {
      // wall of weird codes
      const codes = [["XWQ", "#20252D"], ["PHOO", "#D1493F"], ["QQQ", "#3B6EA5"], ["ZZZ", "#4E8D5B"], ["OOO", "#20252D"], ["BOO", "#D1493F"]];
      codes.forEach(([c, col], i) => {
        const x = 120 + (i % 3) * 480, y = 250 + Math.floor(i / 3) * 230;
        const p = backOut(prog(t, f0 + 0.4 + i * 0.35, 0.45));
        ctx.save(); ctx.translate(x + 170, y + 80); ctx.scale(p, p);
        codeTile(ctx, -100, -70, c, col, i === 1 ? YEL : "#fff", 1.65);
        ctx.restore();
      });
      host(ctx, t, 1660, 760, 0.92, "thinking", -0.5 + Math.sin(t * 1.6) * 0.12);
      const gp = easeOut(prog(t, f0 + 5.2, 0.6));
      ctx.save(); ctx.globalAlpha = gp; fillRR(ctx, 240, 760, 1080, 110, 18, YEL, INK, 5.5); boxText(ctx, "GOOD LUCK EXPLAINING THAT ONE.", 240, 760, 1080, 110, { font: "700 54px Archivo", color: INK, align: "center", padX: 44, padY: 14, lineGap: 0.04, maxLines: 1 }); ctx.restore();
    }
    drawCaptions(ctx, t, CH, { x: 960, y: 1010, font: "700 36px Inter7", color: INK, bg: "#fff", bgStroke: INK, hiBg: YEL, hiText: INK, padX: 22, padY: 12, radius: 12, maxW: 1740, shadow: "rgba(20,25,35,0.2)" });
  }
};

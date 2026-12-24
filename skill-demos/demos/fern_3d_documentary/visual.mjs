// Fern-style investigative 3D documentary — The $81 Million Heist That Began With a Printer (16:9)
import { clamp, lerp, smooth, easeOut, easeInOut, backOut, prog, rr, fillRR, text, wrapLines, captionChunks, drawCaptions, sceneTimes, wordTime, star, arrow, lin, rad, circle, line, poly, hexA, paperNoise } from "../../lib/kit.mjs";
const W = 1920, H = 1080;
const BG = "#060b14", NAVY = "#0b1526", CYAN = "#6fd6ff", AMBER = "#ffb454", RED = "#ff5d5d", MUT = "#7f93ad", CREAM = "#e9f1ff";
const CH = [];
function frameBg(ctx, t) {
  ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
  const g = rad(ctx, 1100, 420, 60, 1100, 500, 1100, [[0, "rgba(35,75,115,0.45)"], [0.55, "rgba(12,26,44,0.3)"], [1, "rgba(4,8,14,0)"]]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // film grain dots
  ctx.save(); ctx.globalAlpha = 0.05; const r = (i => () => (i = (i * 16807) % 2147483647) / 2147483647)(31); for (let i = 0; i < 500; i++) { ctx.fillStyle = "#fff"; ctx.fillRect(r() * W, r() * H, 2, 2); } ctx.restore();
  const vg = rad(ctx, W / 2, H / 2, 420, W / 2, H / 2, 1180, [[0, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,0.62)"]]); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
}
function hudCorner(ctx) {
  ctx.save(); ctx.strokeStyle = hexA(CYAN, 0.55); ctx.lineWidth = 2.5;
  for (const [x, y, sx, sy] of [[50, 46, 1, 1], [W - 50, 46, -1, 1], [50, H - 46, 1, -1], [W - 50, H - 46, -1, -1]]) { ctx.beginPath(); ctx.moveTo(x + sx * 42, y); ctx.lineTo(x, y); ctx.lineTo(x, y + sy * 42); ctx.stroke(); }
  ctx.restore();
  text(ctx, "CASE FILE · 081-M", 70, 82, { font: "600 21px JBMono", color: hexA(CYAN, 0.85) });
  text(ctx, "REC ●", W - 70, 82, { font: "700 20px JBMono", color: RED, align: "right" });
  circle(ctx, W - 168, 75, 7, RED);
}
function mapBlob(ctx, pts, fill, stroke) { poly(ctx, pts, fill, stroke || "#233850", 3); }
function tacticalMap(ctx, t, progress) {
  // sea grid
  ctx.save(); ctx.strokeStyle = "rgba(90,150,210,0.10)"; ctx.lineWidth = 1.5;
  for (let x = 0; x < W; x += 90) line(ctx, x, 0, x, H); for (let y = 0; y < H; y += 90) line(ctx, 0, y, W, y);
  ctx.restore();
  // landmasses (stylized)
  mapBlob(ctx, [[300, 330], [470, 300], [640, 330], [700, 430], [632, 520], [600, 640], [470, 610], [390, 520], [310, 430]], "#122235"); // India-ish
  mapBlob(ctx, [[660, 460], [760, 430], [820, 500], [760, 610], [700, 560]], "#13263a"); // Bangladesh-ish
  mapBlob(ctx, [[900, 560], [980, 520], [1010, 590], [960, 690], [905, 640]], "#13263a"); // SE Asia
  mapBlob(ctx, [[1130, 760], [1190, 720], [1230, 790], [1190, 850], [1140, 830]], "#13263a"); // Philippines
  mapBlob(ctx, [[790, 800], [830, 790], [840, 840], [800, 860]], "#13263a"); // Sri Lanka
  // dots
  const pts = { dhaka: [730, 500, "DHAKA"], manila: [1180, 790, "MANILA"], colombo: [815, 825, "COLOMBO"], newyork: [180, 400, "NEW YORK"] };
  for (const k in pts) { const [x, y, lb] = pts[k]; circle(ctx, x, y, 9, k === "dhaka" ? CYAN : AMBER, "#06101c", 3); ctx.strokeStyle = hexA(k === "dhaka" ? CYAN : AMBER, 0.4); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 20 + Math.sin(t * 2 + x) * 4, 0, 6.28); ctx.stroke(); text(ctx, lb, x + 16, y - 12, { font: "600 20px JBMono", color: CREAM }); }
  // arcs: NY -> Dhaka -> Manila -> Colombo
  const arcs = [[pts.newyork, pts.dhaka, CYAN, "ORDERS"], [pts.dhaka, pts.manila, AMBER, "TRANSFER 1"], [pts.dhaka, pts.colombo, AMBER, "TRANSFER 2"]];
  arcs.forEach(([a, b, col, label], i) => {
    const [x0, y0] = a, [x1, y1] = b; const cx = (x0 + x1) / 2, cy = Math.min(y0, y1) - 140;
    const p = clamp(progress * 1.3 - i * 0.15); if (p <= 0) return;
    ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.shadowColor = col; ctx.shadowBlur = 18; ctx.setLineDash([14, 10]); ctx.lineDashOffset = -t * 40;
    ctx.beginPath(); const N = 40; for (let k = 0; k <= N * easeOut(p); k++) { const u = k / N; const x = (1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * cx + u * u * x1; const y = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * cy + u * u * y1; k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); ctx.restore();
    if (p > 0.92) { const u = ((t * 0.55 + i * 0.3) % 1); const x = (1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * cx + u * u * x1; const y = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * cy + u * u * y1; circle(ctx, x, y, 7, "#fff", col, 3); }
    text(ctx, label, cx, cy + 26, { font: "600 20px JBMono", color: hexA(col, 0.9), align: "center" });
  });
}
export default {
  width: W, height: H,
  draw(ctx, t, T) {
    if (!CH.length) CH.push(...captionChunks(T, { perLine: 7, maxChars: 40 }));
    frameBg(ctx, t); hudCorner(ctx);
    const [h0, h1] = sceneTimes(T, "hook"), [b0, b1] = sceneTimes(T, "body"), [b2_0, b2_1] = sceneTimes(T, "body2"), [f0, f1] = sceneTimes(T, "finish");

    if (t < h1 + 0.25) {
      // night ops room diorama: window with blinds light shafts, desk, printer, terminal, chair silhouette
      // window
      fillRR(ctx, 1120, 150, 640, 430, 12, lin(ctx, 0, 150, 0, 580, [[0, "#16304d"], [1, "#0b1c31"]]), "#2a4765", 5);
      for (let i = 0; i < 10; i++) { ctx.fillStyle = "rgba(7,15,26,0.85)"; ctx.fillRect(1120, 168 + i * 40, 640, 18); }
      // light shafts from blinds
      ctx.save(); ctx.globalAlpha = 0.10 + 0.03 * Math.sin(t * 1.5); ctx.fillStyle = "#bfe6ff"; poly(ctx, [[1200, 320], [1780, 280], [1400, 1080], [640, 1080]]); ctx.fill(); ctx.restore();
      // timeline overlay left
      text(ctx, "FEB 4 · 21:00", 130, 250, { font: "700 74px SerifB", color: CREAM });
      text(ctx, "CENTRAL BANK · BACK OFFICE", 134, 304, { font: "600 26px JBMono", color: hexA(CYAN, 0.9) });
      // desk
      fillRR(ctx, 380, 760, 1180, 60, 14, lin(ctx, 0, 760, 0, 820, [[0, "#1a2c42"], [1, "#0d1726"]]), "#2a4059", 4);
      fillRR(ctx, 460, 820, 60, 260, 10, "#0e1a2b", "#233a52", 3); fillRR(ctx, 1420, 820, 60, 260, 10, "#0e1a2b", "#233a52", 3);
      // printer on desk
      ctx.save(); ctx.translate(1020, 700);
      fillRR(ctx, -150, -110, 300, 130, 22, lin(ctx, -150, -110, 150, 20, [[0, "#c9d6e4"], [0.5, "#7e92a8"], [1, "#3c4d63"]]), "#162334", 4);
      fillRR(ctx, -100, -70, 200, 34, 8, "#122031"); circle(ctx, 110, -34, 8, "#34d399"); circle(ctx, 86, -34, 8, "#f87171");
      // paper coming out
      const pp = (t - h0) / 9; const paperY = -150 - easeOut(clamp(pp)) * 90;
      ctx.save(); ctx.translate(0, 0); ctx.rotate(-0.02);
      fillRR(ctx, -92, paperY - 60, 184, 220, 6, "#f7f3e6", "#bdb6a3", 3);
      text(ctx, "PAYMENT ORDER", 0, paperY - 26, { font: "700 19px CondB", color: "#1c2b3a", align: "center" });
      text(ctx, "USD 81,000,000", 0, paperY + 12, { font: "700 21px JBMono", color: "#b91c1c", align: "center" });
      for (let i = 0; i < 4; i++) line(ctx, -70, paperY + 34 + i * 18, 70, paperY + 34 + i * 18); ctx.strokeStyle = "#9aa3ad"; ctx.lineWidth = 3; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-70, paperY + 34 + i * 18); ctx.lineTo(70 - (i % 2) * 30, paperY + 34 + i * 18); ctx.stroke(); }
      ctx.restore();
      // flying slips
      for (let i = 0; i < 5; i++) { const u = ((t * 0.18 + i * 0.2) % 1); ctx.save(); ctx.translate(210 + Math.sin(u * 5 + i) * 45 + u * 25, -220 - u * 300); ctx.rotate(Math.sin(u * 4 + i) * 0.5); ctx.globalAlpha = 1 - u * 0.7; fillRR(ctx, -56, -36, 112, 72, 6, "#f7f3e6"); text(ctx, "$81M", 0, 8, { font: "700 24px JBMono", color: "#b91c1c", align: "center" }); ctx.restore(); }
      ctx.restore();
      // terminal screen
      fillRR(ctx, 520, 590, 260, 180, 12, "#08131f", CYAN, 3); ctx.save(); ctx.globalAlpha = 0.8; for (let i = 0; i < 5; i++) text(ctx, ["> SWIFT OUT", "> 35 TXNS", "> LEDGER 00:00", "> $81,000,000", "> ROUTING…"][i], 540, 634 + i * 28, { font: "600 19px JBMono", color: i === 3 ? AMBER : hexA(CYAN, 0.85) }); ctx.restore();
      // chair silhouette
      fillRR(ctx, 1580, 560, 190, 250, 36, "#0a1524", "#223a52", 4); fillRR(ctx, 1620, 800, 110, 170, 24, "#0a1524", "#223a52", 4);
      // caption headline
      text(ctx, "A single printer starts spitting out orders.", 130, 990, { font: "600 32px SerifI", color: hexA(CREAM, 0.85) });
      // glitch scan
      ctx.fillStyle = "rgba(111,214,255,0.05)"; for (let y = (t * 120) % H; y < H; y += 220) ctx.fillRect(0, y, W, 3);
    } else if (t < b1 + 0.25) {
      // dossier screen: left profile card + binary code + right terminal + CCTV
      fillRR(ctx, 90, 160, 560, 720, 18, "rgba(8,18,32,0.92)", hexA(CYAN, 0.4), 2.5);
      text(ctx, "DOSSIER // SUBJECT", 120, 212, { font: "600 22px JBMono", color: CYAN });
      // silhouette avatar box
      fillRR(ctx, 130, 250, 210, 250, 12, "#0d1e34", hexA(CYAN, 0.3), 2);
      circle(ctx, 235, 345, 48, "#1d3652"); poly(ctx, [[160, 498], [185, 420], [235, 398], [285, 420], [310, 498]], "#1d3652");
      ctx.fillStyle = "rgba(111,214,255,0.08)"; for (let y = 250; y < 500; y += 6) ctx.fillRect(130, y, 210, 2);
      text(ctx, "MALWARE", 370, 300, { font: "700 44px Archivo", color: CREAM });
      text(ctx, "PERSISTENT · PATIENT", 370, 342, { font: "600 20px JBMono", color: AMBER });
      wrapLines(ctx, "Quietly watches the bank's routines — then strikes at exactly the right moment.", 240, { font: "500 22px Inter5" }).forEach((ln, i) => text(ctx, ln, 370, 392 + i * 30, { font: "500 22px Inter5", color: MUT }));
      // learned traits checklist
      const traits = [["LOGIN TIMES", b0 + 2.0], ["PAYMENT ROUTINES", b0 + 4.2], ["TRUSTED TECHNICIAN", b0 + 6.6]];
      traits.forEach(([lb, tt], i) => { const on = t >= tt; const y = 560 + i * 78; fillRR(ctx, 130, y, 480, 58, 12, on ? "rgba(111,214,255,0.10)" : "rgba(255,255,255,0.03)", on ? hexA(CYAN, 0.45) : "rgba(255,255,255,0.08)", 2); circle(ctx, 164, y + 29, 11, on ? CYAN : "#2a3d54"); if (on) { ctx.strokeStyle = "#04121e"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(158, y + 29); ctx.lineTo(163, y + 34); ctx.lineTo(171, y + 23); ctx.stroke(); } text(ctx, lb, 192, y + 38, { font: "600 24px JBMono", color: on ? CREAM : MUT }); });
      // right terminal typing lines
      fillRR(ctx, 720, 180, 1100, 660, 18, "rgba(6,14,25,0.92)", hexA(CYAN, 0.35), 2.5);
      fillRR(ctx, 720, 180, 1100, 56, 18, "#0d2038"); text(ctx, "operator@bank-core:~$ trace --attack", 748, 217, { font: "600 22px JBMono", color: hexA(CYAN, 0.9) });
      const lines = ["[+] credential harvest ....... OK", "[+] login window ............. FRI 20:30", "[+] transfer approvals ....... QUEUED", "[+] printer spool ............ 35 ORDERS", "[+] fraud alerts ............. SUPPRESSED", "[+] destination accounts ..... 6 COUNTRIES"];
      const typed = Math.floor(clamp((t - b0 - 1.0) / 9) * lines.length * 2.2);
      let chars = typed * 12;
      lines.forEach((ln, i) => { if (chars <= 0) return; const s = ln.slice(0, chars); const y = 286 + i * 52; text(ctx, s, 760, y, { font: "600 25px JBMono", color: i === 4 ? AMBER : CREAM }); if (i < 5) chars -= ln.length + 12; });
      // CCTV inset
      fillRR(ctx, 760, 560, 420, 240, 12, "#0b1626", "#2a4058", 3);
      // tech silhouette
      circle(ctx, 960, 670, 34, "#1d3652"); poly(ctx, [[900, 790], [925, 720], [960, 704], [995, 720], [1020, 790]], "#1d3652");
      text(ctx, "CAM 04 · BACK OFFICE", 776, 590, { font: "600 18px JBMono", color: hexA(CYAN, 0.8) });
      circle(ctx, 1150, 580, 5, RED);
      // scanlines
      ctx.fillStyle = "rgba(111,214,255,0.05)"; for (let y = 560; y < 800; y += 8) ctx.fillRect(760, y, 420, 2);
      // right side quote
      text(ctx, "“HOW ITS OPERATORS LOGGED IN”", 1240, 700, { font: "700 30px SerifI", color: hexA(CREAM, 0.9) });
      text(ctx, "— investigation file", 1244, 742, { font: "500 22px Inter5", color: MUT });
    } else if (t < b2_1 + 0.25) {
      // tactical map with arcs
      tacticalMap(ctx, t, prog(t, b2_0, 8));
      // side panel: money counter
      fillRR(ctx, 70, 140, 420, 190, 18, "rgba(7,16,29,0.9)", hexA(AMBER, 0.45), 2.5);
      text(ctx, "TRANSFERRED", 96, 186, { font: "600 22px JBMono", color: AMBER });
      const cnt = Math.floor(81_000_000 * easeOut(clamp((t - b2_0 - 0.8) / 7.5)));
      text(ctx, "$" + cnt.toLocaleString("en-US"), 96, 256, { font: "700 46px Archivo", color: CREAM, maxW: 370 });
      text(ctx, "35 fraudulent transfers", 96, 298, { font: "500 22px Inter5", color: MUT });
      // transaction log right
      fillRR(ctx, 1500, 140, 350, 270, 18, "rgba(7,16,29,0.9)", hexA(CYAN, 0.35), 2.5);
      ["SWIFT-001  $ 1.2M", "SWIFT-014  $ 8.4M", "SWIFT-027  $ 6.0M", "SWIFT-035  $ 9.8M"].forEach((ln, i) => { const on = t > b2_0 + 1 + i * 1.5; text(ctx, on ? ln : "— — —", 1524, 196 + i * 44, { font: "600 21px JBMono", color: on ? CREAM : "#2d4258" }); });
      titleHud(ctx, "THE TRAIL CROSSES THREE COUNTRIES", 130, 930);
    } else {
      // finish: empty chair/desk, quote
      const ze = easeInOut(prog(t, f0, 12));
      ctx.save(); ctx.translate(540, 540); ctx.scale(1.06 - ze * 0.06, 1.06 - ze * 0.06); ctx.translate(-540, -540);
      // huge empty ops room silhouette
      fillRR(ctx, 860, 240, 640, 420, 12, lin(ctx, 0, 240, 0, 660, [[0, "#122a46"], [1, "#08172b"]]), "#2a4765", 4);
      for (let i = 0; i < 10; i++) { ctx.fillStyle = "rgba(4,10,18,0.9)"; ctx.fillRect(860, 258 + i * 40, 640, 18); }
      ctx.save(); ctx.globalAlpha = 0.14; ctx.fillStyle = "#bfe6ff"; poly(ctx, [[960, 420], [1500, 380], [1200, 1080], [480, 1080]]); ctx.fill(); ctx.restore();
      fillRR(ctx, 260, 760, 1180, 56, 12, lin(ctx, 0, 760, 0, 816, [[0, "#182b42"], [1, "#0b1728"]]), "#2a4059", 4);
      // empty chair
      fillRR(ctx, 1000, 560, 190, 250, 36, "#0b1728", "#2c4662", 4); fillRR(ctx, 1040, 800, 110, 170, 24, "#0b1728", "#2c4662", 4);
      // lone printer & paper on desk
      fillRR(ctx, 520, 690, 240, 90, 16, "#5c7088", "#162334", 4); fillRR(ctx, 560, 650, 160, 60, 6, "#f7f3e6");
      ctx.restore();
      const q = easeOut(prog(t, f0 + 1.5, 1.2));
      ctx.save(); ctx.globalAlpha = q;
      const grad = lin(ctx, 0, 620, 0, 900, [[0, "rgba(0,0,0,0.65)"], [1, "rgba(0,0,0,0.1)"]]); ctx.fillStyle = grad; ctx.fillRect(0, 600, W, 300);
      text(ctx, "THE WEAKEST DOOR ISN'T THE VAULT.", W / 2, 730, { font: "700 64px SerifB", color: CREAM, align: "center", maxW: 1700 });
      const q2 = easeOut(prog(t, wordTime(T, "message") - 1.2, 0.8));
      if (q2 > 0) { ctx.globalAlpha = q2; text(ctx, "IT'S THE MESSAGE.", W / 2, 820, { font: "700 68px SerifB", color: AMBER, align: "center" }); }
      ctx.restore();
      // quote line source
      text(ctx, "A FERN-STYLE INVESTIGATIVE DOCUMENTARY DEMO", W / 2, 1018, { font: "600 21px JBMono", color: hexA(CYAN, 0.6), align: "center" });
    }
    drawCaptions(ctx, t, CH, { x: 960, y: 1010, font: "600 35px Inter6", color: CREAM, bg: "rgba(4,9,17,0.78)", bgStroke: hexA(CYAN, 0.22), hiBg: AMBER, hiText: "#0b1320", padX: 22, padY: 12, radius: 10, maxW: 1720 });
  }
};
function titleHud(ctx, str, x, y) { fillRR(ctx, x - 24, y - 44, ctx.measureText(str).width + 220, 0, 0, null); text(ctx, "// " + str, x, y, { font: "700 28px JBMono", color: hexA(CREAM, 0.9) }); }

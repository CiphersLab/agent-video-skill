// Roblox-style 3D blocky storytime — Rich Side vs Poor Side: School Lock-In Showdown (9:16)
import { clamp, lerp, smooth, easeOut, easeInOut, backOut, prog, rr, fillRR, text, wrapLines, captionChunks, drawCaptions, sceneTimes, wordTime, star, arrow, lin, rad, circle, line, poly, hexA } from "../../lib/kit.mjs";
const W = 1080, H = 1920;
const INK = "#141821", GOLD = "#ffcf4d", MINT = "#36e0b0", BRICK = "#b9503f", NIGHT = "#0e1830";
const CH = [];
function blocky(ctx, x, y, s, o = {}) {
  const { skin = "#f5cfa6", hair = "#3a2a1e", shirt = "#2bb3f0", pants = "#2c3e5c", shoe = "#f4f6fb", face = "smile", hat = null, backpack = null, glow = null, flashlight = false, shoesTaped = false, armsUp = 0, eyesClosed = false } = o;
  ctx.save(); ctx.translate(x, y + Math.sin((o.t || 0) * 2 + x) * 3); ctx.scale(s, s);
  // shadow
  ctx.fillStyle = "rgba(0,0,0,0.22)"; ctx.beginPath(); ctx.ellipse(0, 240, 96, 18, 0, 0, 6.28); ctx.fill();
  // legs
  for (const sx of [-1, 1]) {
    fillRR(ctx, sx * 34 - 26, 96, 52, 120, 10, lin(ctx, sx * 34 - 26, 96, sx * 34 + 26, 216, [[0, pants], [1, hexA(pants, 0.75)]]), INK, 6);
    fillRR(ctx, sx * 34 - 30, 196, 62, 40, 12, o.shoe2 || "#f2f4f8", INK, 6);
    if (shoesTaped) { fillRR(ctx, sx * 34 - 34, 208, 68, 16, 4, "#c9c2b3", INK, 4); line(ctx, sx * 34 - 20, 206, sx * 34 + 24, 224); ctx.strokeStyle = "#7c7364"; ctx.lineWidth = 4; ctx.stroke(); }
  }
  // torso
  fillRR(ctx, -62, -52, 124, 164, 22, lin(ctx, -62, -52, 62, 112, [[0, hexA(shirt, 0.92)], [1, shirt]]), INK, 7);
  // arms
  for (const sx of [-1, 1]) {
    const up = sx < 0 ? armsUp : armsUp;
    ctx.save(); ctx.translate(sx * 76, -26); ctx.rotate(sx * (0.12 + up * 1.2));
    fillRR(ctx, -18, 0, 40, 128, 14, shirt, INK, 6); fillRR(ctx, -18, 104, 40, 44, 16, skin, INK, 6); ctx.restore();
  }
  // backpack
  if (backpack) { fillRR(ctx, -96, -36, 58, 140, 18, backpack, INK, 6); fillRR(ctx, -90, 34, 46, 44, 12, hexA("#ffffff", 0.25)); }
  // head
  fillRR(ctx, -80, -210, 160, 168, 44, lin(ctx, -80, -210, 80, -42, [[0, "#ffffff"], [0.3, skin], [1, skin]]), INK, 8);
  // hair cap
  ctx.fillStyle = hair; ctx.beginPath(); ctx.moveTo(-84, -142); ctx.quadraticCurveTo(-84, -228, 0, -228); ctx.quadraticCurveTo(84, -228, 84, -142); ctx.lineTo(52, -162); ctx.quadraticCurveTo(0, -178, -52, -162); ctx.closePath(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.stroke();
  if (hat) { fillRR(ctx, -92, -238, 184, 62, 22, hat, INK, 7); fillRR(ctx, 10, -206, 110, 26, 12, hat, INK, 6); }
  // face
  for (const sx of [-28, 28]) { if (eyesClosed) { ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.lineCap = "round"; line(ctx, sx - 12, -114, sx + 12, -114); } else { circle(ctx, sx, -114, 11, "#1a1a1f"); circle(ctx, sx + 4, -118, 4, "#fff"); } }
  ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.lineCap = "round"; ctx.beginPath();
  if (face === "smile") ctx.arc(0, -76, 28, 0.14 * Math.PI, 0.86 * Math.PI);
  else if (face === "grin") { ctx.arc(0, -80, 34, 0.05 * Math.PI, 0.95 * Math.PI); ctx.closePath(); ctx.fillStyle = "#fff"; ctx.fill(); ctx.stroke(); }
  else if (face === "shock") { ctx.arc(0, -70, 16, 0, 6.283); ctx.fillStyle = "#3a1212"; ctx.fill(); }
  else if (face === "grumpy") ctx.arc(0, -52, 26, 1.15 * Math.PI, 1.85 * Math.PI);
  else { line(ctx, -16, -76, 16, -76); }
  ctx.stroke();
  // glow stick / flashlight
  if (glow) { ctx.save(); ctx.translate(76, 84); ctx.rotate(-0.4); ctx.shadowColor = glow; ctx.shadowBlur = 26; fillRR(ctx, -10, -60, 20, 110, 8, glow); ctx.restore(); }
  if (flashlight) { ctx.save(); ctx.translate(-84, 96); ctx.rotate(0.2); fillRR(ctx, -14, -20, 28, 80, 8, "#4a5568", INK, 5); ctx.restore(); }
  ctx.restore();
}
function leftScene(ctx, t, bright = true) {
  // Luxe Academy hallway: mint/teal walls, gold lockers, polished floor
  const g = lin(ctx, 0, 0, 0, 1920, bright ? [[0, "#d8fbf3"], [0.5, "#a6efe0"], [1, "#66cdb9"]] : [[0, "#0f2d38"], [0.5, "#0a2029"], [1, "#061318"]]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, 540, H);
  ctx.fillStyle = bright ? "#8fe6d3" : "#0c2a33"; ctx.fillRect(0, 1080, 540, 840);
  // floor shine
  ctx.save(); ctx.globalAlpha = bright ? 0.35 : 0.15; fillRR(ctx, 20, 1120, 500, 700, 20, "#ffffff"); ctx.restore();
  // lockers row
  for (let i = 0; i < 4; i++) { const x = 24 + i * 126; fillRR(ctx, x, 560, 110, 470, 12, bright ? lin(ctx, x, 560, x + 110, 1030, [[0, "#ffd97a"], [1, "#e2a63a"]]) : "#3a3424", INK, 7); fillRR(ctx, x + 18, 590, 74, 60, 8, hexA("#000", 0.12)); circle(ctx, x + 88, 810, 8, INK); line(ctx, x + 12, 700, x + 98, 700); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x + 12, 700); ctx.lineTo(x + 98, 700); ctx.stroke(); }
  // pennant
  poly(ctx, [[60, 250], [300, 250], [180, 370]], bright ? "#ffcf4d" : "#5a4a22", INK, 7); text(ctx, "LUXE", 150, 310, { font: "700 34px Archivo", color: INK, align: "center" });
  // snack table
  fillRR(ctx, 300, 1150, 220, 40, 10, "#fff", INK, 7); fillRR(ctx, 330, 1190, 24, 160, 8, "#c8d6dd", INK, 6); fillRR(ctx, 466, 1190, 24, 160, 8, "#c8d6dd", INK, 6);
  for (let i = 0; i < 4; i++) fillRR(ctx, 318 + i * 44, 1110, 34, 42, 8, ["#ff7b7b", "#ffd84d", "#6ee7b7", "#a78bfa"][i], INK, 5);
}
function rightScene(ctx, t, bright = true) {
  const g = lin(ctx, 0, 0, 0, 1920, bright ? [[0, "#f3c9a8"], [0.5, "#d98e73"], [1, "#9d5647"]] : [[0, "#241a2c"], [0.5, "#191223"], [1, "#0d0a16"]]);
  ctx.fillStyle = g; ctx.fillRect(540, 0, 540, H);
  // brick pattern
  ctx.save(); ctx.globalAlpha = 0.25; const bc = bright ? "#5c2a22" : "#0c0a14"; ctx.strokeStyle = bc; ctx.lineWidth = 4;
  for (let y = 120; y < 1100; y += 66) { line(ctx, 540, y, 1080, y); for (let x = 540 + ((y / 66) % 2) * 60; x < 1080; x += 120) line(ctx, x, y, x, y + 66); }
  ctx.restore();
  // floor
  ctx.fillStyle = bright ? "#7c4a3d" : "#0c0a16"; ctx.fillRect(540, 1080, 540, 840);
  // graffiti
  ctx.save(); ctx.translate(795, 560); ctx.rotate(-0.08); text(ctx, "VALLEY", 0, 0, { font: "700 82px Archivo", color: bright ? "#ffd84d" : "#8b7a3a", stroke: INK, lw: 10, align: "center", maxW: 450 }); ctx.restore();
  // poster
  fillRR(ctx, 900, 260, 130, 170, 12, bright ? "#fef3c7" : "#4a4435", INK, 6); text(ctx, "LOCK", 965, 330, { font: "700 28px Archivo", color: INK, align: "center" }); text(ctx, "IN", 965, 372, { font: "700 34px Archivo", color: "#b91c1c", align: "center" });
  // vending machine right side near divider
  fillRR(ctx, 880, 1120, 160, 340, 16, bright ? "#2f6fa8" : "#1d3350", INK, 8); fillRR(ctx, 896, 1140, 128, 230, 10, bright ? "#bfe3ff" : "#0e1b2c", INK, 5);
  for (let r2 = 0; r2 < 4; r2++) for (let c = 0; c < 3; c++) fillRR(ctx, 908 + c * 38, 1154 + r2 * 54, 28, 40, 6, ["#ff7b7b", "#ffd84d", "#6ee7b7"][(r2 + c) % 3], INK, 3);
  fillRR(ctx, 900, 1400, 100, 34, 10, "#111827");
}
export default {
  width: W, height: H,
  draw(ctx, t, T) {
    if (!CH.length) CH.push(...captionChunks(T, { perLine: 4, maxChars: 22 }));
    const [h0, h1] = sceneTimes(T, "hook"), [b0, b1] = sceneTimes(T, "body"), [b2_0, b2_1] = sceneTimes(T, "body2"), [f0, f1] = sceneTimes(T, "finish");
    if (t < h1 + 0.25) {
      // split title card
      const g1 = lin(ctx, 0, 0, 0, H, [[0, "#0d3b4a"], [0.5, "#08222d"], [1, "#04121a"]]); ctx.fillStyle = g1; ctx.fillRect(0, 0, W, H);
      // diagonal halves
      poly(ctx, [[0, 0], [W, 0], [W, 760], [0, 1080]], lin(ctx, 0, 0, W, 900, [[0, "#0e5a6e"], [1, "#14a08d"]]));
      poly(ctx, [[0, 1080], [W, 760], [W, H], [0, H]], lin(ctx, 0, 900, W, H, [[0, "#5b2a22"], [1, "#2a1210"]]));
      blocky(ctx, 250, 560, 1.55, { shirt: "#2bb3f0", pants: "#e7edf5", backpack: GOLD, face: "grin", hat: GOLD, hair: "#4a2f1c", t });
      blocky(ctx, 830, 1330, 1.55, { shirt: "#e0563f", pants: "#3a4a63", face: "smile", hair: "#24160f", shoesTaped: true, glow: MINT, t });
      text(ctx, "RICH SIDE", 270, 300, { font: "900 86px Archivo", color: GOLD, align: "center", stroke: INK, lw: 14 });
      text(ctx, "POOR SIDE", 805, 1640, { font: "900 86px Archivo", color: MINT, align: "center", stroke: INK, lw: 14, maxW: 490 });
      fillRR(ctx, 220, 840, 640, 190, 34, "#ffffff", INK, 10); text(ctx, "SCHOOL", 540, 918, { font: "900 64px Archivo", color: INK, align: "center" }); text(ctx, "LOCK-IN SHOWDOWN", 540, 990, { font: "900 52px Archivo", color: "#b91c1c", align: "center" });
      // sparkles
      for (const [x, y] of [[820, 340], [140, 1240], [960, 210]]) { const a = 0.5 + 0.5 * Math.sin(t * 3 + x); star(ctx, x, y, 22 + a * 8, "#fff", null, 0, 4, 0.3); }
    } else if (t < b1 + 0.25) {
      leftScene(ctx, t, true); rightScene(ctx, t, true);
      // divider
      ctx.fillStyle = "#ffffff"; ctx.fillRect(534, 0, 12, H); ctx.strokeStyle = INK; ctx.lineWidth = 8; line(ctx, 534, 0, 534, H); line(ctx, 546, 0, 546, H);
      // team labels
      fillRR(ctx, 90, 118, 360, 76, 38, GOLD, INK, 8); text(ctx, "LUXE ACADEMY", 270, 169, { font: "900 36px Archivo", color: INK, align: "center" });
      fillRR(ctx, 630, 118, 360, 76, 38, "#f97316", INK, 8); text(ctx, "VALLEY HIGH", 810, 169, { font: "900 38px Archivo", color: "#fff", align: "center" });
      // left kids with rich gear
      blocky(ctx, 190, 940, 1.15, { shirt: "#2bb3f0", pants: "#e7edf5", backpack: "#ffcf4d", face: "grin", hat: "#ffcf4d", hair: "#4a2f1c", t, armsUp: 0.3 * Math.sin(t * 2) });
      blocky(ctx, 420, 960, 1.05, { shirt: "#a855f7", pants: "#f1f5f9", backpack: "#ffcf4d", face: "smile", hair: "#7c4a2b", skin: "#f7d9b8", t, glow: null });
      // right kids: one with duct-taped shoes + flashlight, one with map
      blocky(ctx, 660, 950, 1.12, { shirt: "#e0563f", pants: "#3a4a63", face: "smile", shoesTaped: true, t, flashlight: true, hat: "#334155" });
      blocky(ctx, 890, 960, 1.08, { shirt: "#16a34a", pants: "#3f3f46", face: "grin", shoesTaped: true, hair: "#1c1917", t });
      // map held by valley kid
      fillRR(ctx, 800, 820, 130, 96, 10, "#fef3c7", INK, 6); ctx.setLineDash([8, 6]); ctx.strokeStyle = "#b91c1c"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(816, 890); ctx.quadraticCurveTo(860, 840, 906, 866); ctx.stroke(); ctx.setLineDash([]); text(ctx, "X", 900, 876, { font: "700 26px Archivo", color: "#b91c1c" });
      // labels pop
      const lp = backOut(prog(t, b0 + 1.0, 0.4)); if (lp > 0) { ctx.save(); ctx.translate(270, 465); ctx.scale(lp, lp); text(ctx, "NEW SNEAKERS", 0, 0, { font: "700 28px Inter8", color: "#fff", align: "center", stroke: INK, lw: 8 }); ctx.restore(); }
      const rp = backOut(prog(t, b0 + 4.4, 0.4)); if (rp > 0) { ctx.save(); ctx.translate(805, 466); ctx.scale(rp, rp); text(ctx, "DUCT TAPE + A PLAN", 0, 0, { font: "700 28px Inter8", color: "#fff", align: "center", stroke: INK, lw: 8, maxW: 430 }); ctx.restore(); }
      // snacks icon left
      fillRR(ctx, 330, 1200, 160, 48, 24, "#fff", INK, 6); text(ctx, "SNACKS ✓", 410, 1233, { font: "700 24px Inter8", color: INK, align: "center" });
    } else if (t < b2_1 + 0.25) {
      // blackout night
      ctx.fillStyle = NIGHT; ctx.fillRect(0, 0, W, H);
      leftScene(ctx, t, false); rightScene(ctx, t, false);
      ctx.fillStyle = "rgba(6,10,25,0.35)"; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#ffffff"; ctx.fillRect(534, 0, 12, H); ctx.strokeStyle = INK; ctx.lineWidth = 8; line(ctx, 534, 0, 534, H); line(ctx, 546, 0, 546, H);
      // clock midnight top center
      fillRR(ctx, 390, 110, 300, 84, 42, "#0f172a", "#fbbf24", 4); text(ctx, "12:00 AM", 540, 166, { font: "900 44px Archivo", color: "#fbbf24", align: "center" });
      // left kids with dead flashlights: darkness cones grey/dim
      blocky(ctx, 180, 980, 1.1, { shirt: "#2bb3f0", pants: "#e7edf5", backpack: "#6b7280", face: "shock", hair: "#4a2f1c", t, flashlight: true, eyesClosed: false });
      blocky(ctx, 400, 1000, 1.0, { shirt: "#a855f7", pants: "#cbd5e1", face: "shock", hair: "#7c4a2b", skin: "#f7d9b8", t, flashlight: true });
      // dead battery icons above left
      for (const bx of [160, 380]) { fillRR(ctx, bx, 700, 120, 56, 12, "#1f2937", INK, 6); fillRR(ctx, bx + 6, 706, 8, 44, 4, "#ef4444"); fillRR(ctx, bx + 122, 716, 10, 24, 4, "#1f2937"); text(ctx, "0%", bx + 60, 742, { font: "700 30px Archivo", color: "#ef4444", align: "center" }); }
      text(ctx, "NO BATTERIES", 280, 660, { font: "900 42px Archivo", color: "#fca5a5", align: "center", stroke: INK, lw: 10 });
      // right: vending machine glowing, hairpin popping, snacks fly
      const pop = easeOut(prog(t, b2_0 + 3.0, 0.7));
      ctx.save(); ctx.globalAlpha = 0.5 + 0.2 * Math.sin(t * 5); circle(ctx, 950, 1340, 180, hexA("#38bdf8", 0.28)); ctx.restore();
      blocky(ctx, 640, 960, 1.12, { shirt: "#e0563f", pants: "#3a4a63", face: "grin", shoesTaped: true, t, hat: "#334155", glow: MINT });
      blocky(ctx, 810, 1040, 1.0, { shirt: "#16a34a", pants: "#3f3f46", face: "grin", shoesTaped: true, hair: "#1c1917", t, armsUp: 0.5 });
      // vending machine shakes when popped
      ctx.save(); ctx.translate(pop > 0 && t < b2_0 + 3.8 ? Math.sin(t * 60) * 6 : 0, 0);
      fillRR(ctx, 890, 1120, 150, 330, 16, "#25446b", INK, 8); fillRR(ctx, 904, 1140, 122, 220, 10, "#bfe3ff", INK, 5);
      for (let r2 = 0; r2 < 4; r2++) for (let c = 0; c < 3; c++) fillRR(ctx, 916 + c * 36, 1154 + r2 * 52, 26, 38, 6, ["#ff7b7b", "#ffd84d", "#6ee7b7"][(r2 + c) % 3], INK, 3);
      ctx.restore();
      // snacks flying out
      if (pop > 0) for (let i = 0; i < 6; i++) { const u = clamp((t - b2_0 - 3.0 - i * 0.08) / 1.6); if (u <= 0) continue; const fx = 930 - u * (180 + i * 34) + Math.sin(u * 6 + i) * 20, fy = 1360 - Math.sin(u * Math.PI) * (260 + i * 14) + u * 220; ctx.save(); ctx.translate(fx, fy); ctx.rotate(u * 6 + i); fillRR(ctx, -20, -16, 40, 32, 6, ["#ff7b7b", "#ffd84d", "#6ee7b7", "#f97316"][i % 4], INK, 5); ctx.restore(); }
      // glow stick glow on right
      const gg = rad(ctx, 700, 1120, 20, 700, 1120, 420, [[0, "rgba(54,224,176,0.45)"], [1, "rgba(54,224,176,0)"]]); ctx.fillStyle = gg; ctx.fillRect(540, 600, 540, 1000);
      text(ctx, "HAIRPIN + GLOW STICK", 800, 640, { font: "900 38px Archivo", color: MINT, align: "center", stroke: INK, lw: 10 });
      // map on floor glowing
      fillRR(ctx, 600, 1290, 190, 130, 12, "#fef3c7", INK, 7); ctx.setLineDash([9, 7]); ctx.strokeStyle = "#b91c1c"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(622, 1390); ctx.quadraticCurveTo(690, 1310, 760, 1344); ctx.stroke(); ctx.setLineDash([]); text(ctx, "X", 752, 1360, { font: "700 34px Archivo", color: "#b91c1c" });
    } else {
      // sunrise finale
      const sky = lin(ctx, 0, 0, 0, 1300, [[0, "#4c1d95"], [0.35, "#db2777"], [0.62, "#fb923c"], [1, "#fde68a"]]); ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
      // sun rising
      const sr = easeOut(prog(t, f0, 6)); ctx.save(); ctx.shadowColor = "#fff3b0"; ctx.shadowBlur = 80; circle(ctx, 540, 1250 - sr * 300, 280, "#fff3b0"); ctx.restore();
      // school building silhouette with open doors
      fillRR(ctx, 60, 560, 960, 900, 20, "#5b3a52", INK, 10); poly(ctx, [[40, 560], [540, 380], [1040, 560]], "#7c4a5e", INK, 10);
      // doors open glowing
      fillRR(ctx, 440, 940, 200, 380, 16, "#fff4c2", INK, 9);
      ctx.save(); ctx.globalAlpha = 0.6 + 0.2 * Math.sin(t * 2); const dg = lin(ctx, 540, 940, 540, 1320, [[0, "rgba(255,240,180,0.9)"], [1, "rgba(255,230,150,0.1)"]]); ctx.fillStyle = dg; poly(ctx, [[440, 940], [640, 940], [760, 1320], [320, 1320]]); ctx.fill(); ctx.restore();
      // characters line up before doors
      const line = easeOut(prog(t, f0 + 0.8, 1.2));
      blocky(ctx, 210, 1180, 1.22, { shirt: "#e0563f", pants: "#3a4a63", face: "grin", shoesTaped: true, glow: MINT, hat: "#334155", t, armsUp: 0.25 });
      blocky(ctx, 380, 1220, 1.12, { shirt: "#16a34a", pants: "#3f3f46", face: "grin", shoesTaped: true, hair: "#1c1917", t, armsUp: 0.2 });
      blocky(ctx, 700, 1210, 1.18, { shirt: "#2bb3f0", pants: "#e7edf5", backpack: GOLD, face: "grumpy", hat: GOLD, hair: "#4a2f1c", t, eyesClosed: true });
      blocky(ctx, 880, 1200, 1.1, { shirt: "#a855f7", pants: "#f1f5f9", backpack: "#6b7280", face: "grumpy", hair: "#7c4a2b", skin: "#f7d9b8", t });
      // scoreboard
      fillRR(ctx, 170, 150, 740, 250, 26, "#0f172a", GOLD, 6);
      text(ctx, "WHO'S STILL SMILING?", 540, 224, { font: "900 44px Archivo", color: "#ffffff", align: "center" });
      text(ctx, "VALLEY", 380, 316, { font: "900 66px Archivo", color: MINT, align: "center" }); text(ctx, "LUXE", 700, 316, { font: "900 66px Archivo", color: "#94a3b8", align: "center" });
      text(ctx, "1", 380, 378, { font: "900 58px Archivo", color: MINT, align: "center" }); text(ctx, "0", 700, 378, { font: "900 58px Archivo", color: "#94a3b8", align: "center" });
      const tp = easeOut(prog(t, f0 + 4.5, 0.6)); if (tp > 0) { ctx.save(); ctx.globalAlpha = tp; fillRR(ctx, 140, 1480, 800, 110, 30, hexA("#0f172a", 0.9), GOLD, 5); text(ctx, "IT WAS NEVER ABOUT THE BACKPACK.", 540, 1550, { font: "900 38px Archivo", color: GOLD, align: "center", maxW: 740 }); ctx.restore(); }
    }
    // vignette + captions
    const vg = rad(ctx, 540, 900, 450, 540, 960, 1200, [[0, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,0.32)"]]); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    drawCaptions(ctx, t, CH, { x: 540, y: 1730, font: "900 52px Inter9", color: "#ffffff", bg: "rgba(11,15,26,0.86)", bgStroke: hexA(GOLD, 0.5), hiBg: GOLD, hiText: "#1b1206", padX: 24, padY: 15, radius: 18, maxW: 990, uppercase: true, shadow: "rgba(0,0,0,0.4)" });
  }
};

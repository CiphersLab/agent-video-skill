// Zelva-style 2.5D hand-drawn ink-wash parallax story — The Lighthouse Keeper Who Saved Three Ships (9:16)
import { clamp, lerp, smooth, easeOut, easeInOut, backOut, prog, rr, fillRR, text, wrapLines, captionChunks, drawCaptions, sceneTimes, wordTime, star, arrow, lin, rad, circle, line, poly, hexA, paperNoise } from "../../lib/kit.mjs";
const W = 1080, H = 1920;
const INK = "#0e1a22", CREAM = "#f2e8d5", GOLD = "#ffcf7a";
const CH = [];
function layer(ctx, ox, oy, s, fn) { ctx.save(); ctx.translate(ox, oy); if (s !== 1) { ctx.translate(540, 1000); ctx.scale(s, s); ctx.translate(-540, -1000); } fn(); ctx.restore(); }
function wobbleLine(ctx, pts, w, col, alpha = 1, seed = 1) {
  ctx.save(); ctx.strokeStyle = col; ctx.globalAlpha *= alpha; ctx.lineWidth = w; ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.beginPath(); pts.forEach(([x, y], i) => { const yy = y + Math.sin(i * 1.7 + seed) * 2.2; i ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy); }); ctx.stroke(); ctx.restore();
}
function cloudBlob(ctx, x, y, w, h, col, alpha) {
  ctx.save(); ctx.globalAlpha *= alpha; ctx.fillStyle = col;
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse(x + (i - 2.5) * w * 0.17, y + Math.sin(i * 1.4 + x) * h * 0.12, w * 0.24, h * (0.55 + (i % 3) * 0.16), 0, 0, 6.28); ctx.fill(); }
  ctx.restore();
}
function sky(ctx, t, dawn) {
  const k = dawn;
  const g = lin(ctx, 0, 0, 0, 1200, dawn
    ? [[0, "#33345e"], [0.35, "#8a5a76"], [0.62, "#e8936a"], [0.85, "#ffd08a"], [1, "#ffe4b0"]]
    : [[0, "#0b1a2b"], [0.45, "#19344a"], [0.8, "#27506a"], [1, "#3a6a82"]]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, 1250);
  // stars / sun
  if (!dawn) { for (let i = 0; i < 55; i++) { const x = (i * 173 + 40) % W, y = 60 + (i * 97) % 760; const a = 0.35 + 0.4 * Math.sin(t * 1.5 + i * 1.3); ctx.globalAlpha = Math.max(0.1, a); ctx.fillStyle = "#e8f3ff"; ctx.fillRect(x, y, 2.5, 2.5); } ctx.globalAlpha = 1; }
  else {
    const sy = lerp(1080, 880, easeOut(clamp((t - 36.1) / 20)));
    ctx.save(); ctx.shadowColor = "#ffd48a"; ctx.shadowBlur = 80; circle(ctx, 760, sy, 90, "#fff0c8"); ctx.restore();
    for (let i = 0; i < 5; i++) { const a = 0.10 + 0.05 * Math.sin(t * 0.5 + i); ctx.fillStyle = hexA("#ffdca8", a); ctx.beginPath(); ctx.ellipse(760, sy, 180 + i * 110, 34 + i * 18, 0, 0, 6.28); ctx.fill(); }
  }
}
function sea(ctx, t, dawn, storm = 1) {
  const g = lin(ctx, 0, 0, 0, 900, dawn ? [[0, "#6d7f92"], [0.35, "#3d6079"], [1, "#16344a"]] : [[0, "#2d566d"], [0.4, "#193b52"], [1, "#0a2233"]]);
  ctx.fillStyle = g; ctx.fillRect(0, 1120, W, 800);
  // horizon glow
  if (dawn) { const hg = lin(ctx, 0, 0, 0, 260, [[0, "rgba(255,200,130,0.55)"], [1, "rgba(255,200,130,0)"]]); ctx.fillStyle = hg; ctx.fillRect(0, 1080, W, 260); }
  // ink wave strokes layered
  for (let l = 0; l < 5; l++) {
    const y0 = 1180 + l * 135; const amp = (l + 1) * 8; const speed = 0.6 + l * 0.2; const segs = 24;
    ctx.save(); ctx.strokeStyle = hexA(dawn ? "#102636" : "#cfe6f2", 0.22 + l * 0.08); ctx.lineWidth = 5 + l * 1.4; ctx.lineCap = "round";
    ctx.beginPath();
    for (let i = 0; i <= segs; i++) { const x = -40 + i * (W + 80) / segs; const y = y0 + Math.sin(i * 0.85 + t * speed * storm + l * 1.4) * amp; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.stroke(); ctx.restore();
  }
  // whitecaps
  for (let i = 0; i < 18; i++) { const x = (i * 143 + t * 12 * storm) % (W + 80) - 40, y = 1280 + (i * 83) % 500; ctx.strokeStyle = hexA("#e9f6ff", 0.25); ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 24, y - 12, x + 54, y); ctx.stroke(); }
}
function ship(ctx, x, y, s, flip = 1, lantern = true, t = 0) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 1.3 + x) * 4); ctx.scale(s * flip, s); ctx.rotate(Math.sin(t * 1.1 + x * 0.1) * 0.04);
  // hull
  ctx.beginPath(); ctx.moveTo(-150, 0); ctx.quadraticCurveTo(-120, 54, 0, 56); ctx.quadraticCurveTo(120, 54, 160, 0); ctx.lineTo(126, -14); ctx.lineTo(-130, -14); ctx.closePath(); ctx.fillStyle = "#12232e"; ctx.fill();
  ctx.beginPath(); ctx.moveTo(-146, -14); ctx.quadraticCurveTo(0, -30, 152, -14); ctx.strokeStyle = "#0a161d"; ctx.lineWidth = 8; ctx.stroke();
  // masts & sails
  for (const [mx, mh, sw] of [[-78, 130, 58], [10, 190, 78], [92, 140, 58]]) {
    ctx.strokeStyle = "#0d1a22"; ctx.lineWidth = 6; line(ctx, mx, -14, mx, -mh - 14);
    ctx.beginPath(); ctx.moveTo(mx - sw, -52); ctx.quadraticCurveTo(mx - sw - 16, -mh * 0.62, mx, -mh * 0.55); ctx.lineTo(mx + sw, -52); ctx.quadraticCurveTo(mx, -38, mx - sw, -52); ctx.closePath();
    ctx.fillStyle = hexA(CREAM, 0.82); ctx.fill(); ctx.strokeStyle = "rgba(14,26,34,0.6)"; ctx.lineWidth = 4; ctx.stroke();
    // ink sail lines
    ctx.strokeStyle = "rgba(14,26,34,0.28)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(mx - sw * 0.4, -54); ctx.quadraticCurveTo(mx - sw * 0.35, -mh * 0.5, mx, -mh * 0.55); ctx.stroke();
  }
  if (lantern) { const gl = rad(ctx, 120, -30, 2, 120, -30, 60, [[0, "rgba(255,207,122,0.8)"], [1, "rgba(255,207,122,0)"]]); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(120, -30, 60, 0, 6.28); ctx.fill(); circle(ctx, 120, -30, 5, "#ffe2a6"); }
  ctx.restore();
}
function lighthouse(ctx, x, y, s, lit, t, beamAngle = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  // rock base cliff
  ctx.beginPath(); ctx.moveTo(-330, 220); ctx.quadraticCurveTo(-250, 40, -150, 20); ctx.quadraticCurveTo(-30, 0, 130, 30); ctx.quadraticCurveTo(250, 50, 340, 220); ctx.closePath();
  ctx.fillStyle = lin(ctx, 0, 0, 0, 220, [[0, "#3b4c55"], [1, "#17262f"]]); ctx.fill(); ctx.strokeStyle = "#0b161d"; ctx.lineWidth = 8; ctx.stroke();
  // ink rock strokes
  for (let i = 0; i < 7; i++) { ctx.strokeStyle = "rgba(11,22,29,0.55)"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-240 + i * 70, 90 + (i % 3) * 28); ctx.quadraticCurveTo(-200 + i * 70, 140 + (i % 2) * 20, -140 + i * 74, 190); ctx.stroke(); }
  // tower taper
  const tw = 130, bw = 200, th = 760;
  ctx.beginPath(); ctx.moveTo(-tw / 2, 20); ctx.lineTo(-bw / 2, -th + 20); ctx.lineTo(bw / 2, -th + 20); ctx.lineTo(tw / 2, 20); ctx.closePath();
  ctx.fillStyle = lin(ctx, -bw / 2, 0, bw / 2, 0, [[0, "#b8b2a2"], [0.35, "#f6efe0"], [0.7, "#d8d0bd"], [1, "#8e8b80"]]); ctx.fill(); ctx.strokeStyle = "#0e1a22"; ctx.lineWidth = 9; ctx.stroke();
  // red bands (muted ink wash)
  for (const by of [-240, -520]) { ctx.save(); ctx.beginPath(); ctx.rect(-bw, by - 52, bw * 2, 104); ctx.clip(); ctx.beginPath(); ctx.moveTo(-tw / 2, 20); ctx.lineTo(-bw / 2, -th + 20); ctx.lineTo(bw / 2, -th + 20); ctx.lineTo(tw / 2, 20); ctx.closePath(); ctx.fillStyle = "rgba(150,62,54,0.82)"; ctx.fill(); ctx.restore(); }
  // weather streak ink
  for (let i = 0; i < 10; i++) { ctx.strokeStyle = "rgba(30,45,55,0.25)"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-48 + (i * 13) % 96, -100 - i * 64); ctx.lineTo(-56 + (i * 17) % 100, -140 - i * 64); ctx.stroke(); }
  // door + windows
  fillRR(ctx, -34, -64, 68, 84, 26, "#1a2b34", "#0e1a22", 6); ctx.strokeStyle = "#0e1a22"; ctx.lineWidth = 5; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(0, -18, 18 + i * 0, 0, 0); }
  const wy = [-180, -330, -470, -610];
  wy.forEach((yy, i) => { const glow = lit && (i === 1 || i === 3); fillRR(ctx, -24, yy, 48, 64, 20, glow ? "#ffcf7a" : "#16303e", "#0e1a22", 6); line(ctx, 0, yy + 4, 0, yy + 60); ctx.strokeStyle = "#0e1a22"; ctx.lineWidth = 4; ctx.stroke(); if (glow) { const g = rad(ctx, 0, yy + 32, 4, 0, yy + 32, 80, [[0, "rgba(255,207,122,0.55)"], [1, "rgba(255,207,122,0)"]]); ctx.fillStyle = g; ctx.fillRect(-90, yy - 60, 180, 180); } });
  // gallery deck
  fillRR(ctx, -bw / 2 - 34, -th - 4, bw + 68, 30, 8, "#1c2c35", "#0e1a22", 7);
  for (let i = 0; i < 9; i++) { ctx.strokeStyle = "#0e1a22"; ctx.lineWidth = 5; line(ctx, -bw / 2 - 20 + i * ((bw + 40) / 8), -th - 4, -bw / 2 - 20 + i * ((bw + 40) / 8), -th - 62); }
  ctx.strokeStyle = "#0e1a22"; ctx.lineWidth = 7; line(ctx, -bw / 2 - 20, -th - 62, bw / 2 + 20, -th - 62);
  // lantern room
  const ly = -th - 62;
  fillRR(ctx, -72, ly - 118, 144, 118, 12, lit ? "#ffe0a0" : "#1a3543", "#0e1a22", 8);
  for (let i = -1; i <= 1; i++) { ctx.strokeStyle = "#0e1a22"; ctx.lineWidth = 5; line(ctx, i * 36, ly - 114, i * 36, ly - 4); }
  // roof dome
  ctx.beginPath(); ctx.moveTo(-88, ly - 118); ctx.quadraticCurveTo(0, ly - 230, 88, ly - 118); ctx.closePath(); ctx.fillStyle = "#7a322d"; ctx.fill(); ctx.strokeStyle = "#0e1a22"; ctx.lineWidth = 8; ctx.stroke();
  circle(ctx, 0, ly - 210, 12, "#1c2c35", "#0e1a22", 6); line(ctx, 0, ly - 222, 0, ly - 262); ctx.strokeStyle = "#0e1a22"; ctx.lineWidth = 6; ctx.stroke();
  // lit beam
  if (lit) {
    ctx.save(); ctx.globalCompositeOperation = "screen";
    for (const dir of [-1, 1]) {
      const a = beamAngle * dir + (dir < 0 ? Math.PI : 0);
      ctx.save(); ctx.translate(0, ly - 60); ctx.rotate(Math.sin(t * 0.8) * 0.5 * dir);
      const bg = ctx.createLinearGradient(0, 0, dir * 1250, 0); bg.addColorStop(0, "rgba(255,224,160,0.55)"); bg.addColorStop(1, "rgba(255,224,160,0)");
      ctx.fillStyle = bg; ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(dir * 1250, -190); ctx.lineTo(dir * 1250, 170); ctx.lineTo(0, 20); ctx.closePath(); ctx.fill(); ctx.restore();
    }
    ctx.restore();
    ctx.save(); ctx.shadowColor = "#ffd48a"; ctx.shadowBlur = 60; circle(ctx, 0, ly - 60, 58, "rgba(255,228,170,0.95)"); ctx.restore();
  } else {
    // cracked dark lantern
    ctx.strokeStyle = "rgba(120,160,180,0.7)"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-20, ly - 96); ctx.lineTo(4, ly - 66); ctx.lineTo(-10, ly - 40); ctx.lineTo(18, ly - 16); ctx.stroke();
  }
  // keeper silhouette on gallery when requested
  ctx.restore();
}
function keeper(ctx, x, y, s, mode, t) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 2) * 2); ctx.scale(s, s);
  // coat silhouette
  ctx.fillStyle = "#12212b";
  ctx.beginPath(); ctx.moveTo(-44, 0); ctx.quadraticCurveTo(-58, -90, -26, -128); ctx.lineTo(26, -128); ctx.quadraticCurveTo(58, -90, 46, 0); ctx.closePath(); ctx.fill();
  // head + cap
  circle(ctx, 0, -150, 30, "#e9c9a8"); ctx.beginPath(); ctx.arc(0, -156, 32, Math.PI, 0); ctx.closePath(); ctx.fillStyle = "#13232d"; ctx.fill(); fillRR(ctx, -36, -160, 72, 12, 6, "#13232d");
  // beard
  ctx.fillStyle = "#d9d2c4"; ctx.beginPath(); ctx.ellipse(0, -124, 24, 18, 0, 0, Math.PI); ctx.fill();
  // arms / props
  if (mode === "fire") {
    ctx.strokeStyle = "#12212b"; ctx.lineWidth = 22; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(-30, -86); ctx.quadraticCurveTo(-86, -60, -70, 20); ctx.stroke();
    // torch/fire starter at hand
    circle(ctx, -70, 26, 8, "#ffcf7a");
  } else if (mode === "lantern") {
    ctx.strokeStyle = "#12212b"; ctx.lineWidth = 22; ctx.beginPath(); ctx.moveTo(34, -86); ctx.quadraticCurveTo(72, -40, 62, 10); ctx.stroke();
    const gl = rad(ctx, 62, 26, 2, 62, 26, 80, [[0, "rgba(255,207,122,0.8)"], [1, "rgba(255,207,122,0)"]]); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(62, 26, 80, 0, 6.28); ctx.fill();
    fillRR(ctx, 48, 6, 28, 36, 8, "#ffcf7a", "#0e1a22", 5);
  } else {
    ctx.strokeStyle = "#12212b"; ctx.lineWidth = 22; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(-32, -84); ctx.quadraticCurveTo(-62, -40, -44, 0); ctx.moveTo(32, -84); ctx.quadraticCurveTo(62, -40, 44, 0); ctx.stroke();
  }
  ctx.restore();
}
function cliffForeground(ctx, t, dawn) {
  // right promontory foreground dark cliff frames
  ctx.beginPath(); ctx.moveTo(880, 1960); ctx.quadraticCurveTo(860, 1500, 980, 1320); ctx.quadraticCurveTo(1060, 1220, 1120, 1200); ctx.lineTo(1120, 1960); ctx.closePath(); ctx.fillStyle = dawn ? "#1d2b33" : "#0e1c24"; ctx.fill(); ctx.strokeStyle = "#071116"; ctx.lineWidth = 9; ctx.stroke();
  // left low rocks
  ctx.beginPath(); ctx.moveTo(0, 1960); ctx.lineTo(0, 1710); ctx.quadraticCurveTo(160, 1640, 320, 1730); ctx.quadraticCurveTo(390, 1790, 400, 1960); ctx.closePath(); ctx.fillStyle = dawn ? "#1c2a32" : "#0d1b23"; ctx.fill(); ctx.strokeStyle = "#071116"; ctx.lineWidth = 9; ctx.stroke();
  // ink grass strokes
  for (let i = 0; i < 13; i++) { ctx.strokeStyle = "rgba(8,18,24,0.75)"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(20 + i * 26, 1720 - Math.sin(i) * 20); ctx.quadraticCurveTo(30 + i * 26, 1660, 44 + i * 26, 1630 - (i % 3) * 16); ctx.stroke(); }
}
function rain(ctx, t, strength = 1) {
  ctx.save(); ctx.strokeStyle = "rgba(190,220,240,0.22)"; ctx.lineWidth = 3; ctx.lineCap = "round";
  for (let i = 0; i < 110; i++) { const x = ((i * 197 + t * 520) % (W + 200)) - 100, y = ((i * 331 + t * 810) % (H + 100)) - 50; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 14 * strength, y + 44 * strength); ctx.stroke(); }
  ctx.restore();
}
export default {
  width: W, height: H,
  draw(ctx, t, T) {
    if (!CH.length) CH.push(...captionChunks(T, { perLine: 4, maxChars: 24 }));
    const [h0, h1] = sceneTimes(T, "hook"), [b0, b1] = sceneTimes(T, "body"), [b2_0, b2_1] = sceneTimes(T, "body2"), [f0, f1] = sceneTimes(T, "finish");
    const dawn = smooth(clamp((t - f0) / 9));
    const storm = lerp(1, 0.15, dawn);
    const camx = Math.sin(t * 0.22) * 16, camy = Math.cos(t * 0.18) * 8;
    // sky parallax (slow)
    layer(ctx, camx * 0.15, camy * 0.2, 1, () => sky(ctx, t, dawn));
    // distant clouds (2 layers)
    layer(ctx, camx * 0.3 + Math.sin(t * 0.08) * 40, camy * 0.3, 1, () => {
      cloudBlob(ctx, 260, 520, 440, 150, dawn ? "#f7c6a0" : "#18364c", dawn ? 0.55 : 0.7);
      cloudBlob(ctx, 840, 420, 520, 180, dawn ? "#f2b48e" : "#122b40", dawn ? 0.5 : 0.65);
      cloudBlob(ctx, 560, 300, 620, 190, dawn ? "#ffd9b0" : "#1d4058", dawn ? 0.4 : 0.6);
    });
    // moon / sun
    layer(ctx, camx * 0.22, camy * 0.2, 1, () => {
      if (!dawn) { const gl = rad(ctx, 240, 300, 10, 240, 300, 230, [[0, "rgba(220,235,250,0.35)"], [1, "rgba(220,235,250,0)"]]); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(240, 300, 230, 0, 6.28); ctx.fill(); circle(ctx, 240, 300, 58, "#e6eef8"); circle(ctx, 260, 286, 46, dawn ? "#000" : "#17314a"); }
    });
    // distant sea & ships
    layer(ctx, camx * 0.45, camy * 0.35, 1, () => {
      sea(ctx, t, dawn, storm);
      // three ships in distance (moving in finish)
      const sailT = easeOut(clamp((t - f0 - 1.5) / 16));
      if (t < b2_0) { ship(ctx, 230, 1240, 0.32, 1, true, t); ship(ctx, 420, 1260, 0.28, 1, false, t); ship(ctx, 130, 1300, 0.25, 1, true, t); }
      else if (t < f0) { /* during fire, ships tiny at horizon */ ship(ctx, 180, 1130, 0.2, 1, false, t); ship(ctx, 320, 1138, 0.19, 1, false, t); ship(ctx, 90, 1144, 0.18, 1, false, t); }
      else { ship(ctx, 220 + sailT * 240, 1280 - sailT * 30, 0.42, 1, true, t); ship(ctx, 520 + sailT * 120, 1320 - sailT * 24, 0.36, 1, true, t); ship(ctx, 830 + sailT * 60, 1360 - sailT * 18, 0.32, 1, true, t); }
    });
    // mid: lighthouse promontory (right side)
    layer(ctx, camx * 0.75, camy * 0.5, 1, () => {
      const lt = t < b0 ? 0 : t < b2_0 ? 0 : t < f0 ? 0 : 1;
      const keepT = smooth(clamp((t - f0) / 4));
      lighthouse(ctx, 770, 1420, 0.92, t >= f0 + 0.5, t);
      // bonfire on gallery in body2
      if (t >= b2_0 && t < f0 + 1.0) {
        const fp = easeOut(clamp((t - b2_0 - 1.6) / 2.2));
        const fx = 770, fy = 1420 - 760 * 0.92 - 50; // near gallery
        // keeper on gallery edge
        keeper(ctx, fx - 96, fy + 8, 0.62, "fire", t);
        // tar/driftwood pile + fire
        fillRR(ctx, fx - 26, fy + 2, 96, 18, 8, "#231a14");
        const gx = fx + 26, gy = fy - 8;
        ctx.save(); ctx.globalAlpha = fp; ctx.shadowColor = "#ff9d3c"; ctx.shadowBlur = 60;
        for (let i = 0; i < 4; i++) { const fa = Math.sin(t * 9 + i * 1.7 + 1) * 0.2; const h = (44 + i * 22) * fp * (1 + 0.15 * Math.sin(t * 11 + i)); ctx.save(); ctx.translate(gx + (i - 1.5) * 16, gy); ctx.rotate(fa); ctx.fillStyle = ["#ff7a2f", "#ff9d3c", "#ffc25e", "#ffe39a"][i]; ctx.beginPath(); ctx.moveTo(-16, 0); ctx.quadraticCurveTo(-24, -h * 0.55, 0, -h); ctx.quadraticCurveTo(24, -h * 0.55, 16, 0); ctx.closePath(); ctx.fill(); ctx.restore(); }
        ctx.restore();
        // big warm glow
        const gl = rad(ctx, gx, gy - 30, 10, gx, gy - 30, 400, [[0, `rgba(255,180,90,${0.55 * fp})`], [0.5, `rgba(255,150,70,${0.18 * fp})`], [1, "rgba(255,150,70,0)"]]); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(gx, gy - 30, 400, 0, 6.28); ctx.fill();
        // sparks
        for (let i = 0; i < 20; i++) { const u = ((t * 0.5 + i * 0.17) % 1); const sx = gx + Math.sin(i * 3.1 + t * 2) * 46 * (0.4 + u), sy = gy - 30 - u * 260; ctx.globalAlpha = (1 - u) * fp; circle(ctx, sx, sy, 2.6 + (i % 2), "#ffd98a"); } ctx.globalAlpha = 1;
      }
      // keeper on gallery in finish, relighting/watching
      if (t >= f0 + 0.8) { keeper(ctx, 720, 1420 - 760 * 0.92 + 8, 0.55, "lantern", t); }
      // dawn keeper at cliff door body
      if (t >= b0 && t < b2_0) { keeper(ctx, 470, 1460, 0.9, "lantern", t); const gl = rad(ctx, 520, 1470, 4, 520, 1470, 170, [[0, `rgba(255,207,122,${0.5 * prog(t, b0, 2)})`], [1, "rgba(255,207,122,0)"]]); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(520, 1470, 170, 0, 6.28); ctx.fill(); }
    });
    // foreground cliff frame
    layer(ctx, camx * 1.1, camy * 0.7, 1, () => cliffForeground(ctx, t, dawn));
    // rain
    if (storm > 0.05) layer(ctx, camx * 1.2, camy * 0.8, 1, () => rain(ctx, t, storm));
    // lightning flashes in hook
    if (t < b0) { const fl = Math.max(0, Math.sin(t * 1.7) - 0.96) * 20; if (fl > 0.05) { ctx.fillStyle = `rgba(210,230,255,${Math.min(0.5, fl * 0.25)})`; ctx.fillRect(0, 0, W, H); } }
    // vignette & grain
    const vg = rad(ctx, 540, 900, 460, 540, 980, 1180, [[0, "rgba(0,0,0,0)"], [0.75, "rgba(0,0,0,0.14)"], [1, "rgba(4,10,16,0.62)"]]); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalAlpha = 0.06; const r = (i => () => (i = (i * 16807) % 2147483647) / 2147483647)(99); for (let i = 0; i < 260; i++) { ctx.fillStyle = r() > 0.5 ? "#fff" : "#000"; ctx.fillRect(r() * W, r() * H, 2, 2); } ctx.restore();
    // chapter/title overlay top-left
    ctx.save(); ctx.globalAlpha = 0.9;
    fillRR(ctx, 54, 70, 336, 58, 29, "rgba(7,16,24,0.65)", "rgba(242,232,213,0.25)", 2);
    text(ctx, "THE LIGHTHOUSE KEEPER", 222, 108, { font: "700 24px SerifB", color: "#f2e8d5", align: "center" });
    ctx.restore();
    // finish quote + end card
    if (t >= f0 + 2.0) {
      const qp = easeOut(clamp((t - f0 - 2.0) / 1.4));
      ctx.save(); ctx.globalAlpha = qp;
      const gp = lin(ctx, 0, 700, 0, 1040, [[0, "rgba(0,0,0,0)"], [0.4, "rgba(3,10,16,0.55)"], [1, "rgba(3,10,16,0.1)"]]); ctx.fillStyle = gp; ctx.fillRect(0, 700, W, 420);
      text(ctx, "“The light is supposed", W / 2, 830, { font: "600 54px SerifI", color: "#f8eedc", align: "center" });
      text(ctx, "to be there.”", W / 2, 906, { font: "600 54px SerifI", color: "#f8eedc", align: "center" });
      const q2 = easeOut(clamp((t - wordTime(T, "still") + 1.2) / 0.8));
      if (q2 > 0) { ctx.globalAlpha = qp * q2; text(ctx, "GULL POINT · 1893", W / 2, 966, { font: "600 24px JBMono", color: hexA("#f2e8d5", 0.72), align: "center" }); }
      ctx.restore();
    }
    if (t >= f0 + 5.5) {
      const ep = easeOut(clamp((t - f0 - 5.5) / 1.2));
      ctx.save(); ctx.globalAlpha = ep;
      fillRR(ctx, 140, 1190, 800, 128, 26, "rgba(6,16,24,0.8)", "rgba(242,232,213,0.35)", 2.5);
      text(ctx, "THE LIGHTHOUSE KEEPER", 540, 1248, { font: "700 40px SerifB", color: "#fff6e4", align: "center" });
      text(ctx, "A ZELVA-STYLE PARALLAX STORY DEMO", 540, 1290, { font: "600 20px JBMono", color: hexA("#f2e8d5", 0.7), align: "center" });
      ctx.restore();
    }
    drawCaptions(ctx, t, CH, { x: 540, y: 1735, font: "600 40px SerifB", color: "#fbf3e4", bg: "rgba(7,17,26,0.78)", bgStroke: "rgba(242,232,213,0.22)", hiBg: "#ffd28a", hiText: "#1a1206", padX: 24, padY: 14, radius: 12, maxW: 990 });
  }
};

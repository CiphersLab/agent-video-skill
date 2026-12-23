// Native Canvas 2D demo renderer (fast Skia rendering -> ffmpeg mux).
// Usage:
//   node lib/render.mjs <skill>                 full render -> out/<skill>-60s.mp4
//   node lib/render.mjs <skill> --snap=2,12,30  QA stills -> qa/<skill>_<t>.jpg
//   node lib/render.mjs <skill> --from=0 --to=90 --silent  partial / no audio test clip
import { createCanvas } from "@napi-rs/canvas";
import fs from "fs";
import path from "path";
import { spawn } from "child_process";
import { once } from "events";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const skill = args.find(a => !a.startsWith("--"));
if (!skill) { console.error("usage: node lib/render.mjs <skill> [--snap=...]"); process.exit(1); }
const opts = Object.fromEntries(args.filter(a => a.startsWith("--")).map(a => { const [k, v] = a.replace(/^--/, "").split("="); return [k, v ?? true]; }));
const demoDir = path.join(ROOT, "demos", skill);
const timings = JSON.parse(fs.readFileSync(path.join(demoDir, "audio", "timings.json"), "utf8"));
const mod = await import(path.join(demoDir, "visual.mjs"));
const V = mod.default;
const W = V.width, H = V.height, FPS = V.fps || 30;
const DUR = timings.duration;
const TOTAL = Math.round(DUR * FPS);
const canvas = createCanvas(W, H);
const ctx = canvas.getContext("2d");

function drawFrame(i) {
  const t = i / FPS;
  ctx.save();
  try { V.draw(ctx, t, timings); } catch (e) { ctx.restore(); throw e; }
  ctx.restore();
}

if (opts.snap) {
  const qaDir = path.join(ROOT, "qa"); fs.mkdirSync(qaDir, { recursive: true });
  const times = String(opts.snap).split(",").map(Number);
  for (const t of times) {
    const i = Math.min(TOTAL - 1, Math.round(t * FPS));
    drawFrame(i);
    const f = path.join(qaDir, `${skill}_${t.toFixed(1).padStart(5, "0")}.jpg`);
    fs.writeFileSync(f, canvas.toBuffer("image/jpeg", 92));
    console.log("snap", f);
  }
  process.exit(0);
}

const from = opts.from != null ? parseInt(opts.from, 10) : 0;
const to = opts.to != null ? Math.min(TOTAL, parseInt(opts.to, 10)) : TOTAL;
const outDir = path.join(ROOT, "out"); fs.mkdirSync(outDir, { recursive: true });
const outFile = opts.out ? path.resolve(ROOT, opts.out) : path.join(outDir, `${skill}-60s.mp4`);
const mixFile = path.join(demoDir, "audio", "mix.wav");
const extraFilters = V.filters ? "," + V.filters : "";
const silent = opts.silent === true || !fs.existsSync(mixFile);
const ffArgs = ["-y", "-hide_banner", "-loglevel", "error",
  "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-"];
if (!silent) ffArgs.push("-i", mixFile);
ffArgs.push("-vf", `scale=${W}:${H}:flags=lanczos,format=yuv420p${extraFilters}`,
  "-c:v", "libx264", "-preset", opts.preset || "medium", "-crf", String(opts.crf || 18), "-profile:v", "high",
  "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709");
if (!silent) ffArgs.push("-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2");
else ffArgs.push("-an");
ffArgs.push("-t", ((to - from) / FPS).toFixed(4), "-movflags", "+faststart", outFile);
const ff = spawn("ffmpeg", ffArgs, { stdio: ["pipe", "inherit", "inherit"] });
let ffErr = null; ff.stdin.on("error", e => { ffErr = e; });
const t0 = Date.now();
for (let i = from; i < to; i++) {
  drawFrame(i);
  const buf = canvas.toBuffer("image/jpeg", 95);
  if (!ff.stdin.write(buf)) await once(ff.stdin, "drain");
  if ((i - from) % 150 === 0) {
    const el = (Date.now() - t0) / 1000, done = i - from + 1;
    console.log(`[${skill}] frame ${i}/${to - 1} ${(done / Math.max(el, .01)).toFixed(1)} fps  eta ${(((to - 1 - i) / Math.max(done / Math.max(el, .01), .01))).toFixed(0)}s`);
  }
  if (ffErr) { console.error("ffmpeg stdin error", ffErr); break; }
}
ff.stdin.end();
const [code] = await once(ff, "close");
if (code !== 0) { console.error("ffmpeg exited", code); process.exit(code || 1); }
console.log(`[${skill}] done ${to - from} frames in ${((Date.now() - t0) / 1000).toFixed(1)}s -> ${outFile}`);

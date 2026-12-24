#!/usr/bin/env node
// Stage 6 — mux captured frames + mastered audio into the final MP4 and verify it.
//
//   npm run encode            (or: npm run deliver → render + encode --clean → auto-purge temp files)
//   node scripts/encode.mjs [--out=out/video.mp4] [--crf=18] [--preset=medium] [--frames-dir=frames] [--silent]
//
// Reads frames/meta.json (written by render.mjs) and uses audio/mix.wav when present.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { PROJECT_ROOT, getArg, readProject, slugify } from "./lib/browser.mjs";

function fail(msg) {
  console.error(`ERROR: ${msg}`);
  process.exit(1);
}

const project = readProject();
const framesDir = path.resolve(PROJECT_ROOT, getArg("frames-dir", "frames"));
const metaPath = path.join(framesDir, "meta.json");
if (!fs.existsSync(metaPath)) fail(`No captured frames found (${path.relative(PROJECT_ROOT, metaPath)}) — run node scripts/render.mjs first.`);
const meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
const frames = Number(meta.frames) || 0;
if (!frames) fail("frames/meta.json has 0 frames.");
for (let i = 0; i < frames; i++) {
  const f = path.join(framesDir, `frame_${String(i).padStart(5, "0")}.jpg`);
  if (!fs.existsSync(f)) fail(`Missing frame ${path.relative(PROJECT_ROOT, f)} — re-run render.mjs.`);
}

const fps = Number(meta.fps) || 30;
const width = Number(meta.width);
const height = Number(meta.height);
const duration = frames / fps;
const outArg = getArg("out", null);
const fileBase = slugify(project.slug || project.title || "video");
const outFile = path.resolve(PROJECT_ROOT, outArg || path.join("out", `${fileBase}.mp4`));
fs.mkdirSync(path.dirname(outFile), { recursive: true });

const audioCandidates = [getArg("audio", null), path.join(PROJECT_ROOT, "audio", "mix.wav")].filter(Boolean);
const audioPath = getArg("silent", null) ? null : audioCandidates.find((p) => fs.existsSync(path.resolve(PROJECT_ROOT, p))) || null;

const crf = String(getArg("crf", "18"));
const preset = String(getArg("preset", "medium"));
const ffArgs = [
  "-y",
  "-hide_banner",
  "-loglevel",
  "error",
  "-framerate",
  String(fps),
  "-start_number",
  "0",
  "-i",
  path.join(framesDir, "frame_%05d.jpg"),
];
if (audioPath) ffArgs.push("-i", path.resolve(PROJECT_ROOT, audioPath));
ffArgs.push(
  "-vf",
  `scale=${width}:${height}:flags=lanczos,format=yuv420p`,
  "-c:v",
  "libx264",
  "-preset",
  preset,
  "-crf",
  crf,
  "-profile:v",
  "high",
  "-color_range",
  "tv",
  "-colorspace",
  "bt709",
  "-color_primaries",
  "bt709",
  "-color_trc",
  "bt709",
);
if (audioPath) ffArgs.push("-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2");
else ffArgs.push("-an");
ffArgs.push("-t", duration.toFixed(4), "-movflags", "+faststart", outFile);

console.log(
  `[encode] ${frames} frames @ ${fps} fps (${duration.toFixed(2)}s) · ${width}x${height} · audio: ${audioPath ? path.relative(PROJECT_ROOT, audioPath) : "none (silent)"}`,
);
const enc = spawnSync("ffmpeg", ffArgs, { encoding: "utf8" });
if (enc.error) fail(`ffmpeg not found or failed to start: ${enc.error.message}`);
if (enc.status !== 0) fail(`ffmpeg exited ${enc.status}: ${(enc.stderr || "").trim()}`);

// Verify the encoded file with ffprobe.
const probe = spawnSync(
  "ffprobe",
  [
    "-v",
    "error",
    "-show_entries",
    "format=duration,size,bit_rate:stream=index,codec_type,codec_name,width,height,r_frame_rate,nb_frames,sample_rate,channels",
    "-of",
    "json",
    outFile,
  ],
  { encoding: "utf8" },
);
if (probe.status !== 0) fail(`ffprobe failed: ${(probe.stderr || "").trim()}`);
let info;
try {
  info = JSON.parse(probe.stdout);
} catch {
  fail("Could not parse ffprobe output.");
}
const streams = info.streams || [];
const v = streams.find((s) => s.codec_type === "video");
const a = streams.find((s) => s.codec_type === "audio");
const fmt = info.format || {};
const probeDuration = Number(fmt.duration);
const problems = [];
if (!v) problems.push("no video stream");
if (v && v.codec_name !== "h264") problems.push(`video codec ${v.codec_name} (expected h264)`);
if (v && (Number(v.width) !== width || Number(v.height) !== height)) {
  problems.push(`resolution ${v.width}x${v.height} (expected ${width}x${height})`);
}
if (Math.abs(probeDuration - duration) > 0.15) {
  problems.push(`duration ${probeDuration.toFixed(2)}s (expected ~${duration.toFixed(2)}s)`);
}
if (audioPath && !a) problems.push("audio stream missing");

const verify = {
  file: path.relative(PROJECT_ROOT, outFile),
  ok: problems.length === 0,
  problems,
  expected: { width, height, fps, frames, duration: Number(duration.toFixed(4)), audio: audioPath ? path.relative(PROJECT_ROOT, audioPath) : null },
  probe: {
    duration: probeDuration,
    sizeBytes: Number(fmt.size),
    bitRate: Number(fmt.bit_rate),
    video: v ? { codec: v.codec_name, width: v.width, height: v.height, r_frame_rate: v.r_frame_rate, nb_frames: v.nb_frames } : null,
    audio: a ? { codec: a.codec_name, sample_rate: a.sample_rate, channels: a.channels } : null,
  },
};
const verifyFile = outFile.replace(/\.mp4$/i, "") + ".verify.json";
fs.writeFileSync(verifyFile, JSON.stringify(verify, null, 2) + "\n");

if (problems.length) fail(`verification failed: ${problems.join("; ")}`);
console.log(
  `[encode] ✓ ${verify.file} · ${probeDuration.toFixed(2)}s · ${width}x${height} · ${(Number(fmt.size) / 1e6).toFixed(2)} MB · ` +
    `video ${v.codec_name} @ ${v.r_frame_rate} · audio ${a ? `${a.codec_name} ${a.sample_rate}Hz ${a.channels}ch` : "none"}`,
);
console.log(`[encode] verify → ${path.relative(PROJECT_ROOT, verifyFile)}`);

// --clean (or DELIVER_CLEAN=1): after a verified delivery, purge temporary build artifacts.
// Kept deliverables: out/ (mp4 + verify.json + contact sheet), qa/, audio/mix.wav, audio/timings_raw.json,
// audio/scene*.wav, sources, README, approval.json.
if ((getArg("clean", null) || process.env.DELIVER_CLEAN === "1") && verify.ok) {
  const tempPaths = [framesDir, path.join(PROJECT_ROOT, "dist"), path.join(PROJECT_ROOT, "scripts", "__pycache__"), path.join(PROJECT_ROOT, "audio", ".tts_cache")];
  let freed = 0;
  for (const p of tempPaths) {
    if (!fs.existsSync(p)) continue;
    try {
      const r = spawnSync("du", ["-sk", p], { encoding: "utf8" });
      freed += (Number((r.stdout || "0").split(/\s+/)[0]) || 0) * 1024;
      fs.rmSync(p, { recursive: true, force: true });
    } catch {}
  }
  console.log(`[encode] clean ✓ removed temporary build artifacts (${(freed / 1048576).toFixed(1)} MB) — deliverables kept: out/, qa/, audio/mix.wav, audio/timings_raw.json`);
}

#!/usr/bin/env node
// Stage 4/6 — deterministic capture via headless Chrome + Vite.
//
//   node scripts/render.mjs --brand=<slug>          capture all frames -> frames/frame_00000.jpg...
//   node scripts/render.mjs --snap=2,10,24          QA stills -> qa/<slug>_<t>s.jpg
//   options: --from=<frame> --to=<frame> --frames-dir=<dir> (partial clips / custom dirs)
//
// After capture run `npm run encode` (scripts/encode.mjs) to mux frames + audio/mix.wav.
import fs from "node:fs";
import path from "node:path";
import {
  PROJECT_ROOT,
  getArg,
  readProject,
  parseResolution,
  slugify,
  decodeDataUrl,
  launchBrowser,
  startServer,
  openApp,
} from "./lib/browser.mjs";

const project = readProject();
const brand = getArg("brand", project.brand_kit || "lime-studio");
const snapArg = getArg("snap", null);
const { W, H } = parseResolution(project);

let exitCode = 0;
let browser = null;
let server = null;

try {
  const started = await startServer();
  server = started.server;
  browser = await launchBrowser();
  const { page, errors } = await openApp(browser, { url: started.url, render: true, brand, width: W, height: H });
  const meta = await page.evaluate(() => window.__META);
  const fileBase = slugify(project.slug || project.title || "video");

  if (snapArg) {
    const times = String(snapArg)
      .split(",")
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n >= 0);
    if (!times.length) throw new Error("--snap expects comma-separated seconds, e.g. --snap=2,10,24");
    const qaDir = path.join(PROJECT_ROOT, "qa");
    fs.mkdirSync(qaDir, { recursive: true });
    console.log(`[snap] brand kit: ${meta.brand_kit} · ${meta.width}x${meta.height} @ ${meta.fps} fps · ${meta.duration.toFixed(2)}s`);
    for (const time of times) {
      const t = Math.min(meta.duration, time);
      const dataUrl = await page.evaluate((v) => window.captureAt(v), t);
      const file = path.join(qaDir, `${fileBase}_${t.toFixed(2).padStart(6, "0")}s.jpg`);
      fs.writeFileSync(file, decodeDataUrl(dataUrl));
      console.log(`snap ${path.relative(PROJECT_ROOT, file)}  (t=${t.toFixed(2)}s)`);
    }
    if (errors.length) throw new Error(`Browser reported errors:\n${errors.join("\n")}`);
    console.log("[snap] done");
  } else {
    const total = meta.frames;
    const from = Math.max(0, parseInt(getArg("from", "0"), 10) || 0);
    let to = getArg("to", null) != null ? parseInt(getArg("to", null), 10) : total;
    to = Math.min(total, Math.max(from + 1, to));
    const framesDir = path.resolve(PROJECT_ROOT, getArg("frames-dir", "frames"));
    fs.rmSync(framesDir, { recursive: true, force: true });
    fs.mkdirSync(framesDir, { recursive: true });
    console.log(
      `[render] brand kit: ${meta.brand_kit} · ${meta.width}x${meta.height} @ ${meta.fps} fps · frames ${from}..${to - 1} (${to - from}/${total})`,
    );
    const t0 = Date.now();
    for (let i = from; i < to; i++) {
      const dataUrl = await page.evaluate((idx) => window.captureFrame(idx), i);
      const file = path.join(framesDir, `frame_${String(i - from).padStart(5, "0")}.jpg`);
      fs.writeFileSync(file, decodeDataUrl(dataUrl));
      if ((i - from) % 150 === 0 || i === to - 1) {
        const done = i - from + 1;
        const rate = done / Math.max(0.001, (Date.now() - t0) / 1000);
        console.log(`[render] frame ${done}/${to - from}  ${rate.toFixed(1)} fps  eta ${Math.max(0, Math.round((to - from - done) / Math.max(rate, 0.01)))}s`);
      }
    }
    if (errors.length) throw new Error(`Browser reported errors:\n${errors.join("\n")}`);
    const outMeta = {
      ...meta,
      frames: to - from,
      frameStart: from,
      sourceFrames: total,
      framesDir: path.relative(PROJECT_ROOT, framesDir) || ".",
    };
    fs.writeFileSync(path.join(framesDir, "meta.json"), JSON.stringify(outMeta, null, 2) + "\n");
    console.log(
      `[render] wrote ${to - from} frames in ${((Date.now() - t0) / 1000).toFixed(1)}s → ${path.relative(PROJECT_ROOT, framesDir)}/  (next: npm run encode)`,
    );
  }
} catch (e) {
  console.error(`ERROR: ${e.message || e}`);
  exitCode = 1;
} finally {
  if (browser) await browser.close().catch(() => {});
  if (server) await server.close().catch(() => {});
}
process.exit(exitCode);

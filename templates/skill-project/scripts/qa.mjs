#!/usr/bin/env node
// Stage 4/5 QA harness — headless checks before the approval gate:
//   - 0 console / page errors on the capture and preview routes
//   - window.DirectorTimeline.setTime() forward + reverse seeking is deterministic
//   - scene jump buttons/API land exactly on scene starts
//   - preview panel mounts, play advances time, colour changes gate approval,
//     reset re-enables approval
// Writes beat stills + qa/report.json and exits non-zero on any failure.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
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
const { W, H } = parseResolution(project);
const hash = (s) => crypto.createHash("sha256").update(String(s)).digest("hex").slice(0, 16);

let exitCode = 0;
let browser = null;
let server = null;

try {
  const started = await startServer();
  server = started.server;
  browser = await launchBrowser();
  const fileBase = slugify(project.slug || project.title || "video");
  const qaDir = path.join(PROJECT_ROOT, "qa");
  fs.mkdirSync(qaDir, { recursive: true });

  // ---- capture route: determinism + scene jumps -----------------------------
  const {
    page,
    errors: renderErrors,
  } = await openApp(browser, { url: started.url, render: true, brand, width: W, height: H });
  const meta = await page.evaluate(() => window.__META);
  const fps = meta.fps;
  const totalFrames = meta.frames;
  const frameAt = (time) => Math.max(0, Math.min(totalFrames - 1, Math.round(time * fps)));
  const scenes = await page.evaluate(() => window.DirectorTimeline.scenes);

  const sampleSet = new Set([
    0,
    totalFrames - 1,
    frameAt(meta.duration * 0.25),
    frameAt(meta.duration * 0.5),
    frameAt(meta.duration * 0.75),
  ]);
  const stillFrames = new Map();
  for (const [i, sc] of scenes.entries()) {
    const startF = frameAt(sc.start + 0.08);
    const midT = sc.start + Math.max(0.15, (sc.speech_end - sc.start) * 0.55);
    const midF = frameAt(midT);
    sampleSet.add(startF);
    sampleSet.add(midF);
    stillFrames.set(midF, `${String(i + 1).padStart(2, "0")}_${sc.id}`);
  }
  const sampleFrames = [...sampleSet].filter((f) => f >= 0 && f < totalFrames).sort((a, b) => a - b);

  const forward = new Map();
  const stillsWritten = [];
  for (const idx of sampleFrames) {
    const dataUrl = await page.evaluate((i) => window.captureFrame(i), idx);
    forward.set(idx, hash(dataUrl));
    if (stillFrames.has(idx)) {
      const file = path.join(qaDir, `${fileBase}_beat${stillFrames.get(idx)}.jpg`);
      fs.writeFileSync(file, decodeDataUrl(dataUrl));
      stillsWritten.push(path.relative(PROJECT_ROOT, file));
    }
  }
  const reverseMismatches = [];
  for (const idx of [...sampleFrames].reverse()) {
    const dataUrl = await page.evaluate((i) => window.captureFrame(i), idx);
    if (hash(dataUrl) !== forward.get(idx)) reverseMismatches.push(idx);
  }

  const jumpResults = await page.evaluate(() => {
    const dt = window.DirectorTimeline;
    return dt.scenes.map((sc, i) => {
      dt.seekScene(i);
      return { id: sc.id, expected: sc.start, actual: dt.getTime() };
    });
  });
  const jumpMismatches = jumpResults.filter((r) => Math.abs(r.expected - r.actual) > 1e-3);
  await page.evaluate(() => window.DirectorTimeline.setTime(0));
  await page.waitForTimeout(100);
  await page.close();

  // ---- preview route: Stage 5 controls smoke test ----------------------------
  const {
    page: preview,
    errors: previewErrors,
  } = await openApp(browser, { url: started.url, render: false, brand });
  const controlCounts = await preview.evaluate(() => ({
    sceneButtons: document.querySelectorAll("#scene-jumps .scene-btn").length,
    colorPickers: document.querySelectorAll('#pickers input[type="color"]').length,
    kitOptions: document.querySelectorAll("#kit-select option").length,
    hasScrubber: !!document.querySelector("#scrubber"),
    hasApprove: !!document.querySelector("#btn-approve"),
    hasSave: !!document.querySelector("#btn-save"),
    hasPlay: !!document.querySelector("#btn-play"),
  }));

  const before = await preview.evaluate(() => window.DirectorTimeline.getTime());
  await preview.click("#btn-play");
  await preview.waitForTimeout(420);
  await preview.click("#btn-play");
  const after = await preview.evaluate(() => window.DirectorTimeline.getTime());

  await preview.$eval('#pickers input[type="color"]', (el) => {
    el.value = "#ff00aa";
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });
  const dirtyVisible = await preview.isVisible("#dirty-flag");
  const approveDisabledWhileDirty = await preview.isDisabled("#btn-approve");
  await preview.click("#btn-reset");
  const approveEnabledAfterReset = await preview.isEnabled("#btn-approve");
  await preview.waitForTimeout(100);
  await preview.close();

  const controlsOk =
    controlCounts.sceneButtons === meta.scenes.length &&
    controlCounts.colorPickers >= 12 &&
    controlCounts.kitOptions >= 1 &&
    controlCounts.hasScrubber &&
    controlCounts.hasApprove &&
    controlCounts.hasSave &&
    controlCounts.hasPlay;
  const playAdvanced = after > before + 0.05;

  const checks = {
    consoleErrors: { render: renderErrors, preview: previewErrors },
    determinism: { framesChecked: sampleFrames.length, mismatches: reverseMismatches },
    sceneJumps: { ok: jumpMismatches.length === 0, details: jumpResults },
    preview: {
      controls: controlCounts,
      controlsOk,
      playAdvanced,
      dirtyFlagOnColourChange: dirtyVisible,
      approveDisabledWhileDirty,
      approveEnabledAfterReset,
    },
  };
  const ok =
    renderErrors.length === 0 &&
    previewErrors.length === 0 &&
    reverseMismatches.length === 0 &&
    jumpMismatches.length === 0 &&
    controlsOk &&
    playAdvanced &&
    dirtyVisible &&
    approveDisabledWhileDirty &&
    approveEnabledAfterReset;

  const report = {
    ok,
    checkedAt: new Date().toISOString(),
    title: project.title,
    brand_kit: meta.brand_kit,
    meta: {
      width: meta.width,
      height: meta.height,
      fps: meta.fps,
      duration: meta.duration,
      frames: meta.frames,
      provider: meta.provider,
      estimatedTimings: meta.estimated,
    },
    checks,
    stills: stillsWritten,
  };
  fs.writeFileSync(path.join(qaDir, "report.json"), JSON.stringify(report, null, 2) + "\n");

  console.log(`[qa] brand kit: ${meta.brand_kit} · ${meta.width}x${meta.height} @ ${meta.fps} fps · ${meta.duration.toFixed(2)}s · ${meta.frames} frames`);
  console.log(`[qa] console errors: render=${renderErrors.length} preview=${previewErrors.length}`);
  console.log(`[qa] forward/reverse determinism: ${sampleFrames.length - reverseMismatches.length}/${sampleFrames.length} frames match`);
  console.log(`[qa] scene jumps: ${jumpMismatches.length === 0 ? "ok" : `FAIL (${jumpMismatches.length})`}`);
  console.log(
    `[qa] preview: controls=${controlsOk ? "ok" : "FAIL"} play=${playAdvanced ? "ok" : "FAIL"} dirty-gate=${dirtyVisible && approveDisabledWhileDirty ? "ok" : "FAIL"} reset=${approveEnabledAfterReset ? "ok" : "FAIL"}`,
  );
  console.log(`[qa] stills: ${stillsWritten.length} → qa/ · report: qa/report.json`);
  if (!ok) {
    for (const e of [...renderErrors, ...previewErrors]) console.error("  -", e);
    if (reverseMismatches.length) console.error("  - non-deterministic frames:", reverseMismatches.join(", "));
  }
  console.log(ok ? "[qa] PASS" : "[qa] FAIL");
  exitCode = ok ? 0 : 1;
} catch (e) {
  console.error(`ERROR: ${e.message || e}`);
  exitCode = 1;
} finally {
  if (browser) await browser.close().catch(() => {});
  if (server) await server.close().catch(() => {});
}
process.exit(exitCode);

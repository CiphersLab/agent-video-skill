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

// ---- script fidelity: script-source.md must match scenes.json verbatim ----
function tokensOf(s) {
  return String(s || "")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean);
}

function readScriptSource(file) {
  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
  // If the file has section headings (## ...), compare only the body under them
  // (skips the H1 title + any explanatory preamble); otherwise use every non-heading line.
  const hasSectionHeadings = lines.some((l) => /^#{2,6}\s/.test(l.trim()));
  const body = [];
  let started = !hasSectionHeadings;
  for (const raw of lines) {
    const line = raw.trim();
    if (/^#{1,6}\s/.test(line)) {
      if (/^#{2,6}\s/.test(line)) started = true;
      continue;
    }
    if (!started || !line) continue;
    body.push(line);
  }
  return body.join(" ");
}

function checkScriptFidelity() {
  const sourcePath = path.join(PROJECT_ROOT, "script-source.md");
  if (!fs.existsSync(sourcePath)) return { ok: true, skipped: true, source: null };
  try {
    const parsed = JSON.parse(fs.readFileSync(path.join(PROJECT_ROOT, "scenes.json"), "utf8"));
    const sceneList = Array.isArray(parsed) ? parsed : parsed.scenes || [];
    const expected = tokensOf(readScriptSource(sourcePath));
    const actual = tokensOf(sceneList.map((s) => s?.text || "").join(" "));
    let diff = -1;
    for (let i = 0; i < Math.max(expected.length, actual.length); i++) {
      if (expected[i] !== actual[i]) {
        diff = i;
        break;
      }
    }
    if (diff === -1) return { ok: true, source: "script-source.md", words: expected.length, sceneWords: actual.length };
    return {
      ok: false,
      source: "script-source.md",
      words: expected.length,
      sceneWords: actual.length,
      firstDiff: {
        word: diff,
        expected: expected[diff] ?? null,
        actual: actual[diff] ?? null,
        expectedContext: expected.slice(Math.max(0, diff - 4), diff + 5).join(" "),
        actualContext: actual.slice(Math.max(0, diff - 4), diff + 5).join(" "),
      },
    };
  } catch (e) {
    return { ok: false, source: "script-source.md", error: e.message };
  }
}

// ---- audio QA: loudness, peak, bed-under-VO level, harshness, clipping ----
function checkAudio() {
  const reportPath = path.join(PROJECT_ROOT, "audio", "audio_report.json");
  if (!fs.existsSync(reportPath)) return { ok: true, skipped: true, source: null };
  try {
    const r = JSON.parse(fs.readFileSync(reportPath, "utf8"));
    const problems = [];
    const lufs = r?.loudness?.integratedLufs;
    const tp = r?.loudness?.truePeakDbfs;
    const bedDb = r?.stems?.bedUnderVoDb;
    const harsh = r?.spectral?.bed?.highBandRatio;
    if (typeof lufs !== "number" || lufs < -15 || lufs > -13) problems.push(`integrated loudness ${lufs} LUFS outside -15..-13`);
    if (typeof tp !== "number" || tp > -1.0) problems.push(`true peak ${tp} dBFS above -1.0`);
    if (typeof bedDb !== "number" || bedDb < -24 || bedDb > -14) problems.push(`bed under VO ${bedDb} dB outside -24..-14`);
    if (typeof harsh !== "number" || harsh > 0.35) problems.push(`bed high-band ratio ${harsh} above 0.35 (harsh mix)`);
    if ((r.clippingSamples ?? 0) > 0) problems.push(`${r.clippingSamples} clipped samples`);
    if ((r.dcOffset ?? 0) > 0.005) problems.push(`DC offset ${r.dcOffset}`);
    return {
      ok: problems.length === 0,
      skipped: false,
      source: "audio/audio_report.json",
      integratedLufs: lufs ?? null,
      truePeakDbfs: tp ?? null,
      lra: r?.loudness?.lra ?? null,
      bedUnderVoDb: bedDb ?? null,
      bedHighBandRatio: harsh ?? null,
      bedCentroidHz: r?.spectral?.bed?.centroidHz ?? null,
      clippingSamples: r.clippingSamples ?? null,
      dcOffset: r.dcOffset ?? null,
      problems,
    };
  } catch (e) {
    return { ok: false, skipped: false, source: "audio/audio_report.json", error: e.message };
  }
}

// ---- real-image assets: manifest + decoded preload ----
function checkImageAssets() {
  const dir = path.join(PROJECT_ROOT, "assets", "images");
  const manifestPath = path.join(dir, "images.json");
  if (!fs.existsSync(manifestPath)) return { ok: true, skipped: true, reason: "no assets/images/images.json" };
  try {
    const raw = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    const list = Array.isArray(raw)
      ? raw
      : Array.isArray(raw.images)
        ? raw.images
        : Object.entries(raw).map(([id, v]) => (typeof v === "string" ? { id, file: v } : { id, ...v }));
    const problems = [];
    const seen = new Set();
    for (const e of list) {
      if (!e || (!e.file && !e.id)) {
        problems.push("manifest entry missing file/id");
        continue;
      }
      if (e.id) {
        if (seen.has(e.id)) problems.push(`duplicate image id: ${e.id}`);
        seen.add(e.id);
      }
      if (!e.file) continue;
      const file = String(e.file).replace(/^\.?\//, "");
      if (path.isAbsolute(file) || file.includes("..")) {
        problems.push(`file must stay inside assets/images/: ${e.file}`);
        continue;
      }
      const p = path.join(dir, file);
      if (!fs.existsSync(p)) problems.push(`missing file: ${e.file}`);
      else {
        const st = fs.statSync(p);
        if (st.size < 512) problems.push(`file suspiciously small: ${e.file}`);
        else if (!/\.(png|jpe?g|webp)$/i.test(file)) problems.push(`unsupported image type: ${e.file}`);
      }
    }
    return { ok: problems.length === 0, skipped: false, count: list.length, problems };
  } catch (e) {
    return { ok: false, skipped: false, source: "assets/images/images.json", error: e.message };
  }
}

// Expected rendered chat skin per channel (must match ui.js CHAT_SKINS).
const SKIN_QA = {
  whatsapp: { label: "WhatsApp", headerFrom: "#0b5e54", headerTo: "#128c7e", chatBg: "#efeae2", bubbleIn: "#ffffff", bubbleOut: "#d9fdd3" },
  instagram: { label: "Instagram", headerFrom: "#405de6", headerTo: "#d62976", chatBg: "#fafafa", bubbleIn: "#ffffff", bubbleOut: "#efd9ff" },
  messenger: { label: "Messenger", headerFrom: "#006aff", headerTo: "#00b2ff", chatBg: "#f0f2f5", bubbleIn: "#e4e6eb", bubbleOut: "#0084ff" },
  web: { label: "Website chat", headerFrom: "#0f9972", headerTo: "#0a6b4f", chatBg: "#f4faf7", bubbleIn: "#ffffff", bubbleOut: "#d9f3e7" },
  phone: { label: "Phone calls", headerFrom: "#1f2937", headerTo: "#111827", chatBg: "#111827", bubbleIn: "#1f2937", bubbleOut: "#0f9972" },
};
const normHex = (v) => String(v || "").trim().toLowerCase();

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
  const projectScenes = await page.evaluate(() => window.__META?.scenes || []);
  const scriptFidelity = checkScriptFidelity();
  const audioCheck = checkAudio();
  const imageAssets = checkImageAssets();
  const imageState = await page.evaluate(() => window.__IMAGE_STATE__ || { manifest: 0, loaded: [], errors: [] });
  const imagesCheck = {
    ok: imageAssets.ok && (imageState.errors || []).length === 0,
    skipped: imageAssets.skipped === true && (imageState.loaded || []).length === 0,
    checked: imageAssets.skipped ? 0 : imageAssets.count || 0,
    loaded: (imageState.loaded || []).length,
    problems: [...(imageAssets.problems || []), ...(imageState.errors || []).map((e) => `decode failed: ${e.file}: ${e.error}`)],
    ...(imageAssets.error ? { error: imageAssets.error } : {}),
  };
  if (imageState.loaded?.length && !imageAssets.skipped && imageState.loaded.length < imageAssets.count) {
    imagesCheck.problems.push(`manifest lists ${imageAssets.count} images but only ${imageState.loaded.length} loaded`);
    imagesCheck.ok = false;
  }
  const sceneChannels = project.scene_channels || {};
  const baseChannel = project.channel_skin || "whatsapp";
  const expectedChannelFor = (id) => (SKIN_QA[sceneChannels[id]] ? sceneChannels[id] : (SKIN_QA[baseChannel] ? baseChannel : "whatsapp"));

  // ---- visual QA: geometry/overflow/padding + per-scene channel-skin audit ---
  // Sample each scene at several animation stages so late cards, pills, captions
  // and menus are all audited in their final on-screen state.
  const auditTimes = [];
  for (const sc of scenes) {
    const start = sc.start;
    const end = projectScenes.find((x) => x.id === sc.id)?.nextStart
      ?? scenes[sc.index + 1]?.start
      ?? meta.duration;
    const span = Math.max(0.2, end - start);
    for (const f of [0.04, 0.35, 0.68, 0.92]) {
      auditTimes.push(Math.min(meta.duration - 0.01, Math.max(0, start + span * f)));
    }
  }
  const auditRaw = await page.evaluate((times) => times.map((time) => {
    if (typeof window.__auditAt !== "function") return { missing: true, t: time };
    return window.__auditAt(time);
  }), auditTimes);
  const auditWarnings = [];
  const channelMismatches = [];
  const warningSeen = new Set();
  const channelSeen = new Set();
  let auditSamples = 0;
  let auditedBoxes = 0;
  let auditedTexts = 0;
  for (const a of auditRaw) {
    if (!a || a.missing) {
      auditWarnings.push({ kind: "audit-api-missing", t: a?.t });
      continue;
    }
    auditSamples += 1;
    auditedBoxes += a.boxCount || 0;
    auditedTexts += a.textCount || 0;
    const sceneId = a.scene?.id || "unknown";
    for (const w of a.warnings || []) {
      const key = `${sceneId}|${JSON.stringify(w)}`;
      if (warningSeen.has(key)) continue;
      warningSeen.add(key);
      auditWarnings.push({ sceneId, t: Math.round(a.t * 100) / 100, ...w });
    }
    if (a.scene?.type === "chat") {
      const expected = expectedChannelFor(sceneId);
      const skin = SKIN_QA[expected];
      const key = `${sceneId}|${expected}|${a.scene.channel}|${a.scene.badge}|${a.scene.subtitle}|${a.scene.headerFrom}|${a.scene.headerTo}|${a.scene.chatBg}|${a.scene.bubbleIn}|${a.scene.bubbleOut}`;
      if (!channelSeen.has(key)) {
        channelSeen.add(key);
        const issues = [];
        if (a.scene.channel !== expected) issues.push(`skin=${a.scene.channel} expected=${expected}`);
        if (a.scene.badge !== expected) issues.push(`badge=${a.scene.badge} expected=${expected}`);
        if (a.scene.subtitle !== `${skin.label} · online`) issues.push(`subtitle=${JSON.stringify(a.scene.subtitle)} expected=${JSON.stringify(`${skin.label} · online`)}`);
        if (normHex(a.scene.headerFrom) !== skin.headerFrom) issues.push(`headerFrom=${a.scene.headerFrom} expected=${skin.headerFrom}`);
        if (normHex(a.scene.headerTo) !== skin.headerTo) issues.push(`headerTo=${a.scene.headerTo} expected=${skin.headerTo}`);
        if (normHex(a.scene.chatBg) !== skin.chatBg) issues.push(`chatBg=${a.scene.chatBg} expected=${skin.chatBg}`);
        if (normHex(a.scene.bubbleIn) !== skin.bubbleIn) issues.push(`bubbleIn=${a.scene.bubbleIn} expected=${skin.bubbleIn}`);
        if (normHex(a.scene.bubbleOut) !== skin.bubbleOut) issues.push(`bubbleOut=${a.scene.bubbleOut} expected=${skin.bubbleOut}`);
        if (issues.length) {
          channelMismatches.push({ sceneId, t: Math.round(a.t * 100) / 100, expected, actual: a.scene.channel, issues });
        }
      }
    }
  }
  const visualAuditOk = auditSamples > 0 && auditWarnings.length === 0 && channelMismatches.length === 0;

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
    scriptFidelity,
    audio: audioCheck,
    images: imagesCheck,
    consoleErrors: { render: renderErrors, preview: previewErrors },
    determinism: { framesChecked: sampleFrames.length, mismatches: reverseMismatches },
    sceneJumps: { ok: jumpMismatches.length === 0, details: jumpResults },
    visualAudit: {
      ok: visualAuditOk,
      samples: auditSamples,
      boxesAudited: auditedBoxes,
      textsAudited: auditedTexts,
      warnings: auditWarnings.slice(0, 120),
      warningCount: auditWarnings.length,
    },
    channelSkins: {
      ok: channelMismatches.length === 0,
      chatScenesChecked: new Set([...channelSeen].map((k) => k.split("|")[0])).size,
      mismatches: channelMismatches,
    },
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
    scriptFidelity.ok &&
    audioCheck.ok &&
    imagesCheck.ok &&
    renderErrors.length === 0 &&
    previewErrors.length === 0 &&
    reverseMismatches.length === 0 &&
    jumpMismatches.length === 0 &&
    visualAuditOk &&
    channelMismatches.length === 0 &&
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
  const fidelityMsg = scriptFidelity.skipped
    ? "skipped (no script-source.md)"
    : scriptFidelity.ok
      ? `ok · ${scriptFidelity.words} words verbatim`
      : `FAIL — first diff at word ${scriptFidelity.firstDiff?.word ?? "?"} (expected "${scriptFidelity.firstDiff?.expected ?? ""}", got "${scriptFidelity.firstDiff?.actual ?? ""}")`;
  console.log(`[qa] script fidelity: ${fidelityMsg}`);
  const audioMsg = audioCheck.skipped
    ? "skipped (no audio_report.json)"
    : audioCheck.ok
      ? `ok · ${audioCheck.integratedLufs} LUFS · TP ${audioCheck.truePeakDbfs} dBFS · bed ${audioCheck.bedUnderVoDb} dB under VO`
      : `FAIL — ${(audioCheck.problems || [audioCheck.error]).join("; ")}`;
  console.log(`[qa] audio: ${audioMsg}`);
  const imagesMsg = imagesCheck.skipped
    ? "skipped (no assets/images manifest)"
    : imagesCheck.ok
      ? `ok · ${imagesCheck.loaded}/${imagesCheck.checked} images decoded`
      : `FAIL — ${(imagesCheck.problems || [imagesCheck.error]).join("; ")}`;
  console.log(`[qa] images: ${imagesMsg}`);
  console.log(`[qa] console errors: render=${renderErrors.length} preview=${previewErrors.length}`);
  console.log(`[qa] forward/reverse determinism: ${sampleFrames.length - reverseMismatches.length}/${sampleFrames.length} frames match`);
  console.log(`[qa] scene jumps: ${jumpMismatches.length === 0 ? "ok" : `FAIL (${jumpMismatches.length})`}`);
  console.log(`[qa] visual audit: ${visualAuditOk ? "ok" : "FAIL"} · ${auditSamples} samples · ${auditedBoxes} boxes · ${auditedTexts} texts · ${auditWarnings.length} warning(s)`);
  console.log(`[qa] channel skins: ${channelMismatches.length === 0 ? "ok" : `FAIL (${channelMismatches.length})`} · ${new Set([...channelSeen].map((k) => k.split("|")[0])).size} chat scenes`);
  console.log(
    `[qa] preview: controls=${controlsOk ? "ok" : "FAIL"} play=${playAdvanced ? "ok" : "FAIL"} dirty-gate=${dirtyVisible && approveDisabledWhileDirty ? "ok" : "FAIL"} reset=${approveEnabledAfterReset ? "ok" : "FAIL"}`,
  );
  console.log(`[qa] stills: ${stillsWritten.length} → qa/ · report: qa/report.json`);
  if (!ok) {
    if (!scriptFidelity.ok) console.error("  - script fidelity:", JSON.stringify(scriptFidelity));
    if (!audioCheck.ok) console.error("  - audio:", JSON.stringify(audioCheck));
    if (!imagesCheck.ok) console.error("  - images:", JSON.stringify(imagesCheck));
    for (const e of [...renderErrors, ...previewErrors]) console.error("  -", e);
    if (reverseMismatches.length) console.error("  - non-deterministic frames:", reverseMismatches.join(", "));
    if (auditWarnings.length) console.error("  - visual audit warnings:", JSON.stringify(auditWarnings.slice(0, 12)));
    if (channelMismatches.length) console.error("  - channel skin mismatches:", JSON.stringify(channelMismatches.slice(0, 12)));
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

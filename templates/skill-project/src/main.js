// Skill project starter — bootstraps the deterministic stage, transport,
// brand-kit state, preview/approval panel and headless capture API.
import "./style.css";
import project from "../project.json";
import scenesFile from "../scenes.json";
import { kitRegistry, registryList, applyPaletteOverrides, suggestKitSlug, deepClone } from "./kits.js";
import { loadTimings, createTimeline } from "./timeline.js";
import { drawScene } from "./visuals.js";
import { beginAudit, endAudit } from "./draw.js";
import { loadImages } from "./images.js";
import { mountPreview } from "./preview.js";

const params = new URLSearchParams(location.search);
const renderMode = params.has("render");

function parseResolution(proj) {
  const m = String(proj.resolution || "").match(/(\d+)\s*[x×]\s*(\d+)/i);
  if (m) return { W: Number(m[1]), H: Number(m[2]) };
  const ratio = proj.aspect_ratio || "9:16";
  if (ratio === "16:9") return { W: 1920, H: 1080 };
  if (ratio === "1:1") return { W: 1080, H: 1080 };
  return { W: 1080, H: 1920 };
}

const { W, H } = parseResolution(project);
const FPS = Number(project.fps) || 30;
const sceneDefs = Array.isArray(scenesFile) ? scenesFile : scenesFile?.scenes || [];

const rawTimings = loadTimings(project, scenesFile);
const timeline = createTimeline({ project, scenes: sceneDefs, timings: rawTimings });

const registry = kitRegistry();
const requestedSlug = params.get("brand") || project.brand_kit || "lime-studio";
let currentSlug = registry.has(requestedSlug)
  ? requestedSlug
  : registry.has(project.brand_kit)
    ? project.brand_kit
    : registryList(registry)[0].slug;
if (params.has("brand") && !registry.has(requestedSlug)) {
  console.warn(`[skill-project] brand kit '${requestedSlug}' not found — using '${currentSlug}'`);
}

let overrides = { palette: {} };
let dirty = false;
let currentKit = null;

const canvas = document.getElementById("stage");
canvas.width = W;
canvas.height = H;
const ctx = canvas.getContext("2d", { alpha: false });
ctx.imageSmoothingEnabled = true;
document.documentElement.style.setProperty("--ar", String(W / H));

const stageState = { W, H, project, timeline, kit: null, scenes: timeline.scenes, images: {}, imageManifest: [] };

function refreshKit() {
  const entry = registry.get(currentSlug) || registryList(registry)[0];
  currentKit = applyPaletteOverrides(entry.kit, overrides);
  stageState.kit = currentKit;
  dirty = Object.keys(overrides.palette || {}).length > 0;
}

function renderFrame(time) {
  ctx.save();
  try {
    drawScene(ctx, time, stageState);
  } catch (e) {
    ctx.restore();
    throw e;
  }
  ctx.restore();
}

// ----------------------------------------------------------------- transport
let t = 0;
let playing = false;
let loop = true;
let rafId = 0;
let lastNow = 0;
const listeners = new Set();

function emit() {
  for (const cb of listeners) {
    try {
      cb(t);
    } catch (e) {
      console.error(e);
    }
  }
}

function setTime(next, { silent = false } = {}) {
  const val = Number(next);
  t = Math.min(timeline.duration, Math.max(0, Number.isFinite(val) ? val : 0));
  renderFrame(t);
  if (!silent) emit();
}

function tick(now) {
  if (!playing) return;
  const dt = Math.min(0.1, Math.max(0, (now - lastNow) / 1000));
  lastNow = now;
  let nt = t + dt;
  if (nt >= timeline.duration) {
    if (loop) {
      nt = 0;
    } else {
      nt = timeline.duration;
      playing = false;
    }
  }
  t = nt;
  renderFrame(t);
  emit();
  if (playing) rafId = requestAnimationFrame(tick);
}

function play() {
  if (playing) return;
  if (t >= timeline.duration - 0.02) t = 0;
  playing = true;
  lastNow = performance.now();
  rafId = requestAnimationFrame(tick);
  emit();
}

function pause() {
  if (!playing) return;
  playing = false;
  cancelAnimationFrame(rafId);
  emit();
}

const transport = {
  setTime,
  getTime: () => t,
  play,
  pause,
  toggle: () => (playing ? pause() : play()),
  restart: () => {
    setTime(0);
  },
  isPlaying: () => playing,
  setLoop: (v) => {
    loop = !!v;
  },
  getLoop: () => loop,
  seekScene: (i) => {
    const sc = timeline.scenes[Number(i)];
    if (sc) setTime(sc.start);
  },
  onTime: (cb) => {
    listeners.add(cb);
    return () => listeners.delete(cb);
  },
};

// ------------------------------------------------------------- kit + approval
overrides = { palette: {} };
refreshKit();

function getBaseEntry() {
  return registry.get(currentSlug) || registryList(registry)[0];
}

function selectKit(slug) {
  if (!registry.has(slug)) return;
  currentSlug = slug;
  overrides = { palette: {} };
  refreshKit();
  renderFrame(t);
}

function setPath(obj, path, value) {
  const parts = path.split(".");
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    const key = parts[i];
    if (cur[key] === undefined || cur[key] === null || typeof cur[key] !== "object") {
      cur[key] = /^\d+$/.test(parts[i + 1]) ? [] : {};
    }
    cur = cur[key];
  }
  cur[parts[parts.length - 1]] = value;
}

function setOverride(path, value) {
  const stopsMatch = path.match(/^palette\.backdrop\.stops\.(\d+)$/);
  if (stopsMatch) {
    const idx = Number(stopsMatch[1]);
    const baseStops = getBaseEntry().kit.palette.backdrop.stops;
    const curStops = overrides.palette.backdrop?.stops
      ? [...overrides.palette.backdrop.stops]
      : [...baseStops];
    curStops[idx] = value;
    setPath(overrides, "palette.backdrop.stops", curStops);
  } else {
    setPath(overrides, path, value);
  }
  refreshKit();
  renderFrame(t);
}

function resetOverrides() {
  overrides = { palette: {} };
  refreshKit();
  renderFrame(t);
}

function getSuggestions() {
  const slug = suggestKitSlug(currentSlug, registry);
  const existing = registry.get(slug);
  const baseName = String(getBaseEntry().kit.name || currentSlug).split(" (")[0];
  return { slug, name: existing?.kit?.name || `${baseName} (custom)` };
}

async function saveKit({ slug, name }) {
  const baseEntry = getBaseEntry();
  if (!baseEntry) return { ok: false, error: "No base brand kit selected" };
  const kit = applyPaletteOverrides(baseEntry.kit, overrides);
  kit.slug = slug;
  kit.name = name || kit.name;
  try {
    const res = await fetch("/api/brand-kits/save", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kit }),
    });
    let data = null;
    try {
      data = await res.json();
    } catch {
      data = null;
    }
    if (!res.ok || !data?.ok) {
      if (data?.error) {
        const detail = Array.isArray(data.details) && data.details.length ? ` — ${data.details.join("; ")}` : "";
        return { ok: false, error: `${data.error}${detail}` };
      }
      return { ok: false, fallback: kit, error: `Save API returned HTTP ${res.status}` };
    }
    const savedKit = data.kit || kit;
    registry.set(slug, { source: "saved", slug, kit: savedKit, path: data.path || null });
    currentSlug = slug;
    overrides = { palette: {} };
    refreshKit();
    renderFrame(t);
    return { ok: true, kit: savedKit };
  } catch (e) {
    return { ok: false, fallback: kit, error: e.message || String(e) };
  }
}

async function approve() {
  refreshKit();
  if (dirty) return { ok: false, error: "Unsaved colour changes — save them as a brand kit first." };
  const payload = {
    brand_kit: currentSlug,
    title: project.title || "",
    resolution: `${W}x${H}`,
    fps: FPS,
    duration: timeline.duration,
    palette: deepClone(currentKit.palette),
  };
  let persisted = false;
  let command = `node scripts/render.mjs --brand=${currentSlug} && npm run encode`;
  try {
    const res = await fetch("/api/approve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    let data = null;
    try {
      data = await res.json();
    } catch {
      data = null;
    }
    if (res.ok && data?.ok) {
      persisted = true;
      if (data.command) command = data.command;
    }
  } catch {
    // static preview without the Vite middleware — approval still recorded locally
  }
  try {
    localStorage.setItem(
      "skill-project-approval",
      JSON.stringify({ ...payload, command, approvedAt: new Date().toISOString(), persisted }),
    );
  } catch {
    // localStorage can be unavailable in private/sandboxed contexts
  }
  return { ok: true, persisted, command, brand_kit: currentSlug };
}

const controller = {
  getProject: () => project,
  getTimeline: () => timeline,
  getDimensions: () => ({ W, H }),
  getKits: () => registryList(registry),
  getCurrent: () => ({ slug: currentSlug, kit: currentKit, baseKit: getBaseEntry().kit, dirty }),
  getSuggestions,
  selectKit,
  setOverride,
  resetOverrides,
  saveKit,
  approve,
  transport,
};

// -------------------------------------------------------------- capture API
function captureAt(time) {
  t = Math.min(timeline.duration, Math.max(0, Number(time) || 0));
  renderFrame(t);
  return canvas.toDataURL("image/jpeg", 0.95);
}

function captureFrame(frameIndex) {
  const idx = Math.max(0, Math.round(Number(frameIndex) || 0));
  return captureAt(idx / FPS);
}

window.captureAt = captureAt;
window.captureFrame = captureFrame;
window.__auditAt = (time) => {
  t = Math.min(timeline.duration, Math.max(0, Number(time) || 0));
  beginAudit(W, H);
  try {
    renderFrame(t);
    const audit = endAudit();
    return { ...audit, scene: window.__ALONAH_SCENE__ || null, t };
  } catch (e) {
    endAudit();
    throw e;
  }
};

window.DirectorTimeline = {
  setTime: (next) => setTime(next),
  getTime: () => t,
  play,
  pause,
  toggle: transport.toggle,
  restart: transport.restart,
  seekScene: transport.seekScene,
  setLoop: transport.setLoop,
  getLoop: transport.getLoop,
  isPlaying: transport.isPlaying,
  onTime: transport.onTime,
  get scenes() {
    return timeline.scenes.map((s) => ({
      id: s.id,
      index: s.index,
      start: s.start,
      speech_end: s.speech_end,
      words: s.words.length,
    }));
  },
  duration: timeline.duration,
  fps: FPS,
  width: W,
  height: H,
  brand_kit: currentSlug,
};

const frameCount = Math.max(1, Math.round(timeline.duration * FPS));
window.__META = {
  width: W,
  height: H,
  fps: FPS,
  duration: timeline.duration,
  frames: frameCount,
  brand_kit: currentSlug,
  title: project.title || "",
  resolution: `${W}x${H}`,
  provider: timeline.provider,
  estimated: timeline.estimated,
  scenes: timeline.scenes.map((s) => ({ id: s.id, start: s.start, speech_end: s.speech_end })),
};

async function loadFonts() {
  if (!document.fonts) return;
  try {
    await Promise.all([500, 600, 700, 800, 900].map((w) => document.fonts.load(`${w} 48px Inter`)));
    await document.fonts.ready;
  } catch {
    // fall back to system sans-serif if font loading is blocked
  }
}

async function boot() {
  await loadFonts();
  const imageState = await loadImages();
  stageState.images = imageState.images;
  stageState.imageManifest = imageState.manifest;
  window.__IMAGE_STATE__ = imageState.summary;
  if (imageState.summary.errors.length) {
    console.warn("[skill-project] image load errors:", imageState.summary.errors);
  }
  if (renderMode) {
    document.body.classList.add("render-mode");
    const panel = document.getElementById("panel");
    if (panel) panel.remove();
    renderFrame(0);
  } else {
    const hint = document.getElementById("stage-hint");
    if (hint) {
      hint.innerHTML =
        'Preview only — approve the cut, then render: <code>node scripts/render.mjs --brand=&lt;slug&gt; &amp;&amp; npm run encode</code> · ' +
        '<code>npm run qa</code> checks forward/reverse seeking &amp; console errors.';
    }
    mountPreview(document.getElementById("panel"), controller);
    setTime(Math.min(0.4, timeline.duration), { silent: false });
  }
  window.__APP_READY = true;
}

boot().catch((e) => {
  console.error(e);
  window.__APP_ERROR = String(e?.stack || e);
});

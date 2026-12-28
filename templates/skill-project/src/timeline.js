// Deterministic timeline model: loads vo.py's timings_raw.json when present,
// otherwise estimates word timings from scenes.json so the project previews
// immediately before Stage 2 voiceover is generated.
import { buildCaptionChunks } from "./captions.js";

// Vite transforms these globs at build time; missing files simply match nothing.
const rawTimingModules = import.meta.glob("../audio/timings_raw.json", { eager: true, import: "default" });
const demoTimingModules = import.meta.glob("../audio/timings.json", { eager: true, import: "default" });

const round = (n, d = 4) => Math.round(n * 10 ** d) / 10 ** d;

function firstModule(mods) {
  const vals = Object.values(mods || {});
  return vals.length ? vals[0] : null;
}

function normalizeSceneDefs(sceneDefs) {
  const list = Array.isArray(sceneDefs) ? sceneDefs : sceneDefs?.scenes || [];
  return list.map((s, i) => ({
    id: String(s?.id ?? `scene${i + 1}`),
    text: String(s?.text ?? ""),
    headline: s?.headline ?? null,
    action: s?.action ?? null,
    visual: s?.visual ?? null,
    screen: s?.screen ?? null,
  }));
}

function normalizeTimings(raw, project, sceneDefs) {
  const defs = normalizeSceneDefs(sceneDefs);
  const byId = new Map(defs.map((d, i) => [d.id, { def: d, index: i }]));
  const rawScenes = Array.isArray(raw?.scenes) ? raw.scenes : [];

  const scenes = rawScenes.map((s, i) => {
    const hit = byId.get(String(s.id)) || { def: defs[i] || defs[defs.length - 1] || { id: String(s.id ?? `scene${i + 1}`), text: "" }, index: i };
    const def = hit.def;
    const words = (Array.isArray(s.words) ? s.words : [])
      .map((w) => ({ text: String(w.text ?? ""), start: Number(w.start) || 0, end: Number(w.end) || 0 }))
      .filter((w) => w.text)
      .sort((a, b) => a.start - b.start);
    const start = Number.isFinite(Number(s.start)) ? Number(s.start) : 0;
    const fallbackDur = words.length ? words[words.length - 1].end - start + 0.25 : 1.2;
    const audio_dur = Number(s.audio_dur) > 0 ? Number(s.audio_dur) : fallbackDur;
    const speech_end = Number(s.speech_end) > 0 ? Number(s.speech_end) : words.length ? words[words.length - 1].end : start + audio_dur;
    return {
      index: i,
      id: String(s.id ?? def.id),
      text: def.text || String(s.text ?? ""),
      headline: def.headline,
      action: def.action,
      visual: def.visual,
      screen: def.screen,
      start: round(start),
      audio_dur: round(audio_dur),
      speech_end: round(speech_end),
      words: words.map((w) => ({ text: w.text, start: round(w.start), end: round(w.end) })),
    };
  });

  // If timings only cover part of scenes.json, estimate the remaining scenes after the last one.
  for (let i = scenes.length; i < defs.length; i++) {
    const def = defs[i];
    const prev = scenes[scenes.length - 1];
    const start = prev ? round(prev.start + prev.audio_dur + 0.18) : 0;
    const tokens = def.text.split(/\s+/).filter(Boolean);
    const words = [];
    let cursor = start + 0.1;
    for (const tok of tokens) {
      const dur = 0.05 * (tok.length + 1);
      words.push({ text: tok, start: round(cursor), end: round(cursor + dur) });
      cursor += dur;
    }
    const speech_end = words.length ? words[words.length - 1].end : start + 1;
    scenes.push({
      index: i,
      ...def,
      start,
      audio_dur: round(Math.max(0.4, speech_end - start + 0.1)),
      speech_end: round(speech_end),
      words,
    });
  }

  const total_audio = round(Number(raw?.total_audio) || (scenes.length ? scenes[scenes.length - 1].start + scenes[scenes.length - 1].audio_dur + 0.18 : 0));
  const projectDur = Number(project?.duration) || 0;
  const lastEnd = Math.max(
    0,
    ...scenes.map((s) => s.speech_end),
    ...scenes.flatMap((s) => s.words.map((w) => w.end)),
  );
  const reportedDur = Number(raw?.duration) > 0 ? Number(raw.duration) : 0;
  // Dynamic runtime: once timings report a measured duration, it wins over the
  // intake estimate in project.json (project.json duration is only a planning target).
  const duration =
    reportedDur > 0
      ? round(Math.max(reportedDur, lastEnd + 0.2, total_audio))
      : round(Math.max(projectDur, lastEnd + 0.8, total_audio));

  return {
    provider: raw?.provider || "timings",
    voice: raw?.voice || null,
    model: raw?.model || null,
    rate: raw?.rate || null,
    estimated: false,
    scenes,
    total_audio,
    duration,
  };
}

/**
 * Placeholder timings when no audio/timings_raw.json exists yet.
 * Distributes the script across (duration - tail) seconds by character weight.
 */
export function estimateTimings(project, sceneDefs, sceneGap = 0.18) {
  const defs = normalizeSceneDefs(sceneDefs);
  const target = Math.max(4, Number(project?.duration) || 30);
  const tokensPerScene = defs.map((d) => d.text.split(/\s+/).filter(Boolean));
  const flat = tokensPerScene.flat();
  const totalChars = Math.max(1, flat.reduce((sum, tok) => sum + tok.length + 1, 0));
  const speechBudget = Math.max(0.5, target - 3.0 - sceneGap * Math.max(0, defs.length - 1));
  let cursor = 0;
  const scenes = defs.map((def, i) => {
    const tokens = tokensPerScene[i];
    const sceneStart = cursor;
    const words = [];
    let wc = sceneStart + 0.12;
    for (const tok of tokens) {
      const dur = (speechBudget * (tok.length + 1)) / totalChars;
      words.push({ text: tok, start: round(wc), end: round(wc + dur) });
      wc += dur;
    }
    const speech_end = words.length ? words[words.length - 1].end : sceneStart + 0.5;
    const audio_dur = round(Math.max(0.4, speech_end - sceneStart + 0.1));
    const scene = {
      index: i,
      ...def,
      start: round(sceneStart),
      audio_dur,
      speech_end: round(speech_end),
      words,
    };
    cursor = round(sceneStart + audio_dur + sceneGap);
    return scene;
  });
  const lastEnd = scenes.length ? Math.max(...scenes.map((s) => s.speech_end)) : 0;
  const duration = round(Math.max(target, lastEnd + 1.2));
  return {
    provider: "estimated",
    voice: null,
    model: null,
    rate: null,
    estimated: true,
    scenes,
    total_audio: cursor,
    duration,
  };
}

export function loadTimings(project, sceneDefs) {
  const raw = firstModule(rawTimingModules);
  if (raw && Array.isArray(raw.scenes) && raw.scenes.length) {
    return normalizeTimings(raw, project, sceneDefs);
  }
  const demo = firstModule(demoTimingModules);
  if (demo && Array.isArray(demo.scenes) && demo.scenes.length) {
    return normalizeTimings(demo, project, sceneDefs);
  }
  return estimateTimings(project, sceneDefs);
}

export function createTimeline({ project, scenes: sceneDefs, timings }) {
  const scenes = timings.scenes;
  const words = scenes
    .flatMap((s) => s.words)
    .slice()
    .sort((a, b) => a.start - b.start);
  const fps = Number(project?.fps) || 30;
  const duration = timings.duration;
  const chunks = buildCaptionChunks(scenes);

  function sceneAt(t) {
    let cur = scenes[0] || null;
    for (const s of scenes) {
      if (t >= s.start) cur = s;
      else break;
    }
    return cur;
  }

  return {
    project,
    scenes,
    words,
    chunks,
    duration,
    fps,
    provider: timings.provider,
    estimated: !!timings.estimated,
    audio: { total_audio: timings.total_audio, voice: timings.voice, model: timings.model, rate: timings.rate },
    sceneAt,
    sceneIndexAt(t) {
      let idx = -1;
      for (let i = 0; i < scenes.length; i++) if (t >= scenes[i].start) idx = i;
      return Math.max(0, idx);
    },
  };
}

export function activeWordAt(words, t) {
  return words.find((w) => t >= w.start && t < w.end) || null;
}

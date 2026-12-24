#!/usr/bin/env node
// Pre-render visual QA for the 13 skill demos.
// Samples every scene at several animation stages and audits measured glyph ink
// against its containing box (padding/overflow), canvas edges and sibling text,
// plus channel-skin metadata for chat-UI demos.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createCanvas } from "@napi-rs/canvas";
import { beginAudit, endAudit } from "./draw.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const EXPECTED_CHANNEL = { chat_flow_explainer: "whatsapp" };

function sampleTimes(T) {
  const out = [];
  const scenes = T.scenes || [];
  for (let i = 0; i < scenes.length; i++) {
    const start = scenes[i].start ?? 0;
    const next = scenes[i + 1]?.start ?? T.duration;
    const span = Math.max(0.25, next - start);
    for (const f of [0.06, 0.35, 0.62, 0.86, 0.97]) out.push(Math.max(0, Math.min(T.duration - 0.01, start + span * f)));
  }
  return out;
}

async function loadSkill(skill) {
  const demoDir = path.join(ROOT, "demos", skill);
  const timings = JSON.parse(fs.readFileSync(path.join(demoDir, "audio", "timings.json"), "utf8"));
  const mod = await import(path.join(demoDir, "visual.mjs") + `?qa=${Date.now()}`);
  return { V: mod.default, timings };
}

const skills = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const list = skills.length ? skills : fs.readdirSync(path.join(ROOT, "demos")).sort();
const qaDir = path.join(ROOT, "qa"); fs.mkdirSync(qaDir, { recursive: true });
let failed = 0;
for (const skill of list) {
  const result = { ok: true, skill, checkedAt: new Date().toISOString(), samples: 0, boxes: 0, texts: 0, warnings: [], channel: {} };
  try {
    const { V, timings } = await loadSkill(skill);
    const W = V.width, H = V.height;
    const canvas = createCanvas(W, H), ctx = canvas.getContext("2d");
    const times = sampleTimes(timings);
    const seen = new Set();
    for (const t of times) {
      beginAudit(W, H);
      let audit;
      try {
        ctx.save(); V.draw(ctx, t, timings); ctx.restore();
        audit = endAudit();
      } catch (e) { endAudit(); throw e; }
      result.samples += 1; result.boxes += audit.boxCount || 0; result.texts += audit.textCount || 0;
      for (const w of audit.warnings || []) {
        const key = JSON.stringify(w);
        if (seen.has(key)) continue; seen.add(key);
        result.warnings.push({ t: Math.round(t * 100) / 100, ...w });
      }
    }
    const expected = EXPECTED_CHANNEL[skill];
    if (expected) {
      result.channel = { expected, actual: V.channel || null };
      if (V.channel !== expected) result.warnings.push({ kind: "channel-skin-mismatch", expected, actual: V.channel || null });
    }
    result.ok = result.warnings.length === 0;
  } catch (e) {
    result.ok = false; result.error = String(e?.stack || e);
  }
  if (!result.ok) failed += 1;
  fs.writeFileSync(path.join(qaDir, `${skill}.json`), JSON.stringify(result, null, 2) + "\n");
  console.log(`[demo-qa] ${skill}: ${result.ok ? "PASS" : "FAIL"} · ${result.samples} samples · ${result.boxes} boxes · ${result.texts} texts · ${result.warnings.length} warning(s)` + (result.error ? ` · ${result.error.split("\n")[0]}` : ""));
  if (result.warnings.length) console.log("   " + JSON.stringify(result.warnings.slice(0, 8)));
}
process.exit(failed ? 1 : 0);

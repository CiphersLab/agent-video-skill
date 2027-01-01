# Skill Project Starter — Vite production template

This is the runnable **Stage 3 → Stage 6 project contract** the skills describe: a brand-kit-driven Vite stage, deterministic `DirectorTimeline`, word-timed karaoke captions, the Stage 5 browser preview + approval gate, QA checks, and headless-Chrome capture → FFmpeg MP4.

The `skills/*/SKILL.md` files are the instructions; this template is the code they expect a production project to contain. Copy it once per video, replace the sample script/content and the default `src/visuals.js`, and keep the rest of the plumbing.

**Script & runtime rule:** if the user supplied a script / master prompt, keep it **verbatim** — save the canonical text to `script-source.md` and make every `scenes.json` `text` field match it word-for-word. The runtime is **dynamic**: measure it from the TTS speech + scene gaps/holds and update `project.json`'s `duration` after Stage 2 (the `duration` at intake is just an estimate). `npm run qa` fails if `script-source.md` exists and no longer matches `scenes.json`.

---

## Quick start

### Run with OpenCode + DeepSeek V4.1 Flash (free)

```bash
# install once: curl -fsSL https://opencode.ai/v2/install | bash
cd agent-video-skill && opencode
# TUI: /connect -> OpenCode (free account) -> /models -> opencode/deepseek-v4.1-flash-free
# The repo's opencode.json already selects that free model and loads ./skills
> @chat_flow_explainer Build this video in templates/skill-project/
```

Full setup + troubleshooting: [Use with OpenCode + DeepSeek V4.1 Flash (free)](../../README.md#use-with-opencode--deepseek-v41-flash-free).

### From the repo root

From the repo root:

```bash
cd templates/skill-project
npm install                 # vite + playwright-core (uses system Chrome/Chromium)

# 1. Preview + adjust (Stage 5 panel at http://127.0.0.1:5173)
npm run dev

# 2. QA gate (console errors, forward/reverse seek, scene jumps, preview smoke + visual bounds/channel audit)
npm run qa

# 3. Optional: real voiceover timings from the shared TTS tool (ElevenLabs default)
python3 ../../tools/tts/vo.py --input scenes.json --out-dir audio --rate +15% --voice-id <id>
#    -> audio/timings_raw.json + scene WAVs; the app picks it up automatically
#    (without it the starter uses clearly-labelled estimated timings)
#    Edge TTS voice: browse ../../voice-gallery/index.html (voices.py build), then
#    python3 ../../tools/tts/voices.py select <voice> --project .   # writes project.json edge_voice
#    and re-run vo.py without --edge-voice; see ../../VOICES.md

# 4. Mix + master the soundtrack with the shared audio engine (procedural bed or licensed track)
python3 ../../tools/audio/mix.py --dir . --style warm-ambient
#    -> audio/mix.wav (-14 LUFS, TP <= -1.5 dBFS) + audio/audio_report.json (+ --stems full)

# 5. Final render with the approved kit (Stage 6)
node scripts/render.mjs --brand=<slug> && npm run encode
```

Requirements: Node 18+, system Chrome/Chromium (or `CHROME_PATH=/path/to/chrome`), `ffmpeg` + `ffprobe` on PATH. For real voiceover, `tools/tts/vo.py` needs `ELEVENLABS_API_KEY` + a voice id (or a user-approved / gallery-selected `edge-tts` voice on `project.json`; see [`VOICES.md`](../../VOICES.md)).

For the full audio master expected by `encode.mjs`, run the shared audio engine: `python3 ../../tools/audio/mix.py --dir . --style warm-ambient` (or `--music audio/music/bed.mp3` to swap in a licensed track, `--stems full` for stems). It writes `audio/mix.wav` (48 kHz stereo, −14 LUFS, TP ≤ −1.5 dBFS), `audio/audio_report.json` and optional stems. Without `audio/mix.wav`, `encode.mjs` produces a verified **silent** MP4 and says so. See [`AUDIO.md`](../../AUDIO.md) for presets, the external-music path and the audio QA thresholds.

---

## What's implemented

| Skill stage | File(s) | What it does |
|---|---|---|
| **Intake contract** | `project.json`, `scenes.json` (+ optional `script-source.md`) | Title, ratio/resolution, fps, duration, brand kit, CTA keyword, voice/provider hints and the approved scene narration. `project.json → duration` is a planning estimate until Stage 2 remeasures it from the TTS (dynamic runtime); when the script is user-supplied, `script-source.md` holds the verbatim copy that `scenes.json` must match. `scenes.json` may also carry per-beat `headline`, `action`, `visual` notes. |
| **Stage 3 — Brand kit → theme** | `vite.config.js`, `src/kits.js`, `src/default-kit.json` | Loads presets + saved kits from `<repo>/brand-kits/` through the `virtual:brand-kits` module (override with `BRAND_KITS_DIR`). Tokens: backdrop stops + `scene_overrides`, primary/accent/highlight/surface/ink, caption style/colours, chat colours, typography, defaults, logo. Bundled fallback `lime-studio` keeps the template runnable standalone. |
| **Stage 3 — Timeline + captions** | `src/timeline.js`, `src/captions.js` | Reads `audio/timings_raw.json` (vo.py contract) or falls back to estimated timings from `scenes.json`. Builds word-level captions chunks, `pill` / `outline` / `highlight` caption rendering, `pill` / `outline` / `highlight` kit capsule styles, active-word highlight. |
| **Stage 3 — Visual stage** | `src/visuals.js`, `src/draw.js` | Default brand-kit-driven beat card: gradient backdrop (+ per-scene overrides), brand tag, headline swap, beat card with progress + dots, end-card CTA pill (`Comment <CTA_KEYWORD>`), karaoke captions. Replace `drawScene(ctx, t, state)` per skill. |
| **Stage 4 — QA** | `scripts/qa.mjs`, `scripts/render.mjs --snap=` | Headless checks: **script fidelity** (`script-source.md` vs `scenes.json` words, when the source exists), **audio QA** (`audio/audio_report.json`: loudness, true peak, bed-under-VO, harshness, clipping — skipped when no report), 0 console/page errors on render + preview routes, deterministic forward/reverse seeking, scene jumps land on starts, preview controls mount/play/colour-gates-approval, **measured text/box ink audit per scene** (overflow/padding/edge/overlap warnings fail QA), per-beat stills → `qa/`, report → `qa/report.json`. |
| **Stage 5 — Preview + approval** | `src/preview.js`, `src/main.js`, `src/style.css` | External panel: play/pause, restart, loop, scrubber + time, scene jump buttons; brand-kit dropdown (saved + presets); live colour pickers for backdrop stops, accents, captions and chat UI; **Save as brand kit**; **Approve this cut** → prints `node scripts/render.mjs --brand=<slug> && npm run encode`. |
| **Stage 5 — Save/approve API** | `vite.config.js` middleware | `POST /api/brand-kits/save` validates and writes `brand-kits/<slug>/brand-kit.json` (presets stay read-only; static preview fallback downloads the JSON). `POST /api/approve` writes `approval.json` in the project. |
| **Capture API + render** | `src/main.js`, `scripts/render.mjs` | `?render=1` hides the UI and exposes `window.DirectorTimeline.setTime(t)`, `window.captureFrame(frameIndex)`, `window.captureAt(seconds)` and `window.__META`. `render.mjs` runs Vite programmatically, opens the render route in headless Chrome, writes `frames/frame_%05d.jpg` + `frames/meta.json`. |
| **Stage 6 — Encode + verify** | `scripts/encode.mjs` | FFmpeg `libx264` (CRF 18, High, yuv420p, bt709, `+faststart`) + AAC 192k 48 kHz when `audio/mix.wav` exists; ffprobe verification → `out/<slug>.mp4` + `out/<slug>.verify.json`. |

---

## Using it for a skill project

1. **Copy the starter** to your project folder (e.g. `cp -r templates/skill-project ./my-video`) and edit `project.json` + `scenes.json` with the approved intake contract. If the user supplied the script, save it verbatim to `script-source.md` and split that text (unchanged) across `scenes.json`; never trim/rewrite it to match an estimated duration. If the project lives outside this repo, point `BRAND_KITS_DIR=/path/to/repo/brand-kits` at the shared kits folder (or keep the generated `brand-kits/` next to it).
2. **Generate the voiceover** (Stage 2) with the shared tool so `audio/timings_raw.json` exists, then compute the dynamic runtime from the measured speech + scene gaps/holds (rounded up to the frame grid), update `project.json`'s `duration` and any cue timings so visuals follow the real audio — never pad/trim a verbatim script to hit the intake estimate. Mix/master with the shared engine (`python3 ../../tools/audio/mix.py --dir . --style warm-ambient [--music audio/music/bed.mp3]`) → `audio/mix.wav` (−14 LUFS, TP ≤ −1.5 dBFS) + `audio/audio_report.json`.
3. **Theme from the approved kit** — nothing in visuals should hard-code palette values; read `kit.palette.*` / `kit.defaults.*` from the `state.kit` passed into `drawScene`.
4. **Replace the stage visuals** in `src/visuals.js` with the skill's style primer (3D scene, chat UI, map, whiteboard, etc.). Keep the deterministic signature:
   ```js
   // drawScene(ctx, t, state)
   // state = { W, H, project, timeline, kit, scenes }
   // deterministic in t only — no wall-clock, no unseeded randomness
   ```
   Use `timeline.scenes`, `scene.words` (absolute word start/end), `scene.speech_end` and `project`/`kit` tokens. Draw captions last with `drawCaptions(...)` (or reuse the chunker/active-word timing in your own caption layer). If you cache bitmap layers, rebuild them when `state.kit` changes — or draw immediate-mode like the starter.
5. **Run QA**: `npm run qa` and inspect `qa/` stills. Fix visual/contrast/sync issues, rebuild, re-run.
6. **Preview + approve**: `npm run dev`, share the URL (bind `--host 0.0.0.0` on remote machines), tweak colours live, **Save as brand kit**, then **Approve this cut**.
7. **Render**: `node scripts/render.mjs --brand=<approved-slug> && npm run encode`. Check `out/<slug>.verify.json` and `out/<slug>.mp4`.

### Preview behaviour details

- Selecting a preset/saved kit resets unsaved colour overrides. Changing any colour marks a **dirty** state and disables **Approve** until you save the look as a kit — so the rendered `--brand=<slug>` always matches what was approved.
- **Save as brand kit** suggests `<slug>-custom` (or updates an existing saved kit), validates with the same rules as `tools/brand/brand_kit.py`, and refuses to overwrite starter presets. If the API is unavailable (static `dist/` without the Vite middleware), it downloads `brand-kit.json` instead.
- **Approve this cut** records `approval.json` (or `localStorage` when the API is unavailable) and prints the exact Stage 6 command for the approved slug.
- The capture route (`?render=1&brand=<slug>`) has no preview panel and no playback loop; every frame is `drawScene(ctx, frame / fps, state)` from the same deterministic state.

### Per-skill customization checklist

- [ ] `project.json` locked from intake; `scenes.json` has the approved beat ids + narration.
- [ ] If the user supplied a script: `script-source.md` holds it verbatim, every `scenes.json` `text` matches it, and `project.json → duration` reflects the measured TTS runtime (dynamic).
- [ ] `src/visuals.js` implements the skill's Style Bible visuals using only brand-kit tokens (backdrop stops/overrides, primary/accent, caption tokens, chat tokens, typography).
- [ ] Optional `src/components/` for reusable primitives (phone mockups, cards, dashboards, stickers...).
- [ ] `audio/timings_raw.json` present (or `audio/timings.json` with `{duration, scenes:[{id,start,audio_dur,speech_end,words}]}`) and `audio/mix.wav` −14 LUFS; `audio/audio_report.json` passes the QA audio gate.
- [ ] `npm run qa` passes; `qa/report.json` has `ok: true`.
- [ ] Stage 5 preview approved with a saved kit slug.
- [ ] `node scripts/render.mjs --brand=<slug> && npm run encode` passes ffprobe verification.

---

## File map

```
project.json               approved intake contract (title, ratio, resolution, fps, duration, kit, CTA)
scenes.json                approved narration + optional beat notes (headline/action/visual)
index.html                 Vite entry page (canvas + panel host)
vite.config.js             brand-kits virtual module + /api/brand-kits/save + /api/approve
src/
  main.js                  boot, transport, kit/override state, capture API, __META
  visuals.js               default drawScene(ctx, t, state) — replace per skill
  timeline.js              timings_raw.json loader + estimated fallback + timeline model
  captions.js              caption chunking + karaoke line renderer (pill/outline/highlight)
  draw.js                  deterministic easing/drawing helpers
  kits.js                  kit registry, palette override merging, slug suggestions
  preview.js               Stage 5 panel: transport, kit picker, colour pickers, save, approve
  style.css                app + panel styling
  default-kit.json         standalone fallback (lime-studio preset)
  assets/fonts/            bundled Inter (OFL) for offline deterministic typography
scripts/
  render.mjs               capture frames / QA snaps via headless Chrome
  encode.mjs               FFmpeg mux + ffprobe verification
  qa.mjs                   Stage 4/5 QA harness
  lib/browser.mjs          Chrome detection, Vite server, Playwright page helper
audio/                     generated by vo.py (timings_raw.json, scene WAVs) + mix.wav, audio_report.json, stems/ from tools/audio/mix.py (WAVs gitignored)
frames/                    captured frames + meta.json (gitignored)
qa/                        QA stills + report.json (gitignored)
out/                       final MP4 + verify.json (gitignored)
approval.json              Stage 5 approval record (gitignored)
```

## Notes

- `audio/`, `frames/`, `qa/`, `out/` and `approval.json` are generated at runtime and ignored at the repo root; delete them when resetting a project.
- Fonts: Inter (SIL OFL, see `src/assets/fonts/OFL-Inter.txt`) is bundled so builds stay offline and deterministic.
- The default `src/visuals.js` is intentionally generic (a clean branded beat card) — it is the **engine plumbing**, not any skill's final look. Each skill's `SKILL.md` Style Bible pillars are what you implement inside `drawScene`.
- Never commit `.env`, API keys, `node_modules/`, generated media (`*.mp4`, `*.wav`) or `frames/`.

## Auto-clean on delivery

Run `npm run deliver` (render → encode → verify → purge). When `verify.ok === true`, `encode.mjs --clean` removes `frames/`, `dist/`, `scripts/__pycache__/` and `audio/.tts_cache/`; deliverables (`out/`, `qa/`, `audio/mix.wav`, `audio/timings_raw.json`, sources) stay. Mandatory for every skill delivery.

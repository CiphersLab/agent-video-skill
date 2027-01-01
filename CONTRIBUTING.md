# Contributing

Thanks for improving the Skill Video System! Issues and pull requests are welcome.

## Ways to contribute
- **New style skill:** copy an existing `skills/<name>/SKILL.md`, keep the shared workflow sections intact (Step 0 environment, Step 1 references/Style Bible, **Step 2 Idea Intake** incl. optional text scene-visual treatment, **Step 3 6-stage pipeline** with browser-preview approval gate, TTS policy, brand-kit section, Do-Not list) and replace the style pillars, defaults and topic guidance. Add reference links and test by producing one 60 s demo.
- **Project starter / production engine:** `templates/skill-project/` is the runnable Stage 3–6 contract (brand-kit theme, `DirectorTimeline`, captions, preview/approval panel, QA, render/encode). Keep `npm run build` + `npm run qa` passing and its `timings_raw.json` + render command contracts intact when editing it; see `templates/skill-project/README.md`.
- **Brand kit preset:** add `brand-kits/_presets/<slug>.json` and validate:
  `python3 tools/brand/brand_kit.py validate <slug>`
- **Art-direction pack preset:** add `art-packs/_presets/<slug>.json` and validate:
  `python3 tools/artpack/art_pack.py validate <slug>`
- **TTS provider / alignment improvements:** edit `tools/tts/vo.py`; keep the `timings_raw.json` output contract unchanged and add tests to `tools/tts/test_tts.py` (`python3 tools/tts/test_tts.py`).
- **Edge TTS voice catalog / gallery / previews / selection:** edit `tools/tts/voices.py` and `tools/tts/test_voices.py` (`python3 tools/tts/test_voices.py`); refresh `tools/tts/edge_voices.json` with `python3 tools/tts/voices.py sync` only when intentionally updating the catalog snapshot. Native-language preview sentences live in `tools/tts/sample_texts.json`. See `VOICES.md`. Generated previews and `voice-gallery/` are git-ignored — never commit MP3s or the generated HTML.
- **Audio engine / music presets:** edit `tools/audio/mix.py`; keep the `audio_report.json` schema and `audio/mix.wav` contract intact, update [`AUDIO.md`](AUDIO.md), and add/adjust tests in `tools/audio/test_mix.py` (`python3 tools/audio/test_mix.py`).
- **Demo visuals / engine:** demos live in `skill-demos/demos/<skill>/{script.json,visual.mjs}`. Render stills with `node skill-demos/lib/render.mjs <skill> --snap=3,15,30` and full clips with `cd skill-demos && python3 lib/render_all.py`.

## Ground rules
- **Never commit secrets, API keys, `.env` files, personal data or copyrighted third-party assets** (footage/music/screenshots you don't own). Only reference links belong in skills; for a licensed music track, document its source/licence in the project README.
- Keep generated binaries out of git: no `.mp4`, `.wav`, `.mp3`, `frames/`, `dist/`, `node_modules/`.
- Write original titles/scripts; mark illustrative numbers as illustrative and avoid presenting fictional claims as verified facts.
- Follow each skill's existing structure and formatting (emoji headings, tables, gates) so agents can follow it reliably.
- Use English in docs and code comments; keep lines readable and explain non-obvious motion/timing logic.

## Pull request checklist
- [ ] `python3 tools/tts/test_tts.py` and `python3 tools/tts/test_voices.py` pass.
- [ ] `python3 tools/audio/test_mix.py` passes for audio engine/preset changes.
- [ ] `python3 tools/imagegen/test_openrouter.py` passes for imagegen/art-pack changes.
- [ ] `python3 tools/brand/brand_kit.py validate <slug>` passes for any new/changed kits.
- [ ] `python3 tools/artpack/art_pack.py validate <slug>` passes for any new/changed art packs.
- [ ] Skill file includes: ElevenLabs default + voice ID + edge-tts fallback, Idea Intake, brand-kit step, **optional text scene-visual preview question (default No) + §2.5 treatment gate**, **optional social posting pack question + §2.6 caption/description/hashtags**, Stage 5 preview/approval gate, Do-Not list.
- [ ] No secrets or large binaries staged (`git status`).
- [ ] If you added a demo, include its `script.json` / `visual.mjs` and poster (`skill-demos/out/posters/<skill>.jpg`), not the MP4.

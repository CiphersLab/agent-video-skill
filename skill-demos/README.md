# Skill Demos — 16 skills × 60 seconds

Fast native-Canvas showcase of every skill in this repo, using **edge-tts** voices (as requested for these demos) and original titles/scripts.

## What's here
- `assets/fonts/` — bundled Inter font files (SIL Open Font License, see `assets/fonts/OFL-Inter.txt`).
- `demos/<skill>/script.json` — title, voice, scenes (the narration).
- `demos/<skill>/visual.mjs` — deterministic Canvas 2D renderer (`draw(ctx, t, timings)`).
- `demos/<skill>/audio/` — generated edge-tts scene WAVs, `timings.json`, `mix.wav` (git-ignored WAVs/MP3s; `timings.json` is kept).
- `lib/gen_vo.py` — edge-tts synth + word timings, auto-paces speech into a 60 s target.
- `lib/mix.py` — thin wrapper around the shared audio engine (`../tools/audio/mix.py`): scene-aware preset underscore (or a licensed track in `audio/music/bed.*`), UI foley, ducking, 2-pass loudnorm to −14 LUFS + `audio/audio_report.json`. See [`AUDIO.md`](../AUDIO.md).
- `lib/render.mjs` — native Skia Canvas renderer → image2pipe → FFmpeg H.264/AAC MP4. Full renders first run the **pre-render visual QA gate** (instrumented ink/box bounds, edge/overlap checks, chat channel-skin metadata) and refuse to render on warnings.
- `lib/qa.mjs` — standalone per-scene visual QA (`npm run qa`) → `qa/<skill>.json`.
- `lib/render_all.py` — renders all 16 in parallel (4 workers).
- `lib/make_gallery.py` — rebuilds `out/manifest.json`, posters, **5 s autoplay GIF previews** (`out/previews/<skill>.gif`, embedded in the root README so demos play inline on GitHub) and `out/gallery.html`.
- `demos/*/audio/sfx.json` — optional custom SFX cues `{t,type,gain?,pan?}` (types: pop, tick, click, key, buzz, notify, ding, chime, confirm, thud, boom, whoosh, boing, stamp, swipe, rise).

## Reproduce
```bash
cd skill-demos
npm install
pip install --user edge-tts numpy           # + ffmpeg on PATH
python3 lib/build_audio.py                  # edge-tts VO + mix for all 16 (~4 min)
python3 lib/render_all.py                   # 16 × 1800 frames → out/<skill>-60s.mp4 (~8-12 min)
python3 lib/make_gallery.py                 # manifest + posters + GIF previews + gallery.html
```
Single skill:
```bash
node lib/render.mjs zackd_films_explainer --snap=3,15,40   # QA stills -> qa/
node lib/render.mjs zackd_films_explainer                  # full MP4 -> out/
```
Re-run only audio for one skill:
```bash
python3 lib/gen_vo.py --dir demos/chat_flow_explainer --voice en-US-AndrewNeural --rate +10%
python3 lib/mix.py --dir demos/chat_flow_explainer --style chat
# other engine presets: warm-ambient (default), editorial, tech, noir, whimsical, comic, chat, blocky, story, diagram, mech, wellness, warm-acoustic
# optional: --music audio/music/bed.mp3 (licensed track) · --stems full (pre-master stems)
```

## Output
- `out/<skill>-60s.mp4`: 60.000 s, 30 fps, 1800 frames, H.264 High yuv420p + AAC 192k 48 kHz, −14 LUFS.
- Vertical 9:16 (1080×1920): zackd_films_explainer, 3d-map-explainer, all_answers_science, engineered_within_3d, rick_clips_3d_explainer, roblox_style_3d, zelva_parallax_story, chat_flow_explainer, chapter_listicle_explainer, desktop_workflow_explainer, flat_stage_story.
- Horizontal 16:9 (1920×1080): vox_style_explainer, cgp-grey-style, fern_3d_documentary, minutephysics_explainer, paint_explainer.
- MP4s are git-ignored by default (`out/*.mp4`); posters, GIF previews (`out/previews/`), manifest and `out/gallery.html` are tracked. The root README embeds the GIF previews so demos autoplay inline without downloading. Open `out/gallery.html` after rendering to watch/download all 16.

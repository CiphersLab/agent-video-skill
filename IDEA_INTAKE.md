# Idea Intake — from the user's story to Title + Script

Every skill in `skills/` now starts with a mandatory **Step 2 — Idea Intake** (user gate #1) before any voiceover or build begins. Use this page as the checklist / template.

## 1. Ask the user (skip anything they already gave you)

| Question | Options / default |
|---|---|
| **Your idea or story** | Free text — rough notes are fine ("our dental clinic loses enquiries…", "tell the story of…", a product, a lesson, a listicle…) |
| **Video duration** | Default from the chosen skill; must stay inside that skill's range (e.g. 35–60 s Shorts, 60–120 s widescreen). `≈ 2.4–2.6 spoken words/sec` → 15 s ≈ 38 words, 45 s ≈ 110 words, 60 s ≈ 150 words, 90 s ≈ 225 words, 120 s ≈ 300 words |
| **Aspect ratio & resolution** | `9:16` `1080×1920` (Shorts/Reels/TikTok), `16:9` `1920×1080`, `1:1` `1080×1080` — the skill's default pre-selected |
| **Language / accent / voice** | Language + ElevenLabs voice id (or per-project env `ELEVENLABS_VOICE_ID`; `python3 tools/tts/vo.py --list-voices` lists account voices). `edge-tts` only with user approval |
| **Theme / brand palette (optional)** | Skill's default style palette, or a theme preset / custom accent colours applied live in the browser preview |
| **Art pack (2D cartoon story)** | `generic-neutral` (default, no region) · user's own region/origin styling · saved art pack · user-uploaded references — see [`ART_PACKS.md`](ART_PACKS.md) |
| **Text scene-visual preview?** | **No (default)** / **Yes** — if Yes, review the scene-by-scene visuals as editable text (storyboard/treatment) before any graphics are built. See [`VISUAL_TREATMENT.md`](VISUAL_TREATMENT.md) |
| **Social posting pack (optional)** | Ask if they need posting copy: **post caption**, **description**, and/or **hashtags** for social media (or none). Separate from on-screen captions; see [`SOCIAL_POSTING.md`](SOCIAL_POSTING.md) |

## 2. Produce from their idea

1. **Title:** 3–5 platform-ready title options + 1 recommended title (hook-driven, honest to the content, no misleading clickbait).
2. **Script:** a complete script following the skill's Style Bible formula, hitting the chosen duration (trim/expand beats to fit the word budget) and split into timed beats with visual + camera notes.
3. **Outline:** title + script + beat outline + canvas/duration + spoken word count. Flag any invented facts or assumptions the user should correct.
4. **Iterate** until the user says **Approve** / "go".
5. **Optional text treatment (only if the user answered Yes to the text preview question):** write the per-beat Scene Visual Treatment in plain text using `VISUAL_TREATMENT.md` (time, headline, visual, on-screen text/captions, camera, colour/theme, audio/SFX, assets). Let the user edit it cheaply in text and wait for **Approve** before any graphics/VO work. The default answer is **No**, in which case this is skipped.
6. **Optional social posting pack (only when requested at query #7):** draft the post caption, longer description and/or hashtags per `SOCIAL_POSTING.md`, let the user edit, and save to `social-posting.md`; include them in the final handoff.

## 3. Lock the contract

Save to the project folder:

```json
// project.json
{
  "title": "Bright Smile Dental — AI Front Desk in 60 Seconds",
  "aspect_ratio": "9:16",
  "resolution": "1080x1920",
  "duration": 59.8,
  "fps": 30,
  "language": "en",
  "tts_provider": "elevenlabs",
  "elevenlabs_voice_id": "<voice_id>",
  "brand_kit": "lime-studio",
  "art_pack": "generic-neutral",
  "image_model": "google/gemini-3.1-flash-image",
  "visual_text_preview": false,
  "social_pack": { "caption": false, "description": false, "hashtags": false }
}
```

```json
// scenes.json  ->  consumed by tools/tts/vo.py
{
  "voice_id": "<voice_id>",
  "model_id": "eleven_multilingual_v2",
  "rate": "+15%",
  "scenes": [
    { "id": "hook", "text": "…spoken narration for scene 1…" },
    { "id": "problem", "text": "…" }
  ]
}
```

Then continue with the skill's **Step 3 → 6-Stage Production**:
0. Optional 2.5 — Text Scene-Visual Treatment approval *(only when user opted in; default No)*
1. Stage 1 — Lock format/title/script (or optional 5-topic pitch menu)
2. Stage 2 — Beat sheet + voiceover (`tools/tts/vo.py`) + SFX/mix
3. Stage 3 — Vite build + theme/palette config
4. Stage 4 — Visual/technical QA
5. **Stage 5 — Browser preview + theme picker + user approval (gate #2)**
6. Stage 6 — Final render, verification & handoff

## Reference implementations

- `skill-demos/` proves the intake-to-output loop for the 13 explainer/ad skills with original titles/scripts, **edge-tts** voiceovers, a native Canvas renderer and the gallery at `skill-demos/out/gallery.html` (manifest: `skill-demos/out/manifest.json`).
- `cartoon_story_2d` uses art packs (`tools/artpack/art_pack.py`), OpenRouter image generation (`tools/imagegen/openrouter.py`, dry-run + approval gated) and cutout assets (`tools/imagegen/cutout.py`) — see [`ART_PACKS.md`](ART_PACKS.md) and [`IMAGE_GENERATION.md`](IMAGE_GENERATION.md).
- Each production project built with a skill implements the Stage 5 browser preview/approval panel: play/pause, scrubber, scene jump buttons, brand-kit/theme colour picker, **💾 Save as brand kit**, and **✓ Approve this cut** → render command.
- Voiceover tooling: `tools/tts/vo.py` (ElevenLabs default + voice id, edge-tts fallback); see `TTS_PROVIDERS.md`.
- Brand kit tooling: `tools/brand/brand_kit.py`; see `BRAND_KITS.md`.

---
name: cartoon_story_2d
description: "🎨 2D cartoon story production kit for region-agnostic moral / family / explainer animated stories: locked flat 2D cartoon style (clean outlines, cel shading, painted backgrounds, full-body cutout puppets with mouth-flap + expression swaps), user-defined culture/region/generic world via reusable art-direction packs, OpenRouter image generation for character sheets + backgrounds + props (gated dry-run, cached, cost-logged), dialogue/narration voiceover (ElevenLabs default + voice ID / edge-tts fallback), browser preview with art-pack + brand-kit picker and approval gate, and −14 LUFS 16:9 or 9:16 MP4 delivery."
---

# 🎨 2D Cartoon Story — Region-Agnostic Moral / Family / Explainer Animation

A self-contained, end-to-end production kit for **story-first 2D digital cartoon videos** (60–90 s short stories by default, optional long-form chaptered 5–25 min): flat cel-shaded cartoon art, expressive full-body cutout puppets on painted 2D backgrounds, dialogue + narration, word-timed mouth flaps/expression swaps, camera pans/pushes and chapter/scene cuts.

The **medium/storytelling format is locked; the culture is not.** The world, characters, language, script, outfits, architecture, props, music and fonts come from the user's brief through a reusable **art-direction pack** (`art-packs/<slug>/art-pack.json`) — supporting a user's own region/origin styling **or** a neutral generic world that is not associated with any region. Art is generated with **OpenRouter image models** (character sheets, backgrounds, props), gated behind a dry-run + user approval before any credits are spent.

Built on **Vite + HTML5 Canvas / SVG / DOM**, **OpenRouter image generation** (`tools/imagegen/openrouter.py`), **neural TTS** (ElevenLabs `with-timestamps` default / `edge-tts` fallback), **browser preview + approval gate**, **headless Chrome capture**, and **FFmpeg MP4 muxing** (`−14 LUFS`).

🧭 **How to operate:** run the 4 steps in sequence — `Step 0: Environment Check` ➜ `Step 1: Style Bible Lock` ➜ `Step 2: Idea Intake (Story Bible, Art Pack, Brand Kit, Title & Script)` ➜ `Step 3: 6-Stage Production (Asset Plan → Build → QA → Browser Preview & Approval → Render)`. Never generate paid images, start voiceover, or render frames before **user gate #1** (story/characters/scenes, title, script, art pack, brand kit, voice/voice-id, image budget) and **user gate #2** (asset board + browser preview + art-pack/brand-kit/colour approval) are explicit. At intake ask the optional **text scene-visual preview** question (default **No**; if Yes, get sign-off on the written treatment before any asset generation) and the optional **social posting pack** question (caption / description / hashtags — default none). See `ART_PACKS.md`, `IMAGE_GENERATION.md`, `IDEA_INTAKE.md`, `VISUAL_TREATMENT.md`, `SOCIAL_POSTING.md`, `BRAND_KITS.md`, `TTS_PROVIDERS.md`.

---

## 🛠️ Step 0 — Environment & Companion Skills Audit *(auto-run first)*

### 🔍 0.1 Identify the Platform
Detect **macOS / Windows / Linux**, then check the toolchain and companion skills below.

### 📦 0.2 Core Runtime Tools

| 🧰 Tool | 🎯 What It's For |
| :--- | :--- |
| **Node.js (v18+) & npm** | Vite project, timeline/puppet engine, preview server, Playwright/Puppeteer capture |
| **Python 3.10+ & pip** | `tools/tts/vo.py`, `tools/artpack/art_pack.py`, `tools/brand/brand_kit.py`, `tools/imagegen/openrouter.py`, cutout/mixing |
| **`OpenRouter` image gen** | `OPENROUTER_API_KEY` (+ optional `OPENROUTER_IMAGE_MODEL`) for character sheets, backgrounds and props via `tools/imagegen/openrouter.py`. Verify with `python3 tools/imagegen/test_openrouter.py` (offline mocks) and `python3 tools/imagegen/openrouter.py list-models`; **run `--dry-run` before any paid generation**. If the key is missing, plan assets via `--dry-run` / `art_pack.py prompt` and report `❌ Needs Action: OPENROUTER_API_KEY` before generating |
| **`ElevenLabs` TTS (default)** | `ELEVENLABS_API_KEY` + voice id (`--voice-id <id>` or per-project `ELEVENLABS_VOICE_ID`). Use shared `tools/tts/vo.py` — `with-timestamps` returns audio + alignment → word-level `timings_raw.json`; `--list-voices` lists account voices |
| **`edge-tts`** (Python package) | Verify with `python3 -c "import edge_tts"` — free fallback narration (use only when the user approves fallback); supplies `WordBoundary` timestamps; supports Hindi/other languages via voice names |
| **Pillow + numpy** | `tools/imagegen/cutout.py` transparent cutouts; optional contact sheets |
| **FFmpeg & ffprobe** | −14 LUFS mastering, H.264/AAC MP4 muxing, verification |
| **Google Chrome / Chromium** | System binary or Playwright/Puppeteer Chromium — headless 1080p capture |
| **`yt-dlp`** | Reference-video inspection in Step 1 (optional) |

> 🎙️ **TTS provider policy:** ElevenLabs is the default — see `TTS_PROVIDERS.md` and `tools/tts/vo.py`. Voice id comes from `--voice-id` or per-project `ELEVENLABS_VOICE_ID` (if unset, run `--list-voices` and ask the user; never hard-code keys). If `ELEVENLABS_API_KEY` is missing, ask the user to export it or approve the `edge-tts` fallback (`--fallback` / `--provider edge-tts`); never silently switch. One voice per `vo.py` run — for multi-character dialogue run each speaker separately with their own voice id/voice and merge the timing files. For `edge-tts`, pick a voice from the offline gallery (`python3 tools/tts/voices.py build` → `voice-gallery/index.html`) or catalog (`voices.py list/resolve`); a gallery/`voices.py select` choice is explicit approval — see `VOICES.md`.
>
> 🎵 **Music & mix engine:** use the shared `tools/audio/mix.py` for a scene-aware procedural bed or a licensed music file, VO ducking, stems and the audio QA report — see `AUDIO.md`.
>
> 🎨 **Brand kits:** backdrop, caption colours, logo/fonts, voice defaults and CTA live in `brand-kits/<slug>/brand-kit.json` — see `BRAND_KITS.md` and `tools/brand/brand_kit.py`.
>
> 🌍 **Art-direction packs:** palette, character/environment guides, props, music, fonts and prompt fragments live in `art-packs/<slug>/art-pack.json` (starter presets in `art-packs/_presets/`; default `generic-neutral`) — see `ART_PACKS.md` and `tools/artpack/art_pack.py`.
>
> 🖼️ **Image generation policy:** OpenRouter key from env/`.env` only (never write it into projects or logs). Always show the dry-run asset plan + model + count + rough cost and get explicit approval before spending credits; every asset is cached + sidecar-logged (`imagegen-log.jsonl`).

### 🧩 0.3 Companion Video Production Skills (5)
| 🧩 Skill | 🔗 Source | 🎯 Role |
| :--- | :--- | :--- |
| **`rea-video`** | `https://github.com/JuneYaooo/rea-video` | Shot-by-shot reference reverse-engineering |
| **`claude-video`** (`skills/watch`) | `https://github.com/bradautomates/claude-video` | Keyframe + transcript extraction, final MP4 spot-check |
| **`cinematic-skills`** | `https://github.com/AustinZ21/cinematic-skills` | Camera move / timing principles for 2D pans and cuts |
| **`threejs-skills`** | `https://github.com/CloudAI-X/threejs-skills` | Only if optional subtle parallax/depth is added; default is pure 2D |
| **`webapp-testing`** | `https://github.com/anthropics/skills/tree/main/skills/webapp-testing` | Headless console-error checks and per-beat screenshot QA |

### ✅ 0.4 Install & Readiness Report
- Quietly check what's there; install **only what's missing** (print the exact command if admin rights are needed).
- Output a short **Environment Readiness Summary** tagged `✅ Ready` / `⚠️ Fallback` / `❌ Needs Action`: active TTS provider (`TTS: ✅ ElevenLabs (voice <id>)`, `⚠️ Fallback: edge-tts (user-approved)`, or `❌ Needs Action`), `Brand kits: ✅ <n> saved / <m> presets`, `Art packs: ✅ <n> saved / <m> presets`, and `Image generation: ✅ OPENROUTER_API_KEY set` or `⚠️ OPENROUTER_API_KEY missing — dry-run only until set`.
- Then roll into Step 1 — or jump to Step 3 → Stage 1 if the Style Bible already covers the user's needs.

---

## 🎨 Step 1 — Reference Inspection & Style Bible Lock

Use **`rea-video`** / **`claude-video`** or `yt-dlp` + `ffmpeg` contact sheets to study pacing, cut rhythm and thumbnail composition of the reference 2D cartoon-story channels:

**🎞️ Reference Videos (style format reference only — do NOT copy their cast, scripts, names or artwork):**
- https://www.youtube.com/watch?v=AeAedctGOI0 — Golmol Toons: “बारिश में आलू पराठे वाला” (Hindi 2D cartoon moral story, rainy village street, food cart, multiple characters)
- https://www.youtube.com/watch?v=Ub40kMCXYI8 — Golmol Toons: “गरीब मजदूर और भगवान की परीक्षा” (Hindi 2D cartoon moral story, village/home interiors, family around food)

**🔒 Locked Style Bible Pillars** *(style DNA is fixed; region, cast, world, language and palette come from the chosen **art pack** + user brief)*:

| 🏛️ Pillar | 📌 What to Lock |
| :--- | :--- |
| **1 · Format, Canvas, Titles & Subtitles** | **Canvas** `16:9` `1920×1080` default (alt `9:16` `1080×1920` for Shorts, `1:1` optional), **30 fps**. **Runtime modes:** default **short story 60–90 s** (~150–225 spoken words at 2.4–2.6 words/sec); optional **long-form chaptered 5–25 min** (multiple chapters/scenes, same engine) — choose at intake. **Typography:** title/chapter cards, optional subtitles and thumbnail title rendered in code with fonts from the art pack, correct script + direction (Devanagari/CJK/Arabic-Latin RTL etc.); **never bake text into generated images**. Subtitles optional (default on for dialogue/narration; keep 1–2 lines, bottom safe zone). |
| **2 · Locked 2D Art DNA** | **Flat 2D digital cartoon illustration:** clean dark outlines of consistent weight, two-tone cel shading, warm hand-painted 2D background art, saturated but harmonious palette from the art pack, friendly natural proportions, original characters. **No 3D/CGI, no photorealism, no collage, no paper-cutout overlay, no baked-in text/watermarks.** Every generated asset uses the art pack's `prompt_fragments.style_lock` + `negative`; the same style lock is sent for all assets so line weight/palette stay consistent. |
| **3 · Characters & Consistency** | 3–6 story characters defined in the **story bible** (`characters.json`): name, role, age, look, skin/hair/outfit, personality. Generate one **full-body character reference sheet** per character on a plain white background (`tools/imagegen/openrouter.py`, `type: character`), cut out with `tools/imagegen/cutout.py`, then generate expression/pose variants (neutral/happy/sad/angry/surprised/thinking + mouth open/closed + gesture/arm poses) with the approved sheet as `--ref` conditioning so face/outfit stay consistent. Cast look follows the **art pack** + user brief — own region/origin or generic neutral — never a hard-coded default ethnicity/outfit. |
| **4 · World, Backgrounds & Props** | One text-free full-bleed **background plate** per location (`backgrounds/<loc>.png`, 16:9 1K–2K, no people, open lower-centre floor area for puppets): home interior, street/lane, shop, transport stop, school, community buildings — architecture/props/food per the art pack + user's setting. Generate the first approved background as the style anchor, then pass it as `--ref` for remaining plates. **Props** (cart, plates, basket, bag, lantern, bicycle, etc.) generated on plain backgrounds (`type: prop`), cut out where they need to sit in front of characters. Optional **thumbnail plate** generated separately (`type: thumbnail`); its title text is drawn in code. |
| **5 · Puppet Animation, Scene Grammar & Motion** | **Cutout puppet rig** on each character: subtle idle breathing/bob (2–5 px, 0.4–1 Hz), blink every 2–4 s, **mouth open/closed frame swapped on the speaker's word timings** (`timings_raw.json`), head tilt/nod, brow/expression swaps (neutral → worried/angry/happy/sad per beat), arm/gesture pose swaps on stressed words, occasional small step/hop/exit-enter; soft contact shadows, depth scaling (closer = larger). **Scene grammar:** story-first — hook (≈0–3 s) → setup (who/where) → inciting problem → rising beats/conflict → turn/resolution → **moral/end card** (hold ≥2.5 s) with optional CTA; one clear story action/focus per beat (1.5–4 s), no static frame >2.5 s. **Camera:** slow push-in/pan on the painted plate (Ken Burns 1.0→1.08), occasional parallax between foreground props/characters/background, cut or gentle crossfade between locations; chapter/title cards for long-form. |
| **6 · Dialogue, Narration, Music & Audio** | Story told through **character dialogue + narrator** (short, natural spoken sentences; cultural names/idioms per the user's brief). Voiceover via `tools/tts/vo.py` — **ElevenLabs default** with user's voice id(s) (one voice per speaker run), `edge-tts` only on approval. Dialogue lines alternate voices by speaker; narrator can share or have their own voice. **Score/SFX from the art pack's `music_ambience`:** gentle regional/neutral bed (ducked ≈6 dB under VO), location ambience + small foley (rain, kitchen, footsteps, cart bell, paper, chimes) — no copyrighted music; no dead air >0.5 s. Master **−14 LUFS integrated, true peak ≤ −1 dBTP**, AAC 192k 48 kHz stereo. |

**🎛️ Adaptation Matrix — the skill molds to the user's brief (decide in Step 2):**

| Dimension | Options to resolve with the user |
| :--- | :--- |
| **Region / world** | **Generic neutral** (default, no regional markers) · **user's own region/origin** (e.g. East/West African town, South Asian village, East Asian town, MENA neighbourhood, Latin American town, European town, or custom) · saved art pack · upload own reference images |
| **Characters & story** | Any cast/roles/outfits/names — created fresh per story from the brief; never a fixed cast or stereotype |
| **Language & script** | Any language + script (Hindi/Devanagari, English/Latin, Arabic/RTL, Chinese/CJK, Swahili/Latin, etc.); TTS voice + font + direction must match |
| **Story mode & tone** | Moral tale · family/emotional drama · folktale · comedy · educational/explainer story · custom; **short 60–90 s** default or **long-form chaptered 5–25 min** |
| **Format** | `16:9` `1920×1080` default · `9:16` `1080×1920` Shorts cutdown · `1:1` optional; 30 fps |
| **Art pack** | `generic-neutral` default or a regional preset / saved pack / custom pack (`ART_PACKS.md`); controls palette, character/environment guides, props, music, fonts and prompts |
| **Brand kit / theme** | Saved kit in `brand-kits/` or preset (`lime-studio`, `emerald-navy`, `midnight-amber`, `warm-sand`, `berry-rose`) for caption/end-card/UI colours, logo, voice defaults (`BRAND_KITS.md`) |
| **Voice(s)** | ElevenLabs voice id(s) per speaker/narrator (`ELEVENLABS_VOICE_ID` / `--voice-id`) or approved `edge-tts` voice(s) matching language/accent |
| **Image model** | OpenRouter image model id from `list-models` (e.g. Nano Banana 2 / Pro / cheaper model) chosen with the user by quality vs budget |
| **Subtitles & CTA** | On/off subtitles + language; end-card moral/CTA text (e.g. “Comment STORY…”, follow prompt) |

---

## 💡 Step 2 — Idea Intake: Story → Art Pack, Duration, Brand Kit, Title & Script *(user gate #1 — wait for approval)*

The user can describe their story idea in their own words, paste a script, ask for story/title pitches, or specify their region/culture or explicitly ask for a generic world. Never jump straight into paid image generation.

### 2.1 Ask first (unless the user already provided it)
1. **Story idea / script:** “What is the story, who is it about, where does it happen, and what is the moral or ending? Rough notes are fine — or ask me for 3–5 story/title ideas. Paste a script if you have one.”
2. **Region / origin styling:** “Should the characters and world use **your own region/origin styling**, a **neutral generic world not tied to a region** (default `generic-neutral`), or a saved art pack? You can also upload your own character/location references.” Record the chosen `art_pack` slug or custom pack.
3. **Story mode, aspect ratio & runtime:** **short story 60–90 s** (default 60–90 s, ~150–225 words) or **long-form chaptered 5–25 min**; `16:9` `1920×1080` default, `9:16` `1080×1920` or `1:1`; subtitles on/off; language/script. If the user supplies a script/dialogue, lock it **verbatim** (no rewriting/trimming/expanding; save canonical text to `script-source.md`) and let the runtime follow the measured TTS speech (dynamic) — flag any conflict with a requested fixed runtime instead of editing silently.
4. **Voice(s), language & voice id:** confirm language/accent/script and each speaker's voice; **ElevenLabs is default** — ask for voice id(s) or per-project `ELEVENLABS_VOICE_ID` (run `--list-voices` if needed). Use `edge-tts` only with approval (appropriate language voice(s) like Hindi `hi-IN-MadhurNeural`/`hi-IN-SwaraNeural`, etc.). For edge-tts, listen in the offline gallery (`voice-gallery/index.html`, built by `python3 tools/tts/voices.py build`) or resolve/list voices with `voices.py`, then save with `voices.py select <voice> --project .` (`--brand <slug>` / `--default` also supported); see `VOICES.md`.
5. **Brand kit (theme, captions, end card, voice defaults):** offer saved kits (`brand_kit.py list`) + presets (`lime-studio`, `emerald-navy`, `midnight-amber`, `warm-sand`, `berry-rose`) or build a custom kit from the user's colours/logo (`BRAND_KITS.md`).
6. **Image model & generation budget:** show current image-output models + pricing from `python3 tools/imagegen/openrouter.py list-models`; agree the model tier and confirm that generating character sheets/backgrounds/props costs OpenRouter credits and will only run after a dry-run asset list is approved.
7. **Text scene-visual preview (optional — default No):** “Do you want to review the planned scenes as written text (scene-by-scene storyboard/treatment) before any images are generated? **No (default) / Yes**.” If No or unanswered, continue with 2.3/2.4. If Yes, produce the Text Scene-Visual Treatment (2.5 and `VISUAL_TREATMENT.md`) after the story bible/script and wait for approval before any asset generation.
8. **Social posting pack (optional — ask):** whether they want post-publishing copy with the final video — **post caption**, **longer description** and/or **hashtags** (or none). Separate from on-screen subtitles. Draft per 2.6 and `SOCIAL_POSTING.md`; never invent stats or auto-post.

### 2.2 Brand kit & art pack — choose, create & save *(reusable packs for all future videos)*
- **Brand kit:** check saved kits first with `python3 tools/brand/brand_kit.py list`; if one matches, select it (`brand_kit.py apply --project <dir> --brand <slug>`). Otherwise `python3 tools/brand/brand_kit.py new <slug> --from <preset> --name "<Brand>"`, tweak via `set` or in the Stage 5 preview (colour pickers + **💾 Save as brand kit**), validate with `brand_kit.py validate <slug>`. Record `"brand_kit": "<slug>"` in `project.json`. The kit drives caption/subtitle/end-card/badge colours, logo, fonts defaults, voice defaults and CTA keyword.
- **Art pack:** check saved packs with `python3 tools/artpack/art_pack.py list` (`art-packs/<slug>/art-pack.json`, presets in `_presets/`). If generic neutral fits, use `generic-neutral`. For a regional/origin or custom look, create one from a preset or scratch: `python3 tools/artpack/art_pack.py new <slug> --from <preset> --name "<Name>" --region "<specific region/era>"`, then edit `character_guide`, `environment_guide`, `palette`, `props_food`, `music_ambience`, `fonts` and (if needed) `prompt_fragments` via `set` or the Stage 5 asset-board editor + **💾 Save as art pack**; validate with `art_pack.py validate <slug>`; apply with `artpack.py apply --project <dir> --art-pack <slug>`. Record `"art_pack": "<slug>"` in `project.json`. Presets are editable starting points — the user's own words about their culture/world override preset text.

### 2.3 Then produce
1. **Title options:** 3–5 platform-ready, honest title options + 1 recommended title in the chosen language, plus thumbnail title text (drawn in code later) and moral/end-card line.
2. **Story bible + script:** complete timed script hitting the chosen runtime (or a verbatim user script — never rewrite/trim/expand supplied dialogue; save its canonical text to `script-source.md` and let runtime follow the measured TTS), decomposed into scenes/beats with:
   - `characters.json` — **3–6 characters**: `{id, name, role, age, look, skin, hair, outfit, personality, voice}` (appearance derived from the art pack + user brief);
   - `locations.json` — each place `{id, name, description, props}` (architecture, street/interior, props/food per art pack + brief);
   - `scenes.json` — one entry per spoken line/shot: `{id, speaker, text, location, action, expression, gesture, duration?, chapter?}` (dialogue + narrator lines in order; short sentences; for a verbatim user script the texts must match `script-source.md` word-for-word);
   - **story structure:** hook → setup → problem → rising beats → turn/resolution → **moral/end card** (with optional CTA).
3. **Asset & cost outline:** list the planned generated assets (character sheets + expression/pose variants, backgrounds, props, thumbnail) with chosen OpenRouter model, aspect/size and rough cost; flag any invented facts/figures as illustrative. Then note that dry-run prompts will be shown for approval before any paid generation.
4. **Iterate** on feedback until the user explicitly says **Approve** / “go”.

### 2.4 Lock
- Save the approved contract to `project.json` (`title`, `language`, `script_direction`, `story_mode` (`short` | `longform`), `art_pack`, `brand_kit`, `aspect_ratio`, `resolution`, `duration`, `fps`, `chapters?`, `subtitles`, `tts_provider`, `elevenlabs_voice_id` / `voice_assignments`, `image_model`, `visual_text_preview`, `social_pack`, `cta_keyword`, `moral`).
- Save approved cast/world/script to `characters.json`, `locations.json`, `scenes.json` (and `script-source.md` when the script is user-supplied and locked verbatim) in the project folder.
- **Do not** generate images (paid), start Stage 2 voiceover, or build until user gate #1 is approved.

### 2.5 Optional — Text Scene-Visual Treatment *(only when the user opted in at 2.1 #7 — default No)*
If the user answered **Yes** to the text scene-visual preview:
- After the title + story bible + script draft (before locking or starting image generation / VO / build), write the **scene-by-scene visual plan in plain text — no images yet** — using the template and per-style field guide in `VISUAL_TREATMENT.md`: one block per beat with `time range`, `chapter/title`, `location/background plate`, `characters on stage` (which cutout, expression, pose, position/depth), `puppet action & motion` (mouth flaps, gestures, entry/exit), `camera & transition` (push/pan/cut/fade), `on-screen text / subtitles / chapter card`, `colour/theme/art-pack notes`, `audio/music/SFX`, `assets needed` (character sheet/variant/background/prop).
- Present it in chat in short, editable lines; the user can change cast look, a location, a gesture, a prop or camera move cheaply in text. Re-present until they reply **Approve** / “looks good”.
- Save approved text to `visual-treatment.md`, set `"visual_text_preview": true` in `project.json`, and use it as the spec for asset generation (Stage 3a), voice/timing (Stage 2) and QA (Stage 4).
- **Gate:** when the user opted in, do **not** generate images, voiceover or graphics before this written treatment is approved. When opted out (default **No**), skip this section entirely.

### 2.6 Optional — Social Posting Pack: Caption, Description & Hashtags *(only when requested at 2.1 #8)*
On-screen subtitles are always part of the video; this is **post-publishing copy** around it. When requested, draft after title/script approval (or at handoff) and let the user edit:
- **Post caption (1–2 lines):** hook + story payoff/moral + CTA; respect platform preview lengths (Instagram/Facebook ≈125 chars, TikTok ≈150, YouTube Shorts title ≤100, X ≤280).
- **Description (2–4 short paragraphs):** concise story summary, moral, key beats, CTA, relevant links/handle, and required disclosure (e.g. AI-generated voice/visuals, #ad/paid partnership) — no keyword stuffing.
- **Hashtags (5–15 unless platform differs):** mix 2–3 broad, 3–6 niche (story/moral/language/theme), 1–2 branded; no banned/spam/misleading tags; platform-appropriate counts.
- **Rules:** truthful to the approved script (no invented stats, reviews or testimonials; label illustrative figures), match the user's language and end-card CTA, include required disclosures, never auto-post. Save approved copy to `social-posting.md` (optionally `social-posting.json`).
- **Handoff (Stage 6):** deliver the requested caption/description/hashtags with the MP4 + thumbnail and record `"social_pack": {"caption": true|false, "description": true|false, "hashtags": true|false}` in `project.json`.

---

## 🚀 Step 3 — 6-Stage Video Production Pipeline

### 🟡 Stage 1 — Format, Story Mode, Title/Script Lock & Optional Pitches *(user gate #1 — wait for approval)*
> ℹ️ **Step 2 already covers idea/story intake, art pack, brand kit, title, cast/world bible, script and image budget.** Use this stage to lock that approved contract — or, when the user asks for pitches, present 3–5 story/title ideas first.

**Default format:** `16:9` `1920×1080`, **30 fps**, **short story 60–90 s** (default 60–90 s; optional long-form chaptered 5–25 min); alternatives `9:16` `1080×1920`, `1:1`.

**Optional story pitch menu (only if the user wants ideas):** pitch 3–5 original story concepts built for the chosen tone/region/language, each with: **Title**, **1-line hook**, **characters (3–5)**, **setting/locations**, **moral/ending**, **story mode & rough runtime**, **art pack suggestion**, **thumbnail idea** — and note they are original, not copied from reference channels.
> 🛑 **STOP here and wait for the user's selection/approval before entering Stage 2 or spending image credits.**

### 🟢 Stage 2 — Beat Sheet, Dialogue, Voiceover / Audio & Word-Level Timing
Once approved:
1. **Beat sheet & dialogue JSON:** expand `scenes.json` into a timed beat sheet (short story: ~10–18 beats for 60–90 s, each 1.5–5 s; long-form: chaptered scenes). Each beat lists `{id, t, chapter?, speaker, line, location, action, expression, gesture, camera, caption?, sfx}` and which exact spoken word triggers mouth flaps/gesture/expression swaps. Keep moral/CTA end card hold ≥2.5 s. Keep every number/claim consistent with the approved script and label illustrative figures.
2. **Voiceover & word timing — ElevenLabs default / edge-tts fallback:** group lines per speaker; for each speaker run `python3 tools/tts/vo.py --input scenes_<speaker>.json --out-dir audio/<speaker> --rate +10% --voice-id <id>` (ElevenLabs `with-timestamps` → word-level `timings_raw.json`), or with user-approved fallback `--fallback` / `--provider edge-tts` and an appropriate language voice. Merge per-speaker timing files into `audio/timings_raw.json` / `timings.json` with global scene offsets. For a verbatim user script, let runtime follow the measured speech (dynamic; update `project.json` duration and cues) — never trim/rewrite supplied lines. Otherwise trim/expand original lines so runtime lands in the chosen range (short: 60–90 s; long-form: target chapters).
3. **Music, ambience, SFX & master:** build/curate a soft bed matching the art pack's `music_ambience` (or neutral light acoustic/piano), location ambience and small synced foley (rain, kitchen sizzle, footsteps, cart bell, paper, chime); duck bed ≈6 dB under VO. Master to **−14 LUFS, LRA ≤ 6 LU, true peak ≤ −1 dBTP**; AAC 192k 48 kHz stereo. No copyrighted music.

### 🔵 Stage 3a — Asset Plan, Dry-Run & OpenRouter Image Generation *(explicit approval before spend)*
1. **Write `assets-plan.json`** in the project (types `character` | `background` | `prop` | `thumbnail`; `references` for variants; `out` paths under `assets/`):
   - **character sheets** (one per character; `aspect_ratio: "3:4"`, `image_size: "2K"`; prompt describes full-body look from the story bible + art pack),
   - **expression/pose variants** (mouth open/closed, happy/sad/worried/angry/surprised, arm gestures) referencing the character's neutral sheet,
   - **background plates** (one per location; `16:9`, `1K`/`2K`; text-free, open staging area; reference the first approved background for style consistency),
   - **props** (plain background, cutout) and **thumbnail plate** (`16:9` or `9:16` matching format; title added in code).
2. **Dry-run:** `python3 tools/imagegen/openrouter.py batch --plan assets-plan.json --out-dir assets --dry-run` → review `assets/dry-run-plan.json` (composed prompts, model, aspect/size, reference count). Show the user the asset list, chosen model (from `list-models`), count and any estimated cost. **Wait for approval** (and fix prompts/scope first — this is cheap).
3. **Generate:** only after approval, run the batch without `--dry-run` (model from Step 2 / project contract; add `--force` or `--only <id>` for fixes). On 401/402/404/429 errors report clearly and fix before retrying; each asset has a sidecar `.json` + `imagegen-log.jsonl` (model, usage, status) and cache in `.openrouter-cache/`.
4. **Cut out & prep:** run `python3 tools/imagegen/cutout.py --in <raw> --out <transparent.png>` for character sheets/variants/props on plain backgrounds; verify alpha edges visually. Optionally crop/resize backgrounds with Pillow/FFmpeg to exact 1920×1080 (or 9:16) canvas. If an asset drifts off-style, regenerate only that asset with a tightened prompt / reference. **Do not proceed to the asset board if the key is missing or any core asset is broken** — report status instead.

### 🔵 Stage 3b — Modular Visual Engine Build (art-pack + brand-kit driven)
Assemble a self-contained **Vite** project sized for the chosen canvas (`1920×1080` / `1080×1920` / `1080×1080`):
- **Art pack → theme & prompt config:** load `art-packs/<slug>/art-pack.json` into `src/artpack.js` (palette, fonts, region, music notes) and use it for any remaining prompt/asset plan. **Brand kit → UI/typography config:** load `brand-kits/<slug>/brand-kit.json` into `src/theme.js` (caption/subtitle pill colours, end-card/badge/chip colours, fonts, logo, voice defaults, CTA). No hard-coded palette — every visual token reads from packs.
- **Stage & layer compositor:** deterministic `DirectorTimeline.setTime(t)` (seeded RNG, no wall-clock, preloaded images/fonts, `?render=1` route for capture, `window.captureFrame(q)` at target resolution). Layers back-to-front: background plate (Ken Burns scale/translate per beat) → optional foreground prop strip/parallax → character cutouts positioned by floor marks/depth scale with soft contact shadows → expression/mouth/arm overlay swaps → particle/weather/prop effects → subtitle/headline/chapter-card overlay → end card. Pre-cache static bitmap layers; rebuild caches when art-pack colours/fonts or brand-kit/caption tokens change.
- **Puppet rig:** for each character, frame set `{neutral, mouthOpen, mouthClosed, happy, sad, worried, angry, surprised, armNeutral, armGestureA, armGestureB}` (fall back gracefully if a variant wasn't generated); driver reads the speaker's word timings → mouth open on words/syllables, closed on gaps; blink timer; expression/gesture per beat; idle bob/tilt; enter/exit/small hop tweens. Position/scale per scene defined in beat sheet.
- **Story overlays & text in code:** titles/chapter cards, optional subtitles (karaoke word reveal driven by timings, readable in language's font + RTL if needed), end-card moral + CTA pill from brand kit (`defaults.cta_keyword` or brief). Thumbnail generator: compose thumbnail plate + big title text in code → `thumbnail.jpg`.
- **Storyboard sync:** map each scene/beat to location, characters on stage, expression/gesture states, camera transform and captions; one clear action per beat; scene transitions per beat (cut/crossfade) and Ken Burns keep-away from static frames. Optional subtle parallax is fine; no 3D rendering.
- **Assets policy:** all character/background/prop rasters come from approved OpenRouter generations or user uploads (never scrape copyrighted art, real logos, celebrities or the reference channel's characters); fonts must cover the chosen script (bundle open fonts like Noto Sans / Inter / Art pack fonts with licenses).
- **Interactive preview (Stage 5):** control panel with play/pause, scrubber, scene/beat jumps, **asset board** (character sheets, variants, backgrounds, props, thumbnail with approve/regenerate notes), **art-pack picker + editor** (palette/fonts/region text, live palette override, **💾 Save as art pack** → `art-packs/<slug>/art-pack.json`), **brand-kit picker + caption/end-card colour pickers**, **💾 Save as brand kit**, and **✓ Approve this cut** printing `node scripts/render.mjs --art-pack=<slug> --brand=<slug> && npm run encode`.

### 🟣 Stage 4 — Visual, Technical & Sync QA *(self-check and fix)*
- Using **`webapp-testing`** (or dedicated headless Chrome/Puppeteer): run `vite build`, serve `dist/`, capture exact target-resolution screenshots of **every beat** (+ contact sheet) and test forward/reverse seeking on `window.DirectorTimeline.setTime(t)`.
- Check **0 console/runtime errors**; verify:
  - **style lock:** all assets look like the same 2D flat-outline cel-shaded painted world (no 3D/photoreal, no baked-in text/watermark, consistent line weight/palette); portraits don't visibly drift between shots;
  - **world/culture correctness:** characters, outfits, architecture, props, food, names, script, fonts and direction match the chosen art pack + user brief; generic neutral really has no accidental regional markers; nothing stereotyped/caricatured; no copied reference cast;
  - **puppet sync:** mouth flaps on the right speaker's words, expression/gesture swaps land on intended words, blinks/idle don't jitter, contact shadows/feet sit on floor marks, no floating/cropped heads/limbs, characters don't hide each other's faces;
  - **story & pacing:** hook in first 3 s, every beat present in order, one clear action per beat, no dead frame >2.5 s, transitions clean, end card holds ≥2.5 s with correct moral/CTA; runtime in range (60–90 s short or target long-form);
  - **text/overlays:** subtitles/chapter cards fit 1–2 lines in safe zones, correct font/glyphs (no tofu boxes), RTL handled, readable contrast ≥ WCAG AA-ish for large bold text; thumbnail readable at small size;
  - **audio:** dialogue/narration clear over bed, no clipping, levels/loudness verified, language/voice matches.
- Inspect captured frames with your image-reading tool; fix every issue (regenerate only affected assets if needed), rebuild and re-verify before preview approval.

### 🟣 Stage 5 — Asset Board, Browser Preview, Theme & Approval Gate *(user gate #2 — required before render)*
The user must review the generated art and the cut in a real browser **before** final frames are rendered.
1. **Build & serve preview:** run the Vite build, serve (`npm run dev` or `npm run preview -- --host`), and give the user a clickable preview URL. On a remote machine bind `--host 0.0.0.0` and share the reachable address/port-forward.
2. **Asset board (before/alongside video):** show every generated character sheet, variant, background, prop and thumbnail; allow **Approve asset** / request **Regenerate** notes (regeneration costs credits — confirm before running `--force`/`--only`). Surface the image model + usage log.
3. **Preview controls (must exist):** external panel with:
   - ▶ Play / ❚❚ Pause, ⟲ Restart, Loop toggle, timeline scrubber with live time + active-beat highlight;
   - **scene/beat jump buttons** + character/asset selector;
   - **art-pack picker + editor:** saved packs + presets + live palette/font overrides, **💾 Save as art pack** (persist to `art-packs/<slug>/art-pack.json` for reuse);
   - **brand-kit picker + editor:** saved kits + presets + live caption/end-card/badge colours & fonts, **💾 Save as brand kit** (persist to `brand-kits/<slug>/brand-kit.json`);
   - **✓ Approve this cut** — records approval and prints the exact render command using the chosen packs (`node scripts/render.mjs --art-pack=<slug> --brand=<slug> && npm run encode`).
4. **Theme/asset management:** all colours/fonts come from the art pack + brand kit (never scattered hard-coded); if palette/fonts are baked into cached canvas/bitmap layers, rebuild caches when packs/colours change. Regenerated assets must be re-QA'd.
5. **Gate:** wait for the user's explicit **“Approved”** (or requested tweaks). If they change cast/backgrounds/assets, art pack/theme, subtitle/end-card colours, voices, script or timing, re-run QA + preview and get approval again. Only after approval run Stage 6 with the approved art pack + brand kit + providers.

### 🔴 Stage 6 — Final Render, Verification & Handoff
- Capture all frames at **30 fps** at exact resolution and pipe to FFmpeg to mux the final **MP4** (`libx264`, `-crf 18`, `-pix_fmt yuv420p`, `-profile:v high`, AAC 192k 48 kHz stereo, `-movflags +faststart`) with the mastered **−14 LUFS** mix, approved art pack (`--art-pack=<slug>`) and brand kit (`--brand=<slug>`). Export `thumbnail.jpg` (title text rendered in code) and optional poster/cover.
- Run final verification: `ffprobe` streams/codecs/resolution/fps/frame count/duration/bitrate, `moov` before `mdat`, loudness (−14 LUFS, TP ≤ −1 dBTP), runtime in range, plus encoded-MP4 spot-check strips (hook, 2–3 story beats, turn/resolution, end card) and audio spot-check.
- **Deliver the result:** hand over the clickable MP4 path, `thumbnail.jpg`, the saved **art pack** and **brand kit** slugs, a short summary of title/language/story mode/runtime/cast/art-pack/brand-kit/voice/images used, the QA contact sheet, and the image-generation log summary (model, asset count, usage) + how to regenerate any asset (`assets-plan.json`, `--only <id> --force`). Auto-open via `open`/`start`/`xdg-open` when appropriate.
- **Social posting pack (if requested):** include the approved post caption, description and hashtags from `social-posting.md` in the handoff.

---

## 🚫 Do-Not List
- Do **not** force any region, ethnicity, skin tone, outfit, language or religion on a story — default to the user's brief or `generic-neutral`; never hard-code a default culture or use stereotypes, caricatures, poverty imagery or sacred symbols disrespectfully.
- Do **not** copy the reference channels' characters, names, scripts, artwork or branding — original cast and story only; no real brand logos, celebrity likenesses or copyrighted characters in prompts/assets.
- Do **not** spend OpenRouter credits without showing the dry-run asset plan + model + count and getting explicit approval; never run generation before user gate #1; never log/commit the API key; regenerate only what is needed (`--only`, `--force`) and reuse the cache.
- Do **not** bake titles, subtitles, labels or watermarks into generated images — render all text in code with fonts that support the chosen script and RTL direction.
- Do **not** drift from the locked 2D cartoon style (no 3D/CGI, photorealism, mixed art styles or mismatched character designs); keep the style lock + references for variants/backgrounds.
- Do **not** hard-code colours, fonts or voices in multiple files — art pack + brand kit are the single source of truth; default art pack `generic-neutral`, default brand kit per user.
- Do **not** leave a static frame >2.5 s, let mouth flaps/expressions desync from word timings, let characters overlap faces/cover subtitles, or crop heads/feet; avoid clutter, jitter and dead air >0.5 s.
- Do **not** switch to `edge-tts` silently or hard-code an ElevenLabs voice id — confirm with the user; voice id comes from `--voice-id` / `ELEVENLABS_VOICE_ID`.
- Do **not** skip user gate #1 (story/cast/world/art pack/brand kit/title/script/image budget) or user gate #2 (asset board + browser preview + art-pack/brand-kit approval); never start final frame capture/render before the approved cut.
- Do **not** use copyrighted music; use art-pack-appropriate or neutral original/royalty-free beds and ambience; disclose AI-generated voice/visuals where required.
- Do **not** force the optional text scene-visual treatment on users (default **No**); if they opted in, never generate images or voiceover before approving the written treatment.
- Do **not** invent fake stats, reviews, testimonials or moral claims, or use banned/misleading hashtags in social copy; never auto-post without explicit approval.
- Do **not** mix rules from other style folders into this skill (e.g. collage/3D/vector-blueprint styles stay in their own skills).

---

## 📎 Shared Toolkit References
- **Art-direction packs:** `ART_PACKS.md` · saved `art-packs/<slug>/art-pack.json` · presets `art-packs/_presets/` (`generic-neutral` default + 7 regional starting points) · CLI `python3 tools/artpack/art_pack.py` (`list`, `show`, `validate`, `new`, `set`, `apply`, `export`, `import`, `prompt`).
- **Image generation (OpenRouter):** `IMAGE_GENERATION.md` · `python3 tools/imagegen/openrouter.py` (`list-models`, `generate`, `batch`, `--dry-run`, `--ref`, `--only`, `--force`) · cutout `python3 tools/imagegen/cutout.py` · offline tests `python3 tools/imagegen/test_openrouter.py`.
- **Brand kits:** `BRAND_KITS.md` · saved `brand-kits/<slug>/brand-kit.json` · presets `brand-kits/_presets/` · CLI `python3 tools/brand/brand_kit.py` (`list`, `show`, `validate`, `new`, `set`, `apply`, `export`, `import`).
- **Voice/TTS:** `TTS_PROVIDERS.md` · `python3 tools/tts/vo.py --input scenes.json --out-dir audio [--voice-id ID] [--provider elevenlabs|edge-tts] [--fallback] [--list-voices]` → `audio/scene*.wav` (48 kHz stereo) + `audio/timings_raw.json` (word-level, provider-agnostic); tests `python3 tools/tts/test_tts.py`. Edge voice gallery/catalog: `VOICES.md` (`tools/tts/voices.py`, `tools/tts/test_voices.py`).
- **Idea intake:** `IDEA_INTAKE.md` (template for idea → art pack/duration/ratio → characters/world/titles/script → `project.json` + `characters.json` + `locations.json` + `scenes.json`).
- **Optional text treatment:** `VISUAL_TREATMENT.md` (only when user opts in; default No).
- **Optional social posting pack:** `SOCIAL_POSTING.md` (caption / description / hashtags; never auto-post).
- **Demos & render engine:** `skill-demos/` (existing 60 s demos for the other skills, original scripts, edge-tts audio, native Canvas renderer, gallery + manifest) — use its patterns as a starting point for deterministic timeline/capture.

## 🧹 Delivery Rule — Auto-Clean Temp Files (mandatory, all skills)
- Whenever a video or final asset is delivered (after the final verification passes), automatically delete every temporary build artifact created for that job: `frames/`, `dist/`, `scripts/__pycache__/`, `audio/.tts_cache/`, scratch files/logs in `/tmp`, and any intermediate renders/caches that are not listed as deliverables.
- Kept as deliverables: final media in `out/` (MP4/images, `.verify.json`, contact sheet), `qa/` (report + stills), `audio/mix.wav`, `audio/timings_raw.json`, scene VO WAVs, project sources, `README.md`, `approval.json` (when applicable).
- Vite `skill-project` pipeline: deliver with `npm run deliver` (= `render.mjs` → `encode.mjs --clean`). `encode.mjs --clean` deletes the temp folders only when `verify.ok === true`. Batch/multi-video jobs run the same auto-clean after each delivered video and purge shared temp folders when the batch finishes.
- Never leave `frames/`, `dist/`, `.tts_cache/` or scratch temp files behind after a delivery; re-running delivery rebuilds them and purges them again. This rule applies to every skill and every template starter, not just one.

# Skill Video System — 17 AI video-production style kits

A ready-to-clone toolkit for producing short-form animated videos with an AI coding agent. It ships **17 production skills** — each a complete "style bible + workflow" for a recognizable explainer/ad/story format — plus the shared tooling that makes them practical:

- 🎙 **Voiceover:** ElevenLabs first-class support (word-level timestamps via `with-timestamps`, per-project voice ID, `--list-voices`), with `edge-tts` as a free fallback. **Voice gallery:** `voices.py build` generates previews for every edge-tts voice (309 voices / 75 languages) into an offline listen-and-pick page with search, filters, shortlist and copy helpers — then save the choice to a project, brand kit or repo default (`VOICES.md`).
- 🎨 **Brand Kits:** save a palette, caption style, chat skin, logo and voice once; reuse it on every video.
- 🌍 **Art-Direction Packs + OpenRouter image generation:** for 2D cartoon stories, save a region/origin or generic-neutral world (characters, backgrounds, props, fonts, music) once and generate consistent 2D art via OpenRouter (dry-run → approve → generate, cached + cost-logged).
- 🖥 **Browser preview & approval gate:** play/pause, scrubber, scene jumps, live theme/brand-kit colour picker, and an **Approve** button that can trigger the real render automatically.
- 🧠 **Idea Intake workflow:** the user explains their idea/story → the agent asks for duration, aspect ratio, brand kit & voice → returns titles + a full script → builds after approval.
- 📝 **Optional text storyboard gate (default No):** at intake the agent asks if the user wants to review the scene visuals as editable text first — cheap wording/prop/camera changes before any graphics are made (`VISUAL_TREATMENT.md`).
- 📣 **Optional social posting pack:** the agent also asks whether you need a post caption, description and/or hashtags for publishing — drafted, editable and saved as `social-posting.md` alongside the MP4 (`SOCIAL_POSTING.md`).
- ⚡ **Deterministic rendering:** code-built scenes, word-timed captions, headless-Chrome or native Canvas capture, FFmpeg master at −14 LUFS.
- 🎬 **16 demo videos (60 s each):** one complete example for 16 explainer/ad/story styles — see the inline autoplay previews below; the `cartoon_story_2d` skill ships with the full workflow + OpenRouter tooling (its demo needs an OpenRouter key).
- 🖼 **Real photos in chat flows:** `chat_flow_explainer` can now use user-supplied or AI-generated images (photo stickers, chat image messages, AI-image callouts, problem cards, end-card photo clusters) via a dry-run/approval-gated OpenRouter pipeline and an offline Pillow prep tool.

> **Note:** the `zackd`/`vox`/`cgp-grey`/`fern`/`zelva`/`minutephysics`/`paint`/`rick-clips`/`roblox`/`3d-map`/`all-answers`/`engineered-within` names describe visual styles inspired by popular video formats. This project is not affiliated with or endorsed by those creators.

---

## The 17 skills

Every skill lives in `skills/<name>/SKILL.md` and follows the same 4-step / 6-stage workflow.

| Skill | Default format | What it produces |
|---|---|---|
| [`zackd_films_explainer`](skills/zackd_films_explainer/SKILL.md) | 9:16 vertical | Clean stylized 3D PBR objects & physics — ultra-tight hooks, macro push-ins, pop-in captions |
| [`vox_style_explainer`](skills/vox_style_explainer/SKILL.md) | 16:9 | Editorial mixed-media collage: paper texture, yellow highlighter swipes, animated charts/maps, serif hierarchy |
| [`cgp-grey-style`](skills/cgp-grey-style/SKILL.md) | 16:9 | Deadpan vector infotainment: flat cartoon host, pull-down lecture screen, maps & code cards |
| [`3d-map-explainer`](skills/3d-map-explainer/SKILL.md) | 9:16 vertical | Satellite/relief maps on cobalt blueprint desks, die-cut stickers, marker labels, stamps, camera flights |
| [`all_answers_science`](skills/all_answers_science/SKILL.md) | 9:16 vertical | Blueprint-vector math/logic proofs with live counters, naive-trap vs proof comparisons |
| [`engineered_within_3d`](skills/engineered_within_3d/SKILL.md) | 9:16 vertical | 3D mechanical cutaways & exploded views: gears, springs, X-ray shells, glowing energy/fluid flows |
| [`fern_3d_documentary`](skills/fern_3d_documentary/SKILL.md) | 16:9 | Noir investigative documentary: atmospheric dioramas, tactical 3D maps, HUD dossiers |
| [`minutephysics_explainer`](skills/minutephysics_explainer/SKILL.md) | 16:9 | Hand-drawn whiteboard markers on warm paper, sparse colour coding, live stroke drawing |
| [`paint_explainer`](skills/paint_explainer/SKILL.md) | 16:9 | Crude MS-Paint comic listicles: oversized meme faces, outlined callouts, rapid entries |
| [`rick_clips_3d_explainer`](skills/rick_clips_3d_explainer/SKILL.md) | 9:16 vertical | 2D ink-outlined comic characters inside hand-painted, contour-lined 3D worlds |
| [`roblox_style_3d`](skills/roblox_style_3d/SKILL.md) | 9:16 vertical | Blocky articulated characters, swappable expressive faces, dramatic faction storytime |
| [`zelva_parallax_story`](skills/zelva_parallax_story/SKILL.md) | 9:16 vertical | 2.5D ink-wash hand-drawn parallax layers, true-story/historical storytelling |
| [`chat_flow_explainer`](skills/chat_flow_explainer/SKILL.md) | 9:16 vertical | Generic, channel-agnostic chat-UI case study: any chat skin (WhatsApp/DM/web/SMS/generic), any niche, brand-kit driven captions/backdrop, how-to / A-B / listicle |
| [`cartoon_story_2d`](skills/cartoon_story_2d/SKILL.md) | 16:9 widescreen | Region-agnostic 2D cartoon moral/family story: flat cel-shaded painted world, full-body cutout puppets with mouth flaps/expressions, art-direction packs (own origin or generic neutral), OpenRouter character/background/prop generation, 60–90 s story or long-form chapters |
| [`chapter_listicle_explainer`](skills/chapter_listicle_explainer/SKILL.md) | 9:16 vertical | **NEW.** Lime-studio numbered listicle: giant extruded number badges (`01`–`06`), bold 2-line chapter headlines, white card scenes with flat-vector mascots & outlined phone UI, chip-boxed captions with active-lime fill, uppercase section strips, 6-dot progress bar, "Comment JOBS" end card |
| [`desktop_workflow_explainer`](skills/desktop_workflow_explainer/SKILL.md) | 9:16 vertical | **NEW.** Dark navy SaaS workflow walkthrough: red tilted NEVER stamp hook, persistent 5-chip stepper (done = neon green), white headline chip + green number square, laptop window staging process maps, website audits, role-play call scoring, price calculators & proposals, inline boxed captions, "Comment STACK" end card |
| [`flat_stage_story`](skills/flat_stage_story/SKILL.md) | 9:16 vertical | **NEW.** Flat-vector sky-and-road comic story: pale-blue sky, drifting clouds, city silhouette, slate road with looping cartoon moving truck, pop-up white comic cards (house, calendar, movers, 4-node map, quote + approval phone), green step badges, inline boxed captions, "Comment MOVING" end card |

---

## 🎬 Watch the demos (inline previews)

Every tile below is a **5-second looping GIF preview** that autoplays right in this README (no download or click needed). Click a preview to open the full-size clip, or click the skill name for its full style bible. The complete 60 s MP4s are rendered locally (see [Demo gallery](#5-demo-gallery--16-skills--60-s)) and every clip is generated from code — scripts and visuals live in [`skill-demos/demos/`](skill-demos/demos/).

| | | | |
|---|---|---|---|
| <a href="skill-demos/out/previews/zackd_films_explainer.gif"><img src="skill-demos/out/previews/zackd_films_explainer.gif" width="210" alt="zackd_films_explainer demo preview"></a><br>**[zackd_films_explainer](skills/zackd_films_explainer/SKILL.md)** · 9:16<br>What Happens If You Never Brush Your Teeth? | <a href="skill-demos/out/previews/vox_style_explainer.gif"><img src="skill-demos/out/previews/vox_style_explainer.gif" width="210" alt="vox_style_explainer demo preview"></a><br>**[vox_style_explainer](skills/vox_style_explainer/SKILL.md)** · 16:9<br>Why Airplane Seats Keep Getting Smaller | <a href="skill-demos/out/previews/cgp-grey-style.gif"><img src="skill-demos/out/previews/cgp-grey-style.gif" width="210" alt="cgp-grey-style demo preview"></a><br>**[cgp-grey-style](skills/cgp-grey-style/SKILL.md)** · 16:9<br>Why Airport Codes Make No Sense | <a href="skill-demos/out/previews/3d-map-explainer.gif"><img src="skill-demos/out/previews/3d-map-explainer.gif" width="210" alt="3d-map-explainer demo preview"></a><br>**[3d-map-explainer](skills/3d-map-explainer/SKILL.md)** · 9:16<br>The Tiny Island That Sold Its Own Ground |
| <a href="skill-demos/out/previews/all_answers_science.gif"><img src="skill-demos/out/previews/all_answers_science.gif" width="210" alt="all_answers_science demo preview"></a><br>**[all_answers_science](skills/all_answers_science/SKILL.md)** · 9:16<br>The Three-Door Problem (Why Switching Wins) | <a href="skill-demos/out/previews/engineered_within_3d.gif"><img src="skill-demos/out/previews/engineered_within_3d.gif" width="210" alt="engineered_within_3d demo preview"></a><br>**[engineered_within_3d](skills/engineered_within_3d/SKILL.md)** · 9:16<br>How a Ballpoint Pen Actually Works | <a href="skill-demos/out/previews/fern_3d_documentary.gif"><img src="skill-demos/out/previews/fern_3d_documentary.gif" width="210" alt="fern_3d_documentary demo preview"></a><br>**[fern_3d_documentary](skills/fern_3d_documentary/SKILL.md)** · 16:9<br>The $81 Million Heist That Began With a Printer | <a href="skill-demos/out/previews/minutephysics_explainer.gif"><img src="skill-demos/out/previews/minutephysics_explainer.gif" width="210" alt="minutephysics_explainer demo preview"></a><br>**[minutephysics_explainer](skills/minutephysics_explainer/SKILL.md)** · 16:9<br>The Two-Fuse 45-Minute Timer |
| <a href="skill-demos/out/previews/paint_explainer.gif"><img src="skill-demos/out/previews/paint_explainer.gif" width="210" alt="paint_explainer demo preview"></a><br>**[paint_explainer](skills/paint_explainer/SKILL.md)** · 16:9<br>3 Heists Ruined by Tiny Mistakes | <a href="skill-demos/out/previews/rick_clips_3d_explainer.gif"><img src="skill-demos/out/previews/rick_clips_3d_explainer.gif" width="210" alt="rick_clips_3d_explainer demo preview"></a><br>**[rick_clips_3d_explainer](skills/rick_clips_3d_explainer/SKILL.md)** · 9:16<br>Why Rome Had Traffic Jams 2,000 Years Ago | <a href="skill-demos/out/previews/roblox_style_3d.gif"><img src="skill-demos/out/previews/roblox_style_3d.gif" width="210" alt="roblox_style_3d demo preview"></a><br>**[roblox_style_3d](skills/roblox_style_3d/SKILL.md)** · 9:16<br>Rich Side vs Poor Side: School Lock-In Showdown | <a href="skill-demos/out/previews/zelva_parallax_story.gif"><img src="skill-demos/out/previews/zelva_parallax_story.gif" width="210" alt="zelva_parallax_story demo preview"></a><br>**[zelva_parallax_story](skills/zelva_parallax_story/SKILL.md)** · 9:16<br>The Lighthouse Keeper Who Saved Three Ships Without a Lamp |
| <a href="skill-demos/out/previews/chat_flow_explainer.gif"><img src="skill-demos/out/previews/chat_flow_explainer.gif" width="210" alt="chat_flow_explainer demo preview"></a><br>**[chat_flow_explainer](skills/chat_flow_explainer/SKILL.md)** · 9:16<br>How Dental Clinics Book Patients on WhatsApp with an AI Agent 🦷🤖 | <a href="skill-demos/out/previews/chapter_listicle_explainer.gif"><img src="skill-demos/out/previews/chapter_listicle_explainer.gif" width="210" alt="chapter_listicle_explainer demo preview"></a><br>**[chapter_listicle_explainer](skills/chapter_listicle_explainer/SKILL.md)** · 9:16<br>6 Jobs an AI Agent Can Do in Your Restaurant | <a href="skill-demos/out/previews/desktop_workflow_explainer.gif"><img src="skill-demos/out/previews/desktop_workflow_explainer.gif" width="210" alt="desktop_workflow_explainer demo preview"></a><br>**[desktop_workflow_explainer](skills/desktop_workflow_explainer/SKILL.md)** · 9:16<br>Never Sell an Automation Until You Add These 5 Free Skills | <a href="skill-demos/out/previews/flat_stage_story.gif"><img src="skill-demos/out/previews/flat_stage_story.gif" width="210" alt="flat_stage_story demo preview"></a><br>**[flat_stage_story](skills/flat_stage_story/SKILL.md)** · 9:16<br>Sell This Move-Out System to a Moving Company for $2,500 |

> Previews are 5 s loops at 10 fps (360–480 px wide) so the README stays light; full videos are 60 s at 1080×1920 / 1920×1080, 30 fps.

---

## The workflow every skill follows

```
Step 0  Environment & companion-skills audit
Step 1  Reference inspection & Style Bible lock
Step 2  Idea Intake  (user gate #1)
        • user describes idea/story (or pastes script / asks for pitches)
        • assistant asks: duration, aspect ratio & resolution, language, voice ID, brand kit
        • choose or create & save a Brand Kit
        • choose an Art Pack (generic neutral / your region-origin / saved) for 2D cartoon stories
        • asks: review scene visuals as text first?  No (default) / Yes
        • asks: need social posting copy — caption / description / hashtags? (optional)
        • returns 3–5 title options + recommended title + full script/beat outline
        • if opted in → delivers editable Text Scene-Visual Treatment (per-beat written storyboard); approves wording/props/camera before graphics
        • waits for explicit approval, locks project.json + scenes.json (+ visual-treatment.md if opted in)
Step 3  6-Stage Production
        Stage 1  Format, Title/Script Lock & optional topic pitches
        Stage 2  Beat sheet, Voiceover (ElevenLabs default / edge-tts fallback), SFX & −14 LUFS mix
        Stage 3  Modular Vite visual engine + theme/brand-kit config
        Stage 4  Visual, technical & sync QA (self-check, 0 console errors, seek test)
        Stage 5  Browser Preview, Theme & Approval Gate  (user gate #2)
                 play/pause • scrubber • scene jumps • brand-kit/colour picker
                 💾 Save as brand kit • ✓ Approve this cut → render command
        Stage 6  Final Render, Verification & Handoff
```

### Using a skill with an AI agent
Point your coding agent at the skill file, e.g.:

> Read `skills/chat_flow_explainer/SKILL.md` and follow it. My idea is: “How dental clinics book patients on WhatsApp with an AI agent.” Use the `lime-studio` brand kit preset (or save your own kit first). Vertical 9:16, 60 seconds, edge-tts.

The agent will run the environment check, inspect references, ask the intake questions, draft titles + script, build the Vite project, show you the browser preview, and render the MP4 after you approve.

---

## Use with OpenCode + DeepSeek V4.1 Flash (free)

This repo is ready to run with **[OpenCode](https://opencode.ai)** (V2), the open-source coding agent, using the **free** `opencode/deepseek-v4.1-flash-free` model (**DeepSeek V4.1 Flash 1214 Free** — $0 input / $0 output in OpenCode's Console model catalog). The included [`opencode.json`](opencode.json) sets that model as the default and registers all 17 skills via `"skills": ["./skills"]`, so no API key or paid subscription is needed — only a free OpenCode account connected through `/connect`.

### Setup steps

1. **Install OpenCode** (pick one):

   ```bash
   curl -fsSL https://opencode.ai/v2/install | bash    # Linux / macOS
   # or: npm install -g @opencode/cli
   # or: brew install anomalyco/tap/opencode-v2
   ```

   Windows: download the OpenCode Desktop build or CLI zip from <https://opencode.ai/docs/>.

2. **Open this repo and connect the `opencode` provider** (once per machine):

   ```bash
   cd agent-video-skill
   opencode
   ```

   In the TUI run `/connect`, select **OpenCode**, and sign in / create your free OpenCode account. (CLI equivalent: `opencode auth login` → choose **OpenCode**; verify with `opencode auth list`.)

3. **Use the free DeepSeek V4.1 Flash model** — `opencode.json` already selects it. To switch per session run `/models` and pick `opencode/deepseek-v4.1-flash-free` (**DeepSeek V4.1 Flash 1214 Free**). For a one-off run without the config:

   ```bash
   opencode run --model opencode/deepseek-v4.1-flash-free "Read skills/chat_flow_explainer/SKILL.md and follow it. My idea is: 'How dental clinics book patients on WhatsApp with an AI agent.'"
   ```

4. **Run a skill from the repo root** so `./skills` resolves:

   ```text
   opencode
   > @chat_flow_explainer My idea is: "How dental clinics book patients on WhatsApp with an AI agent." Use the lime-studio brand kit, 9:16, 60 s, edge-tts.
   ```

   OpenCode discovers every `skills/<name>/SKILL.md` automatically (mention it as `@<skill-id>`, e.g. `@chat_flow_explainer`, `@vox_style_explainer`, `@3d-map-explainer`, or just describe the video). For a runnable project, point it at `templates/skill-project/` — see [`templates/skill-project/README.md`](templates/skill-project/README.md). Any LLM-backed OpenCode provider/model works the same way; the repo config just defaults to the free DeepSeek V4.1 Flash option.

5. **If the free model is missing from `/models`:**
   - Make sure you are signed in to the **OpenCode** provider (`/connect` → OpenCode; signed out, the `opencode` provider is absent).
   - Make sure `OPENCODE_DISABLE_FREE_MODELS` is not set in the environment (it hides free OpenCode models; for the shared server run `opencode service unset env OPENCODE_DISABLE_FREE_MODELS`).
   - Update OpenCode and run `opencode` from the repo root so `opencode.json` is loaded; edit config and use `/reload` if needed (no restart required).
   - Free catalog entries are controlled by OpenCode and can change — run `/models` to see the current list; free-tier chat models require the OpenCode client (third-party clients need a paid model or OpenCode Go).

> OpenCode stores its own login/tokens outside the repo. Keep `ELEVENLABS_API_KEY` in your shell or git-ignored `.env` as before; never commit secrets.

---

## Requirements

| Tool | Needed for |
|---|---|
| **Node.js 18+ & npm** | Vite projects, preview server, Playwright/Chrome capture |
| **Python 3.10+ & pip** | TTS wrappers, brand-kit CLI, audio mixing, demo renderer |
| **FFmpeg & ffprobe** on PATH | Audio mastering, MP4 muxing, verification |
| **Chrome / Chromium** (or Playwright Chromium) | Headless frame capture for skill projects |
| **`edge-tts`** (`pip install --user edge-tts`) | Free TTS fallback (used for the 16 demos) |
| **OpenRouter API key** (optional, `cartoon_story_2d`, `chat_flow_explainer`) | Image generation for character sheets, backgrounds, props, thumbnails and chat-flow photos — dry-run/approval gated |
| **ElevenLabs API key** (optional, default provider) | Premium TTS with word alignment |
| `yt-dlp` (optional) | Reference-video inspection in Step 1 |
| Python packages | `numpy`, Pillow (cutout tool + demos) + `npm install` in `skill-demos` for `@napi-rs/canvas` |

---

## Quick start

### 1. Voiceovers — ElevenLabs (default) or edge-tts

```bash
export ELEVENLABS_API_KEY="sk_..."          # or put it in a git-ignored .env
export ELEVENLABS_VOICE_ID="<voice-id>"     # per-project voice ID; or pass --voice-id
python3 tools/tts/vo.py --list-voices       # list voices on your account

# Prepare a scenes.json: {"title": "...", "scenes": [{"id": "hook", "text": "..."}]}
python3 tools/tts/vo.py --input scenes.json --out-dir audio --rate +15%
# -> audio/scene1_hook.wav ... + audio/timings_raw.json (word-level timings)

# Free fallback (or --fallback for automatic fallback if ElevenLabs fails):
python3 tools/tts/vo.py --input scenes.json --out-dir audio --provider edge-tts --rate +15%

# Edge TTS voice gallery — listen to every voice, pick one, persist it:
python3 tools/tts/voices.py build                # all previews + voice-gallery/index.html
xdg-open voice-gallery/index.html                # or open
python3 tools/tts/voices.py select andrew --project .   # or --brand <slug> / --default
python3 tools/tts/voices.py list --lang hi --gender Female
```

- ElevenLabs uses the `with-timestamps` endpoint and converts character alignment → the same word-level `timings_raw.json` schema as edge-tts, so all visual code is provider-agnostic.
- Voice ID precedence (ElevenLabs): `--voice-id` › `ELEVENLABS_VOICE_ID` › `scenes.json → voice_id` › `project.json → elevenlabs_voice_id` › brand kit `voice.voice_id`. Edge TTS voice: `--edge-voice` › `scenes.json` › `project.json` › brand kit › repo default › `EDGE_VOICE` › `en-US-AndrewNeural`; provider: CLI › scenes › project › explicit edge voice › brand kit › repo default › `TTS_PROVIDER` › `elevenlabs`. Keys are read only from the environment / `.env` — never written into project files.
- A voice picked in the gallery / saved via `voices.py select` is explicit approval for edge-tts. See [`VOICES.md`](VOICES.md) for the catalog, aliases, previews, gallery, persistence and precedence; [`TTS_PROVIDERS.md`](TTS_PROVIDERS.md) for the provider contract, caching, error handling and voice settings. Tests: `python3 tools/tts/test_tts.py` (18 tests, offline) and `python3 tools/tts/test_voices.py` (18 tests, offline).

### 1b. Edge TTS Voice Gallery — hear every voice, pick by ear

`tools/tts/voices.py` covers **all 309 edge-tts voices across 75 languages** and builds a self-contained offline gallery (`voice-gallery/index.html`) with a native-language preview for every voice:

- **Browse & compare:** search by name, ID, alias, locale, language, tags or sample text; filter by language, locale, gender, tag, shortlist or “With preview”; one fixed bottom audio player; star voices into a shortlist (persisted in `localStorage`).
- **Copy helpers:** copy the canonical ID (`en-US-AndrewNeural`), friendly alias (`andrew`), or a ready-to-paste request phrase.
- **Aliases + IDs:** every voice has a unique alias (`neerja-expressive`, `andrew-multilingual`, `iu-latn-ca-siqiniq`); `voices.py resolve`, `list`, `select` and `vo.py --edge-voice` accept either form.
- **Persist anywhere:**
  - `--project DIR` → `project.json` (`tts_provider: "edge-tts"`, `edge_voice`) + `scenes.json` (`provider`, `edge_voice`) if present
  - `--brand SLUG` → brand kit `voice.provider = "edge-tts"`, `voice.edge_voice`, `voice.voice_id` mirrored
  - `--default` → git-ignored local repo default `tools/tts/voice-default.json` (`voices.py default` to inspect/clear)
- **Local-only artifacts:** previews in `voice-gallery/samples/<Voice-Id>.mp3` and the generated HTML are git-ignored; the catalog snapshot `tools/tts/edge_voices.json` and editable native sentences in `tools/tts/sample_texts.json` are committed.

```bash
python3 tools/tts/voices.py sync                 # refresh catalog snapshot (network)
python3 tools/tts/voices.py build                # all previews + gallery (network; --lang/--locale/--ids for subsets)
python3 tools/tts/voices.py build --gallery-only # rebuild HTML offline from cached previews
python3 tools/tts/voices.py list --search warm --json
python3 tools/tts/voices.py resolve neerja-expressive
python3 tools/tts/voices.py select andrew --project projects/my-video --brand acme-dental --default
python3 tools/tts/voices.py default --clear
```

Precedence when `vo.py` runs: CLI `--provider` › `scenes.json` › sibling `project.json` › explicit edge voice (implies edge-tts unless `--fallback`) › brand kit › repo default › `TTS_PROVIDER` › `elevenlabs`; edge voice: `--edge-voice` › scenes › project › brand kit › repo default › `EDGE_VOICE` › `en-US-AndrewNeural`. The canonical ShortName is stored in configs, cache keys and `timings_raw.json`. Full contract: [`VOICES.md`](VOICES.md).

### 2. Brand Kits — save your look once

```bash
python3 tools/brand/brand_kit.py list
python3 tools/brand/brand_kit.py validate lime-studio emerald-navy
python3 tools/brand/brand_kit.py new acme-dental --from emerald-navy --name "Acme Dental"
python3 tools/brand/brand_kit.py set acme-dental palette.caption.highlight_bg '"#ffd166"'
python3 tools/brand/brand_kit.py apply --project ./my-video --brand acme-dental
```

Starter presets in `brand-kits/_presets/`: **lime-studio** (the chat-case-study look), **lime-pop** (chapter-listicle lime studio, `chip` captions), **dark-tech** (desktop-workflow navy + neon green, `inline` captions), **sky-road** (flat-stage sky/road, `inline` captions), **emerald-navy**, **midnight-amber**, **warm-sand**, **berry-rose**. Kits you create are saved in `brand-kits/<slug>/brand-kit.json` (with optional logo) and reused across videos. A kit controls backdrop gradients (incl. per-scene overrides), primary/accent/highlight, **caption pill/outline + active-word colours**, chat-UI colours, logo/fonts, voice settings (ElevenLabs `voice_id`/model/speed, or an edge-tts `edge_voice` + provider), CTA keyword and default runtime/ratio/channel. See [`BRAND_KITS.md`](BRAND_KITS.md).

### 3. Music, SFX & audio master — shared engine

```bash
python3 tools/audio/mix.py --list-presets                                 # 14 presets + brand-kit aliases
python3 tools/audio/mix.py --dir projects/<slug> --style warm-ambient
python3 tools/audio/mix.py --dir projects/<slug> --stems full             # + stems/bed_layers
python3 tools/audio/mix.py --dir projects/<slug> --music audio/music/bed.mp3   # real licensed track
```

The shared engine builds (or swaps in) a **scene-aware underscore** — layered pad, FM felt-piano, soft bass and pulse with synthetic hall reverb and a IV–V–I cadence into the end card — ducks it under the VO with lookahead sidechain ducking + a speech-band dip, auto-gains it so the bed sits **−19 dB** under speech, adds soft UI SFX, masters to **−14 LUFS / TP ≤ −1.5 dBFS** and writes `audio/mix.wav`, pre-master stems and `audio/audio_report.json` (loudness, peak, bed level, harshness and clipping are enforced by `scripts/qa.mjs`). Use a real licensed track via `audio/music/bed.*` or `--music <file>`; `--music none` keeps the procedural bed. Full reference: [`AUDIO.md`](AUDIO.md). Tests: `python3 tools/audio/test_mix.py`.

### 4. Art Packs & OpenRouter image generation — 2D cartoon stories (`cartoon_story_2d`)

```bash
# 1) Pick or create an art-direction pack (generic neutral default, or user's own region/origin)
python3 tools/artpack/art_pack.py list
python3 tools/artpack/art_pack.py new my-town --from generic-neutral --name "My Town" --region "Small town, 2020s"
python3 tools/artpack/art_pack.py validate generic-neutral east-african-town
python3 tools/artpack/art_pack.py prompt my-town --type background --text "Bus stop in the rain"

# 2) Plan assets and preview every prompt with NO credits spent
export OPENROUTER_API_KEY="sk-or-..."            # needed only for real generation; never commit
python3 tools/imagegen/openrouter.py list-models  # live image-output models + pricing
python3 tools/imagegen/openrouter.py batch --plan assets-plan.json --out-dir assets --dry-run
# review assets/dry-run-plan.json, get user approval, then:
python3 tools/imagegen/openrouter.py batch --plan assets-plan.json --out-dir assets --model google/gemini-3.1-flash-image
python3 tools/imagegen/cutout.py --in assets/characters/amina_sheet.png --out assets/characters/amina.png
```

Starter art packs in `art-packs/_presets/`: **generic-neutral** (default, no region), **east-african-town**, **west-african-city**, **south-asian-village**, **east-asian-town**, **mena-city**, **latin-american-town**, **european-town** — all editable starting points, not stereotypes. Saved packs live in `art-packs/<slug>/art-pack.json`. See [`ART_PACKS.md`](ART_PACKS.md) and [`IMAGE_GENERATION.md`](IMAGE_GENERATION.md). Offline tests: `python3 tools/imagegen/test_openrouter.py`.

### 5. Demo gallery — 16 skills × 60 s

`skill-demos/` contains a fast native-Canvas renderer (`@napi-rs/canvas`) that produced one 60 s demo per skill with **edge-tts** voiceovers, each with an original title + script.

- **Inline previews in this README:** `skill-demos/out/previews/<skill>.gif` — 5 s autoplay loops (360–480 px, 10 fps) embedded above so demos play directly on GitHub with no download. Generated from the MP4s by `make_gallery.py`.
- Open **`skill-demos/out/gallery.html`** in a browser (posters/GIF previews, titles, scripts, and downloadable MP4s when present — cards fall back to the GIF preview when the local MP4 is missing).
- Every project you generate with a skill follows its Stage 5 browser preview + approval contract (play/pause, scrubber, scene jumps, brand-kit/theme picker, Save as brand kit, ✓ Approve → render command).
- Manifest with titles/scripts/preview paths: `skill-demos/out/manifest.json`.
- The MP4s are excluded from git by default (to keep the repo light); the small **GIF previews, posters, manifest and gallery are committed**. Regenerate everything locally:

```bash
cd skill-demos
npm install                                   # @napi-rs/canvas
python3 lib/build_audio.py                    # edge-tts VO + procedural mix for all 16 (-14 LUFS)
python3 lib/render_all.py                     # render 16 × 1800 frames → out/<skill>-60s.mp4
python3 lib/make_gallery.py                   # rebuild posters + GIF previews + manifest + gallery.html
```

| # | Skill | Title | Format |
|---|---|---|---|
| 1 | zackd_films_explainer | What Happens If You Never Brush Your Teeth? | 9:16 |
| 2 | vox_style_explainer | Why Airplane Seats Keep Getting Smaller | 16:9 |
| 3 | cgp-grey-style | Why Airport Codes Make No Sense | 16:9 |
| 4 | 3d-map-explainer | The Tiny Island That Sold Its Own Ground | 9:16 |
| 5 | all_answers_science | The Three-Door Problem (Why Switching Wins) | 9:16 |
| 6 | engineered_within_3d | How a Ballpoint Pen Actually Works | 9:16 |
| 7 | fern_3d_documentary | The $81 Million Heist That Began With a Printer | 16:9 |
| 8 | minutephysics_explainer | The Two-Fuse 45-Minute Timer | 16:9 |
| 9 | paint_explainer | 3 Heists Ruined by Tiny Mistakes | 16:9 |
| 10 | rick_clips_3d_explainer | Why Rome Had Traffic Jams 2,000 Years Ago | 9:16 |
| 11 | roblox_style_3d | Rich Side vs Poor Side: School Lock-In Showdown | 9:16 |
| 12 | zelva_parallax_story | The Lighthouse Keeper Who Saved Three Ships Without a Lamp | 9:16 |
| 13 | chat_flow_explainer | How Dental Clinics Book Patients on WhatsApp with an AI Agent | 9:16 |
| 14 | chapter_listicle_explainer | 6 Jobs an AI Agent Can Do in Your Restaurant | 9:16 |
| 15 | desktop_workflow_explainer | Never Sell an Automation Until You Add These 5 Free Skills | 9:16 |
| 16 | flat_stage_story | Sell This Move-Out System to a Moving Company for $2,500 | 9:16 |

> Demo scripts and figures (prices, fake transfer amounts, illustrative charts) are fictional/representative and intended only to demonstrate each visual style.

---

## Repository layout

```
skills/                       17 SKILL.md style bibles + workflows
brand-kits/                   starter presets + saved kits (JSON + logo)
art-packs/                    art-direction presets (generic-neutral + regional starting points) + saved packs
tools/
  tts/vo.py                   unified VO generator (ElevenLabs default, edge-tts fallback)
  tts/voices.py               edge-tts catalog, preview builder, offline gallery + selection
  tts/edge_voices.json        committed edge-tts voice catalog snapshot (309 voices)
  tts/sample_texts.json       native-language preview sentences per language/locale
  tts/test_tts.py             offline tests (mock ElevenLabs API + config precedence + alignment)
  tts/test_voices.py          offline tests (catalog, aliases, preview cache, gallery, selection)
  tts/voice-default.json      local repo-wide default voice (git-ignored)
  brand/brand_kit.py          brand-kit CLI (list/show/validate/new/set/apply/export/import)
  artpack/art_pack.py         art-pack CLI (list/show/validate/new/set/apply/export/import/prompt)
  imagegen/openrouter.py      OpenRouter image generation (list-models/generate/batch, dry-run, cache, log)
  imagegen/cutout.py          plain-background → transparent PNG cutout for character sheets/props
  imagegen/test_openrouter.py offline tests (mock OpenRouter server + prompt composition + cutout)
  audio/mix.py                shared audio engine: presets, scene-aware bed / licensed music, SFX, ducking, master, stems, QA report
  audio/test_mix.py           offline tests (presets, mix thresholds, determinism, external music, CLI)
templates/
  skill-project/              Vite production starter: brand-kit theme, DirectorTimeline,
                              karaoke captions, Stage 5 preview/approval, render/QA/encode
projects/
  alonah-five-inboxes/        Alonah #1 "Five Inboxes. One AI Receptionist." (9:16, 56.5s, chat-flow explainer,
                              ElevenLabs VO, voice-first procedural mix, QA + MP4)
  alonah-salon-booking/       Alonah #2 "The Salon That Never Misses a Booking" (52.8s, same brand kit + flow engine)
  alonah-phone-receptionist/  Alonah #3 "Your Customers Are Calling. Who's Answering?" (52.0s, live call screen)
  alonah-dental-clinic/       Alonah #4 "The Customer Who Never Had to Call Reception Again" (51.3s, WhatsApp clinic flow)
  alonah-customer-memory/     Alonah #5 "Your Business Should Remember Its Customers" (59.5s, memory / retention flow)
                              (#2–#5 share src/flow.js, voice FLj50PrMa40MhGHappOt @ speed 1.15, word-keyed mix, QA + MP4)
  alonah-55/                  55-video batch from the Alonah social script library (11 categories × 5, 29–40s each,
                              auto storyboards on flow.js, shared mixer, QA + auto-approval + auto-clean, master contact sheet)
skill-demos/                  native Canvas demo engine + 16 demos (scripts, audio, visuals, gallery)
  lib/                        gen_vo.py, mix.py (wrapper → tools/audio/mix.py), render.mjs, draw/kit helpers, render_all.py
  demos/<skill>/              script.json, visual.mjs, audio/(timings.json, mix.wav, scene wavs)
  assets/fonts/               bundled Inter font + SIL OFL license
  out/                        gallery.html, manifest.json, posters/, previews/ (inline GIFs), rendered MP4s (git-ignored)
TTS_PROVIDERS.md              TTS provider contract, voice ID usage, alignment mapping
VOICES.md                     edge-tts voice gallery, catalog, aliases, previews, persistence
AUDIO.md                      shared audio engine: presets, procedural / licensed music, ducking, stems, audio QA
VISUAL_TREATMENT.md           optional text scene-visual storyboard step (asked at intake, default No)
SOCIAL_POSTING.md             optional post caption / description / hashtags pack + platform guidance
BRAND_KITS.md                 brand kit schema, presets, CLI, how kits drive captions & backdrops
ART_PACKS.md                  art-direction pack schema, regional/generic presets, CLI, guardrails
IMAGE_GENERATION.md           OpenRouter image gen: setup, models, dry-run, plans, consistency, costs
IDEA_INTAKE.md                idea → duration/ratio → titles/script → project.json + scenes.json
CONTRIBUTING.md               how to add a skill / brand kit / TTS provider and open PRs
.env.example                  env variable template (never commit real keys)
opencode.json                 OpenCode V2 project config: free DeepSeek V4.1 Flash model + ./skills discovery
```

### Adding your own skill or brand kit
1. Copy a `skills/<existing>/SKILL.md` to `skills/<your-skill>/SKILL.md`, keep the shared workflow sections (Step 0/1/2/3, gates, preview/approval, brand kits, TTS policy, Do-Not list) and replace the Style Bible pillars + tool links.
2. Create a preset in `brand-kits/_presets/<name>.json` and validate with `python3 tools/brand/brand_kit.py validate <name>`; for 2D cartoon looks add an editable `art-packs/_presets/<slug>.json` and validate with `python3 tools/artpack/art_pack.py validate <slug>`.
3. For a runnable video project, copy `templates/skill-project/` to your project folder and replace `src/visuals.js` with the skill's visuals — the starter already implements the brand-kit theme, `timings_raw.json` timeline, karaoke captions, Stage 5 preview/approval panel, QA and render/encode scripts (see `templates/skill-project/README.md`).
4. If you add a renderer for `skill-demos`, drop `script.json` + `visual.mjs` into `skill-demos/demos/<skill>/` and run the audio + render scripts.

---

## Security & responsible use
- Never commit `.env`, API keys, customer data or private assets. `.gitignore` excludes `.env`, `node_modules`, caches, frames and rendered videos.
- ElevenLabs calls consume your account quota. `vo.py` prints the character count and caches every scene (`.tts_cache/`) so unchanged scenes are not billed twice.
- OpenRouter image generation spends credits per asset. Always review `--dry-run` prompts/count and get user approval before generating; assets are cached (`.openrouter-cache/`) and logged (`imagegen-log.jsonl`), and `OPENROUTER_API_KEY` stays in env/`.env` only.
- Generated voiceovers, scripts and visuals are your responsibility. Verify factual claims, avoid real brand logos/testimonials without permission, disclose synthetic voice where required, and follow ElevenLabs'/edge-tts' terms and each video platform's policies.
- Facebook reel links in skill files are third-party references used only for style analysis; do not copy their footage, audio or scripts.

## License
MIT — see [`LICENSE`](LICENSE). You may use, modify and redistribute the toolkit; attribution is appreciated.

## Auto-clean on delivery

### Pre-render visual QA gate

`npm run qa` is a hard gate before render. Beyond console errors, deterministic forward/reverse seeking, scene jumps and preview controls, it samples **every scene at several animation stages** and audits instrumented text/box geometry (`qa/report.json` → `checks.visualAudit`): measured glyph ink must stay inside its pill/bubble/card/CTA with padding, never touch or cross canvas edges, and never overlap sibling text. Multi-channel chat projects also resolve the expected channel per scene (including mid-script switches) and assert header palette, badge, subtitle, chat wallpaper and bubble colours against that channel's skin (`checks.channelSkins`). Any warning fails QA and blocks render.

Deliver a project with `npm run deliver` (render → encode → verify → purge temp). After `verify.ok === true`, `encode.mjs --clean` deletes `frames/`, `dist/`, `scripts/__pycache__/` and `audio/.tts_cache/`; the deliverables (`out/`, `qa/`, `audio/mix.wav`, `audio/timings_raw.json`, scene WAVs, sources) stay. Included in the starter template and every project under `projects/`.

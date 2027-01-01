---
name: vox_style_explainer
description: "📰 Vite production kit for Vox-style editorial explainer videos: HTML5/SVG/Canvas/Three.js mixed-media collage, yellow highlighter swipes, animated charts/maps, neural TTS with word-level sync, headless Chrome capture, and -14 LUFS FFmpeg MP4 muxing. Use whenever the user wants a Vox-style journalism or editorial explainer video."
---

# 📰 Vox — Editorial Mixed-Media & Data Explainer

A self-contained, end-to-end production lineup built on **Vite + HTML5 / SVG / Canvas / Three.js WebGL motion graphics**, **neural TTS** (ElevenLabs `with-timestamps` by default, `edge-tts` fallback; word-level timings), **headless Chrome / Playwright capture**, and **FFmpeg MP4 muxing**.

🧭 **How to operate:** run the 4 steps below in sequence — `Step 0: Environment Check` ➜ `Step 1: Style Bible Lock` ➜ `Step 2: Idea Intake (Duration, Ratio, Title & Script)` ➜ `Step 3: 6-Stage Production (Build → QA → Browser Preview & Approval → Render)`. The QA gate and the browser-preview approval gate are mandatory; never skip either. Before any render begins, stop for **user gate #1** (idea/story or script, duration, aspect ratio, title, voice/voice-id) and **user gate #2** (browser preview + theme/palette approval). At intake, also ask the optional **text scene-visual preview** question (default **No**); if the user opts in, get sign-off on the written treatment before building any graphics (see `VISUAL_TREATMENT.md`). Also ask which **social posting pack** items they need (post caption / description / hashtags — optional, see `SOCIAL_POSTING.md`).

---

## 🛠️ Step 0 — Environment & Companion Skills Audit *(auto-run first)*

### 🔍 0.1 Identify the Platform
Detect whether the machine runs **macOS / Windows / Linux**, then check the toolchain and companion skills in the tables below.

### 📦 0.2 Core Runtime Tools

| 🧰 Tool | 🎯 What It's For |
| :--- | :--- |
| **Node.js (v18+) & npm** | Vite project, rendering engine, Playwright/Puppeteer capture scripts |
| **Python 3 & pip** | Voiceover generation, word-timestamp extraction, DSP SFX / audio mixing |
| **`ElevenLabs` TTS (default)** | `ELEVENLABS_API_KEY` + voice id (`--voice-id <id>` or per-project `ELEVENLABS_VOICE_ID`). Use the shared `tools/tts/vo.py` helper — `with-timestamps` returns audio + alignment → word-level `timings.json`; `--list-voices` lists your account voices; ElevenLabs REST is called with stdlib `urllib` (no SDK needed) |
| **`edge-tts`** (Python package) | Verify with `python3 -c "import edge_tts"` — free fallback narration (use only when the user approves fallback); supplies `WordBoundary` millisecond timestamps |

> 🎙️ **TTS provider policy:** ElevenLabs is the default for every project — see `TTS_PROVIDERS.md` and `tools/tts/vo.py`. The voice id comes from `--voice-id` or the per-project env var `ELEVENLABS_VOICE_ID` (if unset, run `python3 tools/tts/vo.py --list-voices` and ask the user to pick one; never hard-code keys into project files). If `ELEVENLABS_API_KEY` is missing, ask the user to export it or approve the `edge-tts` fallback (`--fallback` / `--provider edge-tts`); never silently switch providers. For `edge-tts`, pick a voice from the offline gallery (`python3 tools/tts/voices.py build` → `voice-gallery/index.html`) or catalog (`voices.py list/resolve`); a gallery/`voices.py select` choice is explicit approval — see `VOICES.md`.
>
> 🎵 **Music & mix engine:** use the shared `tools/audio/mix.py` for a scene-aware procedural bed or a licensed music file, VO ducking, stems and the audio QA report — see `AUDIO.md`.
| **FFmpeg** | System `ffmpeg` on PATH, or `ffmpeg-static` via npm fallback — `-14 LUFS` mastering and H.264/AAC MP4 muxing |
| **Google Chrome / Chromium** | System browser binary, or Playwright/Puppeteer Chromium — headless 1080p / vertical capture |
| **`yt-dlp`** | Pulling reference YouTube keyframes and metadata for Step 1 |

### 🧩 0.3 Companion Video Production Skills (5)

Look in the active skills directory and install anything that's missing.

| 🧩 Skill | 🔗 Source | 🎯 Role |
| :--- | :--- | :--- |
| **`rea-video`** | `https://github.com/JuneYaooo/rea-video` | Shot-by-shot reference reverse-engineering |
| **`claude-video`** (`skills/watch`) | `https://github.com/bradautomates/claude-video` | Keyframe + transcript extraction, final MP4 spot-check |
| **`threejs-skills`** | `https://github.com/CloudAI-X/threejs-skills` | Modern Three.js / WebGL shaders, lighting, post-processing |
| **`cinematic-skills`** | `https://github.com/AustinZ21/cinematic-skills` | `shot-director` & `still-to-film` camera choreography |
| **`webapp-testing`** | `https://github.com/anthropics/skills/tree/main/skills/webapp-testing` | Headless browser console-error checks, multi-beat screenshot QA |

### ✅ 0.4 Install & Readiness Report
- Quietly check what's already there; install **only what's missing**, cleanly for the detected OS (if admin rights are needed, print the single exact command instead).
- Output a short **Environment Readiness Summary** tagged `✅ Ready` / `⚠️ Fallback` / `❌ Needs Action`. Report the active TTS provider explicitly: `TTS: ✅ ElevenLabs (voice <id>)` when `ELEVENLABS_API_KEY` + a voice id are present, `⚠️ Fallback: edge-tts` when the key is missing (only with user approval), or `❌ Needs Action`.
- Then roll straight into Step 1 — or jump directly to Step 3 → Stage 1 if the Style Bible below already covers things and the user wants to start producing right away.

---

## 🎨 Step 1 — Reference Inspection & Style Bible Lock

Ground every design call in real visual evidence. Use **`rea-video`** and **`claude-video` (`/watch`)** — or `yt-dlp` + `ffmpeg` keyframe contact sheets — to study actual keyframes and pacing from these reference videos:

**🎞️ Reference Videos:**
- https://www.youtube.com/watch?v=uK_1UiwTANw
- https://www.youtube.com/watch?v=OPInvKC5zRc
- https://www.youtube.com/watch?v=r0750q5e-Us

**🔒 Locked Style Bible Pillars** (validate and tighten against the inspected frames):

| 🏛️ Pillar | 📌 What to Lock |
| :--- | :--- |
| **1 · Journalistic Storytelling & Script Formula** | Cold-open hook structure (0–15s); thesis statement; chapter/act pacing; average shot/beat duration (4–7s); evidence-stacking cadence; narration tone (curious, authoritative, conversational); closing synthesis |
| **2 · Editorial Typography & Highlighting System** | Headline serif vs. data sans-serif vs. monospace pairings; Vox yellow highlighter swipes/underlines (`#FFF200` / `#F5D800`); animated article/study quote callout cards; lower-third source citations; keyword emphasis rules |
| **3 · Mixed-Media Collage & Visual Language** | Tactile paper/newsprint backgrounds; subtle film/halftone grain; cutout silhouettes with soft drop shadows; split-screen comparisons; archival document overlays; concrete hex palette (warm off-white/cream paper, dark-mode data slate, charcoal ink, Vox yellow accents, muted editorial reds/teals) |
| **4 · Data Viz, Maps, 3D & Motion Graphics** | Animated bar/line/timeline charts; map zoom-ins with pins & dotted route paths (2D SVG vs. Three.js 3D parallax); scale/percentage callouts; step-by-step diagram builds; snappy editorial ease-out + subtle `8–12fps` posterize-time tactile texture |
| **5 · Composition, Camera Language & Sound Design** | Grid-aligned framing (`80px` safe margins on 16:9); camera pan/zoom choreography across infinite paper canvases informed by **`cinematic-skills`**; paper-rip/slide/match-cut transitions; subtle UI/paper-rustle/highlighter SFX; `-14 LUFS` documentary audio pacing |

---

---

## 💡 Step 2 — Idea Intake: Story → Duration, Ratio, Title & Script *(user gate #1 — wait for approval)*

The user can **describe their idea or story in their own words**, paste an existing script, or ask for pitched topics. Never jump straight into building.

### 2.1 Ask first (unless the user already provided it)
1. **Idea / story:** invite the user to explain the idea, story, product or message in their own words — rough notes are fine.
2. **Video duration:** dynamic by default — measure from the TTS speech plus scene gaps/holds; a rough target (see Stage 1 below for this skill's range/default) is only a planning guide. If the user asks for a fixed runtime inside this skill's valid range, treat it as a target; for a verbatim script, ask before changing anything if measured speech overruns.
3. **Aspect ratio & resolution:** offer `9:16` (`1080×1920`), `16:9` (`1920×1080`) and `1:1` (`1080×1080`), with this skill's default pre-selected.
4. **Voice, language & voice id:** confirm language/accent. **ElevenLabs is the default TTS provider** — ask for the ElevenLabs voice id (or use the per-project env var `ELEVENLABS_VOICE_ID`; `python3 tools/tts/vo.py --list-voices` lists the account's voices). Use `edge-tts` only when the user approves the fallback. Never invent or hard-code an ElevenLabs voice id without the user's confirmation. For edge-tts, listen in the offline gallery (`voice-gallery/index.html`, built by `python3 tools/tts/voices.py build`) or resolve/list voices with `voices.py`, then save with `voices.py select <voice> --project .` (`--brand <slug>` / `--default` also supported); see `VOICES.md`.
5. **Brand kit (theme, captions, voice):** offer existing kits in `brand-kits/` plus starter presets (`lime-studio`, `emerald-navy`, `midnight-amber`, `warm-sand`, `berry-rose`) or build a custom kit from the user's product/brand logo + colours. A kit defines the backdrop gradient, primary/accent colours, caption colours (pill/outline + active-word highlight), chat UI colours, logo/fonts, default voice id, CTA keyword and default duration/ratio — saved once for reuse on all the user's future videos (see `BRAND_KITS.md`).
6. **Text scene-visual preview (optional — default No):** ask “Do you want to review the planned scene visuals as written text (a scene-by-scene storyboard/treatment) before I build any graphics? **No (default) / Yes**.” If **No** or unanswered, continue with 2.3/2.4 as usual. If **Yes**, produce the Text Scene-Visual Treatment (2.5 and `VISUAL_TREATMENT.md`) after the title/script and wait for the user's edits/approval before any graphics work.
7. **Social posting pack (optional — ask):** ask whether they want post-publishing copy supplied with the final video — **post caption**, **longer description**, and/or **hashtags** (or none). (On-screen captions/subtitles are always produced as part of this style; this is separate social copy.) If requested, prepare and save it as described in 2.6 and `SOCIAL_POSTING.md` — never invent stats, use banned/misleading tags, or auto-post.

### 2.2 Brand kit — choose, create & save *(reusable pack for all future videos)*
- Before asking about colours/voice again, check saved kits with `python3 tools/brand/brand_kit.py list` (`brand-kits/<slug>/brand-kit.json`). Offer an existing kit, a starter preset, or **“use my brand/product colours”** (logo + palette).
- A kit stores: backdrop gradient stops (incl. per-scene overrides), primary/accent/highlight colours, **caption style + bg/text/highlight colours**, chat-UI colours (header/bubbles/wallpaper), logo/fonts, voice (provider + ElevenLabs voice id/model/speed), audio vibe, CTA keyword, default ratio/duration/channel skin.
- Create/customise & save: `python3 tools/brand/brand_kit.py new <slug> --from <preset> --name "<Name>"` then `set <slug> <key> <value>` (or in the Stage 5 preview: colour pickers + **💾 Save as brand kit**). Validate with `tools/brand/brand_kit.py validate <slug>`.
- Record `"brand_kit": "<slug>"` in `project.json` (CLI: `brand_kit.py apply --project <dir> --brand <slug>`); every later video reuses the same kit so palettes, captions, voice and CTA stay on-brand. Full details: **`BRAND_KITS.md`**.

### 2.3 Then produce
1. **Title options:** write **3–5 platform-ready title options** plus **1 recommended title** (hook-driven, honest to the content, no misleading clickbait).
2. **Script:** if the user supplies a script or master prompt, lock it **verbatim** — never rewrite, trim, reorder or expand its wording; split it into scenes at sentence/paragraph boundaries as written, save the canonical copy to `script-source.md`, and let the runtime follow the measured TTS speech (dynamic duration, not a fixed target). Only when the user has not supplied a script, write one following this skill's storytelling formula from its Style Bible above, matching the chosen runtime (roughly 2.4–2.6 spoken words per second). If a verbatim script conflicts with a requested fixed duration, report the measured length and ask whether to change the duration or edit the script — never edit silently. Structure it into scenes/beats with visual and camera notes.
3. **Outline summary:** present title + script + scene/beat outline + target canvas/duration + word count, and flag any invented facts or assumptions for the user to correct.
4. **Iterate** on feedback until the user explicitly says **Approve** / "go".

### 2.4 Lock
- Save the approved contract to `project.json` (`title`, `aspect_ratio`, `resolution`, `duration`, `fps`, `language`, `tts_provider`, `elevenlabs_voice_id`, `brand_kit`, `visual_text_preview`, `social_pack`) and the approved scene texts to `scenes.json`.
- Do not start Stage 2 voiceover or the Vite build until user gate #1 is approved.

### 2.5 Optional — Text Scene-Visual Treatment *(only when the user opted in at 2.1 #6 — default No)*
If the user answered **Yes** to the text scene-visual preview:
- After the title + script draft (before locking or starting Stage 2 voiceover / Stage 3 build), write the **scene-by-scene visual plan in plain text — no graphics yet** — using the template and per-style field guide in `VISUAL_TREATMENT.md`: one block per beat with `time range`, `section headline`, `visual` (hero objects/props/setting, UI/chat states, diagrams/charts, layer staging), `on-screen text / captions / callouts`, `camera & motion`, `colour / theme / lighting`, `audio / SFX`, `assets needed`.
- Present it in chat in short, editable lines; the user can request changes to any wording, flow state, colour, prop or camera move cheaply in text. Re-present until they reply **Approve** (or “looks good”).
- Save the approved text to `visual-treatment.md` in the project, set `"visual_text_preview": true` (false/omitted when skipped) in `project.json`, then use it as the implementation spec for Stage 2 (voice/timing/SFX) and Stage 3 (build), plus Stage 4 QA.
- **Gate:** when the user opted in, do **not** start voiceover or build graphics before this written treatment is approved. When they opted out (default **No**), skip this section entirely.

### 2.6 Optional — Social Posting Pack: Caption, Description & Hashtags *(only when requested at 2.1 #7)*
On-screen captions are always part of this skill's style; this section is for the **post-publishing copy** around the video. When the user asks for any of these, draft them after title/script approval (or at handoff) and let the user edit:
- **Post caption (1–2 lines):** hook + payoff + CTA (e.g. “Comment READY…”), matching the script and brand tone; respect platform preview lengths (Instagram/Facebook ≈125 chars, TikTok ≈150, YouTube Shorts title ≤100, X ≤280).
- **Description (2–4 short paragraphs):** concise value summary, key steps/points, CTA, relevant links/handle, and any required disclosure (e.g. AI-generated voice/visuals, #ad/paid partnership) — no keyword stuffing.
- **Hashtags (5–15 unless platform differs):** mix 2–3 broad, 3–6 niche, 1–2 branded tags relevant to the topic; no banned/spam/misleading tags; platform-appropriate count (e.g. 3–5 on X/YouTube, 5–10 Instagram/TikTok, 1–3 Facebook).
- **Rules:** stay truthful to the approved script (no invented stats, reviews or testimonials; keep illustrative figures labelled), match the user's language and CTA keyword, include required content disclosures, and never auto-post. Save the approved copy to `social-posting.md` (optionally `social-posting.json`) in the project.
- **Handoff (Stage 6):** deliver the requested caption/description/hashtags with the MP4 and record the choices in `project.json → "social_pack": {"caption": true|false, "description": true|false, "hashtags": true|false}`.

## 🚀 Step 3 — 6-Stage Video Production Pipeline

### 🟡 Stage 1 — Format, Title/Script Lock & Optional Topic Pitches *(user gate #1 — wait for approval)*
> ℹ️ **Step 2 already covers idea/story intake, duration, ratio, title and script.** Use this stage to lock that approved contract (or to present the optional 5-topic pitch menu when the user asked for pitches).


Hold off on creating any project files until the user confirms both points below.

1. **Aspect Ratio & Resolution**
   - Horizontal `16:9` (`1920×1080`) — **Default**, YouTube / widescreen editorial explainer
   - Alternative options: `9:16` (`1080×1920`), `16:9` (`1920×1080`), `1:1` (`1080×1080`)
2. **Content Source — pick a pitch or bring your own script**
   - Pitch **5 compelling 90–120s Vox-style explainer topics** (debunked everyday science, hidden economics behind consumer products, surprising urban/design history, geopolitical/policy explainers). Each idea needs: **Title**, **1-line Cold-Open Hook**, **Core Data/Visual Proof** (chart, map, 3D spatial diagram, timeline, or headline breakdown), **Closing Insight**.
   - Make it clear the user can either choose one of the five pitches **or** paste their own script / concept (verbatim or rough draft).

> 🛑 **STOP here and wait for the user's selections before entering Stage 2.**

### 🟢 Stage 2 — Beat Sheet, Voiceover / Audio & Word-Level Timing

Once the user gives the go-ahead:

1. **Script & Beat Map** — write a tight, journalistic 90–120s script structured into **3–4 mini-chapters** and **4–7s visual beats** (or split the user's custom script verbatim), carrying explicit visual & camera cues (headline highlight, chart build, map pan/flyover, cutout collage, quote card).
2. **Voiceover & Word-Level Timing** — synthesize documentary narration with **ElevenLabs** by default (voice id via `--voice-id` / `ELEVENLABS_VOICE_ID`; shared `tools/tts/vo.py`) or the **`edge-tts`** fallback, and pull word-level timestamps (`timings.json`; ElevenLabs `with-timestamps` alignment or edge-tts `WordBoundary`) to drive beat cuts, yellow highlighter swipes, chart reveals, and synced editorial captions.
3. **Editorial Underscore & Micro-SFX** — build and mix a subtle documentary underscore (soft rhythmic marimba/pizzicato + low pad) and tactile micro-SFX (paper slides, ticks, pin pops) cleanly beneath the voiceover, mastered to **`-14 LUFS`**.

### 🔵 Stage 3 — Modular Visual Engine Build (matched to the chosen aspect ratio)

Assemble a complete, self-contained Vite project framed for the selected canvas (`1080×1920`, `1920×1080`, or `1080×1080`):
- **Aspect-Aware Layout & Safe Zones:** adapt the editorial grid, card stacking (side-by-side for `16:9`, vertical stacked cards & larger bold typography for `9:16`, centered grid for `1:1`), and safe margins.
- **Editorial Design System:** tactile paper/film grain canvas, Vox yellow highlighter wipe animations synced to exact spoken words, serif/sans/mono typography hierarchy, source-citation lower-thirds, archival study/article callout cards.
- **Data Viz, Maps & 3D Components:** animated charts/timelines, map/diagram builds, layered cutout cards with drop shadows; apply **`threejs-skills`** for 3D maps/globes/parallax and **`cinematic-skills`** for intentional camera pans, push-ins, and transitions.
- **Deterministic `DirectorTimeline`:** synced directly to `timings.json` with `setTime(t)` verified for forward and reverse seeking.

### 🟣 Stage 4 — Visual, Technical & Sync QA *(self-check and fix)*

- Using **`webapp-testing`** (or a dedicated headless Chrome / Puppeteer QA harness): run `vite build`, serve `dist/`, and capture exact target-resolution PNG screenshots of **every beat / shot** (plus a contact sheet), while checking **forward and reverse seeking** on `window.DirectorTimeline.setTime(t)`.
- Make sure you see **0 console / runtime errors**, zero typography overflow or clipping, crisp chart/badge legibility, fine grain quality (no blocky artifacts on dark frames), highlighter-to-word timing sync, caption safe-zone clearance, and clean state resets.
- Inspect the captured frames with your image-reading tool. Fix any visual, layout, contrast, or console issue you find; rebuild and re-verify before the final render.

### 🟣 Stage 5 — Interactive Browser Preview, Theme & Approval Gate *(user gate #2 — required before render)*

The user must see and approve the cut in a real browser **before** any final frames are rendered.

1. **Build & serve preview:** run the Vite build, serve the project (`npm run dev` or `npm run preview -- --host`), and give the user a clickable preview URL (`http://localhost:…`). On a remote machine bind `--host 0.0.0.0` and share the reachable address / port-forward.
2. **Preview controls (must exist):** an external control panel beside or under the stage offering:
   - ▶ Play / ❚❚ Pause, ⟲ Restart, Loop toggle and a timeline scrubber with live time + active-scene highlight;
   - **scene / chapter jump buttons**;
   - **brand kit picker + theme editor** — switch saved kits (`brand-kits/<slug>/brand-kit.json`) or starter presets, and override backdrop gradient, primary/accent, **caption pill/text/highlight colours**, chat colours (and voice) live before approval;
   - **💾 Save as brand kit** — persist the chosen palette/style as `brand-kits/<slug>/brand-kit.json` for reuse on the user's other videos;
   - **✓ Approve this cut** — records approval (localStorage / approval log) and prints the exact render command using the chosen kit (`--brand=<slug>`).
3. **Theme / brand-kit & colour management:** keep palettes in one config module driven by the brand kit (`src/themes.js` / `src/brand.js` / `brand-kits/<slug>/brand-kit.json`) covering page/composite backdrop gradients (incl. per-scene overrides), 3D platform + rim + glow lighting, caption colours (pill/outline + active-word highlight), chat-UI colours and UI accents. Load saved kits into the picker; never scatter hard-coded colours across several files; if palette values are baked into cached canvas artwork (captions, cards, overlays), rebuild those caches when the kit/theme changes.
4. **Gate:** wait for the user's explicit **"Approved"** (or requested tweaks). If they change theme/palette, voice, script, or timing, re-run QA + preview and get approval again. Only after approval run Stage 6 with the approved brand kit (`--brand=<slug>` or approved theme) and provider.

### 🔴 Stage 6 — Final Render, Verification & Handoff

- Capture all frames at **30fps** (or **60fps** if requested) and pipe them into FFmpeg to mux the final **MP4** (`libx264`, `-crf 18`, `-pix_fmt yuv420p`, `aac 192k`, `-movflags +faststart`) with the mastered **`-14 LUFS`** audio mix.
- Run final verification: FFmpeg stream / codec / resolution / loudness check plus an encoded-MP4 spot-check frame strip.
- **Deliver the result:** auto-open / reveal the rendered MP4 on the user's machine (`open` on macOS, `start` on Windows, `xdg-open` on Linux), then hand over the clickable file path plus a short summary of what was rendered.
- **Social posting pack (if requested):** include the approved post caption, description and hashtags from `social-posting.md` in the handoff.

---

## 🚫 Do-Not List

- Do **not** force the optional text scene-visual treatment on users (default is **No**); if they opted in, do **not** start graphics or voiceover before they approve the written treatment.
- Do **not** invent fake stats, reviews or testimonials or use banned/misleading hashtags in social copy; do not auto-post without the user's approval.

## 🧹 Delivery Rule — Auto-Clean Temp Files (mandatory, all skills)
- Whenever a video or final asset is delivered (after the final verification passes), automatically delete every temporary build artifact created for that job: `frames/`, `dist/`, `scripts/__pycache__/`, `audio/.tts_cache/`, scratch files/logs in `/tmp`, and any intermediate renders/caches that are not listed as deliverables.
- Kept as deliverables: final media in `out/` (MP4/images, `.verify.json`, contact sheet), `qa/` (report + stills), `audio/mix.wav`, `audio/timings_raw.json`, scene VO WAVs, project sources, `README.md`, `approval.json` (when applicable).
- Vite `skill-project` pipeline: deliver with `npm run deliver` (= `render.mjs` → `encode.mjs --clean`). `encode.mjs --clean` deletes the temp folders only when `verify.ok === true`. Batch/multi-video jobs run the same auto-clean after each delivered video and purge shared temp folders when the batch finishes.
- Never leave `frames/`, `dist/`, `.tts_cache/` or scratch temp files behind after a delivery; re-running delivery rebuilds them and purges them again. This rule applies to every skill and every template starter, not just one.

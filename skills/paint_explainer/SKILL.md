---
name: paint_explainer
description: "🎨 Vite production kit for Paint-Explainer-style MS-Paint comic & meme-face listicle videos: oversized hand-drawn meme-adjacent heads on thin comic bodies, a persistent white top entry banner, crude flat-painted MS-Paint backdrops, bold outlined red/yellow stat callouts, brisk conversational neural TTS, headless Chrome capture, and -14 LUFS FFmpeg MP4 muxing. Use whenever the user wants a Paint Explainer or MS-Paint comic listicle video."
---

# 🖌️ The Paint Explainer — MS-Paint Comic & Meme-Face Listicle

A self-contained, end-to-end production lineup built on **Vite + crisp SVG / HTML5 Canvas hand-drawn comic character rig, crude MS-Paint scenes & top-banner listicle engine**, **neural TTS** (ElevenLabs `with-timestamps` by default, `edge-tts` fallback; word-level timings), **headless Chrome / Playwright capture**, and **FFmpeg MP4 muxing**.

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
- https://www.youtube.com/watch?v=4cjR90xjd3o
- https://www.youtube.com/watch?v=G_Nhqv2A-vk
- https://www.youtube.com/watch?v=JEmJ2JF3UQo
- https://www.youtube.com/watch?v=ZIl4S9piTEw
- https://www.youtube.com/watch?v=UPsfiEAm3vE

**🔒 Locked Style Bible Pillars** (validate and tighten against the inspected frames):

| 🏛️ Pillar | 📌 What to Lock |
| :--- | :--- |
| **1 · Rapid-Fire Listicle & Escalation Storytelling Formula** | Immediate curiosity hook (0–4s); rapid anthology/listicle structure (*"Entry 1 → Entry 2 → Entry 3"*, 15–30s each); brisk 1.5–3s visual gags; incredulous conversational narration tone; punchy ironic twist at the end of every entry |
| **2 · Signature MS-Paint & Meme-Face Character Language** | Thin black-line comic bodies topped with **oversized round hand-drawn / Wojak-adjacent expressive heads** with soft radial grey edge-shading; exaggerated eyes/brows/mouth swaps (smug, horrified, confused, scheming, unimpressed); crude hats/wigs/helmets; cloned crowd walls (`86,000 people`); optional framed portrait cutouts on comic bodies |
| **3 · Stark White Canvas & Crude Flat-Painted Backdrops** | Clean pure-white (`#FFFFFF`) background for exposition and stark divider cards (`THE PROOF`), alternating with charmingly crude MS-Paint flat-shaded night streets, courtrooms, oceans, rockets, scrolls beneath a **persistent white top entry banner** (`PROJECT ORION`, `THE BAT BOMB`) |
| **4 · Typography, Outlined Callouts & Snappy Motion** | Rounded comic/marker typography (`Comic Neue` / `Comic Sans MS` / `Chalkboard SE` / `Patrick Hand`) — bold black all-caps in the top entry strip, plus **crimson-red (`#E53935`) or bright-yellow (`#FFD54F`) text with thick black outlines** for dates, names, shocking stats; instant snap-cuts and sudden face-zoom pops |
| **5 · Framing & Voice-First Comic Sound Design** | Hard cuts and sudden close-up punch-ins on expressive faces informed by **`cinematic-skills`**; clean brisk voice-first mix (`-14 LUFS`, ~170–190 WPM) with a light unobtrusive loop and crisp comic micro-SFX (pops, scribbles, dramatic thuds, entry whooshes) |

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
   - Horizontal `16:9` (`1920×1080`) — **Default**, classic YouTube listicle explainer
   - Alternative options: `9:16` (`1080×1920`), `16:9` (`1920×1080`), `1:1` (`1080×1080`)
2. **Content Source — pick a pitch or bring your own script**
   - Pitch **5 viral 60–110s Paint-Explainer-style listicle / mini-anthology topics** (e.g., *3 Insane Engineering Projects That Almost Happened*, *3 Historical Heists Ruined by One Tiny Mistake*, *3 Bizarre Cold War Plans That Were Actually Real*, *3 Wild Survival Stories*, *3 Everyday Inventions Created By Accident*). Each idea needs: **Title**, **0–4s Hook**, **The 3–4 Rapid-Fire Entries & Comic Visual Gags**, **Ironic Closing Punchline**.
   - Make it clear the user can either choose one of the five pitches **or** paste their own script / concept (verbatim or rough draft).

> 🛑 **STOP here and wait for the user's selections before entering Stage 2.**

### 🟢 Stage 2 — Beat Sheet, Voiceover / Audio & Word-Level Timing

Once the user gives the go-ahead:

1. **Listicle Script & Expression Beat Map** — write a tight, conversational, darkly funny 60–110s script structured into **3–4 rapid-fire entries** and **2–3.5s visual beats** (or map the user's custom script), pinning down the top banner title, character face expression, MS-Paint prop/scene, and bold red/yellow outlined stat callouts.
2. **Voiceover & Word-Level Timing** — synthesize brisk conversational narration with **ElevenLabs** by default (voice id via `--voice-id` / `ELEVENLABS_VOICE_ID`; shared `tools/tts/vo.py`) or the **`edge-tts`** fallback, and pull word-level timestamps (`timings.json`; ElevenLabs `with-timestamps` alignment or edge-tts `WordBoundary`) to drive entry-banner swaps, expression pops, crowd-clone reveals, and outlined callouts.
3. **Comic Micro-SFX & Clean Audio Mix** — build and mix crisp comic SFX (pops, whooshes, dramatic thuds, scroll flicks, stingers) with a light unobtrusive underscore beneath clear narration, mastered to **`-14 LUFS`**.

### 🔵 Stage 3 — Modular Visual Engine Build (matched to the chosen aspect ratio)

Assemble a complete, self-contained Vite project framed for the selected canvas (`1080×1920`, `1920×1080`, or `1080×1080`):
- Build a reusable **Meme-Face Comic Rig** (thin noodle-like limbs + oversized round hand-drawn heads with soft radial grey shading + 8+ swappable comic expressions + crude hats/props + instant crowd-cloner).
- Build the **Persistent Top White Entry Banner**, stark white exposition cards, crude flat-shaded MS-Paint backdrops, and bold black-outlined red/yellow comic stat callouts.
- Apply **`cinematic-skills`** for snappy comedic cuts, sudden shocked-face punch-in zooms, Frame 0 clean thumbnail composition, and aspect-aware safe zones.
- Build a deterministic, beat-driven **`DirectorTimeline`** (`setTime(t)`) synced to `timings.json` and verified for forward/reverse seeking.

### 🟣 Stage 4 — Visual, Technical & Sync QA *(self-check and fix)*

- Using **`webapp-testing`** (or a dedicated headless Chrome / Puppeteer QA harness): run `vite build`, serve `dist/`, and capture exact target-resolution PNG screenshots of **every beat / shot** (plus a contact sheet), while checking **forward and reverse seeking** on `window.DirectorTimeline.setTime(t)`.
- Make sure you see **0 console / runtime errors**, unmistakable comedic facial expressions, crisp top-banner clearance, zero overlapping outlined callouts, clean white/painted scene contrast, and tight word-to-gag sync.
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

---
name: chapter_listicle_explainer
description: "🟢 Vite production kit for bright lime-studio chapter-listicle explainers: giant extruded numerals, bold 2-line chapter headlines, white card scenes with flat-vector mascots, thick-outlined phone chat UIs and 2.5D room props, per-word boxed chip captions with an active-word fill, uppercase section strips, a 6-dot chapter progress bar, and a high-contrast 'Comment [KEYWORD]' end card. 9:16 vertical, neural TTS with word-level timing, headless Chrome capture, −14 LUFS FFmpeg muxing. Use whenever the user wants a punchy numbered 'N jobs / N ways / N signs' listicle explainer on a lime or bright brand-coloured studio."
---

# 🟩 The Chapter Listicle Explainer — Numbered Jobs / Ways / Signs on a Lime Studio

A self-contained, end-to-end production lineup built on **Vite + Canvas/SVG flat-vector stage + chapter-card engine**, **neural TTS** (ElevenLabs `with-timestamps` by default, `edge-tts` fallback; word-level timings), **headless Chrome / Playwright capture**, and **FFmpeg MP4 muxing**.

🧭 **How to operate:** run the 4 steps below in sequence — `Step 0: Environment Check` ➜ `Step 1: Style Bible Lock` ➜ `Step 2: Idea Intake (Duration, Ratio, Title & Script)` ➜ `Step 3: 6-Stage Production (Build → QA → Browser Preview & Approval → Render)`. The QA gate and the browser-preview approval gate are mandatory; never skip either. Before any render begins, stop for **user gate #1** (idea/script, duration, aspect ratio, title, voice) and **user gate #2** (browser preview + palette approval). At intake also ask the optional **text scene-visual preview** question (default **No**; see `VISUAL_TREATMENT.md`) and which **social posting pack** items they need (optional, see `SOCIAL_POSTING.md`).

---

## 🛠️ Step 0 — Environment & Companion Skills Audit *(auto-run first)*

### 📦 0.2 Core Runtime Tools

| 🧰 Tool | 🎯 What It's For |
| :--- | :--- |
| **Node.js (v18+) & npm** | Vite project, rendering engine, Playwright/Puppeteer capture scripts |
| **Python 3 & pip** | Voiceover generation, word-timestamp extraction, DSP SFX / audio mixing |
| **`ElevenLabs` TTS (default)** | `ELEVENLABS_API_KEY` + voice id (`--voice-id` or `ELEVENLABS_VOICE_ID`). Shared `tools/tts/vo.py` — `with-timestamps` returns audio + alignment → `timings.json`; `--list-voices` lists account voices |
| **`edge-tts`** (Python package) | Free fallback narration (only with user approval); `WordBoundary` ms timestamps |
| **FFmpeg** | `-14 LUFS` mastering and H.264/AAC MP4 muxing |
| **Google Chrome / Chromium** | System browser binary, or Playwright/Puppeteer Chromium — headless 1080×1920 capture |
| **`yt-dlp`** | Pulling reference keyframes/metadata for Step 1 (skip if reference files are already local) |

> 🎙️ **TTS provider policy:** ElevenLabs is the default — see `TTS_PROVIDERS.md` and `tools/tts/vo.py`. Never hard-code keys or invent a voice id; ask for `--voice-id` / `ELEVENLABS_VOICE_ID` and only fall back to `edge-tts` with explicit approval. For `edge-tts`, pick a voice from the offline gallery (`python3 tools/tts/voices.py build` → `voice-gallery/index.html`) or catalog (`voices.py list/resolve`); a gallery/`voices.py select` choice is explicit approval — see `VOICES.md`.
> 🎵 **Music & mix engine:** shared `tools/audio/mix.py` for a scene-aware procedural bed, VO ducking and `-14 LUFS` mastering — see `AUDIO.md`.

### ✅ 0.4 Install & Readiness Report
- Quietly check what's already there; install **only what's missing**.
- Output a short **Environment Readiness Summary** tagged `✅ Ready` / `⚠️ Fallback` / `❌ Needs Action`, stating the active TTS provider explicitly. Then roll into Step 1 (or straight to Stage 3 → Stage 1 if the style is already locked).

---

## 🎨 Step 1 — Reference Inspection & Style Bible Lock

Study real keyframes and pacing from reference chapter-listicle reels with **`rea-video`** / `claude-video` (`/watch`) — or `ffmpeg` contact sheets over the user's own reference files. Extract timing, palette, card anatomy and caption rhythm; **never reuse reference footage, photos, voiceover scripts or handles** — write an original script and redraw everything in code.

**🔒 Locked Style Bible Pillars:**

| 🏛️ Pillar | 📌 What to Lock |
| :--- | :--- |
| **1 · Numbered Chapter Listicle Formula** | 2–3s hook that names the number and the payoff (*"Six jobs an AI agent can do in your restaurant"*), then one chapter per numbered item (4–9s each), each opening with **"Number one… / Number two…"** spoken and a giant **01–06** badge on screen. Each chapter = one concrete job + one visible outcome prop. Close with a 3–4s recap and a **comment-keyword CTA** (*"Comment JOBS and we'll send you the starter menu"*). 6 chapters is the default; 5–7 works; never more than 8. |
| **2 · Lime-Studio Backdrop & Heavy Title Stack** | Bright lime radial/linear gradient backdrop (`lime-pop` kit: `#e4ff9e → #cbf676 → #9fe54e`) with a soft top-centre glow, subtle dot grain and a slightly darker bottom band. Top: a dark forest-green **section strip** pill with uppercase white/lime label naming the chapter (*"ANSWERS MESSAGES"*, *"TAKES ORDERS"*). Below: a 2-line **heavy all-caps chapter headline** (Inter 900, ~96px, deep ink `#143d25`) next to a rounded **numbered badge** (extruded dark-green square, lime inner ring, giant `01`–`06`). Hook uses a 3-line title stack with a green sub-pill. |
| **3 · White Card Stage, Flat Mascots & Outlined Phone UI** | The middle 940×740 area is a **large white rounded card** (52px radius, 6–7px dark-green outline, soft drop shadow). Inside: flat-vector **"clay" mascot people** (round head, simple dot eyes + smile, rounded shirt body, optional headsets/wave arms), **thick-outlined phone chat UIs** (dark forest bezel, green header with avatar + name + status line, white incoming bubbles, pale-green outgoing bubbles, timestamp chip), kitchen tickets, review cards, stock clipboards, interview calendar cards, coupon cards. Every element pops in with a small ease-out + 16–20px rise at its spoken word. Props are niche-specific and readable at phone size; **no real photos by default** (flat vector only — use `chat_flow_explainer` or `flat_stage_story` if photos are required). |
| **4 · Chip-Boxed Captions & Motion** | Bottom captions use the **`chip`** style (`palette.caption.style: "chip"` in the `lime-pop` preset): **each word in its own white rounded box** with a 2.5–3px dark-green outline; the currently spoken word fills with lime-yellow (`#eaff4a`) and unspoken words stay dimmed inside the chunk. 5 words per chunk max, ~49px Inter 800, 2-line wrap inside 920px. Below the caption sits a **chapter progress bar** (6 rounded segments, done = green, current = lime with dark outline, future = faint) and a small `JOB 3 OF 6` label. Motion is snappy: scene cuts with a left slide on the number badge, props pop in staggered to the words, no slow drifts. |
| **5 · Framing & Voice-First Sound Design** | Voice-first mix at **`-14 LUFS`**, brisk conversational energy (~165–180 WPM at +10–15%), light upbeat/tech underscore, crisp UI pops on card pops. Hard cuts on chapter boundaries; caption chip pops are the main transition. Frame 0 must read as a thumbnail: hook title + first card visible. |

---

## 💡 Step 2 — Idea Intake: Story → Duration, Ratio, Title & Script *(user gate #1 — wait for approval)*

The user can describe their idea in their own words, paste an existing script, or ask for pitched topics. Never jump straight into building.

### 2.1 Ask first (unless already provided)
1. **Idea / topic:** the list topic + the number of items (default 6) + the audience/niche (restaurant, dental, gym, real-estate, agency…).
2. **Video duration:** dynamic by default — measured from TTS speech plus scene holds; this style's default target is **~60s** (valid 30–90s). If the user fixes a runtime and a verbatim script overruns it, report the measured length and ask — never edit silently.
3. **Aspect ratio & resolution:** `9:16` (`1080×1920`) is the **default**; `16:9` and `1:1` are supported by re-laying out the stage.
4. **Voice, language & voice id:** confirm language/accent; ElevenLabs is the default (ask for voice id / `ELEVENLABS_VOICE_ID`; `tools/tts/vo.py --list-voices`). Use `edge-tts` only with approval. Never invent a voice id. For edge-tts, listen in the offline gallery (`voice-gallery/index.html`, built by `python3 tools/tts/voices.py build`) or resolve/list voices with `voices.py`, then save with `voices.py select <voice> --project .` (`--brand <slug>` / `--default` also supported); see `VOICES.md`.
5. **Brand kit (theme, captions, voice):** offer existing kits in `brand-kits/` plus presets — **`lime-pop` (default for this style)**, `lime-studio`, `emerald-navy`, `dark-tech`, `sky-road`, `midnight-amber`, `warm-sand`, `berry-rose` — or build a custom kit from the user's brand colours. A kit stores backdrop stops, primary/accent/highlight, **caption style + colours**, logo/fonts, voice, audio vibe, CTA keyword. See `BRAND_KITS.md`.
6. **Text scene-visual preview (optional — default No):** ask “Do you want to review the planned scene visuals as written text before I build graphics? **No (default) / Yes**.” If Yes, produce the treatment (`2.5` + `VISUAL_TREATMENT.md`) after the script and wait for approval before any graphics.
7. **Social posting pack (optional — ask):** post caption / longer description / hashtags (or none) — see `2.6` and `SOCIAL_POSTING.md`. Never invent stats or auto-post.
8. **CTA keyword:** one word for the end card (e.g. `JOBS`, `MENU`, `STARTER`), matching the comment CTA in the last line.

### 2.2 Brand kit — choose, create & save
- Check `python3 tools/brand/brand_kit.py list`. Offer an existing kit, a preset, or “use my brand colours”.
- Create/customise: `python3 tools/brand/brand_kit.py new <slug> --from lime-pop --name "<Name>"` then `set <slug> <key> <value>` (or use the Stage 5 preview colour pickers + **💾 Save as brand kit**). Validate: `python3 tools/brand/brand_kit.py validate <slug>`.
- Record `"brand_kit": "<slug>"` in `project.json` (`brand_kit.py apply --project <dir> --brand <slug>`). Full details: **`BRAND_KITS.md`**.

### 2.3 Then produce
1. **Title options:** 3–5 platform-ready titles (`6 Jobs an AI Agent Can Do in Your Restaurant`, `6 Ways to…`, `5 Signs…`) + 1 recommended title. Honest, no misleading claims.
2. **Script:** if the user supplies a script or master prompt, lock it **verbatim** (save to `script-source.md`, split at sentence boundaries, follow measured TTS speech). Otherwise write one following Pillar 1: hook → `Number one…` … `Number six…` → recap + `Comment <KEYWORD>`. One sentence per chapter with a concrete outcome; ~130–170 words for 60s. Never copy the reference script or another creator's wording.
3. **Chapter map:** for each scene list `id`, spoken line, section strip label (2–3 uppercase words), 2-line headline, numbered badge (or hook/finish), and the card props/beats with the word that triggers each pop.
4. **Outline summary:** title + script + chapter map + canvas/duration/word count + any illustrative figures flagged. Iterate until the user says **Approve** / "go".

### 2.4 Lock
- Save to `project.json` (`title`, `aspect_ratio`, `resolution`, `duration`, `fps`, `language`, `tts_provider`, `elevenlabs_voice_id`, `brand_kit`, `visual_text_preview`, `social_pack`, `cta_keyword`) and approved scene texts to `scenes.json`. Do not start Stage 2 or the Vite build until gate #1 is approved.

### 2.5 Optional — Text Scene-Visual Treatment *(only if opted in at 2.1 #6)*
Write the scene-by-scene visual plan in plain text — no graphics — using `VISUAL_TREATMENT.md`: per scene `time range`, `section strip`, `headline + number badge`, `card props + pop triggers`, `captions (chip)`, `motion`, `colours`, `audio/SFX`. Present it in chat for edits; wait for **Approve**, save `visual-treatment.md`, set `"visual_text_preview": true`. **Gate:** no voiceover or graphics before approval. Skip entirely when the user declined (default).

### 2.6 Optional — Social Posting Pack
When requested: post caption (1–2 lines, CTA `Comment <KEYWORD>`), description (2–4 short paragraphs, no invented stats, disclosure if needed), 5–15 relevant hashtags (no banned/spam tags). Save to `social-posting.md` / `social-posting.json`, hand over in Stage 6, never auto-post.

---

## 🚀 Step 3 — 6-Stage Video Production Pipeline

### 🟡 Stage 1 — Format, Title/Script Lock & Optional Topic Pitches *(user gate #1)*
> Step 2 already covers intake. Use this stage to lock the approved contract, or to pitch **5 numbered listicle ideas** (each with Title, 3s hook, 5–6 chapter one-liners + prop idea, closing CTA). Rough targets: 5–6 chapters, 8 scenes (hook + 6 + finish), 55–65s.
> 🛑 **STOP and wait for the user's selections before entering Stage 2.**

### 🟢 Stage 2 — Beat Sheet, Voiceover / Audio & Word-Level Timing
1. **Chapter beat sheet** — finalize the chapter map, per-scene target durations, on-screen strip/headline/badge, card props and pop-trigger words.
2. **Voiceover & word timing** — ElevenLabs default (`tools/tts/vo.py`, `--voice-id` / `ELEVENLABS_VOICE_ID`) or approved `edge-tts` fallback; word-level `timings.json` drives every pop, the chip caption fill, progress bar and chapter cuts.
3. **Audio mix** — voice-first clean mix with light upbeat underscore and UI pops; master to **`-14 LUFS`** (`tools/audio/mix.py`).

### 🔵 Stage 3 — Modular Visual Engine Build
Assemble the self-contained Vite project (`templates/skill-project/`):
- **Theme layer** driven by the brand kit — backdrop gradient, ink/dark green, lime accent, card colours, chip caption colours (`chip` style), strip/badge colours. Use `src/kit.js` + the Stage 5 picker; rebuild caches when the kit changes.
- **Chrome:** gradient + glow + dot grain; section strip; chapter number badge + 2-line headline (hook title stack / finish end card variants); progress segments + label.
- **Card stage:** 940×740 white rounded card with reusable pieces — `phone()` chat UI, bubbles, mascots, label/pill chips, tickets, review cards, stock rows, calendar cards, coupon cards, CTA card.
- **Chip captions:** `drawChipLine` (`chip` style in `src/captions.js`) — per-word outlined chips with lime active fill, dimmed unspoken words, auto-wrap + scale to `maxW`.
- **Timeline:** deterministic `DirectorTimeline.setTime(t)` synced to `timings.json`; each prop keyed to a spoken word; forward/reverse seek verified.
- Pick the brand kit at build (`--brand=<slug>`, default `lime-pop`); keep CTA keyword from `defaults.cta_keyword`.

### 🟣 Stage 4 — Visual, Technical & Sync QA *(self-check and fix)*
- Run `vite build`, serve `dist/`, capture exact-resolution screenshots of **every scene** at multiple animation stages (plus a contact sheet) and check forward/reverse seeking.
- **Automated bounds gate (required):** instrument text/box drawing (`pushBox` / `auditText` / `boxText`) and fail on glyphs outside chips/cards/CTA, text beyond the canvas, overlapping text, or labels under ~20px on the card (≥8.5px hard floor). Verify captions stay inside 920px and never collide with the progress bar; badge/headline never collide with the strip. **0 console errors.**
- **Corpus fidelity:** every chapter shows its number badge, strip label, headline and at least one concrete outcome prop tied to a spoken word; CTA keyword matches the script and the end card. Inspect stills with your image tool; fix and re-verify before render.

### 🟣 Stage 5 — Interactive Browser Preview, Theme & Approval Gate *(user gate #2)*
1. **Build & serve preview** (`npm run dev` / `npm run preview -- --host`); share a clickable URL (bind `0.0.0.0` on remote machines).
2. **Controls:** ▶/❚❚, restart, loop, scrubber with time + scene highlight, **chapter jump buttons**, **brand kit picker + theme editor** (backdrop stops, primary/accent, chip caption bg/text/highlight/outline, card colours), **💾 Save as brand kit**, **✓ Approve this cut** (records approval, prints render command with `--brand=<slug>`).
3. **Gate:** wait for explicit **"Approved"**; any theme/script/timing change → re-run QA + preview. Only then render with the approved kit.

### 🔴 Stage 6 — Final Render, Verification & Handoff
- Render at **30 fps**, mux MP4 (`libx264`, `-crf 18`, `-pix_fmt yuv420p`, `aac 192k`, `-movflags +faststart`) with the **`-14 LUFS`** mix.
- Verify streams/codec/resolution/loudness + encoded-frame spot-check strip.
- Auto-open/reveal the MP4, hand over the clickable path + short summary (and the social pack if requested).

---

## 🚫 Do-Not List

- Do **not** copy footage, frames, characters, photos, scripts or handle names from reference reels; redraw props in vector and write original narration.
- Do **not** ship a chapter without a number badge, section strip, headline and an outcome prop tied to the spoken line — no talking-head-only cards, no decorative clutter unrelated to the niche.
- Do **not** mix caption styles: this style uses `chip` per-word boxes; never switch to unboxed subtitles mid-video.
- Do **not** use real photos by default (flat vector clay mascots + UI only). If the user explicitly wants photos, route to `chat_flow_explainer` or `flat_stage_story`.
- Do **not** exceed 8 chapters or let chapters run > 10s; recut the script so each chapter is one crisp job + outcome.
- Do **not** invent fake stats, reviews, testimonials or guarantees; label illustrative numbers as examples.
- Do **not** force the optional text treatment (default No); if opted in, never start graphics/voiceover before approval. Never auto-post social copy.

## 🧹 Delivery Rule — Auto-Clean Temp Files (mandatory, all skills)
- After the final verification passes, delete every temporary build artifact: `frames/`, `dist/`, `scripts/__pycache__/`, `audio/.tts_cache/`, scratch files/logs in `/tmp`, and intermediate renders/caches not listed as deliverables.
- Kept: final media in `out/` (MP4, `.verify.json`, contact sheet), `qa/` (report + stills), `audio/mix.wav`, `audio/timings_raw.json`, scene VO WAVs, project sources, `README.md`, `approval.json`.
- Vite `skill-project`: deliver with `npm run deliver` (`render.mjs` → `encode.mjs --clean`); `encode.mjs --clean` deletes temp folders only when `verify.ok === true`. Batch jobs run the same auto-clean after each video and purge shared temp folders at the end.
- Never leave `frames/`, `dist/`, `.tts_cache/` or scratch temp files behind after delivery; re-running delivery rebuilds and purges them again.

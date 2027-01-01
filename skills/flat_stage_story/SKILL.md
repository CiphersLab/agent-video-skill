---
name: flat_stage_story
description: "🚚 Vite production kit for flat-stage comic explainer stories: pale-blue sky backdrop with drifting clouds and a city silhouette, a slate road with lane dashes and a looping flat cartoon moving truck (loaded at the CTA), pop-up white comic cards (houses, calendars, mover portraits, automation nodes, quote + phone approval), green squared step badges, white-on-dark inline boxed captions, and a bright-green 'Comment [KEYWORD]' end card. 9:16 vertical, neural TTS with word-level timing, headless Chrome capture, −14 LUFS FFmpeg muxing. Use whenever the user wants a flat-vector 'how to sell X to Y for $Z' story or workflow pitch on a road-and-sky stage."
---

# 🚚 The Flat Stage Story — Comic Cards on a Sky-and-Road Stage

A self-contained, end-to-end production lineup built on **Vite + Canvas/SVG flat-vector road stage + pop-up card engine**, **neural TTS** (ElevenLabs `with-timestamps` by default, `edge-tts` fallback; word-level timings), **headless Chrome / Playwright capture**, and **FFmpeg MP4 muxing**.

🧭 **How to operate:** run the 4 steps below in sequence — `Step 0: Environment Check` ➜ `Step 1: Style Bible Lock` ➜ `Step 2: Idea Intake (Duration, Ratio, Title & Script)` ➜ `Step 3: 6-Stage Production (Build → QA → Browser Preview & Approval → Render)`. Both gates are mandatory: **user gate #1** (idea/script, duration, aspect ratio, title, voice) before any voice/build, and **user gate #2** (browser preview + palette approval) before render. At intake also ask the optional **text scene-visual preview** question (default **No**; see `VISUAL_TREATMENT.md`) and which **social posting pack** items they need (optional; see `SOCIAL_POSTING.md`).

---

## 🛠️ Step 0 — Environment & Companion Skills Audit *(auto-run first)*

### 📦 0.2 Core Runtime Tools

| 🧰 Tool | 🎯 What It's For |
| :--- | :--- |
| **Node.js (v18+) & npm** | Vite project, rendering engine, Playwright/Puppeteer capture scripts |
| **Python 3 & pip** | Voiceover generation, word-timestamp extraction, audio mixing |
| **`ElevenLabs` TTS (default)** | `ELEVENLABS_API_KEY` + voice id (`--voice-id` / `ELEVENLABS_VOICE_ID`); shared `tools/tts/vo.py` (`with-timestamps` → `timings.json`; `--list-voices`) |
| **`edge-tts`** (Python package) | Free fallback narration only with user approval (`WordBoundary` ms timestamps) |
| **FFmpeg** | `-14 LUFS` mastering and H.264/AAC MP4 muxing |
| **Google Chrome / Chromium** | System browser or Playwright/Puppeteer Chromium — headless 1080×1920 capture |
| **`yt-dlp`** | Pulling reference keyframes/metadata for Step 1 (skip if reference files are already local) |

> 🎙️ **TTS provider policy:** ElevenLabs is the default — see `TTS_PROVIDERS.md` and `tools/tts/vo.py`. Never hard-code keys or invent a voice id; ask for `--voice-id` / `ELEVENLABS_VOICE_ID` and only fall back to `edge-tts` with explicit approval. For `edge-tts`, pick a voice from the offline gallery (`python3 tools/tts/voices.py build` → `voice-gallery/index.html`) or catalog (`voices.py list/resolve`); a gallery/`voices.py select` choice is explicit approval — see `VOICES.md`.
> 🎵 **Music & mix engine:** shared `tools/audio/mix.py` — warm story underscore with VO ducking and `-14 LUFS` mastering (`AUDIO.md`).

### ✅ 0.4 Install & Readiness Report
- Quietly check what's already there; install **only what's missing**.
- Output a short **Environment Readiness Summary** tagged `✅ Ready` / `⚠️ Fallback` / `❌ Needs Action`, stating the active TTS provider explicitly. Then roll into Step 1 (or straight to Stage 3 → Stage 1 if the style is already locked).

---

## 🎨 Step 1 — Reference Inspection & Style Bible Lock

Study real keyframes and pacing from reference flat-stage story reels with **`rea-video`** / `claude-video` (`/watch`) — or `ffmpeg` contact sheets over the user's own reference files. Extract timing, stage geometry, card pop rhythm and caption treatment; **never reuse reference footage, illustrations, photos, scripts or handles** — redraw every prop in vector and write an original script.

**🔒 Locked Style Bible Pillars:**

| 🏛️ Pillar | 📌 What to Lock |
| :--- | :--- |
| **1 · "How to Sell X to Y for $Z" Story Formula** | 2–4s hook that states the offer, the buyer and the price with a yellow price slab (*"How to sell a move-out system to a moving company for $2,500"*), plus two intro cards (the subject + the clock). Then **3–5 numbered steps** (8–11s each), each opening with a green squared **step badge** (`1`–`4`) + uppercase white label strip, staging 2–4 pop-up cards that tell one beat of the pitch (*find the leak → show the gap → map the fix → show the close*). Close with a 4–5s **bright-green comment-keyword end card** (*"Comment MOVING and I'll send you the pitching kit"*) while the truck drives past loaded with boxes. 4 steps is the default; 3–5 works. |
| **2 · Sky-and-Road Flat Stage** | `sky-road` kit: pale-blue vertical sky gradient (`#e9f5ff → #dceefc → #d3e9fa`) with a soft sun disc top-right, 4 slow-drifting flat white clouds (parallax speeds), and a light-blue **city skyline silhouette** (`#c3dbee` with subtle window hints) sitting on the horizon. The bottom band (~27% of frame) is a **slate road** (`#33414f`) with a lighter kerb line, dark inner strip, and white lane dashes scrolling left-to-right. A flat cartoon **green moving truck** (box body with stripes + logo circle, cab with light-blue window, yellow headlight, two spoked wheels that rotate, soft ground shadow) loops across the road continuously; on the hook and finish scenes it carries stacked cardboard boxes. Ink outline `#0f1b2d` on every shape; bright green `#4bd46d` for positive/CTA, yellow `#ffe45c` for price/headlights, red `#e8554a` for problems, muted `#5d7188` for secondary text. |
| **3 · Pop-Up Comic Cards** | Cards are white (`#ffffff`) rounded rectangles (26–28px radius, 5px ink outline, soft offset shadow) that **pop in with a back-out scale** (`0.86 → 1.0`, ~0.42s) at their spoken cue. Standard card types: **house card** (flat suburban house with terracotta roof, chimney, pale walls, blue windows, brown door, green lawn), **calendar card** (green header band, giant `30` numeral, row grid with one green date square), **mover portrait cards** (three coloured shirts/caps — generic A/B/C, never real people — with `NEW ADDRESS · 3 FLIGHTS · PIANO` labels and red `NO REPLY` pills), **automation-node cards** (numbered squares + 2-line node title + grey description, one node highlighted solid green, connected by bold ink arrows, plus a `ONE WORKFLOW · 4 NODES` summary card with green check dots), **quote card** (MOVING QUOTE header, job details, giant `$1,645`, green `VALID 7 DAYS` pill + check), **phone card** (ink bezel, green header with avatar + `ACME MOVERS`, two chat bubbles, white `APPROVED` card with green check), and **metric cards** (`2 min QUOTE SENT`, `0 PHONE CALLS`, `$2,500 YOUR SETUP FEE`). Every card anchors to a spoken word; no clutter unrelated to the pitch. |
| **4 · Green Step Badges + White Label Strip** | Top-left: a **green squared badge** (96×96, 24px radius, ink outline, white inner highlight, 900 numeral or `GO`) that pops per scene. To its right: a **white rounded label strip** (700×76, ink outline, 4px shadow) with an uppercase Inter 800 label (`THE LEAK · THE DATE IS KNOWN`, `THE GAP · 3 MOVERS GO QUIET`, `THE FIX · 4-NODE WORKFLOW`, `THE CLOSE · QUOTE APPROVED`). The hook title is a heavy 2-line ink headline (*"SELL THIS TO A / MOVING COMPANY"*) over a tilted-free **yellow price slab** (`FOR $2,500`). Card text pops scale-in; the sky, clouds, lane dashes and truck wheel spokes keep moving so the stage never feels frozen. |
| **5 · Inline Boxed Captions, Sound & Pacing** | Bottom captions sit on the sky band just above the road: **`inline`** style (`palette.caption.style: "inline"` in `sky-road`) — dark ink sentence text (~47px Inter 800) with **only the active/key word sitting in a solid ink box with white text**, future words dimmed to ~38% opacity, auto-wrap inside 960px (2 lines max). A small muted-white footer line sits centred on the road below the truck (`STEP 2 OF 4 · SHOW THE MISSING REPLIES`). Voice-first mix at **`-14 LUFS`**, warm confident storyteller delivery, friendly acoustic/strum underscore with soft pops on card arrivals. Hard scene cuts with the header badge + label swapping; cards pop every 0.3–0.5s. Frame 0 / hook frame must read as a thumbnail (headline + price slab + house + calendar). |

---

## 💡 Step 2 — Idea Intake: Story → Duration, Ratio, Title & Script *(user gate #1 — wait for approval)*

The user can describe their idea in their own words, paste an existing script, or ask for pitched topics. Never jump straight into building.

### 2.1 Ask first (unless already provided)
1. **Idea / topic:** what service or system is being sold, to whom (the buyer/niche), the price/payoff, and the 3–5 pitch beats (problem → gap → fix → close).
2. **Video duration:** dynamic by default — measured from TTS speech plus scene holds; this style's default target is **~60s** (valid 30–90s). If the user fixes a runtime and a verbatim script overruns it, report the measured length and ask — never edit silently.
3. **Aspect ratio & resolution:** `9:16` (`1080×1920`) is the **default**; `16:9` and `1:1` are supported by re-laying out the stage (road stays at the bottom, cards re-flow).
4. **Voice, language & voice id:** confirm language/accent; ElevenLabs is the default (ask for voice id / `ELEVENLABS_VOICE_ID`; `tools/tts/vo.py --list-voices`). Use `edge-tts` only with approval. Never invent a voice id. For edge-tts, listen in the offline gallery (`voice-gallery/index.html`, built by `python3 tools/tts/voices.py build`) or resolve/list voices with `voices.py`, then save with `voices.py select <voice> --project .` (`--brand <slug>` / `--default` also supported); see `VOICES.md`.
5. **Brand kit (theme, captions, voice):** offer existing kits in `brand-kits/` plus presets — **`sky-road` (default for this style)**, `lime-pop`, `dark-tech`, `lime-studio`, `emerald-navy`, `midnight-amber`, `warm-sand`, `berry-rose` — or build a custom kit from the user's brand colours. A kit stores sky/road stops, accent/highlight, **caption style + colours**, logo/fonts, voice, audio vibe, CTA keyword. See `BRAND_KITS.md`.
6. **Text scene-visual preview (optional — default No):** ask “Do you want to review the planned scene visuals as written text before I build graphics? **No (default) / Yes**.” If Yes, produce the treatment (`2.5` + `VISUAL_TREATMENT.md`) after the script and wait for approval before any graphics/voiceover.
7. **Social posting pack (optional — ask):** post caption / longer description / hashtags (or none) — see `2.6` and `SOCIAL_POSTING.md`. Never invent stats or auto-post.
8. **CTA keyword & numbers:** one word for the end card (e.g. `MOVING`, `PITCH`, `QUOTE`), the price, quote figure and timeline numbers to display; mark illustrative figures as examples.

### 2.2 Brand kit — choose, create & save
- Check `python3 tools/brand/brand_kit.py list`. Offer an existing kit, a preset, or “use my brand colours”.
- Create/customise: `python3 tools/brand/brand_kit.py new <slug> --from sky-road --name "<Name>"` then `set <slug> <key> <value>` (or use the Stage 5 preview colour pickers + **💾 Save as brand kit**). Validate: `python3 tools/brand/brand_kit.py validate <slug>`.
- Record `"brand_kit": "<slug>"` in `project.json` (`brand_kit.py apply --project <dir> --brand <slug>`). Full details: **`BRAND_KITS.md`**.

### 2.3 Then produce
1. **Title options:** 3–5 platform-ready titles (`Sell This Move-Out System to a Moving Company for $2,500`, `The $2,500 Pitch Every Mover Needs`, `How to Pitch a Move-Out System in 60 Seconds`) + 1 recommended title. Honest, no misleading claims.
2. **Script:** if the user supplies a script or master prompt, lock it **verbatim** (`script-source.md`; split at sentence boundaries; follow measured TTS speech). Otherwise write one following Pillar 1: hook (*Here is how to sell X to Y for $Z*) → `Step one. …` → `Step two. …` → `Step three. …` → `Step four. …` → recap + `Comment <KEYWORD>`. One or two concrete sentences per step; ~135–160 words for 60s. Never copy reference scripts or another creator's wording.
3. **Step map:** per scene list `id`, spoken line, header badge (`1`–`4` or `GO`), white label strip text, and the pop-up cards with the spoken word that triggers each card/flag/numeral.
4. **Outline summary:** title + script + step/card map + canvas/duration/word count + any illustrative figures flagged. Iterate until the user says **Approve** / "go".

### 2.4 Lock
- Save to `project.json` (`title`, `aspect_ratio`, `resolution`, `duration`, `fps`, `language`, `tts_provider`, `elevenlabs_voice_id`, `brand_kit`, `visual_text_preview`, `social_pack`, `cta_keyword`) and approved scene texts to `scenes.json`. Do not start Stage 2 or the Vite build until gate #1 is approved.

### 2.5 Optional — Text Scene-Visual Treatment *(only if opted in at 2.1 #6)*
Write the scene-by-scene visual plan in plain text — no graphics — using `VISUAL_TREATMENT.md`: per scene `time range`, `header badge + label strip`, `cards + pop triggers`, `caption words`, `motion (clouds/dashes/truck)`, `colours`, `audio/SFX`. Present it in chat for edits; wait for **Approve**, save `visual-treatment.md`, set `"visual_text_preview": true`. **Gate:** no voiceover or graphics before approval. Skip entirely when the user declined (default).

### 2.6 Optional — Social Posting Pack
When requested: post caption (1–2 lines, CTA `Comment <KEYWORD>`), description (2–4 short paragraphs, no invented stats, disclosure if needed), 5–15 relevant hashtags (no banned/spam tags). Save to `social-posting.md` / `social-posting.json`, hand over in Stage 6, never auto-post.

---

## 🚀 Step 3 — 6-Stage Video Production Pipeline

### 🟡 Stage 1 — Format, Title/Script Lock & Optional Topic Pitches *(user gate #1)*
> Step 2 already covers intake. Use this stage to lock the approved contract, or to pitch **5 numbered story ideas** (each with Title, 3s hook + price, 4 step labels, the cards per step, closing CTA). Rough targets: 6–7 scenes (hook + 4 steps + finish), 55–65s.
> 🛑 **STOP and wait for the user's selections before entering Stage 2.**

### 🟢 Stage 2 — Beat Sheet, Voiceover / Audio & Word-Level Timing
1. **Beat sheet** — finalize the step map, per-scene target durations, header labels, cards + pop-trigger words, flags/metrics.
2. **Voiceover & word timing** — ElevenLabs default (`tools/tts/vo.py`, `--voice-id` / `ELEVENLABS_VOICE_ID`) or approved `edge-tts` fallback; word-level `timings.json` drives card pops, badge swaps, active inline-caption box and road/truck timing.
3. **Audio mix** — warm story underscore + soft card pops, voice-first, master to **`-14 LUFS`** (`tools/audio/mix.py`; `editorial` / `story` presets work well).

### 🔵 Stage 3 — Modular Visual Engine Build
Assemble the self-contained Vite project (`templates/skill-project/`):
- **Theme layer** driven by the brand kit — sky gradient stops, sun/cloud/skyline tints, road + kerb + dash colours, accent green/yellow/red, ink, card paper, inline caption text/box colours. Single config module; rebuild caches when the kit changes.
- **Stage layers (back to front):** sky gradient → sun → drifting clouds → city skyline silhouette → pop-up cards → header badge + label strip → road slab → scrolling lane dashes → looping truck (boxes on hook + finish) → inline captions → footer line.
- **Card components:** `wcard()` base (white fill, rounded, ink outline, shadow) + `popped()` back-out wrapper; house, calendar, mover portrait, node cards + arrows, quote card, phone card, metric cards, green ticket end card.
- **Truck:** procedural flat-vector cab + cargo box + rotating spoked wheels + optional loaded boxes; loops across the road determined by `t` so it appears in every scene without competing with cards.
- **Inline captions:** `drawInlineCaptions` / template `inline` caption style — ink text with the active/key word in an ink box (white text), future words dimmed, auto-wrap inside 960px.
- **Timeline:** deterministic `DirectorTimeline.setTime(t)` synced to `timings.json`; every card/flag keyed to a spoken word; verify forward/reverse seek.
- Default brand kit `sky-road` (`--brand=<slug>`); CTA keyword from `defaults.cta_keyword`.

### 🟣 Stage 4 — Visual, Technical & Sync QA *(self-check and fix)*
- Run `vite build`, serve `dist/`, capture exact-resolution screenshots of **every scene** at multiple animation stages (plus a contact sheet) and check forward/reverse seeking.
- **Automated bounds gate (required):** instrument text/box drawing (`pushBox` / `auditText` / `boxText`) and fail on glyphs outside cards/boxes/CTA, text beyond the canvas, overlapping text, or labels under ~16px on cards (≥8.5px hard floor). Verify the header badge never overlaps its label strip, cards never overlap each other or the captions, captions stay inside 960px and above the road, and the footer sits inside the road band. **0 console errors.**
- **Content fidelity:** every step shows its green badge + label strip and 2–4 pop-up cards tied to the narration; captions show the active inline box; end-card keyword matches the script; illustrative figures ($2,500, $1,645, 2 min, 30 days) are consistent with the approved brief. Inspect stills with your image tool; fix and re-verify before render.

### 🟣 Stage 5 — Interactive Browser Preview, Theme & Approval Gate *(user gate #2)*
1. **Build & serve preview** (`npm run dev` / `npm run preview -- --host`); share a clickable URL (bind `0.0.0.0` on remote machines).
2. **Controls:** ▶/❚❚, restart, loop, scrubber + scene highlight, **step jump buttons**, **brand kit picker + theme editor** (sky stops, road colour, accent green/yellow/red, ink, card paper, inline caption text/box), **💾 Save as brand kit**, **✓ Approve this cut** (records approval, prints render command with `--brand=<slug>`).
3. **Gate:** wait for explicit **"Approved"**; any theme/script/timing change → re-run QA + preview. Only then render with the approved kit.

### 🔴 Stage 6 — Final Render, Verification & Handoff
- Render at **30 fps**, mux MP4 (`libx264`, `-crf 18`, `-pix_fmt yuv420p`, `aac 192k`, `-movflags +faststart`) with the **`-14 LUFS`** mix.
- Verify streams/codec/resolution/loudness + encoded-frame spot-check strip.
- Auto-open/reveal the MP4, hand over the clickable path + short summary (and the social pack if requested).

---

## 🚫 Do-Not List

- Do **not** copy footage, frames, illustrations, characters, photos, scripts or handle names from reference reels; redraw every prop as vector shapes and write original narration.
- Do **not** use real people's photos or faces — mover portraits are generic flat-vector characters labelled A/B/C (use `chat_flow_explainer` with real images when photos are required).
- Do **not** let cards cover the captions, the header strip or the road/truck band; every pop-up card stays inside the sky card zone between header and captions.
- Do **not** mix caption styles: this style uses `inline` captions with the active word in a solid ink box; never switch to boxed chip captions or plain unboxed lines mid-video.
- Do **not** show a step without its green badge, label strip and at least two cards/beats tied to the spoken line; no talking-head-only frames, no decorative clutter unrelated to the niche.
- Do **not** exceed 5 steps or let steps run > 13s; recut the script so each step is one crisp pitch beat.
- Do **not** invent fake client results, stats, reviews or guarantees; label illustrative prices/numbers as examples and keep the script's figures consistent with the on-screen cards.
- Do **not** force the optional text treatment (default No); if opted in, never start graphics/voiceover before approval. Never auto-post social copy.

## 🧹 Delivery Rule — Auto-Clean Temp Files (mandatory, all skills)
- After the final verification passes, delete every temporary build artifact: `frames/`, `dist/`, `scripts/__pycache__/`, `audio/.tts_cache/`, scratch files/logs in `/tmp`, and intermediate renders/caches not listed as deliverables.
- Kept: final media in `out/` (MP4, `.verify.json`, contact sheet), `qa/` (report + stills), `audio/mix.wav`, `audio/timings_raw.json`, scene VO WAVs, project sources, `README.md`, `approval.json`.
- Vite `skill-project`: deliver with `npm run deliver` (`render.mjs` → `encode.mjs --clean`); `encode.mjs --clean` deletes temp folders only when `verify.ok === true`. Batch jobs run the same auto-clean after each video and purge shared temp folders at the end.
- Never leave `frames/`, `dist/`, `.tts_cache/` or scratch temp files behind after delivery; re-running delivery rebuilds and purges them again.

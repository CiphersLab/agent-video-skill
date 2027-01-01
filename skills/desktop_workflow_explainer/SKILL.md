---
name: desktop_workflow_explainer
description: "🖥️ Vite production kit for dark-mode desktop/SaaS workflow walkthroughs: deep navy studio, red tilted NEVER-style stamp hooks, a persistent 5-chip numbered stepper (done chips turn neon green), a white headline chip with green number square, a dark laptop window staging maps, website audits, role-play calls with self-scores, price calculators and proposal documents, plain-line captions with inline boxed key words, and a neon-green 'Comment [KEYWORD]' ticket end card. 9:16 vertical, neural TTS with word-level timing, headless Chrome capture, −14 LUFS FFmpeg muxing. Use whenever the user wants a '5 steps / 5 tools / 5 skills before you sell an automation' dark product-demo explainer."
---

# 🖥️ The Desktop Workflow Explainer — 5 Steps on a Dark SaaS Stage

A self-contained, end-to-end production lineup built on **Vite + Canvas/SVG dark desktop-window stage**, **neural TTS** (ElevenLabs `with-timestamps` by default, `edge-tts` fallback; word-level timings), **headless Chrome / Playwright capture**, and **FFmpeg MP4 muxing**.

🧭 **How to operate:** run the 4 steps below in sequence — `Step 0: Environment Check` ➜ `Step 1: Style Bible Lock` ➜ `Step 2: Idea Intake (Duration, Ratio, Title & Script)` ➜ `Step 3: 6-Stage Production (Build → QA → Browser Preview & Approval → Render)`. Both gates are mandatory: **user gate #1** (idea/script, duration, ratio, title, voice) before voice/build, and **user gate #2** (browser preview + palette approval) before render. At intake also ask the optional **text scene-visual preview** question (default **No**; `VISUAL_TREATMENT.md`) and which **social posting pack** items they need (`SOCIAL_POSTING.md`).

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
| **`yt-dlp`** | Reference keyframes/metadata for Step 1 (skip if local reference files exist) |

> 🎙️ **TTS provider policy:** ElevenLabs is the default (`TTS_PROVIDERS.md`, `tools/tts/vo.py`). Never hard-code keys or invent a voice id; use `edge-tts` only with explicit approval. For `edge-tts`, pick a voice from the offline gallery (`python3 tools/tts/voices.py build` → `voice-gallery/index.html`) or catalog (`voices.py list/resolve`); a gallery/`voices.py select` choice is explicit approval — see `VOICES.md`.
> 🎵 **Music & mix:** shared `tools/audio/mix.py` — futuristic/tech underscore, VO ducking, `-14 LUFS` master (`AUDIO.md`).

### ✅ 0.4 Install & Readiness Report
- Quietly check what's present; install **only missing** items. Print a short **Environment Readiness Summary** (`✅ Ready` / `⚠️ Fallback` / `❌ Needs Action`) stating the TTS provider, then continue to Step 1.

---

## 🎨 Step 1 — Reference Inspection & Style Bible Lock

Inspect the user's reference reels/browser-screen recordings with **`rea-video`** / `claude-video` (`/watch`) or `ffmpeg` contact sheets. Lock pacing, window anatomy and caption rhythm — **never reuse reference footage, UI screenshots, brand logos, scripts or handles**. Rebuild every window, card and chart in code with original copy.

**🔒 Locked Style Bible Pillars:**

| 🏛️ Pillar | 📌 What to Lock |
| :--- | :--- |
| **1 · "Before You Sell" Stack Formula** | 2–3s hook with a **red tilted stamp word** (*NEVER*, *STOP*, *DON'T*) over a 2-line heavy all-caps promise + a neon-highlighted clause (*"THESE 5 FREE SKILLS"*) and a stacked list preview of the 5 items. Then **5 numbered steps** (6–9s each), each named with a number + verb phrase (*Map the process*, *Audit the website*, *Role-play the sales call*…), each showing **one concrete artifact** in a window. Close with a 3–4s recap + **comment-keyword CTA** (*"Comment STACK and I'll send you the checklist"*). 5 steps is the default; 3–7 works. |
| **2 · Deep Navy Studio & Neon Signal Colour** | `dark-tech` kit: deep navy background (`#122036 → #0b1320 → #070c16`) with a soft green radial glow top-centre, faint blueprint grid (60px lines at 5% opacity), heavy dark bottom vignette. Accents: **neon green `#3ee07a`** (active/done/positive/CTA), **crimson `#e8285a`** (stamps, problems, cost-of-waiting, low scores), white `#f2f7ff`, muted slate `#8fa3bf`, dark cards `#16233c` with `#2a3d63` 2–3px borders. No photographic backgrounds, no gradients on cards beyond subtle depth. |
| **3 · Persistent Stepper + Headline Chip + Laptop Window** | Persistent **5-chip numbered stepper** at the top (184×76 chips: future = dark card/muted text, current = white chip/green number dot, done = neon-green fill/dark text) — omit on the hook. Below it a **white rounded headline chip** (940×118) with a green number square (`01`–`05`, dark 900 text) and the step headline in dark Inter 800. The main stage is a **dark laptop/app window** (940×958, 30px radius, `#111c31` bezel, 4px border): title bar with red/amber/green traffic dots + centred URL/name pill, inner screen `#0d1629` with a thin `#1e3052` border. Inside the screen: step artifacts composed from dark cards, pills, progress bars and highlighted flows. |
| **4 · Step Artifact Vocabulary** | **Map the process:** flowchart nodes connected by green arrows (one AI/agent node filled green), plus metric cards (`12 handoffs mapped`, `0 missed steps`). **Audit the website:** a light mini-site mock (nav, big quote headline, green CTA, contact form) with red flags pinned to it (`6.2s LOAD`, `FORM: 0 REPLIES`, `MOBILE CTA HIDDEN`), a dark `SITE AUDIT` card with a big red count + issue list + green `EMAIL THIS AUDIT` pill, and a green-bordered `SAY IT LIKE THIS` quote card. **Role-play the call:** `PROSPECT` bubble (light) vs `AI SETTER` bubble (dark green border), a `SELF-SCORE` card with a giant red score (`4/10`) and three horizontal bars, plus a `COACH` tip pill. **Price calculator:** two comparison cards (`ONE-TIME BUILD $13,000` vs red `COST OF WAITING $3,000/mo`) with a centre `VS` circle, then a payback card with a green `PAID BACK IN 12 WEEKS` pill, 12 timeline blocks (first 4 slate = build, 8 green = recovered) and a takeaway line. **Proposal:** a white document card (proposal header, title, green underline, checkmarked SCOPE list, three pale-green timeline chips, big `$8,500`, green `APPROVE` button) plus a green `READY TO SEND` pill. On the finish, a green end card with `COMMENT` + huge white `STACK` box + 5 white ticket chips. Props pop in staggered on their spoken words. |
| **5 · Inline Boxed Captions, Sound & Pacing** | Bottom captions use the **`inline`** style (`palette.caption.style: "inline"` in `dark-tech`): plain sentence text in white Inter 800 (~48px) with **only the active/key word sitting in a solid neon-green box** (dark text), future words dimmed to ~32% opacity, auto-wrap inside 960px, 2 lines max. Anchor at y≈1630 with a small muted footer line below (`STEP 3 OF 5 · CALL`). Voice-first mix at **`-14 LUFS`**, brisk confident product-demo delivery, tech-pulse underscore + crisp UI clicks. Hard scene cuts with the headline chip swapping and the stepper advancing; artifacts stagger in every 0.3–0.5s. Frame 0 / hook frame must read as a thumbnail (stamp + promise + numbered stack). |

---

## 💡 Step 2 — Idea Intake: Story → Duration, Ratio, Title & Script *(user gate #1 — wait for approval)*

The user can describe the idea in their own words, paste a script, or ask for pitched topics. Never jump straight into building.

### 2.1 Ask first (unless already provided)
1. **Idea / topic:** what is being sold/demoed, the 5 (or N) steps/skills/tools, the buyer (agency owner, freelancer, operator) and the payoff/number.
2. **Video duration:** dynamic by default — measured from speech + holds; this style's default target is **~60s** (valid 35–90s). If the user fixes a runtime and a verbatim script overruns, report measured length and ask.
3. **Aspect ratio & resolution:** `9:16` (`1080×1920`) is the **default**; `16:9` / `1:1` supported by re-layout.
4. **Voice, language & voice id:** confirm language/accent; ElevenLabs default (ask voice id / `ELEVENLABS_VOICE_ID`; `tools/tts/vo.py --list-voices`). Fallback `edge-tts` only with approval. Never invent a voice id. For edge-tts, listen in the offline gallery (`voice-gallery/index.html`, built by `python3 tools/tts/voices.py build`) or resolve/list voices with `voices.py`, then save with `voices.py select <voice> --project .` (`--brand <slug>` / `--default` also supported); see `VOICES.md`.
5. **Brand kit:** offer existing kits + presets — **`dark-tech` (default)**, `midnight-amber`, `emerald-navy`, `lime-pop`, `sky-road`, `lime-studio`, `warm-sand`, `berry-rose` — or build from brand colours. A kit stores backdrop stops, primary/accent/highlight, caption style + colours, logo/fonts, voice, audio vibe, CTA keyword (`BRAND_KITS.md`).
6. **Text scene-visual preview (optional — default No):** ask “Do you want to review the planned scene visuals as written text before I build graphics? **No (default) / Yes**.” If Yes, write the treatment (`2.5` + `VISUAL_TREATMENT.md`) after the script and wait for approval before any graphics/voiceover.
7. **Social posting pack (optional — ask):** post caption / longer description / hashtags (or none) — see `2.6` and `SOCIAL_POSTING.md`. No invented stats, no auto-posting.
8. **CTA keyword:** one word for the end card (e.g. `STACK`, `CHECKLIST`, `TOOLS`), matching the last spoken line.
9. **Proof / numbers:** the concrete figures for the artifacts (build price, waiting cost, payback weeks, audit issues, score). Mark illustrative numbers clearly; never present invented metrics as real client results.

### 2.2 Brand kit — choose, create & save
- Check `python3 tools/brand/brand_kit.py list`; offer an existing kit, a preset, or “use my brand colours”.
- Create/customise: `python3 tools/brand/brand_kit.py new <slug> --from dark-tech --name "<Name>"` then `set <slug> <key> <value>` (or Stage 5 pickers + **💾 Save as brand kit**). Validate with `python3 tools/brand/brand_kit.py validate <slug>`.
- Record `"brand_kit": "<slug>"` in `project.json` (`brand_kit.py apply --project <dir> --brand <slug>`). Details: `BRAND_KITS.md`.

### 2.3 Then produce
1. **Title options:** 3–5 platform-ready titles (`Never Sell an Automation Until You Add These 5 Free Skills`, `5 Tools to Add Before You Sell Any Automation`, `The 5-Step Stack That Closes Automation Deals`) + 1 recommended title. Honest, no fake guarantees.
2. **Script:** if the user supplies a script or master prompt, lock it **verbatim** (`script-source.md`; split at sentence boundaries; follow measured TTS speech). Otherwise write one following Pillar 1: hook → `One. <step>. <proof line>.` … `Five.` → recap + `Comment <KEYWORD>`. ~120–150 words for 60s, one step per sentence. Never copy reference scripts.
3. **Step map:** per scene list `id`, spoken line, stepper chip label (1 word), headline (≤ 28 chars), window title (`artifact · detail`), the artifact widgets and which spoken words trigger each pop, and the red flags / metrics.
4. **Outline summary:** title + script + step map + canvas/duration/word count + flagged illustrative figures. Iterate until the user says **Approve** / "go".

### 2.4 Lock
- Save `project.json` (`title`, `aspect_ratio`, `resolution`, `duration`, `fps`, `language`, `tts_provider`, `elevenlabs_voice_id`, `brand_kit`, `visual_text_preview`, `social_pack`, `cta_keyword`) and approved scene texts to `scenes.json`. Do not start Stage 2 or the build until gate #1 is approved.

### 2.5 Optional — Text Scene-Visual Treatment *(only if opted in at 2.1 #6)*
Plain-text scene-by-scene plan (`VISUAL_TREATMENT.md`): per scene `time range`, `stepper state`, `headline chip`, `window title`, `artifact widgets + pop triggers`, `inline caption words`, `motion`, `colours`, `audio/SFX`. Present in chat for edits; wait for **Approve**, save `visual-treatment.md`, set `"visual_text_preview": true`. No voiceover or graphics before approval. Skip when declined (default).

### 2.6 Optional — Social Posting Pack
When requested: post caption (1–2 lines, CTA `Comment <KEYWORD>`), description (2–4 short paragraphs, no invented stats, disclosures as needed), 5–15 relevant hashtags (no banned/spam tags). Save to `social-posting.md` / `social-posting.json`, include in Stage 6 handoff, never auto-post.

---

## 🚀 Step 3 — 6-Stage Video Production Pipeline

### 🟡 Stage 1 — Format, Title/Script Lock & Optional Topic Pitches *(user gate #1)*
> Step 2 already covers intake. Use this stage to lock the approved contract — or to pitch **5 dark-stage workflow topics** (each: Title, 3s hook + stamp word, 5 step headlines, artifact per step, closing CTA). Rough targets: 7 scenes (hook + 5 steps + finish), 55–65s.
> 🛑 **STOP and wait for the user's selections before entering Stage 2.**

### 🟢 Stage 2 — Beat Sheet, Voiceover / Audio & Word-Level Timing
1. **Beat sheet** — finalize the step map, scene durations, stepper states, headline chips, window artifacts, red flags and pop-trigger words.
2. **Voiceover & word timing** — ElevenLabs default (`tools/tts/vo.py`, `--voice-id` / `ELEVENLABS_VOICE_ID`) or approved `edge-tts` fallback; word-level `timings.json` drives stepper advance, headline swap, artifact pops and active inline-caption box.
3. **Audio mix** — confident tech underscore + UI clicks, voice-first, master to **`-14 LUFS`** (`tools/audio/mix.py`, `diagram`-style preset works well).

### 🔵 Stage 3 — Modular Visual Engine Build
Assemble the self-contained Vite project (`templates/skill-project/`):
- **Theme layer** from the brand kit — navy stops, neon green accent, red alert, card/border colours, inline caption colours; single config module; rebuild caches on theme change.
- **Chrome:** background gradient/glow/grid/vignette; stepper (future/current/done states); white headline chip with green number square; laptop window frame (traffic dots + title pill + screen); muted footer line.
- **Artifact components:** flowchart node + arrow, mini-site mock + red flag pins, audit report card, quote bubble rows (prospect/AI), scorecard with bars, comparison cards + VS badge, payback timeline blocks, proposal document card + approval button, green ticket end card.
- **Inline captions:** `drawInlineCaptions` / template `inline` caption style — white sentence text with the active word boxed in neon green, future words dimmed, auto-wrap inside 960px.
- **Timeline:** deterministic `DirectorTimeline.setTime(t)` synced to `timings.json`, each widget keyed to a spoken word; verify forward/reverse seek.
- Default brand kit `dark-tech` (`--brand=<slug>`), CTA keyword from `defaults.cta_keyword`.

### 🟣 Stage 4 — Visual, Technical & Sync QA *(self-check and fix)*
- Run `vite build`, serve `dist/`, capture exact-resolution screenshots of **every scene** at multiple animation stages (plus a contact sheet) and check forward/reverse seeking.
- **Automated bounds gate (required):** instrument text/box drawing (`pushBox` / `auditText` / `boxText`) and fail on text overflowing chips/cards/buttons, text beyond the canvas, overlapping text, or labels under ~18px inside artifacts (≥8.5px hard floor). Verify the stepper chips never overlap the headline chip, the headline chip never overlaps the window, captions stay inside 960px and above the footer, and the end-card tickets fit inside the green card. **0 console errors.**
- **Content fidelity:** the stepper shows exactly N chips and advances per step (all green on finish); each step window shows its named artifact with at least one metric/flag/score tied to the narration; the hook shows the stamp word + promise + stack preview; CTA keyword matches the script. Inspect stills with your image tool; fix and re-verify before render.

### 🟣 Stage 5 — Interactive Browser Preview, Theme & Approval Gate *(user gate #2)*
1. **Build & serve preview** (`npm run dev` / `npm run preview -- --host`); share a clickable URL (bind `0.0.0.0` on remote machines).
2. **Controls:** ▶/❚❚, restart, loop, scrubber + active scene, **step jump buttons**, **brand kit picker + theme editor** (backdrop, neon accent, alert red, card colours, inline caption text/highlight), **💾 Save as brand kit**, **✓ Approve this cut** (records approval, prints render command with `--brand=<slug>`).
3. **Gate:** wait for explicit **"Approved"**; any theme/script/timing change → re-run QA + preview. Render only with the approved kit/provider.

### 🔴 Stage 6 — Final Render, Verification & Handoff
- Render at **30 fps**, mux MP4 (`libx264`, `-crf 18`, `-pix_fmt yuv420p`, `aac 192k`, `-movflags +faststart`) with the **`-14 LUFS`** mix.
- Verify streams/codec/resolution/loudness + encoded-frame spot-check strip.
- Auto-open/reveal the MP4, hand over the clickable path + short summary (and the social pack if requested).

---

## 🚫 Do-Not List

- Do **not** copy footage, UI screenshots, logos, scripts or handles from reference reels; rebuild every window/card/chart in code with original copy.
- Do **not** paste real screenshots of third-party SaaS dashboards, pricing pages or client sites; mock them with neutral labels and the user's approved numbers.
- Do **not** show more than one artifact family per step or clutter the screen: each window gets one clear headline widget plus at most 2 supporting cards.
- Do **not** use red for positive outcomes or green for problems — red = risk/flag/cost, neon green = done/positive/CTA.
- Do **not** switch captions to plain unboxed text: this style uses `inline` captions with the active/key word in a solid neon-green box.
- Do **not** present illustrative prices, payback weeks, scores or audit findings as guaranteed real results; label them as examples and use the user's approved figures.
- Do **not** force the optional text treatment (default No); if opted in, never start graphics/voiceover before approval. Never auto-post social copy.

## 🧹 Delivery Rule — Auto-Clean Temp Files (mandatory, all skills)
- After final verification passes, delete every temporary build artifact: `frames/`, `dist/`, `scripts/__pycache__/`, `audio/.tts_cache/`, scratch files/logs in `/tmp`, and intermediate renders/caches not listed as deliverables.
- Kept: final media in `out/` (MP4, `.verify.json`, contact sheet), `qa/` (report + stills), `audio/mix.wav`, `audio/timings_raw.json`, scene VO WAVs, project sources, `README.md`, `approval.json`.
- Vite `skill-project`: deliver with `npm run deliver` (`render.mjs` → `encode.mjs --clean`); `encode.mjs --clean` deletes temp folders only when `verify.ok === true`. Batch jobs run the same auto-clean after each video and purge shared temp folders at the end.
- Never leave `frames/`, `dist/`, `.tts_cache/` or scratch temp files behind after delivery; re-running delivery rebuilds and purges them again.

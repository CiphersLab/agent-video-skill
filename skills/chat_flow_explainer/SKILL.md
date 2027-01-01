---
name: chat_flow_explainer
description: "💬 Generic chat-UI case-study & AI-agent explainer production kit: floating phone mockups with crisp code-built chat flows (any channel — WhatsApp, Instagram DM, Messenger, website chat, SMS, generic), karaoke captions with active-word highlight, real-photo support (user photos or AI-generated: die-cut photo stickers, chat image messages, photo carousels, AI-image callouts, photo problem cards), sticky-note callouts, torn-receipt price cards, dark ops/admin dashboards, how-to / A-B case-study / listicle variants, brand-kit theming (backdrop gradient + caption colours + voice), ElevenLabs default with voice id + edge-tts fallback, browser preview approval gate, and -14 LUFS FFmpeg MP4 muxing. Use for chat-agent promo reels, 'how [business] does X on chat' explainers, DM automation case studies or any brand-kit-driven social ad."
---

# 💬 Chat Flow — Chat-UI Case-Study & AI-Agent Explainer

A self-contained, end-to-end production kit for the **lime-studio / brand-kit chat-UI reel** format: floating phone mockups with animated chat flows, karaoke captions, sticker props, sticky-note callouts, dark ops dashboards and a comment-keyword CTA. It is **channel-agnostic and self-molding**: every visual layer is driven by a saved **brand kit** and a user-defined flow, so the same skill works for any business, channel and palette.

Built on **Vite + HTML5 / CSS / SVG / Canvas (optional Three.js/lite-3D phone tilt)**, **neural TTS** (ElevenLabs `with-timestamps` default, `edge-tts` fallback), **browser preview + approval**, **headless Chrome capture**, and **FFmpeg MP4 muxing** (`-14 LUFS`).

🧭 **How to operate:** run the 4 steps below in sequence — `Step 0: Environment Check` ➜ `Step 1: Style Bible Lock` ➜ `Step 2: Idea Intake (Duration, Ratio, Brand Kit, Title & Script)` ➜ `Step 3: 6-Stage Production (Build → QA → Browser Preview & Approval → Render)`. The QA gate and the browser-preview approval gate are mandatory; never skip either. Before any render begins, stop for **user gate #1** (idea/story or script, duration, aspect ratio, channel, brand kit, title, voice/voice-id) and **user gate #2** (browser preview + brand-kit/caption/colour approval). At intake, also ask the optional **text scene-visual preview** question (default **No**); if the user opts in, get sign-off on the written treatment before building any graphics (see `VISUAL_TREATMENT.md`). Also ask which **social posting pack** items they need (post caption / description / hashtags — optional, see `SOCIAL_POSTING.md`).

---

## 🛠️ Step 0 — Environment & Companion Skills Audit *(auto-run first)*

### 🔍 0.1 Identify the Platform
Detect **macOS / Windows / Linux**, then check the toolchain and companion skills below.

### 📦 0.2 Core Runtime Tools

| 🧰 Tool | 🎯 What It's For |
| :--- | :--- |
| **Node.js (v18+) & npm** | Vite project, chat-UI/animation engine, preview server, Playwright/Puppeteer capture scripts |
| **Python 3 & pip** | Voiceover generation, word-timestamp extraction, brand-kit CLI, DSP SFX / audio mixing |
| **`ElevenLabs` TTS (default)** | `ELEVENLABS_API_KEY` + voice id (`--voice-id <id>` or per-project `ELEVENLABS_VOICE_ID`). Use the shared `tools/tts/vo.py` helper — `with-timestamps` returns audio + alignment → word-level `timings.json`; `--list-voices` lists account voices |
| **`edge-tts`** (Python package) | Verify with `python3 -c "import edge_tts"` — free fallback narration (use only when the user approves fallback); supplies `WordBoundary` timestamps |
| **FFmpeg** | System `ffmpeg` on PATH, or `ffmpeg-static` via npm fallback — `-14 LUFS` mastering and H.264/AAC MP4 muxing |
| **Google Chrome / Chromium** | System browser binary, or Playwright/Puppeteer Chromium — headless 1080p / vertical capture |
| **`yt-dlp`** | Pulling reference reel keyframes and metadata for Step 1 |

> 🎙️ **TTS provider policy:** ElevenLabs is the default — see `TTS_PROVIDERS.md` and `tools/tts/vo.py`. Voice id comes from `--voice-id` or per-project `ELEVENLABS_VOICE_ID` (if unset, run `--list-voices` and ask the user; never hard-code keys). If `ELEVENLABS_API_KEY` is missing, ask the user to export it or approve the `edge-tts` fallback (`--fallback` / `--provider edge-tts`); never silently switch. For `edge-tts`, pick a voice from the offline gallery (`python3 tools/tts/voices.py build` → `voice-gallery/index.html`) or catalog (`voices.py list/resolve`); a gallery/`voices.py select` choice is explicit approval — see `VOICES.md`.
>
> 🎵 **Music & mix engine:** use the shared `tools/audio/mix.py` for a scene-aware procedural bed or a licensed music file, VO ducking, stems and the audio QA report — see `AUDIO.md`.
>
> 🎨 **Brand kits:** every colour, caption style, chat skin and default lives in a reusable kit — see `BRAND_KITS.md` and `tools/brand/brand_kit.py` (saved in `brand-kits/<slug>/brand-kit.json`, presets in `brand-kits/_presets/`).

### 🧩 0.3 Companion Video Production Skills (5)

| 🧩 Skill | 🔗 Source | 🎯 Role |
| :--- | :--- | :--- |
| **`rea-video`** | `https://github.com/JuneYaooo/rea-video` | Shot-by-shot reference reverse-engineering |
| **`claude-video`** (`skills/watch`) | `https://github.com/bradautomates/claude-video` | Keyframe + transcript extraction, final MP4 spot-check |
| **`threejs-skills`** | `https://github.com/CloudAI-X/threejs-skills` | Optional subtle 3D phone tilt / lighting / depth if used |
| **`cinematic-skills`** | `https://github.com/AustinZ21/cinematic-skills` | `shot-director` & `still-to-film` transition/camera timing |
| **`webapp-testing`** | `https://github.com/anthropics/skills/tree/main/skills/webapp-testing` | Headless browser console-error checks, multi-beat screenshot QA |

### ✅ 0.4 Install & Readiness Report
- Quietly check what's already there; install **only what's missing**, cleanly for the detected OS (if admin rights are needed, print the single exact command instead).
- Output a short **Environment Readiness Summary** tagged `✅ Ready` / `⚠️ Fallback` / `❌ Needs Action`. Report the active TTS provider explicitly: `TTS: ✅ ElevenLabs (voice <id>)` when `ELEVENLABS_API_KEY` + a voice id are present, `⚠️ Fallback: edge-tts` when the key is missing (only with user approval), or `❌ Needs Action`. Also report `Brand kits: ✅ <n> saved / <m> presets` from `tools/brand/brand_kit.py list`.
- Then roll straight into Step 1 — or jump directly to Step 3 → Stage 1 if the Style Bible below already covers things and the user wants to start producing right away.

---

## 🎨 Step 1 — Reference Inspection & Style Bible Lock

Every design call must rest on real visual evidence. Use **`rea-video`** and **`claude-video` (`/watch`)** — or `yt-dlp` + `ffmpeg` keyframe contact sheets (1 fps grid + exact-cut spot frames) — to study keyframes, caption pacing and phone transitions from these reference reels:

**🎞️ Reference Videos:**
- https://www.facebook.com/reel/1849138009684264 — “She texted two salons. Only one got her $180” (A/B case study)
- https://www.facebook.com/reel/1845639283410532 — “How coffee shops take orders on WhatsApp with an AI agent ☕🤖”
- https://www.facebook.com/reel/3790894544399288 — “How clinics book patients on WhatsApp with an AI agent 🦷🤖”
- https://www.facebook.com/reel/1705476871177711 — “10 AI agents every business should build before 2027 🤖”
- https://www.facebook.com/reel/28198483969851725 — “How to make motion graphics with Claude (no editing app)” (same visual system)
- https://www.facebook.com/reel/1528136895874552 — “This is how small brands take online orders without building an app”

**🔒 Locked Style Bible Pillars** *(validate and tighten against the inspected frames; all colours below come from the active **brand kit**, default preset `lime-studio`)*:

| 🏛️ Pillar | 📌 What to Lock |
| :--- | :--- |
| **1 · Format, Backdrop, Typography & Karaoke Captions** | **Canvas** `9:16` `1080×1920` default (alt `16:9` `1920×1080`, `1:1` `1080×1080`), **30 fps**, **40–80 s** (default **60 s**; 45–70 s sweet spot). **Backdrop:** soft radial brand gradient from `palette.backdrop.stops` (default lime studio: warm white/lime center → pale mint-lime edges) with optional per-scene overrides; never flat single-colour; subtle grain/vignette ≤5%. **Top persistent section headline** (center, y≈120–190, display weight 800/900, 48–62 px, color `palette.ink` or white w/ contrast, 1–4 words per beat like “Welcome + 3 buttons”, “Pick a pickup time”); it swaps each beat and stays readable in Shorts safe zone. **Bottom karaoke caption**: per kit `palette.caption` — default `style:"pill"`: white rounded capsule (`bg`, radius ~22–30 px, shadow 0 8 20 rgba(0,0,0,.18), 12–20 px side padding, max 2 lines, lower-center safe y≈1560–1640), bold 44–62 px (`caption.text`), **only the currently spoken word sits inside a `caption.highlight_bg` pill (lime-yellow `#d9ff53`) with `caption.highlight_text`**, changed on the exact word timing from `timings.json`; alternative kit styles `outline` / `highlight` allowed. **Fonts** from kit (default Inter/clean geometric sans). Text budget: headline + caption + short labels only; no watermarks, UI chrome, or dense paragraphs. |
| **2 · Phone Hero & Chat-UI Language (channel-agnostic)** | One **floating phone mockup** at a time is the hero (unless the A/B variant explicitly shows two side-by-side). Size ≈ **54–64 % of frame width**, slightly 3D-tilted (±6–12° y-rotation / ±3–8° z-tilt) with soft ground/ambient shadow; clean rounded bezel (dark or light per kit), subtle screen glass highlight. **Build the UI in HTML/CSS/SVG/Canvas — never paste flat screenshots.** Channel skin from the brand kit / brief (`defaults.channel_skin`): `whatsapp` (teal header `chat.header_from→header_to`, cream wallpaper `chat.chat_bg`, white incoming bubbles, pale-green outgoing bubbles, timestamp ticks), `instagram` (gradient DM header, rounded bubbles), `messenger` (blue gradient), `web` (branded website chat widget with launcher bubble), `sms` (minimal bubbles + carrier bar), `generic` (neutral AI-assistant card with assistant avatar + channel-neutral header). Required chat primitives: typing indicator (3 animated dots), incoming/outgoing bubbles, **image-message bubble (real photo with rounded corners + caption, sent/received like a bubble, optional timestamp)**, quick-reply button rows (2–4 pill buttons), list/carousel rows with icon + title + subtitle + chevron, **photo carousel cards (real photos as swipeable listing/product cards in the chat)**, option/quantity stepper, date/time slot chips (one highlighted selected), calendar grid, item cards with thumbnail, order summary + price lines, payment card / “Pay now” button / paid tick, receipt/confirmation card, **AI-image callout (generated room/product photo with an “AI image” tag chip and a short disclaimer line, e.g. “made to give you an idea”)**, listing/draft card with a photo, reminder card, review card. **Dark ops dashboards:** for owner/staff outcomes show a dark slate card (`#0d1117`-ish, radius 22–28, lime/green accent pills, monospace-ish time) — new-order ticket, barista/booking alert, calendar slot grid, customer record (“It's all there”: name, service, staff, time, deposit status), with a soft slide/flip from the phone. Chat flow state changes are driven by exact VO word timings, one action per beat. |
| **3 · Sticker Props, Sticky Notes & Proof Cards** | Die-cut **photo/icon stickers** float around the phone (left/right margins, safe from captions): real-photo cutouts (house/product/service/interior photos, coffee cup/latte art, pastry, hair/teeth/service photos) get a **10–16 px white border** (single silhouette pass), soft drop shadow (8–14 px down, 18–30 % opacity, 14–22 px blur), slight rotation (‑12°…+12°) and gentle bob/idle (3–8 px, 0.6–1.4 Hz). **Photo hero cluster:** 3–4 real photos fanned/floating around the phone header plus a channel-logo sticker; the same photos can echo inside the chat (image message, carousel, listing card) and on the end card. **Photo problem card:** dark rounded card backed by a real photo + colour scrim (≤60 % darken) with a red stamp label (“11 PM · CLOSED”, “NO REPLY”). **AI-image callout:** generated photo in a rounded card with an “AI image” pill chip (never presented as a real customer photo). Flat icons (channel glyph, card, QR, calendar, bell, clock, star, check) in sticker chips. **Lime sticky notes** (square, small tape/pin, handwritten-style 24–30 px, slight rotation) for short callouts: “AI replies in 5s”, “Takes order”, “Sends alert”, “Booked ✓”, “No app needed”. **Torn receipt / comparison cards** (white paper, zig-zag bottom/top, serrated edge, soft shadow) for prices, costs, $0/month vs crossed-out tools. **Comparison badges**: red cross / green tick pills, price tags (“$0” vs “$180”), countdown/response-time chips (“in 5s”, “3h later”). Every prop must be niche-relevant and spawned from the user's brief, not decoration clutter. |
| **4 · Beat Grammar, Variants & Motion** | **Three format variants** (pick during intake): **`howto`** (default) — title “How [business type] [achieves outcome] on [channel] with an AI agent [emoji]”, step-by-step customer journey; **`ab_case_study`** — “She texted two salons…” split-screen comparison with $0/$180, response-time race, before/after outcome, then “Which one are you?”; **`listicle`** — “10 AI agents every business should build…” numbered phone flows with big numerals. **Flow spine for `howto` (10–14 beats):** hook/title → customer says “Hi” (keyboard pop or typed text) → welcome + 3 buttons → catalogue/menu/service list → selection/options/customization → AI answers a question or upsells → date/time/pickup slot picker → cart/order summary → payment link/deposit paid → owner/staff alert dashboard (dark card) → confirmation + reminder → optional follow-up/review/reorder (“AI brings her back”) → recap + CTA end card. **Pacing:** average beat **1.5–4 s** (60 s = ~12–14 beats, 45–70 spoken words per 30 s ≈ 150–175 wpm); micro-action every 0.8–1.5 s (bubble pops, typing dots, chip highlight, cursor tap); no static frame > 2.5 s. **Motion:** spring pop-in (scale 0.7→1.06→1 over 8–12 frames, ease-out), bubble slide-in 24–48 px from bottom, button press squash, tap target cursor/ripple, slot highlight, phone 3D tilt/zoom towards hero card, quick push-in on chat (1.04–1.12×), section-title swap (slide 16 px + fade 0.25 s), wipe/whip between variants, card-to-dashboard flip, sticker parallax. **End card (2.5–4 s):** product/logo chip + ownable line + dark rounded CTA pill **“Comment [KEYWORD]”** (keyword from brand kit `defaults.cta_keyword` or user brief), line “and I'll set it up for your [business]”, optional mini phone/chat bubble looping, hold readable ≥2 s; `ab_case_study` ends with options A/B and “Comment [KEYWORD]” on a confirmation/chat card. |
| **5 · Audio, Voice & Pacing** | Fast conversational voiceover (daily‑explainer energy, friendly/confident, short sentences, 150–175 wpm); **ElevenLabs default** with user-configured voice id, `edge-tts` only on approval. Narration names the action exactly when the UI performs it (“She taps coffee…”, “The AI shows her the time…”); no filler. Crisp tactile foley synced to UI: message pops/sends, keyboard clicks, tap/click, chip select, card slide, cash/payment chime, alert ding, whoosh on big transitions, sticker pop, stamp/confirm. Light upbeat modern bed at low level (duck ≈6 dB under VO) with energy lift at hero/CTA. Master to **−14 LUFS integrated, true peak ≤ −1 dBTP**, AAC 192k stereo 48 kHz; no dead air > 0.5 s; word timing from `timings.json` drives both karaoke captions and beat actions. |

**🎛️ Adaptation Matrix — the skill molds to the user's brief (decide in Step 2):**

| Dimension | Options to resolve with the user |
| :--- | :--- |
| **Channel skin** | `whatsapp` · `instagram` · `messenger` · `web` · `sms` · `generic` — only changes the phone chrome/header/bubble styling; flow primitives stay identical |
| **Business / niche** | dental, clinic, salon, café/coffee shop, restaurant, retail/e-commerce, real estate, garage, spa, fitness, education, B2B services, SaaS… → selects flow template, props/stickers, sample items, prices, vocabulary, dark-dashboard fields |
| **Flow template** | `booking` (appointment + slot picker + deposit + reminder), `ordering` (menu/catalogue + options + pickup/delivery + ticket), `lead_capture` (qualify + quote + handoff), `support_faq` (Q&A + ticket + follow-up), `followup_review` (reminder/reorder/review), or a custom user flow |
| **Variant** | `howto` · `ab_case_study` · `listicle` |
| **Brand kit / theme** | saved kit in `brand-kits/` or starter preset (`lime-studio` default, `emerald-navy`, `midnight-amber`, `warm-sand`, `berry-rose`) or custom product colours + logo; kit controls **backdrop gradient, caption pill/text/highlight colours, chat colours, fonts, logo, voice id, CTA keyword** |
| **Format** | `9:16` (default) / `16:9` / `1:1`; runtime default 60 s (range 40–80 s) |
| **Voice / language** | language & accent + ElevenLabs voice id (`ELEVENLABS_VOICE_ID` / `--voice-id`) |
| **CTA** | comment keyword (e.g. `GLOW`, `COFFEE`, `BOOK`, `ORDER`, `AGENTS`, `DEMO`) + destination/brand name |
| **Real images** | `none` (default: procedural/vector stickers) · `user` (photos supplied by the user) · `generate` (AI images via OpenRouter, dry-run approved) · `both` — where they appear (photo stickers, chat image messages, photo carousel, AI-image callout, photo problem card, end-card photo cluster). See Stage 3 "Real images" below. |
| **Caption style** | kit `caption.style`: `pill` (default), `outline`, `highlight`, `chip` (per-word boxes), `inline` (plain line, key word boxed) |

---

## 💡 Step 2 — Idea Intake: Story → Duration, Ratio, Brand Kit, Title & Script *(user gate #1 — wait for approval)*

The user can **describe their idea or story in their own words** (business, channel, what the agent should do, CTA), paste an existing script, or ask for pitched topics. Never jump straight into building.

### 2.1 Ask first (unless the user already provided it)
1. **Idea / story:** “Which business/brand is this for, which channel (WhatsApp / Instagram DM / Messenger / website chat / SMS / generic), what should the AI agent do for the customer, and what should viewers comment at the end?”
2. **Video duration:** 40–80 s range, default **60 s** (45–70 s recommended) as a planning target; when the user supplies a verbatim script, let the runtime follow the measured TTS speech (dynamic) unless they explicitly lock a fixed duration.
3. **Aspect ratio & resolution:** `9:16` (`1080×1920`) default; also `16:9` (`1920×1080`), `1:1` (`1080×1080`).
4. **Voice, language & voice id:** confirm language/accent; **ElevenLabs is default** — ask for the ElevenLabs voice id (or per-project `ELEVENLABS_VOICE_ID`; `python3 tools/tts/vo.py --list-voices`). Use `edge-tts` only if the user approves fallback. Also confirm variant (`howto` / `ab_case_study` / `listicle`) and flow template if not obvious. For edge-tts, listen in the offline gallery (`voice-gallery/index.html`, built by `python3 tools/tts/voices.py build`) or resolve/list voices with `voices.py`, then save with `voices.py select <voice> --project .` (`--brand <slug>` / `--default` also supported); see `VOICES.md`.
5. **Brand kit (theme, captions, voice):** offer existing kits (`brand-kit.py list`) + starter presets (`lime-studio`, `emerald-navy`, `midnight-amber`, `warm-sand`, `berry-rose`) or build a custom kit from the user's product logo/colours. A kit defines **backdrop gradient stops, primary/accent, caption style + bg/text/highlight colours, chat colours, fonts, voice id, CTA keyword, default duration/ratio/channel** — saved once for reuse on all the user's future videos (`BRAND_KITS.md`).
6. **Text scene-visual preview (optional — default No):** ask “Do you want to review the planned scene visuals as written text (a scene-by-scene storyboard/treatment) before I build any graphics? **No (default) / Yes**.” If **No** or unanswered, continue with 2.3/2.4 as usual. If **Yes**, produce the Text Scene-Visual Treatment (2.5 and `VISUAL_TREATMENT.md`) after the title/script and wait for the user's edits/approval before any graphics work.
7. **Social posting pack (optional — ask):** ask whether they want post-publishing copy supplied with the final video — **post caption**, **longer description**, and/or **hashtags** (or none). (On-screen captions/subtitles are always produced as part of this style; this is separate social copy.) If requested, prepare and save it as described in 2.6 and `SOCIAL_POSTING.md` — never invent stats, use banned/misleading tags, or auto-post.
8. **Real images (ask):** “Do you want real photos in this video? **No (vector/icon stickers only, default) / Yes — I'll supply photos / Yes — generate them (OpenRouter, dry-run first) / Both.**” If yes, list per beat what each photo is for: floating photo sticker(s), chat image message, photo carousel card, AI-image callout, photo problem card, listing card photo, end-card photo cluster. User-supplied photos always win; ask for them (or their folder) and confirm they have permission to use them. AI images cost OpenRouter credits — plan them with `--dry-run` and get approval before generating (see `IMAGE_GENERATION.md`). Record `"image_mode": "none | user | generate | both"` and `"images"` in `project.json` / `scenes.json` beat notes.

### 2.2 Brand kit — choose, create & save *(reusable pack for all future videos)*
- Check saved kits first: `python3 tools/brand/brand_kit.py list` (`brand-kits/<slug>/brand-kit.json`). If a saved kit matches the brand, select it (`brand_kit.py apply --project <dir> --brand <slug>`) and skip re-asking colours/voice.
- Otherwise create: `python3 tools/brand/brand_kit.py new <slug> --from <preset> --name "<Brand>"`, tweak via `set <slug> <key> <value>` or in the Stage 5 preview (colour pickers + **💾 Save as brand kit**). Validate with `brand_kit.py validate <slug>`. Any brand-specific changes are saved back to the kit so the next video inherits them.
- Record `"brand_kit": "<slug>"` in `project.json` and copy the kit tokens into the project's theme module (backdrop stops, caption colours, chat palette, voice, logo, CTA keyword).

### 2.3 Then produce
1. **Title options:** 3–5 platform-ready title options + 1 recommended title in the reel's formula, e.g. `How [business type] [does X] on [channel] with an AI agent [emoji]`, `She texted two [shops]. Only one got her $[amount]`, `10 AI agents every [business] should build before 2027`. Hook-driven, honest to the content, no misleading claims.
2. **Script & flow:** if the user supplies a script or master prompt, lock it **verbatim** — never rewrite, trim, reorder or expand its wording; save the canonical copy to `script-source.md`, let the runtime follow the measured TTS speech (dynamic), and split its text into beats and flow states as written. Otherwise write a complete script hitting the chosen target duration (~2.4–2.6 spoken words/sec at 150–175 wpm pacing). For each beat list: time, section headline, screen/phone state (messages, buttons, cards, dashboards), props/stickers, caption text, and CTA. Follow the chosen variant + flow template from the Adaptation Matrix. If a verbatim script conflicts with a requested fixed duration, report the measured length and ask whether to change the duration or edit the script — never edit silently.
3. **Outline summary:** present title + script + beat/flow outline + variant + channel + brand-kit slug + canvas/duration + word count; flag any invented facts, prices or claims for the user to correct (numbers must stay hypothetical/representative unless the user supplies real data).
4. **Iterate** on feedback until the user explicitly says **Approve** / “go”.

### 2.4 Lock
- Save the approved contract to `project.json` (`title`, `variant`, `channel_skin`, `business_type`, `flow_template`, `cta_keyword`, `aspect_ratio`, `resolution`, `duration`, `fps`, `language`, `tts_provider`, `elevenlabs_voice_id`, `brand_kit`, `visual_text_preview`, `social_pack`) and the approved narration to `scenes.json` (one object per beat/scene: `{id, text, headline?, screen?}`). When the script is user-supplied and locked verbatim, save the canonical text to `script-source.md` too — `scenes.json` texts must match it word-for-word.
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

---

## 🚀 Step 3 — 6-Stage Video Production Pipeline

### 🟡 Stage 1 — Format, Variant, Title/Script Lock & Optional Topic Pitches *(user gate #1 — wait for approval)*
> ℹ️ **Step 2 already covers idea/story intake, duration, ratio, brand kit, title and script.** Use this stage to lock that approved contract — or, when the user asks for pitches, present 5 topic ideas first.

**Default format:** Vertical `9:16` (`1080×1920`), **30 fps**, default runtime **60 s** (range 40–80 s). Alternatives: `16:9` (`1920×1080`), `1:1` (`1080×1080`).

**Optional pitch menu (only if the user wants ideas):** pitch 5 viral chat-flow topics built for the 3 variants — e.g.:
- `howto`: *“How dental clinics book patients on WhatsApp with an AI agent 🦷🤖”* · *“How coffee shops take orders on WhatsApp with an AI agent ☕🤖”* · *“How salons fill cancellations with an AI receptionist 💇‍♀️🤖”* · *“How small brands take online orders without building an app 🛍️”*
- `ab_case_study`: *“She texted two salons. Only one got her $180 💇‍♀️🤖”* (swap the niche/amount: clinics, garages, spas, real estate)
- `listicle`: *“10 AI agents every business should build before 2027 🤖”*
Each idea needs: **Title**, **1-line Hook**, **Variant & Flow steps (6–12)**, **Hero UI/Dashboard + props**, **CTA keyword**.
> 🛑 **STOP here and wait for the user's selections / approval before entering Stage 2.**

### 🟢 Stage 2 — Beat Sheet, Flow States, Voiceover / Audio & Word-Level Timing
Once approved:
1. **Beat Sheet + Flow JSON:** expand the script into **10–14 beats** (each 1.5–4 s) for 60 s; each beat = `{id, t, headline, screen, action, props:[...], captionWords, sfx}`. Define the screen-state machine (messages, buttons, list rows, selection, slots, order summary, payment, dashboard flip, confirmation, reminder, CTA) and which exact spoken word triggers each UI action. Pre-decide which sticker/props appear per beat (from the brief's niche), the dashboard fields, and the variant-specific layout (`howto` single phone / `ab_case_study` split compare / `listicle` numeral + phone). Keep every number consistent with the script and mark hypothetical figures as illustrative.
2. **Voiceover & Word-Level Timing — ElevenLabs (default) / edge-tts fallback:** write `scenes.json` and synthesize via `python3 tools/tts/vo.py --input scenes.json --out-dir audio --rate +15% --voice-id <id>` (ElevenLabs `with-timestamps` → word-level `timings_raw.json`), or with user-approved fallback `--fallback` / `--provider edge-tts`. Adjust beat boundaries to the measured word timings; for a verbatim user script the runtime follows the measured speech (dynamic; update `project.json` duration and scene cues), otherwise land 40–80 s (default 60 ± 2 s) by editing the script. Do not trim or rewrite a verbatim script to fit.
3. **Foley & Underscore:** build crisp UI foley (message pop/send, key clicks, tap, chip select, card slide, payment chime, alert ding, sticker pop, whoosh, confirm stamp) and a light upbeat brand-appropriate bed ducked under VO; sync to word timings; master to **−14 LUFS, LRA ≤ 6 LU, true peak ≤ −1 dBTP**.

### 🔵 Stage 3 — Modular Visual Engine Build (brand-kit driven)
Assemble a self-contained **Vite** project sized for the chosen canvas (`1080×1920` / `1920×1080` / `1080×1080`):
- **Brand kit → theme config:** load the selected kit (`brand-kits/<slug>/brand-kit.json`) into `src/themes.js` / `src/brand.js`; expose tokens for `backdrop.stops` (+ `scene_overrides`), `primary`, `accent`, `highlight`, `caption` (style, bg, text, highlight_bg, highlight_text, outline), `chat` colours, `surface`, `ink`, `typography`, `voice`, `logo`. Every visual element reads these tokens — **no hard-coded palette**. Default kit: `lime-studio`.
- **Backdrop & layout layer:** radial gradient backdrop from kit stops (switchable per scene/override), soft vignette, optional subtle grain; top section-headline chip (swaps per beat) + bottom karaoke caption engine (word-level reveal from timings; active word in `highlight_bg` pill with `highlight_text`, rest in `text` on `bg` capsule; `outline`/`highlight` styles per kit).
- **Phone + chat-UI component kit:** floating phone shell (CSS/SVG or light Three.js tilt with CSS 2D fallback), **channel skins** (whatsapp/instagram/messenger/web/sms/generic) implemented as token → CSS class maps, and reusable chat primitives: bubble (in/out/time ticks/status), typing indicator, quick-reply row, list card/carousel, quantity stepper, slot chips/calendar grid, product card, order summary, payment/paid card, receipt/confirmation, image message, reminder, review card, input bar/keyboard pop. State is a pure function of time `stateAt(t)` (deterministic; forward + reverse seeking).
- **Sticker/prop & proof-card kit:** die-cut photo/icon stickers with white border + shadow (use user photos if supplied; otherwise tasteful vector/icon stickers relevant to the niche), lime sticky-note callouts, torn receipt/price-comparison cards (SVG path serration), A/B price badges ($0 vs $180 etc.), dark ops dashboard cards (order ticket, booking calendar, alert, customer record) with accent chips.
- **Dark ops dashboards:** reusable dark card components with fields from the brief (barista/booking alert, new order ticket, calendar slot, customer record with name/service/staff/time/deposit), animated in from the phone with a flip/slide.
- **Timeline engine:** deterministic `DirectorTimeline.setTime(t)` (seeded RNG, no wall-clock, preloaded assets/fonts) synced to `timings_raw.json`; render route `?render=1` (no UI/loop) for capture; compositor `window.captureFrame(q)` at exact target resolution. Cache static bitmap layers for fast capture (but rebuild caches when the brand kit/theme or caption colours change).
- **Interactive preview (Stage 5):** control panel with play/pause, scrubber, scene/beat jump, **brand-kit dropdown + live colour pickers (backdrop, primary/accent, caption bg/text/highlight, chat)**, **💾 Save as brand kit** (persist to `brand-kits/<slug>/brand-kit.json`), live **karaoke caption preview**, and **✓ Approve this cut** printing `node scripts/render.mjs --brand=<slug> && npm run encode`.
- **Assets policy:** real product/niche photos from the user when available (sticker treatment on top); never scrape copyrighted brand assets without permission; keep invented metrics clearly illustrative; use the kit's logo only if supplied; fonts from the kit or open fonts (Inter, etc.).
- **Real images in the stage (optional — when image_mode is not `none`):**
  1. **Collect / generate sources:** put user photos in `assets/images/raw/` (or generate with `python3 tools/imagegen/openrouter.py batch --plan assets-plan.json --out-dir assets/generated --dry-run`, approve, then generate). Never copy photos from the reference reels or unlicensed sources; note the licence/source of every user or stock photo in `assets/images/LICENSES.md`.
  2. **Prepare every image with the prep tool** (`tools/imagegen/prep.py`, offline Pillow — see `IMAGE_GENERATION.md` §7):
     - chat image message / photo card / background: `prep.py cover --in raw/x.jpg --out assets/images/x.jpg --w 1000 --h 750 [--focus 0.5,0.4]` (crop-to-fill, never stretch).
     - floating photo sticker: `prep.py sticker --in raw/x.jpg --out assets/images/x_sticker.png --w 720 --h 560 --border 18 --radius 36` (or `--cutout` on a plain-background product/object photo to get a white silhouette die-cut).
     - dark "problem" card: `prep.py scrim --in raw/x.jpg --out assets/images/x_dark.jpg --darken 0.55 --color "#0a1424"`.
     - transparent cutouts for character/product stickers: `tools/imagegen/cutout.py`.
  3. **Register assets:** write `assets/images/images.json` — `{ "images": [ { "id": "house_ext", "file": "house_ext.jpg", "role": "photo-message", "focus": { "x": 0.5, "y": 0.4 }, "beat": "question1" } ] }` (roles: `photo-sticker`, `photo-message`, `carousel`, `ai-image`, `problem-card`, `listing`, `background`, `avatar`, `end-card`). The starter preloads and decodes every file before the first frame (`src/images.js`) and exposes them as `state.images[id]` (also by basename) — deterministic, offline capture.
  4. **Draw with the shared helpers** (`src/draw.js`): `drawImageCover(ctx, img, x, y, w, h, { radius, focusX, focusY })` (crop-to-fill photo cards/messages), `drawImageContain`, `drawPhotoSticker(ctx, img, cx, cy, w, h, { rot, border, radius, shadow, dieCut })` (white die-cut border, shadow, rotation; `dieCut: true` for pre-cut transparent PNGs), `drawScrim(...)`. Compose chat primitives in `src/ui.js` / `flow.js`: image-message bubble (photo + caption + timestamp), photo carousel, AI-image callout with tag chip, photo listing card, dark photo problem card, end-card fanned photo cluster. Every image has a labelled placeholder fallback (`imageReady(img)`), so a missing file never breaks a render.
  5. **Editorial rules:** photos must be niche-relevant and tied to the narration beat; never stretch or squash (always `cover`/`contain`); keep faces/products unobstructed by stickers/captions; text over photos sits on a scrim or solid chip with contrast ≥ AA-ish; an AI-generated image is always tagged "AI image" with a short disclaimer when used as a customer-facing photo; image messages live in the chat flow at the exact spoken word (e.g. "Photos from your database" → carousel pops; "Can I see the kitchen?" → kitchen image message slides in).

### 🟣 Stage 4 — Visual, Technical & Sync QA *(self-check and fix)*
- Using **`webapp-testing`** (or a dedicated headless Chrome / Puppeteer QA harness): run `vite build`, serve `dist/`, capture exact target-resolution PNG/JPEG screenshots of **every beat/shot** (+ contact sheet) and check forward/reverse seeking on `window.DirectorTimeline.setTime(t)`.
- Check **0 console / runtime errors**; verify:
  - brand kit tokens applied (backdrop gradient, caption pill bg/text/highlight, chat colours — no stray default palette; light backgrounds keep captions/headlines readable; dark text/dark pills keep contrast ≥ WCAG AA-ish for 44 px+ bold);
  - phone mockup readable (bubbles ≥ 26–30 px effective, no clipped text/overflow), sits inside safe zones, never collides with headline/captions;
  - karaoke highlight lands on the correct word at the correct word timestamp (spot-check 3 beats per scene), no caption flicker/overflow (>2 lines trim), top headline swaps cleanly per beat;
  - one clear UI action per beat, no dead frame >2.5 s, all 10–14 flow steps present in order, variant layout correct (split compare / listicle numeral), dashboard fields consistent with script, prices consistent across phone, stickers, receipts and captions;
  - stickers/cards don't cover the active chat area; CTA end card holds ≥2 s readable and includes the correct keyword; runtime 40–80 s.
- **Automated bounds + channel-skin gate (required):** instrument text/box drawing (e.g. `pushBox` / `auditText` + `ctx.measureText` ink bounds) and sample every scene at multiple animation stages in pre-render QA. Fail the build on any glyph ink outside its pill/bubble/card/CTA with padding, text touching/exceeding the canvas edge, sibling text overlap, or too-small labels. Resolve the active channel **per scene** (channel switches mid-script, e.g. Instagram → WhatsApp → Messenger → website; summary lines listing several channels must not switch; dialogue questions mentioning a channel must not switch) and assert the rendered header palette, badge, subtitle, chat wallpaper and bubble colours match the expected channel skin. When `assets/images/images.json` exists, the QA gate also checks every manifest file exists, is a supported image type, and decodes in the browser (`checks.images`); missing/undecoded images fail QA. Never render over a failing QA report.
- Inspect captured frames with your image-reading tool; fix every visual/layout/contrast/sync issue; rebuild and re-verify before preview approval.

### 🟣 Stage 5 — Interactive Browser Preview, Theme & Approval Gate *(user gate #2 — required before render)*
The user must see and approve the cut in a real browser **before** any final frames are rendered.
1. **Build & serve preview:** run the Vite build, serve the project (`npm run dev` or `npm run preview -- --host`), and give the user a clickable preview URL. On a remote machine bind `--host 0.0.0.0` and share the reachable address/port-forward.
2. **Preview controls (must exist):** external control panel beside/under the stage with:
   - ▶ Play / ❚❚ Pause, ⟲ Restart, Loop toggle, timeline scrubber with live time + active-beat highlight;
   - **scene/beat jump buttons**;
   - **brand kit picker + theme editor** — saved kits + presets, live overrides for backdrop gradient, primary/accent, **caption pill/text/highlight colours**, chat colours (and voice if applicable);
   - **💾 Save as brand kit** — persist the chosen palette/style as `brand-kits/<slug>/brand-kit.json` for reuse on the user's other videos;
   - **✓ Approve this cut** — records approval (localStorage/approval log) and prints the exact render command using the chosen kit (`node scripts/render.mjs --brand=<slug> && npm run encode`).
3. **Theme & colour management:** all palette values come from the brand-kit config (never scattered hard-coded colours); if palette values are baked into cached canvas artwork (captions, cards, stickers, overlays), rebuild those caches when the kit/theme changes.
4. **Gate:** wait for the user's explicit **“Approved”** (or requested tweaks). If they change brand kit/theme, caption colours, voice, script or timing, re-run QA + preview and get approval again. Only after approval run Stage 6 with the approved brand kit (`--brand=<slug>`) and provider.

### 🔴 Stage 6 — Final Render, Verification & Handoff
- Capture all frames at **30 fps** (or 60 fps if requested) at exact resolution and pipe to FFmpeg to mux the final **MP4** (`libx264`, `-crf 18`, `-pix_fmt yuv420p`, `-profile:v high`, AAC 192k 48 kHz stereo, `-movflags +faststart`) with the mastered **−14 LUFS** audio mix and the approved brand kit (`--brand=<slug>`).
- Run final verification: `ffprobe` stream/codec/resolution/fps/frame count/duration/bitrate, `moov` before `mdat`, loudness (`-14 LUFS`, TP ≤ −1 dBTP), runtime 40–80 s, plus encoded-MP4 spot-check frame strips (hook, 3 mid-flow beats, dashboard, CTA end card).
- **Deliver the result:** hand over the clickable MP4 path, the brand-kit slug saved for reuse, a short summary of title/variant/flow/channel/runtime, and the QA contact sheet. (Auto-open via `open`/`start`/`xdg-open` when appropriate.)
- **Social posting pack (if requested):** include the approved post caption, description and hashtags from `social-posting.md` in the handoff.

---

## 🚫 Do-Not List
- Do **not** paste flat screenshots of real WhatsApp/Instagram/Messenger UIs — build the chat mockups in HTML/CSS/SVG/Canvas (channel skin per kit/brief); only use real photos for image messages, photo cards and sticker cutouts.
- Do **not** stretch, squash or crop photos badly, use unlicensed/stock photos without a recorded licence, copy photos from the reference reels, or present an AI-generated image as a real customer photo (tag it “AI image”).
- Do **not** add more than a few photos per beat: every photo must serve the spoken line (floating photo sticker cluster, chat image message, carousel, AI-image callout, photo problem card or end-card cluster) — no decorative photo clutter.
- Do **not** hard-code colours, caption colours or voice in multiple files — a brand kit is the single source of truth; default is `lime-studio` (or the user's saved kit).
- Do **not** make the backdrop a flat single colour or replace the kit's caption highlight with an unrelated colour.
- Do **not** block the phone/chat with stickers or callouts; props live in the side margins and never cover active messages, headlines or captions.
- Do **not** show more than one major UI action per 1.5–4 s beat, nor leave a static frame >2.5 s, nor let captions exceed 2 lines or go off safe zones.
- Do **not** invent verifiable-sounding factual claims, fake testimonials, real brand names without permission, or real prices/figures as guaranteed outcomes — mark illustrative numbers clearly and use the user's real data when supplied.
- Do **not** switch to `edge-tts` silently or hard-code an ElevenLabs voice id — confirm with the user; voice id comes from `--voice-id` / `ELEVENLABS_VOICE_ID`.
- Do **not** skip user gate #1 (idea/duration/ratio/title/script/brand kit) or user gate #2 (browser preview + brand-kit approval); never start frame capture or the final render before the approved cut.
- Do **not** add watermarks, channel bugs, subscribe buttons, or UI chrome unrelated to the story; do **not** mix rules from other style folders into this skill.

- Do **not** force the optional text scene-visual treatment on users (default is **No**); if they opted in, do **not** start graphics or voiceover before they approve the written treatment.
- Do **not** invent fake stats, reviews or testimonials or use banned/misleading hashtags in social copy; do not auto-post without the user's approval.
---

## 📎 Shared Toolkit References
- **Brand kits:** `BRAND_KITS.md` · saved `brand-kits/<slug>/brand-kit.json` · presets `brand-kits/_presets/` · CLI `python3 tools/brand/brand_kit.py` (`list`, `show`, `validate`, `new`, `set`, `apply`, `export`, `import`). Saved kits live in `brand-kits/<slug>/brand-kit.json`.
- **Voice/TTS:** `TTS_PROVIDERS.md` · `python3 tools/tts/vo.py --input scenes.json --out-dir audio [--voice-id ID] [--provider elevenlabs|edge-tts] [--fallback] [--list-voices]` → `audio/scene*.wav` (48 kHz stereo) + `audio/timings_raw.json` (word-level, provider-agnostic). Edge voice gallery/catalog: `VOICES.md` (`tools/tts/voices.py`, `tools/tts/test_voices.py`).
- **Idea intake:** `IDEA_INTAKE.md` (template for idea → duration/ratio → titles/script → `project.json` + `scenes.json`).
- **Demos & render engine:** `skill-demos/` (13 sixty-second demos, original scripts, edge-tts audio, native Canvas renderer, gallery + manifest).

## 🧹 Delivery Rule — Auto-Clean Temp Files (mandatory, Stage 6)
- The delivery command is `npm run deliver` = `node scripts/render.mjs --brand=<slug> && node scripts/encode.mjs --clean`.
- `encode.mjs --clean` runs only after `verify.ok === true`; it automatically deletes temporary build artifacts: `frames/`, `dist/`, `scripts/__pycache__/`, `audio/.tts_cache/` (and any scratch files in `/tmp` created during the build).
- Kept as deliverables: `out/` (MP4, `.verify.json`, contact sheet), `qa/` (report + stills), `audio/mix.wav`, `audio/timings_raw.json`, `audio/scene*.wav`, sources, `README.md`, `approval.json`.
- Never leave `frames/` or `.tts_cache/` behind after a video has been delivered; re-running `npm run deliver` reproduces them and purges them again.
- Batch / multi-video jobs must invoke the same auto-clean per delivered video and purge shared temp folders when the batch finishes.

# Optional Text Scene-Visual Treatment (written storyboard before graphics)

A cheap, text-only review step: before any graphics/VO are produced, the user can read **exactly what each beat will show** and request edits in words.

- **Asked during Step 2 — Idea Intake** (question #6 in every skill):
  > “Do you want to review the planned scene visuals as written text (a scene-by-scene storyboard/treatment) before I build any graphics? **No (default) / Yes**.”
- **Default = No.** If the user says No, is silent, or just wants you to proceed, **skip this step entirely** and follow the normal flow (script → build → browser preview gate).
- **If Yes:** after the title + script draft, produce the treatment in chat, iterate on text edits, and get explicit approval **before** locking `scenes.json`/starting Stage 2 voiceover or Stage 3 graphics build.
- Works for **all 17 skills** (`skills/*/SKILL.md` §2.5).

---

## Template (one block per beat/scene)

```markdown
## Beat 3 — 0:11–0:16 · "The price of one cleaning"
- **Section headline:** AED 250 · SCALING & POLISHING
- **Visual:** center hero = stylised white tooth on ivory pedestal; one gold coin
  drops beside it; four grey "missed chat" tokens float top-right and drift down.
- **Chat/UI state:** (chat styles only) customer bubble "Hi 👋" → reply buttons
  [Book] [Prices] [Emergency]; "Book" tapped at 0:13.
- **On-screen text / captions / callouts:** "AED 250" price card; caption pill
  "one routine cleaning"; sticker note "4 MISSED / WEEK".
- **Camera & motion:** slow push-in (1.0 → 1.08×), 6° orbit left, tokens pop-in
  with spring overshoot, coin lands with 2-frame squash.
- **Colour / theme / lighting:** brand kit `lime-studio`; amber highlight on
  "AED 250"; soft top-left key, mint rim.
- **Audio / SFX:** VO "A E D two hundred and fifty"; coin clink, soft whoosh on
  card reveal, bed ducked 6 dB under voice.
- **Assets needed:** none (procedural) · or `[your tooth photo]` · `[logo.svg]`.
```

Keep blocks short and scannable. One primary visual action per beat (1.5–4 s).

---

## Per-style field guide

| Style family | `Visual` should describe | `On-screen text` should list | Extra notes |
|---|---|---|---|
| **3D PBR / cutaway / engineering** (`zackd_films_explainer`, `engineered_within_3d`) | Hero objects, materials, cutaway/X-ray state, exploded-view parts, indicators, props, floor/glow | Giant numbers, 1–3 word captions, callout labels | Camera macro/push-ins, orbit angle, focus/DOF, key/rim colours |
| **Map / diorama** (`3d-map-explainer`) | Map mode (satellite / sheet on cobalt desk / cutaway), pins & routes, stamps, data panels, props | Marker labels, giant stats, stamp text, small fact cards | Camera flight/zoom/tilt, route arcs, grade shift timings |
| **Editorial / vector / whiteboard / paint** (`vox_style_explainer`, `cgp-grey-style`, `all_answers_science`, `minutephysics_explainer`, `paint_explainer`) | Composition & panels, diagram/equation/chart contents, characters & gags, quote/citation cards, live stroke draw-on | Headline, chart labels/values, highlighter words, callouts, source line | Motion reveal (draw-on, bars grow, wipe), typography pairing |
| **Chat-UI / product flow** (`chat_flow_explainer`) | Phone mockup + channel skin, chat bubbles in order, buttons, list/carousel, slot chips, payment/calendar cards, dark ops dashboard, stickers/callouts | Section headline, bubble copy, button labels, card values, CTA keyword | Flow state per beat, tap/highlight timing, which sticker appears when |
| **Real-image chat flow** (`chat_flow_explainer` with photos) | Phone mockup + chat bubbles plus photo messages/carousels, die-cut photo stickers, AI-image callout card, photo problem card, end-card photo cluster — mark each `[user photo]` or `[to-generate]` with intended crop/filter (`cover`/`sticker`/`scrim`) | Section headline, bubble copy, photo caption/label, callout caption, CTA keyword | Real-images intake question #8, `images/manifest.json` plan (prompt + role per asset), OpenRouter dry-run/approval before generation, offline `prep.py` cover/sticker/scrim step |
| **Chapter listicle** (`chapter_listicle_explainer`) | White rounded card stage (940×740) with flat-vector clay mascots, outlined phone chat UI, kitchen tickets/review/stock/interview/coupon cards; giant `01`–`06` number badge + 2-line ink headline; lime-gradient studio backdrop | Uppercase section strip label, headline, numbered badge, card props (bubble copy, ticket rows, stars, metric values), chip-boxed captions, progress label (`JOB 3 OF 6`), comment CTA card | One chapter = one job + one outcome prop; pop trigger word per prop; lime active-chip fill; brand kit `lime-pop`; 6 chapters default (5–7 ok, max 8) |
| **Desktop workflow** (`desktop_workflow_explainer`) | Deep navy studio with grid/glow; hook = red tilted stamp word + 2-line promise + green clause + 5-item stack preview; 5-chip stepper state; white headline chip + green number square; laptop window with one artifact per step (flow map, website mock + red flags + audit card, prospect/AI bubbles + scorecard bars + coach pill, build-vs-waiting cards + VS + payback timeline, proposal doc + approve button); green ticket end card | Stamp word, stepper chip labels, headline chip text, window title, artifact values/flags/quotes, inline boxed caption words, footer (`STEP 3 OF 5 · CALL`), `COMMENT <KEYWORD>` end card | Red = risk/flag/cost, neon green = done/positive/CTA; one widget family per window; illustrative figures flagged; brand kit `dark-tech` |
| **Flat stage story** (`flat_stage_story`) | Pale-blue sky + sun + drifting clouds + city skyline; slate road with scrolling dashes and looping cartoon truck (boxes on hook/finish); green squared step badge + white label strip; pop-up white comic cards (house, calendar `30`, mover A/B/C portraits + `NO REPLY`, 4-node automation map + arrows, quote `$1,645`, phone `APPROVED`, metric cards); bright-green `COMMENT <KEYWORD>` end card | Headline + yellow price slab, label strip, card copy/labels/flags/values, inline boxed caption words, road footer line, comment CTA tickets | Cards stay between header and captions; mover portraits are generic A/B/C (no real faces); truck loops every scene; brand kit `sky-road`; 4 steps default (3–5 ok) |
| **Noir documentary** (`fern_3d_documentary`) | Diorama/set, silhouettes, tactical map nodes & arcs, HUD dossier panels, CCTV inset, lighting shafts | Dossier labels, counters, quote lines, captions | Camera push-in/parallax, grain/vignette, colour accent (cyan/amber/red) |
| **Storytime / paranoia / parallax** (`rick_clips_3d_explainer`, `roblox_style_3d`, `zelva_parallax_story`) | Painted set layers, character poses/expressions, props, speech bubbles, story beat action | Speech-bubble text, comic SFX words ("CLANK!"), chapter card, captions | Character acting on stressed words, layer parallax speed, day→night lighting |
| **2D cartoon story** (`cartoon_story_2d`) | Character sheets/cutouts on stage (which character, expression, arm gesture, position/depth), painted background plate + props, camera push/pan, story beat action | Title/chapter card, optional subtitles/speaker lines, moral + CTA end card, thumbnail title text | Art pack styling (region/generic), puppet mouth/expression sync on word timings, scene transition, asset needs (sheet/variant/background/prop) |

---

## Review loop

1. Assistant presents all beat blocks in chat in script order (with total runtime + ratio + brand kit at the top).
2. User replies with edits in plain language, e.g.:
   - “Beat 3: drop the coin, make the price amber, shorten the headline.”
   - “Beat 6: replace the dashboard with a simple calendar card.”
   - “Use the `midnight-amber` palette.”
3. Assistant updates only the affected blocks and re-posts them (or the full list) for confirmation.
4. User says **Approve** / “looks good” → assistant saves `visual-treatment.md` in the project folder and sets `"visual_text_preview": true` in `project.json`, then proceeds to Stage 2/3.
5. Any later visual change request should still be applied to `visual-treatment.md` first if it would alter the cheaply-agreed plan.

## `project.json` flag

```json
{
  "title": "…",
  "brand_kit": "lime-studio",
  "visual_text_preview": false
}
```

`true` only when the user opted in **and** approved the written treatment; `false`/omitted by default.

## Rules
- Never force this step; the question is always asked with **No** as the default/recommended fast path.
- When opted in, **no graphics, frames, Vite build, or voiceover work** starts before approval of the text treatment.
- Do not describe copyrighted/brand assets you do not have; mark asset needs as `procedural`, `user-supplied`, or `to-generate`.
- Keep the treatment consistent with the chosen brand kit (palette, caption style, voice) and runtime/ratio.
- Illustrative claims/prices in the treatment must stay marked illustrative.

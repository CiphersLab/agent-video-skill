# Brand Kits — save once, reuse on every video

A **brand kit** is a small JSON pack (`brand-kits/<slug>/brand-kit.json` + optional logo/fonts) that captures a user's look, colours, voice and defaults so every video made with any skill is on-brand without re-asking. Kits are chosen or created once during **Step 2 — Idea Intake** and reused later via `project.json → "brand_kit": "<slug>"`.

## Folder layout
```
brand-kits/
  _presets/                  # starter options offered to the user (read-only)
    lime-studio.json
    emerald-navy.json
    midnight-amber.json
    warm-sand.json
    berry-rose.json
  <slug>/brand-kit.json      # saved user/product kits (editable)
  <slug>/logo.(svg|png)      # optional brand assets
tools/brand/brand_kit.py     # list / show / validate / new / set / export / import / apply
```

## What a kit controls

| Token group | Drives |
|---|---|
| `palette.backdrop.stops` + `scene_overrides` | page/composite radial backdrop gradient (`[center, 38%, 70%, edge]` hex stops), optional per-scene overrides (e.g. `problem`) |
| `palette.primary` / `accent` / `highlight` | 3D rim/glow/platform accents, pills, badges, active caption word |
| `palette.caption` | `style` (`pill` \| `outline` \| `highlight` \| `chip` \| `inline`), `bg`, `text`, `highlight_bg`, `highlight_text`, `outline` — the bottom karaoke captions. `chip` = every word in its own outlined box (active word filled); `inline` = plain line with the active/key word boxed inline |
| `palette.chat` | chat-UI mockup colours: header gradient, outgoing/incoming bubbles, wallpaper, ink |
| `palette.surface` / `ink` | card backgrounds and primary text |
| `typography` | display/UI font family + weight |
| `voice` | default TTS provider (`elevenlabs` default; `edge-tts` with explicit choice), ElevenLabs `voice_id` (can be null and set via `ELEVENLABS_VOICE_ID`), edge-tts `edge_voice` (canonical ShortName, e.g. `en-US-AndrewNeural`; legacy edge kits may keep it in `voice_id`), `model_id`, `speed`. `vo.py` reads the kit referenced by `project.json → brand_kit`; see [`VOICES.md`](VOICES.md). |
| `audio` | underscore bed mood (mapped to `tools/audio/mix.py` presets — `premium-corporate-tech` → `warm-ambient`, `playful-synth` → `whimsical`, …; see [`AUDIO.md`](AUDIO.md)) + SFX flavour |
| `defaults` | default `aspect_ratio`, `resolution`, `duration`, `channel_skin` (`whatsapp` \| `instagram` \| `messenger` \| `web` \| `sms` \| `generic`), `cta_keyword`, `tone` |
| `logo` | path to brand logo (optional) |

## Starter presets offered at intake
| Preset | Look |
|---|---|
| `lime-studio` | bright lime/cream studio + white caption pill with lime-yellow active word (the reference chat-case-study reels) |
| `emerald-navy` | deep emerald + navy/amber problem scene, mint accent, outline captions |
| `midnight-amber` | deep navy + amber/cyan, cinematic tech |
| `warm-sand` | cream/sand + terracotta, dark pill captions |
| `lime-pop` | bright lime gradient + deep green ink, chip-boxed word captions, chapter listicle / mascot explainers (`chapter_listicle_explainer`) |
| `dark-tech` | deep navy studio, neon-green accents + red stamps, inline boxed-keyword captions, desktop workflow walkthroughs (`desktop_workflow_explainer`) |
| `sky-road` | pale daytime sky + slate road, grass-green vehicles, inline dark-box captions, flat story stages (`flat_stage_story`) |
| `berry-rose` | deep plum + rose/pink accents |

Saved kits you create live in `brand-kits/<slug>/brand-kit.json` (optionally with a logo file in the same folder).

## CLI
```bash
python3 tools/brand/brand_kit.py list                 # saved kits + presets
python3 tools/brand/brand_kit.py show lime-studio     # print JSON
python3 tools/brand/brand_kit.py validate lime-studio emerald-navy
python3 tools/brand/brand_kit.py new acme-dental --from emerald-navy --name "Acme Dental"
python3 tools/brand/brand_kit.py set acme-dental palette.primary '"#12b886"'
python3 tools/brand/brand_kit.py set acme-dental palette.caption.highlight_bg '"#ffd166"'
python3 tools/brand/brand_kit.py set acme-dental voice.voice_id '"21m00Tcm4TlvDq8ikWAM"'
# Edge TTS voice: use the gallery/selection helper (writes edge_voice + provider)
python3 tools/tts/voices.py select andrew --brand acme-dental
python3 tools/tts/voices.py select neerja-expressive --brand acme-dental
python3 tools/brand/brand_kit.py apply --project ./my-video --brand acme-dental
python3 tools/brand/brand_kit.py export acme-dental --out acme-brand-kit.json
python3 tools/brand/brand_kit.py import acme-brand-kit.json --slug acme-dental
```
`apply` writes `"brand_kit": "acme-dental"` (and the CTA keyword default) into `<project>/project.json`.

## Using a kit in a video
1. **Intake (Step 2):** list existing kits + presets; if the user has product colours/logo, create a new kit (`new … --from <preset>`, then customise with `set` or the preview UI) and save it for reuse.
2. **Build:** load the kit (`brand_kit.py show <slug>` or read the JSON) and map its tokens into the project's theme config — backdrop gradients, 3D stage/rim/glow colours, caption styling (backdrop pill/outline, text, highlight colours), chat mockup colours, logo & fonts.
3. **Preview (Stage 5):** the browser preview panel shows a **Brand kit** dropdown (saved kits + presets) + live colour pickers for backdrop/primary/caption/chat; changes re-render the stage and captions instantly. **💾 Save as brand kit** writes/updates `brand-kits/<slug>/brand-kit.json` (Vite dev/preview endpoint; static fallback: download JSON). **✓ Approve this cut** records the kit slug and prints the render command with `--brand=<slug>`.
4. **Render (Stage 6):** `node scripts/render.mjs --brand=<slug>` (or `theme=<slug>` in projects that map kits to `src/themes.js`). The same kit works in every skill, so all future videos share the same palette, caption style, voice and CTA without repeating setup.

## Validation rules (enforced by `validate` / `new` / `set`)
- `slug` lowercase `[a-z0-9-]` 2–41 chars; `name`, `palette`, `voice`, `defaults` required.
- `backdrop.stops` + any `scene_overrides` entries: ≥2 `#RRGGBB` colours.
- Required colours: `primary`, `accent`, `surface`, `ink`, caption `text`/`highlight_bg`/`highlight_text`, chat `header_from`/`header_to`/`bubble_out`/`bubble_in`/`chat_bg`/`ink`.
- `caption.style` ∈ `pill | outline | highlight | chip | inline`; `voice.provider` ∈ `elevenlabs | edge-tts | auto`; `defaults.aspect_ratio` ∈ `9:16 | 16:9 | 1:1`; `defaults.duration` 5–300 s; `channel_skin` ∈ `whatsapp | instagram | messenger | web | sms | generic`.
- `voice.provider == "edge-tts"` requires `voice.edge_voice` (canonical edge-tts ShortName, e.g. `en-US-AndrewNeural`) or, for legacy kits, a `voice.voice_id` ending in `Neural`. `voice.edge_voice` must be a string or null. Aliases are accepted by `voices.py select` and stored canonicalized; see [`VOICES.md`](VOICES.md).
- Never store API keys in a brand kit. ElevenLabs keys stay in the environment / git-ignored `.env`.

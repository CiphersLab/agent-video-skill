# Art-Direction Packs — region / origin / generic styling for 2D cartoon stories

The **2D cartoon story** skill locks the *medium and storytelling format* — flat 2D cartoon illustration, clean dark outlines, cel shading, painted 2D backgrounds, full-body cutout puppets, dialogue/narration-driven scenes. It does **not** lock the culture, region, ethnicity, language or world.

An **art pack** is the reusable mold for those variable parts. Save one and every future story reuses it, just like a brand kit.

- Saved packs: `art-packs/<slug>/art-pack.json`
- Starter presets: `art-packs/_presets/<slug>.json`
- CLI: `python3 tools/artpack/art_pack.py` (`list`, `show`, `validate`, `new`, `set`, `export`, `import`, `apply`, `prompt`)
- Prompt assembly + OpenRouter generation: [`IMAGE_GENERATION.md`](IMAGE_GENERATION.md)

---

## Three choices at intake

1. **Generic neutral** (`generic-neutral`, default) — timeless modern small-town world, no cultural markers, natural skin tones/outfits chosen per character. For stories that should not be tied to any region.
2. **Use my region / origin** — start from a preset (or from scratch) and describe your own setting, era, characters, clothes, language, script, fonts. Presets are **editable starting points, not stereotypes**.
3. **Saved art pack** — reuse one the user built previously.

> Rule: the user's brief always wins over a preset. Never force a preset's region on a story that didn't ask for it; never hard-code a default ethnicity/outfit/language.

---

## Starter presets

| Slug | Starting point |
|---|---|
| `generic-neutral` | **Default.** Region-agnostic modern/timeless town; no cultural markers; any natural skin tones/outfits per character |
| `south-asian-village` | Warm South Asian village / small-town look (plaster homes, lane, handcart, parathas/tea, light tabla/harmonium bed, Devanagari-capable fonts) |
| `east-african-town` | Sunny East African small-town look (plaster homes, red-earth road, market stalls, chapati/tea, marimba/guitar bed) |
| `west-african-city` | Colourful West African market town (painted houses, courtyards, ankara/kaftans, jollof/plantains, talking-drum/guitar bed) |
| `east-asian-town` | Calm East Asian town / village (tiled roofs, lane, steamed buns/noodles, guzheng/lo-fi piano bed, CJK font notes) |
| `mena-city` | Middle East & North Africa neighbourhood (plaster/stone houses, arches, market lane, mint tea/bread, oud/ney pad, RTL-aware note) |
| `latin-american-town` | Colourful Latin American town (painted houses, plaza, market, tortillas/coffee, guitar/marimba bed) |
| `european-town` | Clean European small town (brick/stone townhouses, square, bakery/café, piano/accordion-flavoured bed) |

Presets describe **broad editable starting points**; edit the region label, palette, character/environment text and prompt fragments for the user's actual country, era, city/village, script and story.

---

## Pack schema

```json
{
  "slug": "east-african-town",
  "name": "East African Town",
  "description": "Editable starting point …",
  "region": "East Africa (editable starting point — edit for your specific country, language and setting)",
  "palette": ["#E8C27A", "#B84A32", "#2F7D6B", "#F2EFE4", "#264653", "#7FA650"],
  "line_style": "clean dark outline, flat cel shading",
  "character_guide": {
    "skin_tones": ["…natural tones reflecting your characters…"],
    "hair": ["…"],
    "outfits": ["…everyday clothes matching role/era…"],
    "avoid": ["no stereotypes / caricature …"]
  },
  "environment_guide": {
    "architecture": "…",
    "street": "…",
    "interior": "…"
  },
  "props_food": ["…"],
  "music_ambience": "…",
  "fonts": { "title": "Archivo", "captions": "Inter", "script": "Latin", "direction": "ltr" },
  "prompt_fragments": {
    "style_lock": "…locked cartoon style lock sent with every prompt…",
    "character_suffix": "Full-body character reference sheet, plain white background …",
    "background_suffix": "Empty 2D cartoon background plate, no people, no text …",
    "prop_suffix": "Clean 2D cartoon prop … plain white background …",
    "negative": "3d render, photorealistic, text, watermark, …"
  }
}
```

Required: `slug`, `name`, `region`, `palette` (≥3 `#RRGGBB`), `character_guide` (`skin_tones`, `hair`, `outfits`), `environment_guide` (`architecture`, `street`, `interior`), `prompt_fragments` (`style_lock`, `character_suffix`, `background_suffix`).

## CLI

```bash
python3 tools/artpack/art_pack.py list
python3 tools/artpack/art_pack.py validate generic-neutral east-african-town
python3 tools/artpack/art_pack.py new my-town --from generic-neutral --name "My Town" --region "Small town, 2020s"
python3 tools/artpack/art_pack.py set my-town character_guide.outfits '["school uniforms","market aprons","plain kurtas"]'
python3 tools/artpack/art_pack.py set my-town palette '["#F4E9D8","#6C8EA4","#D98F5A","#7BA05B"]'
python3 tools/artpack/art_pack.py apply --project ./my-video --art-pack my-town
python3 tools/artpack/art_pack.py prompt my-town --type background --text "Bus stop in the rain"
python3 tools/artpack/art_pack.py export my-town --out my-town.json
python3 tools/artpack/art_pack.py import my-town.json --slug my-town-2
```

`set` refuses to edit a starter preset — create a saved pack first.

## Guardrails
- Original characters only — do not imitate the reference channel's cast, names or artwork.
- No stereotypes, caricatures, animalistic features, "poverty imagery" or sacred symbols used disrespectfully.
- Natural, varied skin tones and body types; outfits chosen to fit each character's role, era and the user's brief.
- Let the user upload reference images (their own characters/locations) and pass them via `--ref` / plan `references` for image-to-image conditioning.
- Fonts/scripts must match the chosen language (`Noto Sans` family for Devanagari/Arabic/CJK etc.); `direction: "rtl"` where needed.
- See `IMAGE_GENERATION.md` for prompts, models, caching, budgets and dry-run approval.

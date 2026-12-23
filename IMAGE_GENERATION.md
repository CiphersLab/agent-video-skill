# OpenRouter Image Generation — characters, backgrounds & props for 2D cartoon stories

`tools/imagegen/openrouter.py` generates the raster art for the **2D cartoon story** skill through [OpenRouter](https://openrouter.ai/)'s image-output chat models, using an [art pack](ART_PACKS.md) to wrap every prompt in the locked style + the user's region / origin (or generic neutral) art direction.

It never spends credits silently: preview any plan with `--dry-run` (no API call), approve assets with the user, then generate.

---

## 1. Setup

```bash
# Never commit this — export it or put it in a git-ignored .env
export OPENROUTER_API_KEY="sk-or-..."
# Optional defaults:
export OPENROUTER_IMAGE_MODEL="google/gemini-3.1-flash-image"
export OPENROUTER_API_BASE="https://openrouter.ai/api/v1"
# Optional attribution headers:
export OPENROUTER_SITE_URL="https://github.com/CiphersLab/agent-video-skill"
export OPENROUTER_APP_TITLE="agent-video-skill"
```

`OPENROUTER_API_KEY` is read **only from the environment / `.env`** — never written into projects, plans or logs. Without it, `--dry-run` still works for prompt planning; real generation exits with a clear message.

## 2. Pick a model (live)

```bash
python3 tools/imagegen/openrouter.py list-models          # only models with image output
python3 tools/imagegen/openrouter.py list-models --all    # everything
python3 tools/imagegen/openrouter.py list-models --json
```

The list is fetched from `GET /api/v1/models` and shows prompt + image pricing. Choose quality vs budget with the user (e.g. Nano Banana 2 for drafts, Pro for hero/character sheets, a cheaper model for backgrounds). Pass the chosen id with `--model` or set `OPENROUTER_IMAGE_MODEL`. Cost per asset is estimate-only; actual usage is logged from the response.

## 3. Single asset

```bash
# dry-run first: prints the composed prompt, writes assets/dry-run-plan.json, spends nothing
python3 tools/imagegen/openrouter.py generate \
  --type character --art-pack east-african-town \
  --prompt "Amina, 34, market tailor, warm smile, headwrap, kitenge dress, full-body reference sheet" \
  --aspect-ratio 3:4 --image-size 2K \
  --out assets/characters/amina_sheet.png --dry-run

# generate for real
python3 tools/imagegen/openrouter.py generate \
  --type character --art-pack east-african-town \
  --prompt "Amina, 34, market tailor, warm smile, headwrap, kitenge dress, full-body reference sheet" \
  --aspect-ratio 3:4 --image-size 2K --model google/gemini-3.1-flash-image \
  --out assets/characters/amina_sheet.png

# background plate (16:9 default)
python3 tools/imagegen/openrouter.py generate \
  --type background --art-pack east-african-town \
  --prompt "Rainy market lane at dawn, mud road, tarp awnings, empty stall tables" \
  --aspect-ratio 16:9 --image-size 1K --out assets/backgrounds/market_rain.png

# condition on reference images (character consistency / user's own references)
python3 tools/imagegen/openrouter.py generate \
  --type character --art-pack east-african-town \
  --prompt "Same character, sitting on a stool sewing, worried expression" \
  --ref assets/characters/amina_sheet.png --out assets/characters/amina_sit.png
```

Types: `character`, `background`, `prop`, `thumbnail` — each uses the pack's matching suffix/fragments (`style_lock`, `character_suffix`, `background_suffix`, `prop_suffix`, `negative`). Use `--raw-prompt` to send a prompt verbatim without wrapping. Get a composed prompt without generating via:

```bash
python3 tools/artpack/art_pack.py prompt east-african-town --type background --text "Market lane at dawn"
```

## 4. Batch from a plan

Write an asset plan (recommended flow: dry-run → user approves cost/list → generate):

```json
{
  "art_pack": "generic-neutral",
  "assets": [
    { "id": "char_amina_sheet", "type": "character", "out": "characters/amina_sheet.png",
      "prompt": "Amina, 34, market tailor, warm smile, headscarf, simple modern dress. Full-body reference sheet.",
      "aspect_ratio": "3:4", "image_size": "2K" },
    { "id": "char_amina_worried", "type": "character", "out": "characters/amina_worried.png",
      "prompt": "Amina, worried expression, same outfit, hands clasped.",
      "references": ["characters/amina_sheet.png"], "aspect_ratio": "3:4", "image_size": "2K" },
    { "id": "bg_home", "type": "background", "out": "backgrounds/home_room.png",
      "prompt": "Simple family living room, sofa, low table, shelf, window with morning light.",
      "aspect_ratio": "16:9", "image_size": "1K" }
  ]
}
```

```bash
python3 tools/imagegen/openrouter.py batch --plan assets-plan.json --out-dir assets --dry-run
# review assets/dry-run-plan.json (prompts + model + aspect/size), then:
python3 tools/imagegen/openrouter.py batch --plan assets-plan.json --out-dir assets \
  --model google/gemini-3.1-flash-image
# regenerate only one asset:
python3 tools/imagegen/openrouter.py batch --plan assets-plan.json --out-dir assets --only bg_home --force
```

Behaviour:
- **Dry-run:** no requests; writes `<out-dir>/dry-run-plan.json` with every composed prompt + model + settings.
- **Skip existing:** if `out` already exists it is skipped unless `--force`; `--only id1,id2` filters.
- **Cache:** generated images are cached in `<out-dir>/.openrouter-cache/<hash>.png` (+ `.json` meta) keyed by model + final prompt + aspect ratio + size + reference image hashes; unchanged assets are not re-billed.
- **Sidecars + log:** next to each image `<out>.json` records id/type/art_pack/model/prompt/references/usage; `<out-dir>/imagegen-log.jsonl` appends one line per generated/cached asset.
- **References:** paths in `references` are relative to `<out-dir>` (or absolute). Reference images are sent as `data:image/...;base64,...` in the chat content.
- **Errors** (401 bad key, 402 no credits, 404 unknown model, 429 rate limit) are kept per-asset so the batch keeps going; fix and re-run `--only <failed-id> --force`.

## 5. Consistency workflow

Locks the style (`prompt_fragments.style_lock` in every prompt) and keeps characters recognisable across shots:

1. **Style anchor:** generate one approved background first. Use it as a `--ref` (plus the same art pack) for the remaining backgrounds so palette, line weight and shading stay consistent.
2. **Character sheets:** generate each character's full-body neutral sheet on a plain white background (`type: character`, `3:4`, `2K`). Cut out to transparent PNG with `tools/imagegen/cutout.py`:
   ```bash
   python3 tools/imagegen/cutout.py --in assets/characters/amina_sheet.png --out assets/characters/amina.png
   ```
   (flood-fills from the borders; review edges and adjust `--tol`, `--bg`, `--no-feather` as needed).
3. **Poses / expressions:** generate variants with the approved sheet as `--ref` / plan `references` (`"same character, arms raised, happy expression, same outfit"`). Run cutout on each; mouth-open/closed + neutral/happy/sad/angry/surprised variants let the puppet engine swap faces/arms on word timings.
4. **Backgrounds:** text-free full-bleed `16:9` plates with open lower-centre floor space; characters are composited on top in code. No text/lettering in generated art — titles, thumbnail text and subtitles are rendered in code with the language's proper font.
5. **Props:** plain-background isolated items (cart, plates, bag, lantern) cut out to transparent PNGs; keep the palette matched to the backgrounds.
6. **Reference images from the user** always win — pass them as references and update the art pack (or add per-asset prompt details) to match.

Every asset is disposable: if a face drifts or an object looks wrong, regenerate only that asset with `--force` or tweak the prompt in the plan.

## 6. Cost & consent rules

- Always start with `--dry-run` and show the user the asset list, prompts and estimated count before spending credits. Generating images costs OpenRouter credits.
- Keep `aspect_ratio` and `image_size` minimal for drafts (`1K`, `16:9` backgrounds / `3:4` characters); raise to `2K` only for finals that need it.
- Do not generate before user gate #1 (story + characters + scenes approved).
- Never put real brand logos, celebrity likenesses, copyrighted characters or the reference channel's cast into prompts.
- Follow OpenRouter's terms and the underlying model's usage/age policies (family-friendly, no violence/gore/sexual content).
- API key stays in env/`.env` — none of the tools log or store it.

## 7. Tests (offline, no credits)

```bash
python3 tools/imagegen/test_openrouter.py
```

Uses a local mock OpenRouter server (data-URL image response, markdown-image response, 400 retry without `image_config`, model listing, dry-run/batch/cache/skip/error paths) plus art-pack prompt composition for every preset and a cutout check.

## Env summary

| Variable | Purpose |
|---|---|
| `OPENROUTER_API_KEY` | Required for real generation (never commit) |
| `OPENROUTER_IMAGE_MODEL` | Default image model id |
| `OPENROUTER_API_BASE` | Override API base (`https://openrouter.ai/api/v1`) |
| `OPENROUTER_SITE_URL` / `OPENROUTER_APP_TITLE` | Optional attribution headers |

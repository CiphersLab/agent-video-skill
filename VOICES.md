# Edge TTS Voice Gallery — hear every voice, pick one, use it everywhere

`tools/tts/voices.py` is the voice catalog, preview builder, offline gallery and
selection helper for every [edge-tts](https://github.com/rany2/edge-tts) voice
(309 voices across 75 languages / 140+ locales at the current snapshot).

It pairs with [`tools/tts/vo.py`](TTS_PROVIDERS.md): pick a voice in the gallery
or with `voices.py select`, and `vo.py` uses that exact voice for the project.
Previews and the generated gallery are **local artifacts** (git-ignored MP3s and
HTML); the catalog snapshot and sample sentences are committed.

```
tools/tts/voices.py          catalog / preview / gallery / select CLI
tools/tts/edge_voices.json   committed snapshot of the edge-tts voice list
tools/tts/sample_texts.json  native-language preview sentences (editable)
voice-gallery/               generated locally (git-ignored)
  index.html                 offline listen-and-pick gallery
  samples/<Voice-Id>.mp3     cached previews
tools/tts/voice-default.json local repo-wide default (git-ignored)
```

## Quick start

```bash
# 1. Refresh the catalog snapshot (network; ~2 s)
python3 tools/tts/voices.py sync

# 2. Build every preview + the offline gallery (network; ~3 min)
python3 tools/tts/voices.py build

# Quick subset while you explore (gallery still lists all voices)
python3 tools/tts/voices.py build --lang en,hi --workers 6

# 3. Open the gallery in a browser
xdg-open voice-gallery/index.html   # or: open voice-gallery/index.html

# 4. Pick a voice and save it where you want
python3 tools/tts/voices.py select andrew --project projects/my-video
python3 tools/tts/voices.py select swara --brand acme-dental
python3 tools/tts/voices.py select brian --default
```

## Voice identity

| Field | Meaning | Example |
|---|---|---|
| **Canonical ID** (`id`) | Exact edge-tts `ShortName`. **Always stored** in configs, timings and cache keys. | `en-US-AndrewMultilingualNeural` |
| **Alias** | Short unique slug derived from the voice name. Convenience only — aliases can change as the catalog changes. | `andrew-multilingual` |
| **Display name** | Spaced voice name shown in tables/gallery. | `Andrew Multilingual` |
| **Locale / language** | Locale tag + language code and English locale name. | `en-US`, `en`, `English (United States)` |
| **Tags** | edge-tts content categories + personalities. | `Conversation`, `Warm`, `Cartoon` |

Alias rules:

- Name → lowercase hyphen slug (`NeerjaExpressiveNeural` → `neerja-expressive`).
- Duplicate base names are prefixed with the locale (`iu-Cans-CA-SiqiniqNeural`
  and `iu-Latn-CA-SiqiniqNeural` → `iu-cans-ca-siqiniq`, `iu-latn-ca-siqiniq`).
- Multilingual variants carry a `-multilingual` suffix (`andrew-multilingual`).

Resolution is case-insensitive and accepts canonical IDs, stored aliases,
locale-prefixed forms (`en-us-andrew`, `en-in-neerja-expressive`), display names
(`Andrew`, `Neerja Expressive`), and IDs without the trailing `Neural`
(`en-US-Andrew`). Unknown aliases fail with "Did you mean…" suggestions; a
well-formed full edge ShortName that is newer than the snapshot is accepted
with `unlisted: true` (a warning path) so new voices do not hard-block a build.

```bash
python3 tools/tts/voices.py resolve andrew            # en-US-AndrewNeural
python3 tools/tts/voices.py resolve en-us-andrew --quiet
python3 tools/tts/voices.py list --lang en,hi --gender Female --tag Cartoon
python3 tools/tts/voices.py list --search warm --json
```

## Preview samples

Each voice has one native-language sentence in `tools/tts/sample_texts.json`:

```json
{
  "default_language": "en",
  "texts": { "en": "Hello! ...", "hi": "नमस्ते! ...", "zh": "大家好！..." },
  "locale_texts": {
    "zh-HK": "大家好！呢個係...",
    "zh-TW": "大家好！這是...",
    "iu-Cans-CA": "...",
    "iu-Latn-CA": "..."
  }
}
```

- `locale_texts` overrides `texts` for locales that share a language code but use
  a different script/variant (Chinese, Inuktitut). Missing languages fall back to
  the English sentence.
- Edit any sentence and rebuild with `voices.py build --force --lang <code>` (or
  delete `voice-gallery/samples/<id>.mp3` and run `build --only-missing`).
- `sample <voice> --text "..."` generates a one-off custom preview outside the
  standard cache (`voice-gallery/samples/_custom/`).

Build options:

```text
--lang / --locale / --gender / --tag / --ids / --search   subset filters (repeatable / comma-separated)
--force          regenerate previews even if cached
--only-missing   only synthesize voices whose preview file is absent
--gallery-only   rebuild index.html with no network access
--workers N      parallel edge-tts requests (default 6)
--timeout S      per-request receive timeout (default 45 s)
--retries N      retries with backoff per voice (default 2)
--quiet          print only failures and the final summary
```

`build` always renders **every** catalog voice into the gallery. Voices whose
preview has not been generated (e.g. after a subset build) appear as cards with
a **No preview** badge and a disabled play button; the toolbar's **With preview**
toggle filters them out. A failed preview is reported per voice and does not
block other voices; a previously cached MP3 is kept if a regeneration fails.
Preview files are only replaced after a complete, non-empty MP3 is written.

## Offline gallery (`voice-gallery/index.html`)

Single self-contained HTML file (embedded CSS/JS, no external requests) that
works from `file://`:

- **Search:** name, alias, canonical ID, locale, language, gender, tags, sample text.
- **Filters:** language, locale (narrowed by language), gender, tag, only voices
  with previews, only shortlisted voices.
- **Playback:** one native `<audio>` mini-player fixed at the bottom; cards show
  play/pause/replay and the currently playing card is highlighted.
- **Shortlist:** star button per voice, persisted in `localStorage` when
  available (falls back to in-memory); **Copy shortlist** copies all selected
  canonical IDs, one per line.
- **Copy helpers:** copy canonical ID, copy alias, copy a ready-to-paste request
  phrase ("Use edge-tts voice andrew (en-US-AndrewNeural) for this video.").
- **Safety:** every catalog field is HTML-escaped before rendering, so voice tags
  or sample text cannot inject markup.

## Persistence & precedence

`voices.py select <voice>` persists the canonical ID and `edge-tts` provider to
one or more targets (choose at least one):

| Target | CLI flag | Files updated |
|---|---|---|
| **Project** | `--project DIR` | `project.json` (`tts_provider: "edge-tts"`, `edge_voice: "<ID>"`) and, if present, `scenes.json` (`provider`, `edge_voice`); other keys and scenes are preserved |
| **Brand kit** | `--brand SLUG` | `brand-kits/<slug>/brand-kit.json` → `voice.provider = "edge-tts"`, `voice.edge_voice = "<ID>"`, `voice.voice_id = "<ID>"` (mirrored for older readers). Starter presets are read-only; create a saved kit first. |
| **Repo-wide default** | `--default` | `tools/tts/voice-default.json` (git-ignored; override path with `VOICE_DEFAULT_FILE`) |

Inspect or clear the repo-wide default:

```bash
python3 tools/tts/voices.py default
python3 tools/tts/voices.py default --clear
```

`vo.py` resolves configuration in this order (highest first):

**Provider**

1. CLI `--provider`
2. `scenes.json` → `provider` or `tts_provider`
3. sibling `project.json` → `tts_provider` or `provider`
4. an explicit edge voice from CLI / `scenes.json` / `project.json` implies
   `edge-tts` unless `--fallback` was passed
5. brand kit referenced by `project.json → brand_kit` (`voice.provider`)
6. repo-wide default `voice-default.json` (`provider`)
7. environment `TTS_PROVIDER`
8. `elevenlabs` (the default policy — unchanged)

`--provider auto` still means ElevenLabs when `ELEVENLABS_API_KEY` is present,
otherwise edge-tts. `--fallback` keeps ElevenLabs as the primary provider and
falls back to edge-tts (using the resolved edge voice) if ElevenLabs fails.

**Edge voice**

1. CLI `--edge-voice`
2. `scenes.json` → `edge_voice`
3. sibling `project.json` → `edge_voice`
4. brand kit referenced by `project.json` → `voice.edge_voice` (or legacy
   `voice.voice_id` ending in `Neural` when provider is `edge-tts`)
5. repo-wide default → `edge_voice`
6. environment `EDGE_VOICE`
7. `en-US-AndrewNeural`

Any edge-voice value may be a canonical ID or alias; it is resolved to the
canonical ID before synthesis, cache lookup and `timings_raw.json` output. The
cache key and timings therefore record the canonical ShortName.

**ElevenLabs voice** (unchanged): `--voice-id` › `$ELEVENLABS_VOICE_ID` ›
`scenes.json voice_id` › `project.json elevenlabs_voice_id` › brand kit
`voice.voice_id` › missing-voice error.

A gallery-selected edge voice counts as the user's explicit approval for
edge-tts; everything else about the provider policy in
[`TTS_PROVIDERS.md`](TTS_PROVIDERS.md) still applies (never silently switch
providers when neither a gallery selection nor approval exists).

### Agent workflow

1. Check saved kits/projects first (`brand_kit.py list`, `project.json`).
2. If the user wants to choose by ear, open `voice-gallery/index.html` (or run
   `voices.py build` if missing) and let them shortlist/play voices. If they
   name a voice, resolve it with `voices.py resolve <name>`.
3. Persist with `voices.py select <voice> --project <dir>` (and optionally
   `--brand <slug>` / `--default`). Do not hand-edit catalog IDs into files.
4. Generate audio with `vo.py --input <project>/scenes.json --out-dir <project>/audio`;
   no `--edge-voice` flag is needed once the project/brand kit/default is set.
5. Confirm `timings_raw.json → voice` is the canonical ID.

## Data files

- `tools/tts/edge_voices.json` — committed catalog snapshot. Regenerate with
  `voices.py sync` (network) or offline from a saved raw list with
  `voices.py sync --from-json raw.json`. `build_catalog(raw_voices)` is the pure
  transformation used by tests.
- `tools/tts/sample_texts.json` — committed sample sentences per language/locale.
- `voice-gallery/` — generated previews + `index.html`, git-ignored.
- `tools/tts/voice-default.json` — local repo-wide default, git-ignored.

## Tests

```bash
python3 tools/tts/test_voices.py   # offline: catalog, aliases, resolution, preview cache, gallery escaping, selection
python3 tools/tts/test_tts.py      # offline: provider/voice precedence, canonicalization, ElevenLabs/edge contract
```

All tests run without network access; preview synthesis is injected in tests.

# TTS Providers — ElevenLabs (default) + edge-tts fallback

All 17 video-production skills in `skills/` share one voiceover toolkit:

```
tools/tts/vo.py            # unified CLI + Python API
tools/tts/voices.py        # edge-tts catalog, preview builder, offline gallery + selection
tools/tts/edge_voices.json # committed catalog snapshot (309 voices)
tools/tts/test_tts.py      # offline tests (mock ElevenLabs API + precedence + alignment)
tools/tts/test_voices.py   # offline tests (catalog, previews, gallery, selection)
```

**Choosing an edge-tts voice:** open `voice-gallery/index.html` (built by
`python3 tools/tts/voices.py build`) to listen to every voice, or use
`voices.py resolve` / `list`. See [`VOICES.md`](VOICES.md) for the gallery,
aliases, previews and every persistence option. A voice chosen there (or saved
via `voices.py select`) counts as explicit user approval of edge-tts.

It replaces the old project-specific `edge-tts` scripts and outputs the **same `timings_raw.json` contract** every skill's Stage 2/3 pipeline already consumes, so no visual timeline changes are needed.

## Provider policy for every skill

1. **Default provider: ElevenLabs** (higher quality, natural voices, character-level alignment → word-level timestamps).
2. **Voice ID is required per project** — never hard-coded:
   - CLI `--voice-id <id>` (highest priority)
   - or per-project env var `ELEVENLABS_VOICE_ID`
   - or `"voice_id"` inside the project's `scenes.json`
   - or `elevenlabs_voice_id` in the sibling `project.json` / `voice.voice_id` in its brand kit
   - if none is set, the tool stops and tells you to set `ELEVENLABS_VOICE_ID`, pass `--voice-id`, or run `--list-voices`.
3. **API key:** `ELEVENLABS_API_KEY` (environment variable or git-ignored `.env`). Never write the key into a skill, project file, log or commit.
4. **If `ELEVENLABS_API_KEY` is missing:** ask the user whether to export the key, or approve the free fallback `--provider edge-tts` / `--fallback`. Do not silently switch providers. The user's explicit gallery/`voices.py select` choice of an edge-tts voice is that approval.
5. **Cost/consent:** ElevenLabs consumes account characters. The CLI prints the character count and caches every scene by hash in `<out-dir>/.tts_cache/`, so re-runs do not re-bill unchanged scenes.
6. **Edge-tts voices are catalog IDs:** canonical edge-tts ShortName (e.g. `en-US-AndrewNeural`) or a gallery alias (`andrew`) resolved to the canonical ID. See [`VOICES.md`](VOICES.md).

## Quick start

```bash
# 1. Credentials (put in shell or a git-ignored .env)
export ELEVENLABS_API_KEY="sk_..."
export ELEVENLABS_VOICE_ID="21m00Tcm4TlvDq8ikWAM"     # your chosen voice
# optional: export ELEVENLABS_MODEL_ID="eleven_multilingual_v2"

# 2. See available voices on the account (when you only have the key)
python3 tools/tts/vo.py --list-voices

# 3. Synthesize a script (writes <out-dir>/scene*.wav + timings_raw.json)
python3 tools/tts/vo.py --input scenes.json --out-dir audio --rate +15%

# Browse 309 edge-tts voices by ear, then pick one
python3 tools/tts/voices.py build                 # all previews + voice-gallery/index.html
python3 tools/tts/voices.py select andrew --project .
python3 tools/tts/vo.py --input scenes.json --out-dir audio   # uses the project's edge voice

# Free fallback (edge-tts, needs `pip install edge-tts`)
python3 tools/tts/vo.py --input scenes.json --out-dir audio --provider edge-tts --edge-voice swara --rate +15%
# Or: ElevenLabs first, automatic edge-tts fallback on missing key / API failure
python3 tools/tts/vo.py --input scenes.json --out-dir audio --fallback --edge-voice andrew
```

### `scenes.json` input

```json
{
  "voice_id": "21m00Tcm4TlvDq8ikWAM",
  "model_id": "eleven_multilingual_v2",
  "rate": "+15%",
  "provider": "edge-tts",
  "edge_voice": "en-US-AndrewNeural",
  "scenes": [
    { "id": "hook",    "text": "Imagine your dental clinic is losing A E D one thousand every single week." },
    { "id": "problem", "text": "Let's say a routine teeth scaling and polishing appointment brings in ..." }
  ]
}
```

A plain list `[{ "id": "hook", "text": "..." }, ...]` is also accepted. Any scene may add `"gap_after": 0.74` to override the silence after that scene (seconds before the next scene starts; defaults to `--gap`). Handy for holding a brand splash or reveal beat.

## What the tool does

| Step | ElevenLabs | edge-tts |
|---|---|---|
| Synthesis | `POST {base}/text-to-speech/{voice_id}/with-timestamps?output_format=mp3_44100_128` with `model_id` + `voice_settings` (`stability`, `similarity_boost`, `style`, `use_speaker_boost`, `speed`) | `edge_tts.Communicate(..., boundary="WordBoundary")` |
| Timing source | character alignment (`alignment.characters`, `character_start/end_times_seconds`) | `WordBoundary` offsets/durations |
| Word timings | character indices → original whitespace tokens; handles spaces-omitted alignment, concatenated/split tokens (e.g. `AED` ↔ `A E D`), digits/numbers via proportional gap fill; falls back to proportional timing if alignment is absent | native word offsets |
| Audio normalization | FFmpeg → 48 kHz stereo PCM WAV (`scene{i}_{id}.wav`) | same |
| Pacing | `--rate +15%` maps to `voice_settings.speed = 1.15` (clamped 0.7–1.2; explicit `--speed` also supported). If a voice rejects `speed` (HTTP 422), the tool retries without it and applies FFmpeg `atempo` while scaling timestamps | `rate="+15%"` |

### Voice settings & options

```
--voice-id ID          ElevenLabs voice id      (default: $ELEVENLABS_VOICE_ID)
--model-id ID          default eleven_multilingual_v2 (or $ELEVENLABS_MODEL_ID)
--output-format FMT    default mp3_44100_128
--stability 0.5 --similarity 0.75 --style 0.0 [--no-speaker-boost]
--speed 1.15           explicit ElevenLabs speed; otherwise derived from --rate
--rate +15%            edge-tts rate / ElevenLabs speed mapping
--edge-voice NAME      edge-tts voice ID or gallery alias (default resolved from
                       scenes.json › project.json › brand kit › repo default › $EDGE_VOICE › en-US-AndrewNeural)
--gap 0.18             silence gap inserted between scenes (seconds)
--fallback             allow edge-tts fallback if ElevenLabs fails (keeps ElevenLabs primary)
--provider elevenlabs|edge-tts|auto   (default resolved from scenes.json › project.json › brand kit › repo default › $TTS_PROVIDER › elevenlabs)
--no-cache             disable <out-dir>/.tts_cache
--env-file PATH        load KEY=VALUE pairs (default: ./.env and input-dir/.env)
```

Env vars: `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID`, `ELEVENLABS_MODEL_ID`, `ELEVENLABS_OUTPUT_FORMAT`, `ELEVENLABS_API_BASE`, `EDGE_VOICE`, `TTS_PROVIDER`.

**Persistence / precedence:** `voices.py select <voice> --project DIR` writes
`tts_provider` + `edge_voice` to `project.json` and `provider` + `edge_voice` to
`scenes.json`; `--brand SLUG` writes `voice.edge_voice` (and mirrors `voice_id`)
into the brand kit; `--default` writes the git-ignored repo default
`tools/tts/voice-default.json`. `vo.py` reads the sibling `project.json`, the
brand kit it references, and the repo default automatically. Precedence and all
targets are documented in [`VOICES.md`](VOICES.md#persistence--precedence).

If an explicit edge voice is present in CLI/`scenes.json`/`project.json`,
provider defaults to `edge-tts` unless `--fallback` or an explicit `--provider`
says otherwise. `--provider auto` still chooses ElevenLabs when
`ELEVENLABS_API_KEY` is present, else edge-tts.

## Output contract (`<out-dir>/timings_raw.json`)

```json
{
  "provider": "elevenlabs",
  "voice": "<voice_id>",
  "model": "eleven_multilingual_v2",
  "rate": "speed=1.15",
  "scenes": [
    {
      "id": "hook",
      "text": "…",
      "file": "audio/scene1_hook.wav",
      "start": 0.0,
      "audio_dur": 5.4,
      "speech_end": 5.07,
      "words": [{ "text": "Imagine", "start": 0.1, "end": 0.53 }]
    }
  ],
  "total_audio": 56.88
}
```

This is byte-for-byte compatible with what skills expect from the old `gen_vo.py`: scene boundaries (`start`, `audio_dur`), per-word absolute `start`/`end`, `speech_end`, and `total_audio` drive beat cuts, captions, camera moves and SFX placement.

## Error handling

- Missing key / missing voice id / HTTP 401/422/429/5xx / network failure → clear `ERROR:` message and non-zero exit (unless `--fallback` is set with ElevenLabs first).
- Fallback is whole-project: if any scene fails and fallback is allowed, the run switches to edge-tts for all scenes (cache keys differ per provider).
- ElevenLabs REST is called with Python stdlib (`urllib`) — no SDK installation required. `edge-tts` is imported lazily only when that provider is used.

## Tests

```bash
python3 tools/tts/test_tts.py      # provider/voice precedence, canonicalization, alignment, mock ElevenLabs E2E
python3 tools/tts/voices.py build  # rebuild all previews + gallery (network, ~3 min)
python3 tools/tts/test_voices.py   # catalog, aliases, preview cache, gallery escaping, selection
```

`test_tts.py` covers exact & whitespace-omitted alignment mapping, concatenated/number token gaps, missing alignment fallback, `--list-voices`, full ElevenLabs mock end-to-end (wav 48 kHz stereo + timings + cache hit), missing key, missing voice id, HTTP 422 speed fallback, provider/voice precedence (CLI, scenes, project, brand kit, repo default, env), and edge-tts canonicalization + cache keys. `test_voices.py` runs fully offline with injected preview synthesis.

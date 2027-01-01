# Audio Engine — music, SFX, VO ducking & mastering

All skills share one audio engine:

```
tools/audio/mix.py            # procedural bed / external music + SFX + ducking + master + report
tools/audio/test_mix.py       # offline tests (presets, determinism, external track, CLI)
```

Per-project builders (e.g. `projects/cipherslab-lawyers/scripts/build_audio.py`) and the demo wrapper (`skill-demos/lib/mix.py`) call this engine instead of carrying their own music synth.

## What it does

- **Scene-aware procedural underscore** — 72–120 bpm presets with layered **pad / FM felt-piano / bass / pulse** stems. Two alternating 8-bar progressions loop, with a forced **IV–V–I cadence into the end card** and per-section stem gains (`intro`, `body`, `body2`, `body3`, `climax`, `endcard`).
- **Real instruments, not thin sines** — FM electric piano with velocity-dependent brightness and decaying string partials, filtered additive pad, soft sine bass, muted pulse, **synthetic hall reverb** (convolution IR), high-pass + mono-below-120 Hz low-end cleanup.
- **Optional real music track** — drop a licensed track in `audio/music/bed.{wav,mp3,m4a,flac,ogg}` (or pass `--music <file>`) and the same ducking, EQ, stems, mastering and QA chain runs on it. `--music none` forces the procedural bed.
- **Voice-first mixing** — lookahead sidechain ducking (30 ms lookahead, 25 ms attack, 420 ms release), dynamic dip in the 0.9–4 kHz speech band, and auto-gain so the bed sits at a fixed level under the VO (**−19 dB RMS** by default).
- **Generic UI SFX synthesis** — soft pops, clicks, ticks, keys, buzz, notify, ding, chime, confirm, thud, whoosh, rise, stamp, swipe, boom, boing.
- **Stems** — pre-master `audio/stems/{vo,bed,sfx}.wav` (+ `bed_layers/{pad,piano,bass,pulse}.wav` with `--stems full`).
- **Audio QA** — two-pass FFmpeg `loudnorm` to **−14 LUFS / TP ≤ −1.5 dBFS**, 48 kHz stereo, plus `audio/audio_report.json` checked by `scripts/qa.mjs`.

## Quick start

```bash
# list presets + brand-kit aliases
python3 tools/audio/mix.py --list-presets

# mix an existing project / demo (reads audio/timings_raw.json or audio/timings.json)
python3 tools/audio/mix.py --dir projects/cipherslab-lawyers --style warm-ambient
python3 tools/audio/mix.py --dir projects/cipherslab-lawyers --stems full     # + layer stems

# use a real licensed music file instead of the procedural bed
python3 tools/audio/mix.py --dir projects/cipherslab-lawyers --music audio/music/bed.mp3
python3 tools/audio/mix.py --dir projects/cipherslab-lawyers --music none      # force procedural

# demos (wrapper keeps the old CLI)
cd skill-demos && python3 lib/mix.py --dir demos/chat_flow_explainer --style chat
```

**Inputs**
- `audio/timings_raw.json` (preferred) or `audio/timings.json` with `{duration, scenes:[{id, file, start, vo_start?, speech_end}]}`; scene files resolved relative to the project dir or `audio/`.
- Optional `audio/sfx.json` cue list `[{t, type, gain?, pan?}]`.
- Optional music file: `audio/music/bed.*`, `audio/music/music.*`, `music/bed.*`, or any file in `audio/music/` (auto-detected).

**Outputs** (in `audio/`)
- `mix.wav` — mastered 48 kHz stereo, −14 LUFS, TP ≤ −1.5 dBFS.
- `audio_report.json` — loudness, peak, LRA, bed-under-VO, spectral centroid / high-band ratio, clipping, DC offset, arrangement + ducking metadata.
- `stems/` — `vo.wav`, `bed.wav`, `sfx.wav` (`--stems bus`, default) and `bed_layers/*.wav` (`--stems full`). `--stems none` skips them.

## Presets

| Preset | BPM | Character |
| --- | --- | --- |
| `warm-ambient` | 72 | Default. Warm FM felt-piano + pad + soft bass; legal/corporate/tech. IV–V–I into end card. |
| `warm-acoustic` | 84 | Piano-forward, sparse pulse, shorter reverb. |
| `wellness` | 88 | Soft pads, gentle piano, airy reverb. |
| `editorial` | 96 | Explainer/editorial groove with steady pulse. |
| `deadpan` | 108 | Minimal piano, pulse-led, dry room. |
| `tech` | 100 | ii–V–I motion, clearer pulse, tight reverb. |
| `noir` | 68 | Minor/dark jazz voicings, long hall reverb, sparse keys. |
| `whimsical` | 116 | Bright, playful major, short reverb. |
| `comic` | 120 | Upbeat comic pulse. |
| `chat` | 104 | Friendly, bright major loop. |
| `blocky` | 112 | Blocky-game bouncy major loop. |
| `story` | 80 | Calm, narrative minor/major, long reverb. |
| `diagram` | 92 | Clean minimal explainer. |
| `mech` | 98 | Mechanical ii/minor motion, steady pulse. |

### Brand-kit mood aliases

`brand-kit.json` has `audio.bed`; `--style` also accepts these moods directly:

| Brand-kit `audio.bed` | Engine preset |
| --- | --- |
| `premium-corporate-tech` / `corporate-tech` / `cinematic` / `default` | `warm-ambient` |
| `curious-minimal` | `diagram` |
| `clean-upbeat` | `editorial` |
| `playful-synth` | `whimsical` |
| `light-uptempo` | `wellness` |
| `synth-tense` | `noir` |

Project builders that integrate the library (like Ciphers Lab) read the brand kit's `audio.bed` when `--style` is omitted.

## How the procedural bed works

1. **Bar grid** — `bar = 4 × 60 / bpm`. Two 8-bar progressions (`prog_a`, `prog_b`) alternate; chord voicings (`CHORDS`: bass root, pad, keys roll, two-note motif) are defined in MIDI.
2. **End-card cadence** — `endcard_at` (default: last 2 s of the timeline, or an explicit `endcard` section) forces `cadence[0] → cadence[1] → cadence[2]` (default `Fmaj7 → G7 → Cmaj9`) and lets the final chord ring out.
3. **Section roles** — `sections` are normalised into `intro → body → body2 → body3 → climax → endcard`; each preset defines per-stem gain curves (`gains`) and piano density (`piano_density`). Generic runs map the first scene to `intro`, middle scenes to `body*`, the last to `climax`, and the tail to `endcard`.
4. **Stems** — pad (detuned filtered additive voices, wide stereo), FM felt-piano (`fm_keys`, rolled chords + sparse motif + light broken chords with velocity variation and timing humanisation), soft sine bass, muted pulse on the bar grid.
5. **Space** — synthetic stereo hall reverb via FFT convolution on keys/pad/pulse (decay per preset), high-pass at 70 Hz, mono below 120 Hz, fade-in/out.

## Mix chain & QA thresholds

- **Ducking**: 5 ms envelope blocks, threshold from the VO's p90 level, 30 ms lookahead, 25 ms attack, 420 ms release, 82% depth while speaking.
- **Speech-band dip**: dynamic attenuation of 40% in 0.9–4 kHz under VO for intelligibility.
- **Auto-gain**: bed RMS under active VO is driven to `bed_under_vo_db` (preset default −19 dB), so a louder/quieter mix change stays calibrated.
- **Sum + soft saturation** → 2-pass `loudnorm=I=-14:TP=-1.5:LRA=7` → `/audio/mix.wav`.

`scripts/qa.mjs` checks `audio/audio_report.json` (skips if absent):

| Check | Pass condition |
| --- | --- |
| Integrated loudness | −15 … −13 LUFS |
| True peak | ≤ −1.0 dBFS |
| Bed under VO | −24 … −14 dB |
| Bed high-band ratio (2–5 kHz) | ≤ 0.35 (catches harsh beds) |
| Clipping samples | 0 |
| DC offset | ≤ 0.005 |

Useful tuning flags: `--bed-under-vo -21` (quieter music), `--bed-under-vo -16` (more present), `--energy 0.85`, `--style <preset>`, `--music <file>`, `--seed <n>`.

## Library API

For project builders with word-anchored SFX cues and dynamic timelines:

```python
import sys
sys.path.insert(0, "tools/audio")
import mix as audio_engine

sections = [
    {"id": "problem",   "role": "intro",   "start": starts["problem"],   "end": starts["website"]},
    {"id": "website",   "role": "body",    "start": starts["website"],   "end": starts["assistant"]},
    {"id": "assistant", "role": "body2",   "start": starts["assistant"], "end": starts["workspace"]},
    {"id": "workspace", "role": "body3",   "start": starts["workspace"], "end": starts["cta"]},
    {"id": "cta",       "role": "climax",  "start": starts["cta"],       "end": cta["endAt"]},
    {"id": "endcard",   "role": "endcard", "start": cta["endAt"],        "end": DUR},
]

report = audio_engine.mix_audio(
    vo,                     # (N, 2) float32 VO buffer already placed on the timeline
    sfx=sfx,                # (N, 2) float32 SFX bus (optional)
    sections=sections,
    dur=DUR,
    preset="warm-ambient",  # name, alias, or custom preset dict
    seed=2026,
    music=audio_engine.find_music(project_root, "auto"),  # None → procedural
    out_dir=project_root / "audio",
    write_stems="full",     # "full" | "bus" | "none"
    endcard_at=cta["endAt"],
)
```

Other helpers: `sfx_make(kind, rng)`, `find_music(root, option)`, `read_audio(path)` (FFmpeg decode to 48 kHz stereo float32), `write_wav(path, arr)`, `spectral_metrics(x)`, `resolve_preset(name)`, `list_presets()`.

## Tests

```bash
python3 tools/audio/test_mix.py
python3 tools/tts/test_tts.py
python3 tools/tts/test_voices.py
```

Covers presets/aliases, all chord references, SFX kinds, procedural mix + report thresholds, deterministic output, external music loop/duck path, music auto-detection, CLI on a temp project, and spectral metrics.

## Rules

- **Do not add harsh beds** — no bright plucks, high sine shimmer, clock-tick loops or high-band-heavy synths; `qa.mjs` rejects `highBandRatio > 0.35`.
- **Keep VO clearly on top** — bed target is −19 dB under speech by default; stay within −24…−14 dB (QA gate).
- **Never commit music files** unless they are licensed/owned; `*.wav`/`*.mp3` are gitignored — document the source/licence in the project README.
- **Deterministic** — same `--seed` + inputs → identical `mix.wav`/stems (TTS cache aside); no wall-clock or unseeded randomness.
- **Agent script lock still applies** — music changes never alter the verbatim VO text/timeline; rebuild audio only, then remux (`encode.mjs --clean` or `-c:v copy`).

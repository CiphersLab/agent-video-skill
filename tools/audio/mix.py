#!/usr/bin/env python3
"""Shared audio engine: procedural underscore + SFX + VO ducking + loudness master.

One reusable engine for every skill project and demo:
  - scene-aware music bed (72–120 bpm preset, layered pad / FM felt-piano / bass / pulse)
    with two alternating 8-bar progressions, a IV–V–I cadence into the end card,
    synthetic hall reverb, alternating per-section stem gains;
  - optional real music track (`audio/music/bed.wav|mp3|...` or `--music <path>`) used
    in place of the procedural bed, with the same ducking / EQ / mastering chain;
  - lookahead sidechain ducking + speech-band dip + auto-gain so the bed sits at a
    fixed level under the voiceover (default −19 dB RMS);
  - generic UI SFX synthesis (soft pops / clicks / ticks / whooshes / chimes …);
  - pre-master stems (`audio/stems/{vo,bed,sfx}.wav` + optional `bed_layers/`),
    two-pass FFmpeg `loudnorm` master to −14 LUFS / TP ≤ −1.5 dBFS and an
    `audio/audio_report.json` QA report (checked by `scripts/qa.mjs`).

CLI
---
  python3 tools/audio/mix.py --list-presets
  python3 tools/audio/mix.py --dir projects/<slug> [--style warm-ambient] [--energy 1.0]
      [--sfx-scale 1.0] [--music auto|none|<file>] [--bed-under-vo -19]
      [--seed 2026] [--stems full|bus|none] [--endcard-at SEC]

Reads `audio/timings_raw.json` (preferred) or `audio/timings.json` + scene WAVs
(+ optional `audio/sfx.json` cue list), writes `audio/mix.wav`, `audio/audio_report.json`
and optional stems. Deterministic for a given seed.

Library
-------
  import sys; sys.path.insert(0, "tools/audio")
  import mix as audio_engine
  report = audio_engine.mix_audio(vo, sfx=sfx, sections=sections, dur=DUR,
                                  preset="warm-ambient", seed=2026, out_dir=AUD,
                                  write_stems="full")
"""
from __future__ import annotations

import argparse
import copy
import json
import math
import re
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np

SR = 48000
MUSIC_EXTS = ("wav", "mp3", "m4a", "flac", "ogg", "aac")

# --------------------------------------------------------------------------- presets
# Chord voicings in MIDI (bass root, pad voices, keys roll, two-note motif).
CHORDS = {
    "Cmaj9":   dict(bass=36, pad=[48, 55, 59, 64], roll=[60, 64, 67, 71, 74], motif=[74, 71]),
    "Cmaj7":   dict(bass=36, pad=[48, 55, 59, 64], roll=[60, 64, 67, 71], motif=[72, 67]),
    "Cadd9":   dict(bass=36, pad=[48, 55, 62, 64], roll=[60, 62, 64, 67, 72], motif=[72, 67]),
    "C6":      dict(bass=36, pad=[48, 55, 57, 64], roll=[60, 64, 67, 69], motif=[72, 69]),
    "Am7":     dict(bass=33, pad=[45, 52, 55, 60], roll=[57, 60, 64, 67], motif=[72, 67]),
    "Am9":     dict(bass=33, pad=[45, 52, 55, 59, 64], roll=[57, 60, 64, 67, 71], motif=[71, 67]),
    "Fmaj7":   dict(bass=41, pad=[48, 52, 57, 60], roll=[53, 57, 60, 64], motif=[69, 64]),
    "Fadd9":   dict(bass=41, pad=[48, 53, 55, 60], roll=[53, 55, 60, 64, 67], motif=[72, 67]),
    "G6":      dict(bass=43, pad=[43, 50, 55, 59], roll=[55, 59, 62, 64], motif=[74, 71]),
    "G7":      dict(bass=43, pad=[43, 50, 53, 59], roll=[55, 59, 62, 65], motif=[71, 65]),
    "G7sus4":  dict(bass=43, pad=[43, 50, 55, 60], roll=[55, 60, 62, 65], motif=[72, 67]),
    "Gsus4":   dict(bass=43, pad=[43, 50, 55, 60], roll=[55, 60, 62, 67], motif=[72, 67]),
    "G/B":     dict(bass=35, pad=[43, 50, 55, 59], roll=[55, 59, 62, 64, 67], motif=[74, 71]),
    "Dm7":     dict(bass=38, pad=[50, 57, 60, 65], roll=[62, 65, 69, 72], motif=[69, 65]),
    "Dm9":     dict(bass=38, pad=[50, 57, 60, 64, 65], roll=[62, 64, 65, 69, 72], motif=[72, 69]),
    "Em7":     dict(bass=40, pad=[52, 55, 59, 62], roll=[55, 59, 62, 64], motif=[71, 67]),
    "Em9":     dict(bass=40, pad=[52, 55, 59, 62, 66], roll=[59, 62, 64, 66, 71], motif=[74, 71]),
    "E7":      dict(bass=40, pad=[52, 56, 59, 62], roll=[56, 59, 62, 64], motif=[68, 64]),
    "E7sus4":  dict(bass=40, pad=[52, 57, 59, 62], roll=[57, 59, 62, 64], motif=[69, 64]),
}

BASE_PRESET = {
    "style": "warm-ambient",
    "bpm": 72.0,
    "prog_a": ["Cmaj9", "Am7", "Fmaj7", "G6", "Dm7", "G7", "Em7", "Fmaj7"],
    "prog_b": ["Cmaj7", "Em7", "Fmaj7", "G6", "Am7", "Fmaj7", "Dm7", "G7sus4"],
    "cadence": ["Fmaj7", "G7", "Cmaj9"],
    "gains": {
        "intro":   {"pad": 0.80, "bass": 0.78, "piano": 0.60, "pulse": 0.00},
        "body":    {"pad": 0.90, "bass": 0.88, "piano": 0.96, "pulse": 0.55},
        "body2":   {"pad": 0.95, "bass": 0.92, "piano": 1.02, "pulse": 0.68},
        "body3":   {"pad": 1.00, "bass": 0.96, "piano": 1.08, "pulse": 0.80},
        "climax":  {"pad": 1.05, "bass": 1.00, "piano": 1.12, "pulse": 0.90},
        "endcard": {"pad": 1.00, "bass": 0.95, "piano": 0.98, "pulse": 0.00},
    },
    "levels": {"pad": 0.055, "bass": 0.20, "piano": 0.30, "pulse": 0.15},
    "piano_density": {"intro": 0.25, "body": 0.55, "body2": 0.70, "body3": 0.85,
                      "climax": 1.00, "endcard": 0.40},
    "pulse_beats": {
        "intro": [], "body": [0.0], "body2": [0.0, 2.0],
        "body3": [0.0, 2.0], "climax": [0.0, 1.5, 2.5], "endcard": [],
    },
    "reverb": {"decay": 2.6, "predelay": 0.026,
               "wet": {"piano": 0.30, "pad": 0.34, "pulse": 0.14}},
    "mix": {
        "bed_under_vo_db": -19.0,
        "duck_depth": 0.82,
        "attack_ms": 25.0,
        "release_ms": 420.0,
        "lookahead_ms": 30.0,
        "speech_dip": 0.40,
        "speech_band_hz": [900.0, 4000.0],
        "highpass_hz": 70.0,
        "mono_below_hz": 120.0,
        "soft_clip": 0.92,
    },
}


def _merge(base: dict, over: dict) -> dict:
    out = copy.deepcopy(base)
    for k, v in over.items():
        if isinstance(v, dict) and isinstance(out.get(k), dict):
            out[k] = _merge(out[k], v)
        else:
            out[k] = copy.deepcopy(v)
    return out


def _preset(name: str, **over) -> dict:
    p = _merge(BASE_PRESET, over)
    p["style"] = name
    return p


PRESETS: dict[str, dict] = {
    "warm-ambient": _preset("warm-ambient"),
    "warm-acoustic": _preset(
        "warm-acoustic", bpm=84.0,
        prog_a=["Cadd9", "G/B", "Am7", "Fmaj7", "Cadd9", "G/B", "Fmaj7", "G6"],
        prog_b=["Am7", "Fmaj7", "Cadd9", "G6", "Am7", "Fmaj7", "Dm7", "G7sus4"],
        levels={"pad": 0.048, "bass": 0.19, "piano": 0.34, "pulse": 0.10},
        reverb={"decay": 2.2},
    ),
    "wellness": _preset(
        "wellness", bpm=88.0,
        prog_a=["Cadd9", "G/B", "Am7", "Fmaj7", "Cadd9", "G6", "Fmaj7", "G6"],
        prog_b=["Am7", "Fmaj7", "Cadd9", "G6", "Am7", "Fmaj7", "Dm7", "Gsus4"],
        levels={"pad": 0.065, "bass": 0.19, "piano": 0.26, "pulse": 0.09},
        reverb={"decay": 2.8},
    ),
    "editorial": _preset(
        "editorial", bpm=96.0,
        prog_a=["Am7", "Fmaj7", "Cmaj7", "G6", "Am7", "Fmaj7", "Dm7", "G7sus4"],
        prog_b=["Cmaj7", "Em7", "Fmaj7", "G6", "Am7", "Fmaj7", "Dm7", "G7"],
        gains={"body": {"pulse": 0.45}, "body2": {"pulse": 0.65}, "body3": {"pulse": 0.8}},
    ),
    "deadpan": _preset(
        "deadpan", bpm=108.0,
        prog_a=["Cmaj7", "Am7", "Fmaj7", "G7", "Cmaj7", "Am7", "Dm7", "G7"],
        prog_b=["Cmaj7", "Am7", "Dm7", "G7", "Em7", "Am7", "Dm7", "G7"],
        levels={"pad": 0.045, "bass": 0.20, "piano": 0.22, "pulse": 0.18},
        piano_density={"intro": 0.20, "body": 0.40, "body2": 0.50, "body3": 0.70, "climax": 0.80},
        reverb={"decay": 1.7},
    ),
    "tech": _preset(
        "tech", bpm=100.0,
        prog_a=["Dm7", "G7", "Cmaj9", "Am7", "Dm7", "G7", "Em7", "Am7"],
        prog_b=["Fmaj7", "G6", "Em7", "Am7", "Dm7", "G7", "Cmaj9", "Cmaj7"],
        levels={"pad": 0.05, "bass": 0.22, "piano": 0.24, "pulse": 0.22},
        reverb={"decay": 1.9},
    ),
    "noir": _preset(
        "noir", bpm=68.0,
        prog_a=["Am9", "Fmaj7", "Dm9", "E7", "Am9", "Fmaj7", "Dm7", "E7sus4"],
        prog_b=["Dm9", "E7", "Am9", "Fmaj7", "Dm9", "E7", "Am7", "E7sus4"],
        cadence=["Fmaj7", "E7", "Am9"],
        levels={"pad": 0.07, "bass": 0.24, "piano": 0.28, "pulse": 0.10},
        piano_density={"intro": 0.20, "body": 0.45, "body2": 0.55, "body3": 0.70, "climax": 0.90},
        reverb={"decay": 3.0},
    ),
    "whimsical": _preset(
        "whimsical", bpm=116.0,
        prog_a=["Cadd9", "Fadd9", "Cadd9", "G6", "Cadd9", "Fmaj7", "Dm7", "G7"],
        prog_b=["Fmaj7", "G6", "Em7", "Am7", "Dm7", "G7", "Cadd9", "G6"],
        levels={"pad": 0.045, "bass": 0.18, "piano": 0.26, "pulse": 0.18},
        piano_density={"intro": 0.30, "body": 0.65, "body2": 0.75, "body3": 0.85, "climax": 1.0},
        reverb={"decay": 1.8},
    ),
    "comic": _preset(
        "comic", bpm=120.0,
        prog_a=["Cmaj7", "Dm7", "G7", "Cmaj7", "Fmaj7", "Dm7", "G7", "Cmaj7"],
        prog_b=["C6", "Am7", "Dm7", "G7", "C6", "Fmaj7", "Dm7", "G7"],
        levels={"pad": 0.04, "bass": 0.18, "piano": 0.24, "pulse": 0.22},
        reverb={"decay": 1.6},
    ),
    "chat": _preset(
        "chat", bpm=104.0,
        prog_a=["Fmaj7", "G6", "Em7", "Am7", "Fmaj7", "G6", "Cmaj9", "Cmaj7"],
        prog_b=["Cmaj7", "Am7", "Fmaj7", "G6", "Fmaj7", "G6", "Em7", "Am7"],
        levels={"pad": 0.05, "bass": 0.20, "piano": 0.27, "pulse": 0.19},
        reverb={"decay": 2.0},
    ),
    "blocky": _preset(
        "blocky", bpm=112.0,
        prog_a=["Cmaj7", "Em7", "Am7", "G6", "Fmaj7", "Cmaj7", "Dm7", "G7"],
        prog_b=["Cmaj7", "G6", "Am7", "Em7", "Fmaj7", "Cmaj7", "Dm7", "G7"],
        levels={"pad": 0.05, "bass": 0.20, "piano": 0.25, "pulse": 0.21},
        reverb={"decay": 1.8},
    ),
    "story": _preset(
        "story", bpm=80.0,
        prog_a=["Am7", "Fmaj7", "Cmaj9", "G6", "Am7", "Fmaj7", "Dm7", "E7sus4"],
        prog_b=["Cadd9", "G/B", "Am7", "Fmaj7", "Cadd9", "G/B", "Fmaj7", "G6"],
        levels={"pad": 0.065, "bass": 0.22, "piano": 0.28, "pulse": 0.10},
        reverb={"decay": 2.9},
    ),
    "diagram": _preset(
        "diagram", bpm=92.0,
        prog_a=["Cmaj7", "Dm7", "Em7", "Fmaj7", "Cmaj7", "Dm7", "G7", "Cmaj7"],
        prog_b=["Fmaj7", "G6", "Em7", "Am7", "Dm7", "G7", "Cmaj7", "Cmaj7"],
        levels={"pad": 0.05, "bass": 0.19, "piano": 0.26, "pulse": 0.15},
        piano_density={"intro": 0.35, "body": 0.60, "body2": 0.70, "body3": 0.80, "climax": 1.0},
        reverb={"decay": 1.9},
    ),
    "mech": _preset(
        "mech", bpm=98.0,
        prog_a=["Dm7", "Em7", "Fmaj7", "G7", "Dm7", "Em7", "Am7", "G7"],
        prog_b=["Dm7", "G7", "Cmaj7", "Am7", "Dm7", "G7", "Cmaj9", "G7"],
        levels={"pad": 0.05, "bass": 0.22, "piano": 0.24, "pulse": 0.22},
        reverb={"decay": 1.8},
    ),
}

# Brand-kit `audio.bed` moods → engine preset names.
PRESET_ALIASES = {
    "default": "warm-ambient",
    "premium-corporate-tech": "warm-ambient",
    "corporate-tech": "warm-ambient",
    "cinematic": "warm-ambient",
    "curious-minimal": "diagram",
    "clean-upbeat": "editorial",
    "playful-synth": "whimsical",
    "light-uptempo": "wellness",
    "synth-tense": "noir",
}


def list_presets() -> list[str]:
    return sorted(PRESETS.keys())


def resolve_preset(name) -> dict:
    """Return a full preset dict for a preset name, alias, or custom dict."""
    if isinstance(name, dict):
        p = _merge(BASE_PRESET, name)
        p["style"] = name.get("style", "custom")
        return p
    key = str(name or "warm-ambient").strip().lower()
    if key in PRESETS:
        return copy.deepcopy(PRESETS[key])
    if key in PRESET_ALIASES:
        return copy.deepcopy(PRESETS[PRESET_ALIASES[key]])
    print(f"[mix] WARNING: unknown style '{name}' — using warm-ambient", file=sys.stderr)
    return copy.deepcopy(PRESETS["warm-ambient"])


# --------------------------------------------------------------------------- dsp helpers
def _fft_filter(x, lowcut=None, highcut=None, low_order=2, high_order=4):
    """Zero-phase Butterworth-magnitude LP/HP/BP filter along axis 0."""
    x = np.asarray(x, dtype=np.float64)
    n = x.shape[0]
    if n < 16:
        return x
    X = np.fft.rfft(x, axis=0)
    f = np.fft.rfftfreq(n, 1.0 / SR)
    H = np.ones_like(f)
    if highcut is not None:
        H *= 1.0 / (1.0 + (f / highcut) ** high_order)
    if lowcut is not None:
        with np.errstate(divide="ignore", invalid="ignore"):
            r = (f / lowcut) ** low_order
        H *= r / (1.0 + r)
    if x.ndim == 2:
        H = H[:, None]
    return np.fft.irfft(X * H, n=n, axis=0)


def _next_pow2(n):
    p = 1
    while p < n:
        p <<= 1
    return p


def _convolve_stereo(x, ir):
    """Stereo convolution via FFT; returns the first len(x) samples."""
    n = x.shape[0]
    L = _next_pow2(n + ir.shape[0] - 1)
    out = np.zeros_like(x, dtype=np.float64)
    for ch in (0, 1):
        X = np.fft.rfft(x[:, ch], L)
        I = np.fft.rfft(ir[:, ch], L)
        out[:, ch] = np.fft.irfft(X * I, L)[:n]
    return out


def make_reverb_ir(rng, decay=2.6, predelay=0.026):
    """Synthetic stereo hall impulse response (decaying filtered noise + early taps)."""
    n = int(decay * SR)
    t = np.arange(n) / SR
    pre = int(predelay * SR)
    ir = np.zeros((n + pre, 2), dtype=np.float64)
    for ch in (0, 1):
        noise = rng.standard_normal(n)
        env = np.exp(-t / (decay * 0.24))
        early = np.zeros(n)
        for k in range(6):
            pos = int((0.007 + 0.013 * k + 0.004 * ch) * SR)
            if pos < n:
                early[pos] += (0.72 ** k) * (1.0 if k % 2 == 0 else -1.0)
        tail = noise * env * 0.26 + early * 0.22
        tail = _fft_filter(tail, lowcut=200.0, highcut=4200.0, low_order=2, high_order=2)
        tail *= np.clip(t / 0.005, 0, 1) * np.clip((t[-1] - t) / 0.08, 0, 1)
        ir[pre:pre + n, ch] = tail
    ir /= (np.sqrt(np.sum(ir ** 2, axis=0, keepdims=True)) + 1e-9)
    return ir


def midi_hz(n):
    return 440.0 * (2.0 ** ((n - 69) / 12.0))


def tone(freq, dur, attack=0.005, decay=0.2, amp=1.0, harm=0.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = np.sin(2 * np.pi * freq * t) + harm * np.sin(4 * np.pi * freq * t)
    return amp * s * np.minimum(t / max(attack, 1e-4), 1.0) * np.exp(-t / max(decay, 1e-4))


def mixsum(*arrs):
    m = max(len(a) for a in arrs)
    out = np.zeros(m)
    for a in arrs:
        out[:len(a)] += a
    return out


def lowpass(x, k):
    if k <= 1:
        return x
    return np.convolve(x, np.ones(k) / k, mode="same")


# --------------------------------------------------------------------------- SFX
def sfx_make(kind, rng):
    """Synthesise one UI sound effect (soft, rounded timbres; no harsh highs)."""
    if kind == "pop":
        n = int(0.20 * SR); t = np.arange(n) / SR; f = 420 + 250 * np.exp(-t / 0.04)
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.07) * 0.55 * np.minimum(t / 0.004, 1.0)
    if kind == "click":
        return mixsum(tone(880, 0.045, 0.002, 0.010, 0.32), tone(1760, 0.03, 0.002, 0.007, 0.1))
    if kind == "tick":
        return mixsum(tone(720, 0.04, 0.003, 0.012, 0.22), tone(1080, 0.03, 0.003, 0.008, 0.05))
    if kind == "key":
        n = int(0.05 * SR); t = np.arange(n) / SR
        x = rng.standard_normal(n)
        thock = np.sin(2 * np.pi * 210 * t) * np.exp(-t / 0.012) * 0.35
        return (lowpass(x, 5) * 0.5 + thock) * np.exp(-t / 0.016) * 0.5
    if kind == "buzz":
        out = np.zeros(int(0.52 * SR))
        for k in (0, 1):
            n = int(0.16 * SR); t = np.arange(n) / SR
            s = np.sin(2 * np.pi * 138 * t) * (0.65 + 0.35 * np.sin(2 * np.pi * 34 * t))
            s *= np.sin(np.pi * t / 0.16) ** 0.7 * 0.42
            i0 = int((0.02 + k * 0.26) * SR)
            out[i0:i0 + n] += s
        return out
    if kind == "notify":
        out = np.zeros(int(1.1 * SR))
        for i, f in enumerate([659.25, 880.0]):
            s = tone(f, 0.7, 0.008, 0.22, 0.26)
            k = int(i * 0.105 * SR); n = min(len(s), len(out) - k)
            out[k:k + n] += s[:n]
        return out
    if kind == "ding":
        return mixsum(tone(659.25, 1.0, 0.008, 0.30, 0.40), tone(987.77, 1.0, 0.008, 0.24, 0.20),
                      tone(1318.51, 1.0, 0.008, 0.18, 0.09))
    if kind == "chime":
        out = np.zeros(int(2.0 * SR))
        for i, f in enumerate([523.25, 659.25, 783.99, 1046.5]):
            s = tone(f, 1.7, 0.012, 0.55, 0.30)
            k = int(i * 0.11 * SR); n = min(len(s), len(out) - k)
            out[k:k + n] += s[:n]
        return out * 0.72
    if kind == "confirm":
        out = np.zeros(int(1.3 * SR))
        for i, f in enumerate([659.25, 880.0, 1046.5]):
            s = tone(f, 1.0, 0.008, 0.32, 0.32)
            k = int(i * 0.085 * SR); n = min(len(s), len(out) - k)
            out[k:k + n] += s[:n]
        return out * 0.85
    if kind == "thud":
        return mixsum(tone(78, 0.45, 0.008, 0.15, 0.75), tone(48, 0.55, 0.008, 0.2, 0.5))
    if kind == "whoosh":
        dur = 0.8; n = int(dur * SR); x = rng.standard_normal(n); y = np.zeros(n); low = band = 0.0
        for i in range(n):
            u = i / max(n - 1, 1); fc = 180 * (2300 / 180) ** u; f = 2 * math.sin(math.pi * fc / SR)
            high = x[i] - low - 1.0 * band; band += f * high; low += f * band; y[i] = band
        y /= (np.max(np.abs(y)) + 1e-9)
        return 0.5 * y * (np.sin(np.pi * np.arange(n) / n) ** 1.7)
    if kind == "rise":
        dur = 0.85; n = int(dur * SR); t = np.arange(n) / SR
        return np.sin(2 * np.pi * (160 + 360 * t / dur) * t) * (t / dur) ** 2.3 * 0.24
    if kind == "stamp":
        return mixsum(tone(70, 0.35, 0.004, 0.10, 0.8), tone(165, 0.15, 0.003, 0.04, 0.36))
    if kind == "swipe":
        n = int(0.35 * SR); t = np.arange(n) / SR
        x = rng.standard_normal(n)
        env = np.sin(np.pi * t / 0.35) ** 2
        return lowpass(x, 10) * env * 0.55
    if kind == "boom":
        n = int(0.9 * SR); t = np.arange(n) / SR; f = 48 + 65 * np.exp(-t / 0.05)
        return np.tanh((np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.28) + rng.standard_normal(n) * np.exp(-t / 0.012) * 0.3) * 1.5) * 0.8
    if kind == "boing":
        n = int(0.32 * SR); t = np.arange(n) / SR; f = 240 + 160 * np.sin(2 * np.pi * 6 * t) * np.exp(-t / 0.12)
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.11) * 0.6
    return tone(440, 0.1)


# --------------------------------------------------------------------------- instruments
_CACHE = {}


def _cached(key, build):
    if key not in _CACHE:
        _CACHE[key] = np.asarray(build(), dtype=np.float32)
    return _CACHE[key]


def fm_keys(freq, dur, vel=0.6, bright=1.0):
    """Warm FM electric-piano / felt-Rhodes note with velocity-dependent brightness.
    Returns a unit-peak mono waveform (amplitude is applied at placement)."""
    key = ("fm", round(freq, 2), round(dur, 2), round(vel, 2), round(bright, 2))

    def build():
        n = int(dur * SR)
        t = np.arange(n) / SR
        f = float(freq)
        v = max(0.15, vel)
        idx = (0.35 + 0.70 * v) * bright * (0.35 + 0.65 * np.exp(-t / 0.28))
        body = 0.72 * np.sin(2 * np.pi * f * t + idx * np.sin(2 * np.pi * f * t))
        f2 = f * 1.0017
        body += 0.26 * np.sin(2 * np.pi * f2 * t + 0.4 + idx * 0.8 * np.sin(2 * np.pi * f2 * t))
        br = min(1.25, v * bright)
        s = body.copy()
        decay_scale = 1.0 / (0.85 + 0.35 * dur)
        base = 0.70 + 0.30 * br
        for h in range(2, 11):
            if h * f > 7000:
                break
            w = (1.0 / (h ** 1.05)) * (base ** (0.55 * (h - 1)))
            s += w * np.sin(2 * np.pi * f * h * (1 + 0.00012 * h * h) * t + 0.37 * h) * np.exp(-t * (0.28 + 0.11 * h) * decay_scale)
        tine = 0.10 * v * np.sin(2 * np.pi * 4 * f * t + 0.7 * np.exp(-t / 0.02) * np.sin(2 * np.pi * 11 * f * t)) * np.exp(-t / 0.05)
        s += tine
        env = np.minimum(t / 0.007, 1.0) * np.exp(-t / (0.9 + 0.5 * dur))
        rel = min(n, int(min(0.6, dur * 0.35) * SR))
        if rel > 0:
            env[-rel:] *= np.linspace(1.0, 0.0, rel) ** 1.5
        s *= env
        cutoff = 2000.0 + 2600.0 * min(1.2, v * bright)
        s = _fft_filter(s, highcut=cutoff, high_order=2)
        return s * (0.55 / (np.max(np.abs(s)) + 1e-9))

    return _cached(key, build)


def pad_tone(freq, dur, phase=0.0, cutoff=2200.0):
    """Warm filtered additive pad voice with slow envelope."""

    def build():
        n = int(dur * SR)
        t = np.arange(n) / SR
        s = np.zeros(n)
        maxh = max(1, min(10, int(cutoff / max(freq, 1e-3))))
        for h in range(1, maxh + 1):
            w = 1.0 / (h ** 1.35)
            if h % 2 == 0:
                w *= 0.55
            s += w * np.sin(2 * np.pi * freq * h * t + phase * h * 0.9 + 0.15 * h)
        s *= 0.86 + 0.14 * np.sin(2 * np.pi * 0.07 * t + phase)
        atk = min(1.6, dur * 0.3)
        rel = min(2.2, dur * 0.35)
        env = np.clip(t / atk, 0, 1) ** 1.4 * np.clip((dur - t) / rel, 0, 1) ** 1.4
        s *= env
        return s * (0.55 / (np.max(np.abs(s)) + 1e-9))

    key = ("pad", round(freq, 2), round(dur, 2), round(phase, 2))
    return _cached(key, build)


def bass_tone(freq, dur):
    key = ("bass", round(freq, 2), round(dur, 2))

    def build():
        n = int(dur * SR)
        t = np.arange(n) / SR
        s = np.sin(2 * np.pi * freq * t) * 0.9 + 0.08 * np.sin(2 * np.pi * 2 * freq * t + 0.3) + 0.03 * np.sin(2 * np.pi * 3 * freq * t)
        env = np.clip(t / 0.25, 0, 1) * np.clip((dur - t) / 0.55, 0, 1)
        s *= env
        return s * (0.55 / (np.max(np.abs(s)) + 1e-9))

    return _cached(key, build)


def pulse_tone(freq, dur, vel=0.5):
    key = ("pulse", round(freq, 2), round(dur, 2), round(vel, 2))

    def build():
        n = int(dur * SR)
        t = np.arange(n) / SR
        s = np.sin(2 * np.pi * freq * t) + 0.26 * np.sin(2 * np.pi * 2 * freq * t + 0.4) + 0.09 * np.sin(2 * np.pi * 3 * freq * t)
        env = np.minimum(t / 0.012, 1.0) * np.exp(-t / (0.10 + 0.08 * vel))
        s = _fft_filter(s * env, highcut=780.0, high_order=2)
        return s * (0.55 / (np.max(np.abs(s)) + 1e-9))

    return _cached(key, build)


# --------------------------------------------------------------------------- sections
ROLE_FALLBACKS = {
    "body2": ("body2", "body"),
    "body3": ("body3", "body2", "body"),
}


def role_gain(preset: dict, role: str, stem: str) -> float:
    gains = preset["gains"]
    for r in ROLE_FALLBACKS.get(role, (role,)) + ("body",):
        if r in gains and stem in gains[r]:
            return float(gains[r][stem])
    return float(gains["body"].get(stem, 0.0))


def normalize_sections(sections, dur, endcard_at=None):
    """Sort/trim scene sections and append an endcard section when requested."""
    norm = []
    for s in sections or []:
        st = max(0.0, min(dur, float(s.get("start", 0.0))))
        en = max(st, min(dur, float(s.get("end", dur))))
        if en - st > 1e-3:
            norm.append({"id": s.get("id") or s.get("role") or f"s{len(norm) + 1}",
                         "role": s.get("role") or "body", "start": st, "end": en})
    norm.sort(key=lambda s: s["start"])
    if not norm:
        norm = [{"id": "main", "role": "body", "start": 0.0, "end": dur}]
    # explicit endcard section?
    ec = next((s for s in norm if s["role"] == "endcard"), None)
    if ec is None and endcard_at is not None and 0.5 < float(endcard_at) < dur:
        ec_start = float(endcard_at)
        kept = []
        for s in norm:
            if s["start"] >= ec_start - 1e-6:
                continue
            if s["end"] > ec_start:
                s = dict(s, end=ec_start)
            kept.append(s)
        norm = kept + [{"id": "endcard", "role": "endcard", "start": ec_start, "end": dur}]
        ec = norm[-1]
    return norm, (ec["start"] if ec else None)


def role_at(sections, t):
    role = sections[0]["role"]
    for s in sections:
        if s["start"] <= t + 1e-9:
            role = s["role"]
        else:
            break
    return role


# --------------------------------------------------------------------------- bed
def build_bed(N, dur, rng, preset, sections, endcard_at=None):
    """Scene-aware procedural underscore. Returns (bed (N,2), stems dict, reverb IR)."""
    T = np.arange(N) / SR
    stems = {k: np.zeros((N, 2), dtype=np.float32) for k in ("pad", "piano", "bass", "pulse")}
    levels = preset["levels"]
    density = preset["piano_density"]
    pulse_beats = preset["pulse_beats"]
    bpm = float(preset["bpm"])
    bar = 4.0 * 60.0 / bpm

    def add(stem, sig, t, amp=1.0, pan=0.0):
        i0 = int(round(t * SR))
        if i0 >= N:
            return
        if i0 < 0:
            sig = sig[-i0:]
            i0 = 0
        n = min(len(sig), N - i0)
        if n <= 0:
            return
        ang = (pan + 1.0) * math.pi / 4.0
        l = math.sqrt(2.0) * math.cos(ang) * amp
        r = math.sqrt(2.0) * math.sin(ang) * amp
        stems[stem][i0:i0 + n, 0] += np.asarray(sig[:n], dtype=np.float32) * l
        stems[stem][i0:i0 + n, 1] += np.asarray(sig[:n], dtype=np.float32) * r

    # Bar-level chord plan; force cadence into the end card.
    prog_a, prog_b = preset["prog_a"], preset["prog_b"]
    cadence = preset["cadence"]
    k_end = max(2, int(round(endcard_at / bar))) if endcard_at else None
    nbar = int(math.ceil(dur / bar)) + 1
    plan = []
    for k in range(nbar):
        if k_end is not None:
            if k == k_end - 2:
                name = cadence[0]
            elif k == k_end - 1:
                name = cadence[1]
            elif k == k_end:
                name = cadence[2]
            elif k > k_end:
                name = None
            else:
                prog = prog_a if (k // 8) % 2 == 0 else prog_b
                name = prog[k % 8]
        else:
            prog = prog_a if (k // 8) % 2 == 0 else prog_b
            name = prog[k % 8]
        plan.append(name)

    piano_base = float(levels["piano"])
    for k, name in enumerate(plan):
        if not name:
            continue
        t0 = k * bar
        if t0 >= dur - 0.25:
            break
        ch = CHORDS[name]
        role = role_at(sections, min(t0 + 0.05, dur - 1e-3))
        den = float(density.get(role, density.get("body", 0.55)))
        is_final = k_end is not None and k == k_end

        # --- pad
        pad_dur = max(1.0, min(dur - t0, 6.0) if is_final else min(dur - t0, bar + 1.8))
        pad_notes = (ch["pad"] + [ch["roll"][-1]]) if is_final else ch["pad"]
        for j, m in enumerate(pad_notes):
            f = midi_hz(m)
            for side, det, pan in ((0, 0.9986, -0.38 + 0.12 * j), (1, 1.0014, 0.38 - 0.12 * j)):
                w = pad_tone(f * det, pad_dur, phase=0.35 * j + 0.5 * side)
                add("pad", w, t0 - 0.25, amp=levels["pad"] * (1.15 if is_final else 1.0), pan=pan)

        # --- bass
        b_dur = max(1.2, min(4.5, dur - t0 + 0.6) if is_final else max(1.2, min(bar + 0.25, dur - t0 + 0.4)))
        add("bass", bass_tone(midi_hz(ch["bass"]), b_dur), t0 + 0.02, amp=levels["bass"], pan=0.0)

        # --- pulse
        beats = [] if is_final else pulse_beats.get(role, pulse_beats.get("body", []))
        if beats:
            pulse_f = midi_hz(ch["bass"] + 24)
            for b in beats:
                add("pulse", pulse_tone(pulse_f, 0.55, vel=0.5),
                    t0 + b + 0.03 + rng.uniform(-0.006, 0.006), amp=levels["pulse"], pan=-0.18)

        # --- piano
        if is_final:
            final_notes = ch["pad"] + ch["roll"][-2:]
            for j, m in enumerate(final_notes):
                tj = t0 + 0.12 + j * 0.075 + rng.uniform(-0.006, 0.006)
                w = fm_keys(midi_hz(m), 5.8, vel=0.62 + 0.02 * j, bright=0.95)
                add("piano", w, tj, amp=piano_base * 0.70, pan=-0.24 + 0.10 * j)
            continue

        roll = ch["roll"]
        if den < 0.35:
            if k % 2 == 0:
                m = roll[0] if k % 4 == 0 else roll[2]
                add("piano", fm_keys(midi_hz(m), 3.4, vel=0.34, bright=0.8),
                    t0 + 0.35 + rng.uniform(-0.01, 0.01), amp=piano_base * 0.73, pan=0.12)
        else:
            notes = list(roll) if den < 0.95 else (list(roll) + [roll[-1] + 12])
            vel0 = 0.36 + 0.24 * den
            for j, m in enumerate(notes):
                tj = t0 + 0.06 + j * (0.038 + 0.004 * (j % 2)) + rng.uniform(-0.007, 0.007)
                vel = vel0 + 0.05 * math.sin(1.7 * j + k)
                w = fm_keys(midi_hz(m), 3.1, vel=vel, bright=0.92 + 0.06 * vel)
                add("piano", w, tj, amp=piano_base * max(0.6, 1.0 - 0.05 * j), pan=-0.26 + 0.13 * j)

            if den >= 0.8 or k % 2 == 1:
                for j, m in enumerate(ch["motif"]):
                    tj = t0 + 1.72 + j * 0.40 + rng.uniform(-0.008, 0.008)
                    vel = 0.38 + (0.06 if den >= 0.8 else 0.0)
                    w = fm_keys(midi_hz(m), 2.9, vel=vel, bright=0.85)
                    add("piano", w, tj, amp=piano_base * 0.77, pan=0.24 if j == 0 else -0.20)

            if den >= 0.75 and k % 2 == 0:
                for j, m in enumerate(roll[:4]):
                    tj = t0 + 0.55 + j * 0.42 + rng.uniform(-0.006, 0.006)
                    w = fm_keys(midi_hz(m), 2.3, vel=0.36, bright=0.8)
                    add("piano", w, tj, amp=piano_base * 0.57, pan=-0.20 + 0.13 * j)

    # Smooth per-section gain curves for each stem
    marks = [(sections[0]["role"], 0.0)] + [(s["role"], s["start"]) for s in sections[1:]]
    for stem in stems:
        ts, vs = [0.0], [role_gain(preset, marks[0][0], stem)]
        for i in range(1, len(marks)):
            b = marks[i][1]
            prev = role_gain(preset, marks[i - 1][0], stem)
            nxt = role_gain(preset, marks[i][0], stem)
            ts += [max(0.0, b - 0.45), min(dur, b + 0.45)]
            vs += [prev, nxt]
        curve = np.interp(T, ts, vs).astype(np.float32)
        stems[stem] *= curve[:, None]

    # Reverb send (keys + pad + a touch of pulse)
    rv = preset["reverb"]
    ir = make_reverb_ir(rng, decay=float(rv["decay"]), predelay=float(rv.get("predelay", 0.026)))
    wet_cfg = rv["wet"]
    send = (stems["piano"].astype(np.float64) * float(wet_cfg.get("piano", 0.30)) +
            stems["pad"].astype(np.float64) * float(wet_cfg.get("pad", 0.34)) +
            stems["pulse"].astype(np.float64) * float(wet_cfg.get("pulse", 0.14)))
    wet = _convolve_stereo(send, ir)
    bed = (stems["pad"] + stems["piano"] + stems["bass"] + stems["pulse"]).astype(np.float64) + wet

    # Clean low end: gentle high-pass + mono below cutoff
    mcfg = preset["mix"]
    bed = _fft_filter(bed, lowcut=float(mcfg.get("highpass_hz", 70.0)), low_order=2)
    low_hz = float(mcfg.get("mono_below_hz", 120.0))
    if low_hz > 0:
        low = _fft_filter(bed, highcut=low_hz, high_order=4)
        bed = (bed - low) + low.mean(axis=1, keepdims=True)

    # Fade in / ring out
    fi = min(1.5, dur * 0.2)
    fo = min(2.8, dur * 0.25)
    if fi > 0:
        bed *= (np.clip(T / fi, 0, 1) ** 1.2)[:, None]
    if fo > 0:
        bed *= (np.clip((dur - T) / fo, 0, 1) ** 1.4)[:, None]
    return bed, stems, ir


# --------------------------------------------------------------------------- external music
def _loop_to_length(x, N, xf=1200):
    if len(x) == 0:
        raise ValueError("empty audio")
    if len(x) >= N:
        return x[:N]
    out = x.copy()
    while len(out) < N:
        if len(out) >= xf and len(x) >= xf:
            a = len(out) - xf
            fade = np.linspace(0.0, 1.0, xf)[:, None]
            out[a:] = out[a:] * (1.0 - fade) + x[:xf] * fade
            out = np.concatenate([out, x[xf:]], axis=0)
        else:
            out = np.concatenate([out, x], axis=0)
    return out[:N]


def prepare_external_music(path, N, dur):
    """Decode a real music file, loop/trim to length and apply gentle fades."""
    raw = read_audio(path)
    bed = _loop_to_length(raw, N).astype(np.float64).copy()
    fi = min(int(0.6 * SR), max(0, N // 4))
    fo = min(int(2.5 * SR), max(0, N // 3))
    if fi > 0:
        bed[:fi] *= np.linspace(0.0, 1.0, fi)[:, None]
    if fo > 0:
        bed[-fo:] *= (np.linspace(1.0, 0.0, fo) ** 1.3)[:, None]
    return bed


def find_music(root: Path, option: str | None = "auto"):
    """Resolve the music option: 'auto' | 'none' | explicit path."""
    opt = "auto" if option is None else str(option)
    if opt.lower() == "none":
        return None
    if opt.lower() != "auto":
        p = Path(opt)
        if not p.is_absolute():
            cand = root / p
            if cand.is_file():
                p = cand
        if not p.is_file():
            raise SystemExit(f"ERROR: music file not found: {option}")
        return p
    for rel in ("audio/music", "music", "audio"):
        d = root / rel
        if not d.is_dir():
            continue
        for stem in ("bed", "music", "track"):
            for ext in MUSIC_EXTS:
                f = d / f"{stem}.{ext}"
                if f.is_file():
                    return f
    d = root / "audio" / "music"
    if d.is_dir():
        for f in sorted(d.iterdir()):
            if f.is_file() and f.suffix.lower().lstrip(".") in MUSIC_EXTS:
                return f
    return None


# --------------------------------------------------------------------------- file io
def write_wav(path, arr):
    arr = np.asarray(arr, dtype=np.float32)
    if arr.ndim == 1:
        arr = np.stack([arr, arr], axis=1)
    arr = np.clip(arr, -1, 1)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((arr * 32767).astype(np.int16).tobytes())


def read_wav_mono_2ch(path):
    """Read a 16-bit 48 kHz stereo WAV as (N,2) float32 (kept for legacy callers)."""
    with wave.open(str(path), "rb") as w:
        sr = w.getframerate(); ch = w.getnchannels(); nf = w.getnframes()
        data = np.frombuffer(w.readframes(nf), dtype=np.int16).astype(np.float32) / 32768.0
        data = data.reshape(-1, ch)
        if ch == 1:
            data = np.repeat(data, 2, axis=1)
        elif ch > 2:
            data = data[:, :2]
        if sr != SR:
            raise RuntimeError(f"{path}: expected {SR} Hz, got {sr}")
        if ch < 2:
            data = np.repeat(data, 2, axis=1) if ch == 1 else data
        return data.astype(np.float32)


def read_audio(path):
    """Decode any audio file to 48 kHz stereo float32 via FFmpeg."""
    cmd = ["ffmpeg", "-v", "error", "-i", str(path), "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"]
    raw = subprocess.check_output(cmd)
    data = np.frombuffer(raw, dtype=np.float32).reshape(-1, 2)
    return data.astype(np.float32)


# --------------------------------------------------------------------------- ducking + metrics
def duck_envelope(vo, preset):
    """Lookahead sidechain envelope (0..1) from the VO buffer."""
    N = vo.shape[0]
    m = preset["mix"]
    step = 240  # 5 ms blocks
    nb = N // step
    env = np.abs(vo[:nb * step]).reshape(nb, step, 2).max(axis=(1, 2)) if nb > 0 else np.zeros(0)
    thr = max(0.008, float(np.percentile(env, 90)) * 0.02) if env.size else 0.008
    active = env > thr
    la = int(round(float(m.get("lookahead_ms", 30.0)) * SR / 1000.0 / step))
    if la > 0 and active.any():
        ext = active.copy()
        for d in range(1, la + 1):
            ext[:-d] |= active[d:]
        active = ext
    blk = step / SR
    a_att = 1.0 - math.exp(-blk / max(1e-3, float(m.get("attack_ms", 25.0)) / 1000.0))
    a_rel = 1.0 - math.exp(-blk / max(1e-3, float(m.get("release_ms", 420.0)) / 1000.0))
    duck_b = np.zeros(nb, dtype=np.float64)
    g = 0.0
    for i in range(nb):
        tgt = 1.0 if active[i] else 0.0
        g += (tgt - g) * (a_att if tgt > g else a_rel)
        duck_b[i] = g
    return np.interp(np.arange(N), (np.arange(nb) + 0.5) * step, duck_b) if nb > 0 else np.zeros(N)


def spectral_metrics(x, sr=SR):
    """Spectral centroid, high-band (2–5 kHz) and low-band (60–400 Hz) energy ratios."""
    mono = np.asarray(x, dtype=np.float64)
    if mono.ndim == 2:
        mono = mono.mean(axis=1)
    if len(mono) > 180 * sr:
        mono = mono[:180 * sr]
    X = np.fft.rfft(mono)
    p = np.abs(X) ** 2
    f = np.fft.rfftfreq(len(mono), 1.0 / sr)
    tot = float(p.sum()) + 1e-18
    return {
        "centroidHz": round(float((p * f).sum() / tot), 1),
        "highBandRatio": round(float(p[(f >= 2000.0) & (f <= 5000.0)].sum() / tot), 4),
        "lowBandRatio": round(float(p[(f >= 60.0) & (f <= 400.0)].sum() / tot), 4),
    }


# --------------------------------------------------------------------------- mix / master
def _read_or_measure(path):
    return read_audio(path)


def mix_audio(
    vo,
    *,
    sfx=None,
    sections=None,
    dur=None,
    preset="warm-ambient",
    seed=2026,
    energy=1.0,
    sfx_scale=1.0,
    music=None,
    out_dir=None,
    write_stems="bus",
    endcard_at=None,
    bed_under_vo_db=None,
    extra_report=None,
    verbose=True,
):
    """Mix VO + bed (+ SFX), master to -14 LUFS and write stems + audio_report.json.

    `vo`       : (N,2) float array already placed on the timeline.
    `sfx`      : optional (N,2) float array.
    `sections` : list of {id?, role?, start, end}; roles intro/body/body2/body3/climax/endcard.
    `music`    : None → procedural bed; path → external track (ducked, EQ'd, mastered).
    `out_dir`  : directory that receives mix.wav, audio_report.json and stems/.
    Returns the report dict.
    """
    p = resolve_preset(preset)
    out_dir = Path(out_dir) if out_dir else Path("audio")
    out_dir.mkdir(parents=True, exist_ok=True)

    vo = np.asarray(vo, dtype=np.float32)
    if vo.ndim == 1:
        vo = np.stack([vo, vo], axis=1)
    N = int(round(float(dur) * SR)) if dur else vo.shape[0]
    if vo.shape[0] < N:
        vo = np.concatenate([vo, np.zeros((N - vo.shape[0], 2), dtype=np.float32)], axis=0)
    elif vo.shape[0] > N:
        vo = vo[:N]
    dur = float(dur) if dur else N / SR

    if sfx is None:
        sfx = np.zeros((N, 2), dtype=np.float32)
    else:
        sfx = np.asarray(sfx, dtype=np.float32)
        if sfx.ndim == 1:
            sfx = np.stack([sfx, sfx], axis=1)
        if sfx.shape[0] < N:
            sfx = np.concatenate([sfx, np.zeros((N - sfx.shape[0], 2), dtype=np.float32)], axis=0)
        elif sfx.shape[0] > N:
            sfx = sfx[:N]

    secs, ec_at = normalize_sections(sections, dur, endcard_at)
    rng = np.random.default_rng(seed)
    music_path = Path(music) if music else None
    stems_raw = {}
    ir = None

    if music_path is not None:
        bed = prepare_external_music(music_path, N, dur) * energy
        source = "external"
    else:
        bed, stems_raw, ir = build_bed(N, dur, rng, p, secs, ec_at)
        bed = bed * float(energy)
        source = "procedural"

    # ---- ducking + speech-band dynamic dip + auto-gain ----
    m = p["mix"]
    duck = duck_envelope(vo, p)
    depth = float(m.get("duck_depth", 0.82))
    dip = float(m.get("speech_dip", 0.40))
    lo, hi = m.get("speech_band_hz", [900.0, 4000.0])
    bed_f = bed.astype(np.float64)
    speech_band = _fft_filter(bed_f, lowcut=float(lo), highcut=float(hi), low_order=2, high_order=2)
    bed_eq = bed_f - speech_band + speech_band * (1.0 - dip * duck)[:, None]
    bed_after = bed_eq * (1.0 - depth * duck)[:, None]

    target_db = float(m.get("bed_under_vo_db", -19.0) if bed_under_vo_db is None else bed_under_vo_db)
    act = np.abs(vo).max(axis=1) > 0.02
    if act.any():
        vo_rms = float(np.sqrt(np.mean(vo[act].astype(np.float64) ** 2)))
        bed_rms = float(np.sqrt(np.mean(bed_after[act] ** 2)))
        bed_gain = (vo_rms * (10.0 ** (target_db / 20.0))) / (bed_rms + 1e-12) if bed_rms > 0 else 0.0
    else:
        vo_rms = 0.0
        bed_gain = 1.0
    bed_mix = (bed_after * bed_gain).astype(np.float32)
    sfx_mix = (sfx * (1.0 - 0.10 * duck)[:, None] * float(sfx_scale)).astype(np.float32)
    mix = vo * 1.0 + bed_mix + sfx_mix
    soft = float(m.get("soft_clip", 0.92))
    peak_in = float(np.max(np.abs(mix))) + 1e-9
    drive = max(1.0, peak_in / soft)
    mix = np.tanh(mix / drive) * soft

    bed_under_meas = target_db
    if act.any():
        bed_under_meas = 20 * math.log10(
            float(np.sqrt(np.mean(bed_mix[act].astype(np.float64) ** 2))) / (vo_rms + 1e-12) + 1e-12
        )

    # ---- stems ----
    def _rel(path: Path) -> str:
        try:
            return str(path.resolve().relative_to(Path.cwd().resolve()))
        except Exception:
            return str(path)

    stem_files = []
    if write_stems in ("bus", "full"):
        stems_dir = out_dir / "stems"
        stems_dir.mkdir(parents=True, exist_ok=True)
        for name, buf in (("vo", vo), ("bed", bed_mix), ("sfx", sfx_mix)):
            f = stems_dir / f"{name}.wav"
            write_wav(f, buf)
            stem_files.append(_rel(f))
        if write_stems == "full" and stems_raw:
            layers_dir = stems_dir / "bed_layers"
            layers_dir.mkdir(parents=True, exist_ok=True)
            for lname, lbuf in stems_raw.items():
                f = layers_dir / f"{lname}.wav"
                write_wav(f, lbuf)
                stem_files.append(_rel(f))

    # ---- master to -14 LUFS / TP <= -1.5 dBFS ----
    pre = out_dir / "mix_pre.wav"
    final = out_dir / "mix.wav"
    write_wav(pre, mix)
    pr = subprocess.run(
        ["ffmpeg", "-hide_banner", "-i", str(pre), "-af", "loudnorm=I=-14:TP=-1.5:LRA=7:print_format=json", "-f", "null", "-"],
        capture_output=True, text=True,
    )
    mm = re.search(r"\{[^{}]+\}", pr.stderr, re.S)
    stats = json.loads(mm.group(0))
    af = (f"loudnorm=I=-14:TP=-1.5:LRA=7:measured_I={stats['input_i']}:measured_TP={stats['input_tp']}:"
          f"measured_LRA={stats['input_lra']}:measured_thresh={stats['input_thresh']}:offset={stats['target_offset']}:linear=true")
    subprocess.check_call(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", str(pre), "-af", af,
                           "-ar", str(SR), "-ac", "2", "-t", f"{dur:.4f}", str(final)])
    try:
        pre.unlink()
    except OSError:
        pass

    ver = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(final), "-af", "ebur128=peak=true", "-f", "null", "-"],
                         capture_output=True, text=True)
    tail = ver.stderr[ver.stderr.rfind("Summary:"):] if "Summary:" in ver.stderr else ""
    integ = re.search(r"I:\s+(-?[\d.]+)\s+LUFS", tail)
    peak = re.search(r"Peak:\s+(-?[\d.]+)\s+dBFS", tail)
    lra = re.search(r"LRA:\s+(-?[\d.]+)\s+LU", tail)

    final_data = _read_or_measure(final)
    clipped = int(np.sum(np.abs(final_data) >= 0.9999))
    dc_offset = float(np.max(np.abs(final_data.mean(axis=0)))) if len(final_data) else 0.0
    mix_metrics = spectral_metrics(mix)
    bed_metrics = spectral_metrics(bed_mix)

    report = {
        "engine": "tools/audio/mix.py",
        "duration": round(dur, 4),
        "sampleRate": SR,
        "loudness": {
            "integratedLufs": float(integ.group(1)) if integ else None,
            "truePeakDbfs": float(peak.group(1)) if peak else None,
            "lra": float(lra.group(1)) if lra else None,
        },
        "stems": {
            "bedUnderVoDb": round(bed_under_meas, 1),
            "targetBedUnderVoDb": target_db,
            "voActiveRmsDbfs": round(20 * math.log10(vo_rms + 1e-12), 1) if act.any() else None,
            "bedPeakDbfs": round(20 * math.log10(float(np.max(np.abs(bed_mix))) + 1e-12), 1),
            "sfxPeakDbfs": round(20 * math.log10(float(np.max(np.abs(sfx_mix))) + 1e-12), 1),
            "files": stem_files,
        },
        "spectral": {"bed": bed_metrics, "mix": mix_metrics},
        "clippingSamples": clipped,
        "dcOffset": round(dc_offset, 6),
        "arrangement": {
            "style": p["style"],
            "source": source,
            "musicFile": str(music_path) if music_path else None,
            "bpm": float(p["bpm"]) if source == "procedural" else None,
            "barSec": round(4.0 * 60.0 / float(p["bpm"]), 3) if source == "procedural" else None,
            "progressions": ({"A": p["prog_a"], "B": p["prog_b"], "cadence": p["cadence"]} if source == "procedural" else None),
            "sections": [{"id": s["id"], "role": s["role"], "start": round(s["start"], 2), "end": round(s["end"], 2)} for s in secs],
            "reverbIrSec": round(len(ir) / SR, 2) if ir is not None else None,
            "layers": sorted(stems_raw.keys()) if stems_raw else [],
            "ducking": {
                "lookaheadMs": float(m.get("lookahead_ms", 30.0)),
                "attackMs": float(m.get("attack_ms", 25.0)),
                "releaseMs": float(m.get("release_ms", 420.0)),
                "depthDb": round(20 * math.log10(1.0 - depth), 1),
                "speechBandDip": dip,
                "speechBandHz": [float(lo), float(hi)],
            },
        },
    }
    if extra_report:
        report["extras"] = extra_report
    (out_dir / "audio_report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    if verbose:
        print(f"[mix] style={p['style']} · {dur:.2f}s · source={source}" + (f" ({music_path.name})" if music_path else ""))
        if act.any():
            print(f"[mix] bed under VO: {bed_under_meas:.1f} dB RMS (target {target_db:.1f} dB)")
        print(f"[mix] mix.wav  in={stats['input_i']} LUFS -> integrated={integ.group(1) if integ else '?'} LUFS, "
              f"true peak={peak.group(1) if peak else '?'} dBFS")
        print(f"[mix] audio QA: bed centroid {bed_metrics['centroidHz']:.0f} Hz · high-band {bed_metrics['highBandRatio']:.3f} · "
              f"clipping {clipped} · DC {dc_offset:.5f}")
        print(f"[mix] report -> {_rel(out_dir / 'audio_report.json')}" + (f" · stems -> {_rel(out_dir / 'stems')}" if stem_files else ""))
    return report


# --------------------------------------------------------------------------- CLI helpers
def build_sfx_buffer(N, rng, root: Path, scene_starts=None, scale=1.0, max_scene=None):
    """Generic SFX bus for CLI runs: soft boundary whooshes + optional audio/sfx.json."""
    sfx = np.zeros((N, 2), dtype=np.float32)
    if scale <= 0:
        return sfx
    kinds = ["pop", "whoosh", "tick", "pop"]

    def place(sig, t, gain=1.0, pan=0.0):
        i0 = int(max(0.0, t) * SR)
        n = min(len(sig), N - i0)
        if n <= 0:
            return
        l = gain * math.sqrt((1 - pan) / 2)
        r = gain * math.sqrt((1 + pan) / 2)
        sfx[i0:i0 + n, 0] += sig[:n] * l
        sfx[i0:i0 + n, 1] += sig[:n] * r

    starts = scene_starts or []
    for i, st in enumerate(starts[1:], start=1):
        place(sfx_make("whoosh" if i % 2 else "swipe", rng), max(0.0, float(st) - 0.06), 0.22 * scale, 0.0)
    if starts:
        place(sfx_make("pop", rng), 0.25, 0.20 * scale, 0.0)
    cues_path = root / "audio" / "sfx.json"
    if cues_path.is_file():
        try:
            cues = json.loads(cues_path.read_text(encoding="utf-8"))
        except Exception:
            cues = []
        for c in cues:
            place(sfx_make(c.get("type", "pop"), rng), float(c["t"]),
                  float(c.get("gain", 0.4)) * scale, float(c.get("pan", 0.0)))
    return sfx


def load_timings(audio_dir: Path):
    for name in ("timings_raw.json", "timings.json"):
        p = audio_dir / name
        if p.is_file():
            return json.loads(p.read_text(encoding="utf-8")), p
    raise SystemExit(f"ERROR: no audio/timings_raw.json or audio/timings.json in {audio_dir}")


def timings_to_vo(root: Path, timings: dict):
    """Place scene WAVs on the timeline; returns (vo (N,2), dur, scene_starts, sections)."""
    audio_dir = root / "audio"
    scenes = timings.get("scenes") or []
    if not scenes:
        raise SystemExit(f"ERROR: {root}: timings has no scenes")
    ends = []
    for sc in scenes:
        en = sc.get("speech_end")
        if en is None:
            en = float(sc.get("start", 0.0)) + float(sc.get("audio_dur", 0.0))
        ends.append(float(en))
    dur = timings.get("duration") or timings.get("total_audio")
    if not dur:
        dur = max(ends) + 2.0
    dur = float(dur)
    N = int(round(dur * SR))
    vo = np.zeros((N, 2), dtype=np.float32)
    for sc in scenes:
        rel = sc.get("file")
        cand = None
        if rel:
            for p in (root / rel, audio_dir / Path(rel).name):
                if p.is_file():
                    cand = p
                    break
        if cand is None:
            # fall back to conventional scene file name
            sid = re.sub(r"[^A-Za-z0-9_-]", "", str(sc.get("id", "")))
            for p in sorted(audio_dir.glob(f"scene*_{sid}.wav")):
                cand = p
                break
        if cand is None:
            continue
        data = read_audio(cand)
        t = float(sc.get("vo_start", sc.get("start", 0.0)))
        i0 = int(round(t * SR))
        n = min(len(data), N - i0)
        if n > 0:
            vo[i0:i0 + n] += data[:n]
    starts = [float(sc.get("start", 0.0)) for sc in scenes]
    n = len(scenes)
    sections = []
    for i, sc in enumerate(scenes):
        st = float(sc.get("start", 0.0))
        en = starts[i + 1] if i + 1 < n else dur
        if n == 1:
            role = "climax"
        elif i == 0:
            role = "intro"
        elif i == n - 1:
            role = "climax"
        else:
            role = ["body", "body2", "body3"][(i - 1) % 3]
        sections.append({"id": sc.get("id", f"s{i + 1}"), "role": role, "start": st, "end": en})
    return vo, dur, starts, sections


def cli(argv=None):
    ap = argparse.ArgumentParser(description="Shared audio engine: procedural bed / external music + SFX + VO ducking + loudness master")
    ap.add_argument("--dir", default=".", help="project/demo directory containing audio/ (default: .)")
    ap.add_argument("--style", default=None, help="preset name or brand-kit audio.bed mood (default: warm-ambient)")
    ap.add_argument("--energy", type=float, default=1.0)
    ap.add_argument("--sfx-scale", type=float, default=1.0)
    ap.add_argument("--music", default="auto", help="auto | none | path to a licensed music file")
    ap.add_argument("--bed-under-vo", type=float, default=None, help="bed RMS below VO in dB (default from preset: -19)")
    ap.add_argument("--seed", type=int, default=2026)
    ap.add_argument("--endcard-at", type=float, default=None, help="seconds where the end-card cadence starts (default: dur - 2s)")
    ap.add_argument("--stems", choices=["full", "bus", "none"], default="bus")
    ap.add_argument("--list-presets", action="store_true")
    a = ap.parse_args(argv)

    if a.list_presets:
        print("Presets:")
        for name in list_presets():
            p = PRESETS[name]
            print(f"  {name:15s} bpm={p['bpm']:>5.0f}  {p['prog_a'][0]} → … ({len(p['prog_a'])} bars)  bed under VO {p['mix']['bed_under_vo_db']:.0f} dB")
        print("Aliases:")
        for k, v in sorted(PRESET_ALIASES.items()):
            print(f"  {k:24s} → {v}")
        return 0

    root = Path(a.dir).resolve()
    audio_dir = root / "audio"
    timings, tpath = load_timings(audio_dir)
    vo, dur, starts, sections = timings_to_vo(root, timings)
    N = vo.shape[0]

    # style: explicit → brand kit audio.bed mood → warm-ambient
    style = a.style
    if not style:
        project_json = root / "project.json"
        if project_json.is_file():
            try:
                proj = json.loads(project_json.read_text(encoding="utf-8"))
                brand = proj.get("brand_kit")
                if brand:
                    repo_root = Path(__file__).resolve().parents[2]
                    for bp in (repo_root / "brand-kits" / str(brand) / "brand-kit.json",
                               repo_root / "brand-kits" / "_presets" / f"{brand}.json"):
                        if bp.is_file():
                            kit = json.loads(bp.read_text(encoding="utf-8"))
                            style = (kit.get("audio") or {}).get("bed") or style
                            break
            except Exception:
                style = None
    if not style:
        style = "warm-ambient"

    # end card: explicit flag, else last 2 s of the timeline
    endcard_at = a.endcard_at if a.endcard_at is not None else max(0.5, dur - min(2.0, dur * 0.08))
    music_path = find_music(root, a.music)
    rng = np.random.default_rng(a.seed)
    sfx = build_sfx_buffer(N, rng, root, starts, a.sfx_scale)
    report = mix_audio(
        vo, sfx=sfx, sections=sections, dur=dur, preset=style, seed=a.seed,
        energy=a.energy, sfx_scale=1.0, music=music_path, out_dir=audio_dir,
        write_stems=a.stems, endcard_at=endcard_at, bed_under_vo_db=a.bed_under_vo,
        extra_report={"timings": str(tpath.name), "scenes": len(starts)},
    )
    return 0 if report else 0


def main(argv=None):
    return cli(argv)


if __name__ == "__main__":
    sys.exit(main())

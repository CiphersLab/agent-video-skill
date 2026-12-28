#!/usr/bin/env python3
"""Skill-demo mixer — thin wrapper around the shared audio engine.

The engine lives at <repo>/tools/audio/mix.py (procedural scene-aware underscore or
external music file + SFX + VO ducking + 2-pass loudnorm −14 LUFS + audio_report.json).

Usage: python3 lib/mix.py --dir demos/<skill> [--style editorial] [--energy 0.9]
                           [--music auto|none|<file>] [--stems full|bus|none]
Reads audio/timings.json + audio/scene*.wav (+ optional audio/sfx.json) -> audio/mix.wav
"""
import argparse
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO / "tools" / "audio"))
import mix as engine  # noqa: E402


def main(argv=None):
    ap = argparse.ArgumentParser(description="Mix a skill demo with the shared audio engine")
    ap.add_argument("--dir", required=True, help="demo directory (e.g. demos/chat_flow_explainer)")
    ap.add_argument("--style", default="editorial", help="engine preset name (default: editorial)")
    ap.add_argument("--energy", type=float, default=1.0)
    ap.add_argument("--sfx-scale", type=float, default=1.0)
    ap.add_argument("--music", default="auto", help="auto | none | path to a licensed music file")
    ap.add_argument("--stems", choices=["full", "bus", "none"], default="none",
                    help="pre-master stem export (default none for demos)")
    ap.add_argument("--endcard-at", type=float, default=None)
    a = ap.parse_args(argv)
    args = [
        "--dir", a.dir,
        "--style", a.style,
        "--energy", str(a.energy),
        "--sfx-scale", str(a.sfx_scale),
        "--music", a.music,
        "--stems", a.stems,
    ]
    if a.endcard_at is not None:
        args += ["--endcard-at", str(a.endcard_at)]
    return engine.cli(args)


if __name__ == "__main__":
    sys.exit(main())

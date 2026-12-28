#!/usr/bin/env python3
"""Offline tests for the shared audio engine (tools/audio/mix.py)."""
import json
import subprocess
import sys
import tempfile
import unittest
import wave
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import mix  # noqa: E402

SR = mix.SR


def fake_vo(dur=8.0):
    """Speech-like bursts (short gaps) so ducking + bed-under-VO auto-gain engage."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    sig = (0.22 * np.sin(2 * np.pi * 220.0 * t) +
           0.10 * np.sin(2 * np.pi * 440.0 * t) +
           0.05 * np.sin(2 * np.pi * 880.0 * t))
    env = np.zeros(n)
    for a, b in ((0.3, 1.5), (2.0, 3.2), (4.0, 5.2), (6.0, 7.0)):
        env[int(a * SR):int(b * SR)] = 1.0
    # 10 ms edges to avoid clicks
    edge = int(0.01 * SR)
    k = np.ones(edge) / edge
    env = np.convolve(env, k, mode="same")
    out = (sig * env).astype(np.float32)
    return np.stack([out, out], axis=1)


def sections_for(dur=8.0):
    return [
        {"id": "intro", "role": "intro", "start": 0.0, "end": 2.0},
        {"id": "body", "role": "body", "start": 2.0, "end": 4.0},
        {"id": "climax", "role": "climax", "start": 4.0, "end": 6.5},
        {"id": "endcard", "role": "endcard", "start": 6.5, "end": dur},
    ]


class PresetTests(unittest.TestCase):
    def test_presets_and_aliases(self):
        names = mix.list_presets()
        for need in ("warm-ambient", "warm-acoustic", "wellness", "editorial", "tech",
                     "noir", "whimsical", "comic", "chat", "blocky", "story", "diagram", "mech"):
            self.assertIn(need, names)
        self.assertEqual(mix.resolve_preset("premium-corporate-tech")["style"], "warm-ambient")
        self.assertEqual(mix.resolve_preset("playful-synth")["style"], "whimsical")
        self.assertEqual(mix.resolve_preset("does-not-exist")["style"], "warm-ambient")
        custom = mix.resolve_preset({"style": "x", "bpm": 90.0})
        self.assertEqual(custom["style"], "x")
        self.assertEqual(custom["bpm"], 90.0)
        self.assertEqual(custom["gains"]["intro"]["pad"] > 0, True)

    def test_chords_complete(self):
        for name, p in mix.PRESETS.items():
            for prog in (p["prog_a"], p["prog_b"], p["cadence"]):
                for ch in prog:
                    self.assertIn(ch, mix.CHORDS, f"{name} references unknown chord {ch}")

    def test_sfx_kinds(self):
        rng = np.random.default_rng(0)
        for kind in ("pop", "click", "tick", "key", "buzz", "notify", "ding", "chime", "confirm",
                     "thud", "whoosh", "rise", "stamp", "swipe", "boom", "boing", "unknown"):
            sig = mix.sfx_make(kind, rng)
            self.assertGreater(len(sig), 10, kind)
            self.assertTrue(np.all(np.isfinite(sig)), kind)
            self.assertLessEqual(float(np.max(np.abs(sig))), 2.0, kind)


class MixTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory(prefix="audio_mix_test_")
        cls.root = Path(cls.tmp.name)
        cls.vo = fake_vo(8.0)
        cls.secs = sections_for(8.0)

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()

    def test_procedural_mix_and_report(self):
        out = self.root / "out1"
        rep = mix.mix_audio(self.vo, sections=self.secs, dur=8.0, preset="warm-ambient",
                            seed=123, out_dir=out, write_stems="full", verbose=False)
        self.assertEqual(rep["engine"], "tools/audio/mix.py")
        self.assertEqual(rep["arrangement"]["source"], "procedural")
        self.assertEqual(rep["arrangement"]["style"], "warm-ambient")
        self.assertAlmostEqual(rep["arrangement"]["bpm"], 72.0)
        self.assertIn("A", rep["arrangement"]["progressions"])
        self.assertEqual(rep["arrangement"]["sections"][-1]["role"], "endcard")
        # loudness + peak
        self.assertIsNotNone(rep["loudness"]["integratedLufs"])
        self.assertGreater(rep["loudness"]["integratedLufs"], -15.5)
        self.assertLess(rep["loudness"]["integratedLufs"], -12.5)
        self.assertLessEqual(rep["loudness"]["truePeakDbfs"], -1.0)
        # bed sits at the target level under VO
        self.assertAlmostEqual(rep["stems"]["bedUnderVoDb"], -19.0, delta=1.0)
        self.assertAlmostEqual(rep["stems"]["targetBedUnderVoDb"], -19.0)
        # warm / non-harsh bed, no clipping
        self.assertLessEqual(rep["spectral"]["bed"]["highBandRatio"], 0.35)
        self.assertGreater(rep["spectral"]["bed"]["centroidHz"], 50.0)
        self.assertEqual(rep["clippingSamples"], 0)
        self.assertLess(rep["dcOffset"], 0.005)
        # files
        self.assertTrue((out / "mix.wav").is_file())
        self.assertTrue((out / "audio_report.json").is_file())
        for rel in ("vo.wav", "bed.wav", "sfx.wav", "bed_layers/pad.wav", "bed_layers/piano.wav",
                    "bed_layers/bass.wav", "bed_layers/pulse.wav"):
            self.assertTrue((out / "stems" / rel).is_file(), rel)
        with wave.open(str(out / "mix.wav"), "rb") as w:
            self.assertEqual(w.getframerate(), SR)
            self.assertEqual(w.getnchannels(), 2)
            self.assertEqual(w.getnframes(), int(round(8.0 * SR)))
        saved = json.loads((out / "audio_report.json").read_text())
        self.assertEqual(saved["stems"]["bedUnderVoDb"], rep["stems"]["bedUnderVoDb"])

    def test_deterministic(self):
        outs = []
        for name in ("det1", "det2"):
            out = self.root / name
            mix.mix_audio(self.vo, sections=self.secs, dur=8.0, preset="editorial",
                          seed=77, out_dir=out, write_stems="bus", verbose=False)
            outs.append(out)
        self.assertEqual((outs[0] / "mix.wav").read_bytes(), (outs[1] / "mix.wav").read_bytes())
        self.assertEqual((outs[0] / "stems" / "bed.wav").read_bytes(), (outs[1] / "stems" / "bed.wav").read_bytes())
        reports = []
        for o in outs:
            rep = json.loads((o / "audio_report.json").read_text())
            rep["stems"]["files"] = []  # paths differ by output directory
            reports.append(rep)
        self.assertEqual(reports[0], reports[1])

    def test_external_music_track(self):
        music = self.root / "licensed_bed.wav"
        n = int(5.0 * SR)
        t = np.arange(n) / SR
        track = np.stack([0.28 * np.sin(2 * np.pi * 110.0 * t) + 0.12 * np.sin(2 * np.pi * 165.0 * t),
                          0.28 * np.sin(2 * np.pi * 110.0 * t + 0.4) + 0.12 * np.sin(2 * np.pi * 165.0 * t)],
                         axis=1).astype(np.float32)
        mix.write_wav(music, track)
        out = self.root / "ext"
        rep = mix.mix_audio(self.vo, sections=self.secs, dur=8.0, preset="warm-ambient",
                            music=music, seed=5, out_dir=out, write_stems="bus", verbose=False)
        self.assertEqual(rep["arrangement"]["source"], "external")
        self.assertEqual(rep["arrangement"]["musicFile"], str(music))
        self.assertIsNone(rep["arrangement"]["bpm"])
        self.assertEqual(rep["arrangement"]["layers"], [])
        self.assertAlmostEqual(rep["stems"]["bedUnderVoDb"], -19.0, delta=1.0)
        self.assertGreater(rep["loudness"]["integratedLufs"], -15.5)
        self.assertLess(rep["loudness"]["integratedLufs"], -12.5)
        self.assertLessEqual(rep["loudness"]["truePeakDbfs"], -1.0)
        self.assertEqual(rep["clippingSamples"], 0)
        with wave.open(str(out / "mix.wav"), "rb") as w:
            self.assertEqual(w.getnframes(), int(round(8.0 * SR)))  # looped/trimmed to timeline
        self.assertTrue((out / "stems" / "bed.wav").is_file())

    def test_auto_detect_music(self):
        d = self.root / "autodir"
        (d / "audio" / "music").mkdir(parents=True)
        f = d / "audio" / "music" / "bed.wav"
        mix.write_wav(f, np.zeros((SR, 2), dtype=np.float32))
        self.assertEqual(mix.find_music(d, "auto").resolve(), f.resolve())
        self.assertIsNone(mix.find_music(d, "none"))

    def test_cli_project_dir(self):
        proj = self.root / "cli_proj"
        aud = proj / "audio"
        aud.mkdir(parents=True)
        n = int(4.0 * SR)
        t = np.arange(n) / SR
        scene = np.stack([0.22 * np.sin(2 * np.pi * 220.0 * t)] * 2, axis=1).astype(np.float32)
        mix.write_wav(aud / "scene1_hook.wav", scene)
        timings = {
            "provider": "edge-tts",
            "duration": 4.0,
            "scenes": [
                {"id": "hook", "file": "audio/scene1_hook.wav", "start": 0.0, "audio_dur": 4.0,
                 "speech_end": 3.8, "words": [{"text": "Hello", "start": 0.1, "end": 0.5}]}
            ],
        }
        (aud / "timings.json").write_text(json.dumps(timings))
        r = subprocess.run([sys.executable, str(HERE / "mix.py"), "--dir", str(proj),
                            "--style", "chat", "--stems", "none", "--endcard-at", "3.0"],
                           capture_output=True, text=True)
        self.assertEqual(r.returncode, 0, r.stderr + r.stdout)
        self.assertIn("integrated=", r.stdout)
        rep = json.loads((aud / "audio_report.json").read_text())
        self.assertEqual(rep["arrangement"]["style"], "chat")
        self.assertTrue((aud / "mix.wav").is_file())
        self.assertEqual(rep["stems"]["files"], [])

    def test_spectral_metrics(self):
        t = np.arange(SR) / SR
        sine = np.sin(2 * np.pi * 440.0 * t)
        m = mix.spectral_metrics(sine)
        self.assertAlmostEqual(m["centroidHz"], 440.0, delta=10.0)
        self.assertEqual(m["highBandRatio"], 0.0)


if __name__ == "__main__":
    unittest.main(verbosity=2)

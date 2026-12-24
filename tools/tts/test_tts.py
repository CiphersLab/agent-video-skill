#!/usr/bin/env python3
"""Offline tests for the unified TTS toolkit (mock ElevenLabs server, alignment mapping)."""
import base64
import http.server
import json
import os
import shutil
import socketserver
import subprocess
import sys
import tempfile
import threading
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import vo  # noqa: E402


def make_alignment(text, t0=0.0, dt=0.05, skip_spaces=False):
    chars, starts, ends = [], [], []
    t = t0
    for ch in text:
        if skip_spaces and ch.isspace():
            continue
        chars.append(ch)
        starts.append(round(t, 4))
        ends.append(round(t + dt, 4))
        t += dt
    return {"characters": chars, "character_start_times_seconds": starts, "character_end_times_seconds": ends}


class AlignmentTests(unittest.TestCase):
    def test_exact(self):
        text = "Hello brave new world."
        al = make_alignment(text, 0.1, 0.06)
        words = vo.words_from_alignment(text, al)
        self.assertEqual([w["text"] for w in words], ["Hello", "brave", "new", "world."])
        self.assertAlmostEqual(words[0]["start"], 0.1, places=3)
        self.assertLess(words[0]["end"], words[1]["start"] + 0.31)
        self.assertTrue(all(a["start"] <= a["end"] for a in words))

    def test_whitespace_omitted_alignment(self):
        text = "Hi there"
        al = make_alignment("Hithere", 0.2, 0.1, skip_spaces=True)
        words = vo.words_from_alignment(text, al)
        self.assertEqual([w["text"] for w in words], ["Hi", "there"])
        self.assertAlmostEqual(words[0]["start"], 0.2, places=3)
        self.assertAlmostEqual(words[0]["end"], 0.4, places=3)
        self.assertAlmostEqual(words[1]["start"], 0.4, places=3)
        self.assertAlmostEqual(words[1]["end"], 0.9, places=3)

    def test_expanded_tokens_and_numbers(self):
        text = "AED 1,000 today"
        al = make_alignment("A E D one thousand today", 0.0, 0.1)
        words = vo.words_from_alignment(text, al)
        self.assertEqual([w["text"] for w in words], ["AED", "1,000", "today"])
        self.assertAlmostEqual(words[0]["start"], 0.0, places=3)
        self.assertAlmostEqual(words[0]["end"], 0.5, places=3)
        # "today" is the last aligned token (starts at 1.9); "1,000" fills the span before it
        self.assertAlmostEqual(words[2]["start"], 1.9, places=3)
        self.assertAlmostEqual(words[1]["start"], 0.5, places=3)
        self.assertAlmostEqual(words[1]["end"], 1.9, places=3)

    def test_missing_alignment_proportional(self):
        words = vo.words_from_alignment("one two three", {}, audio_dur=3.0)
        self.assertEqual([w["text"] for w in words], ["one", "two", "three"])
        self.assertAlmostEqual(words[0]["start"], 0.0, places=3)
        self.assertAlmostEqual(words[-1]["end"], 3.0, places=2)
        self.assertTrue(words[0]["end"] <= words[1]["start"] + 1e-6)


class MockElevenLabs:
    """Tiny local HTTP server mimicking /v1/voices and /v1/text-to-speech/{id}/with-timestamps."""
    def __init__(self, mp3_bytes):
        self.mp3_b64 = base64.b64encode(mp3_bytes).decode()
        self.calls = []
        outer = self

        class Handler(http.server.BaseHTTPRequestHandler):
            def log_message(self, *a):
                pass

            def _send(self, code, obj):
                body = json.dumps(obj).encode()
                self.send_response(code)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)

            def do_GET(self):
                outer.calls.append(("GET", self.path, None))
                if self.path.rstrip("/").endswith("/voices"):
                    self._send(200, {"voices": [
                        {"voice_id": "voice_abc", "name": "Test Voice", "category": "premade", "labels": {"accent": "american"}},
                        {"voice_id": "voice_def", "name": "Second Voice", "category": "professional"},
                    ]})
                else:
                    self._send(404, {"detail": "not found"})

            def do_POST(self):
                n = int(self.headers.get("Content-Length", 0))
                payload = json.loads(self.rfile.read(n).decode())
                outer.calls.append(("POST", self.path, payload))
                if self.headers.get("xi-api-key") != "test_key":
                    self._send(401, {"detail": "invalid api key"})
                    return
                text = payload.get("text", "")
                if "SPEEDFALLBACK" in text and "speed" in (payload.get("voice_settings") or {}):
                    self._send(422, {"detail": "voice_settings.speed is not supported for this voice"})
                    return
                al = make_alignment(text, 0.05, 0.04)
                self._send(200, {"audio_base64": outer.mp3_b64, "alignment": al,
                                 "normalized_alignment": al})
        self.httpd = socketserver.TCPServer(("127.0.0.1", 0), Handler)
        self.port = self.httpd.server_address[1]
        self.thread = threading.Thread(target=self.httpd.serve_forever, daemon=True)
        self.thread.start()

    @property
    def base(self):
        return f"http://127.0.0.1:{self.port}/v1"

    def close(self):
        self.httpd.shutdown()
        self.httpd.server_close()


class EndToEndTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        td = Path(tempfile.mkdtemp(prefix="tts_test_"))
        cls.td = td
        cls.mp3 = td / "tone.mp3"
        subprocess.check_call(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", "sine=frequency=440:duration=0.6",
                               "-ar", "44100", "-ac", "1", "-b:a", "64k", str(cls.mp3)])
        cls.server = MockElevenLabs(cls.mp3.read_bytes())
        cls.env = dict(os.environ)
        cls.env.update({"ELEVENLABS_API_KEY": "test_key", "ELEVENLABS_VOICE_ID": "voice_abc",
                        "ELEVENLABS_API_BASE": cls.server.base, "ELEVENLABS_MODEL_ID": "eleven_multilingual_v2"})

    @classmethod
    def tearDownClass(cls):
        cls.server.close()
        shutil.rmtree(cls.td, ignore_errors=True)

    def run_cli(self, args, env=None, cwd=None):
        return subprocess.run([sys.executable, str(HERE / "vo.py"), *args], env=env or self.env,
                              cwd=cwd or str(self.td), capture_output=True, text=True)

    def test_list_voices(self):
        r = self.run_cli(["--list-voices"])
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertIn("voice_abc", r.stdout)
        self.assertIn("Test Voice", r.stdout)
        self.assertIn("Second Voice", r.stdout)

    def test_elevenlabs_generation_and_cache(self):
        inp = self.td / "scenes.json"
        inp.write_text(json.dumps({"voice_id": "voice_abc", "scenes": [
            {"id": "hook", "text": "Hi there."},
            {"id": "body", "text": "Book now."},
        ]}))
        out = self.td / "out1"
        before = len([c for c in self.server.calls if c[0] == "POST"])
        r = self.run_cli(["--input", str(inp), "--out-dir", str(out), "--rate", "+0%"])
        self.assertEqual(r.returncode, 0, r.stderr + r.stdout)
        timings = json.loads((out / "timings_raw.json").read_text())
        self.assertEqual(timings["provider"], "elevenlabs")
        self.assertEqual(timings["voice"], "voice_abc")
        self.assertEqual([s["id"] for s in timings["scenes"]], ["hook", "body"])
        self.assertEqual([w["text"] for w in timings["scenes"][0]["words"]], ["Hi", "there."])
        self.assertEqual([w["text"] for w in timings["scenes"][1]["words"]], ["Book", "now."])
        self.assertGreater(timings["scenes"][1]["start"], timings["scenes"][0]["audio_dur"])
        self.assertGreater(timings["total_audio"], 1.0)
        self.assertTrue((out / "scene1_hook.wav").is_file())
        wav_probe = subprocess.check_output(["ffprobe", "-v", "error", "-select_streams", "a:0", "-show_entries",
                                             "stream=channels,sample_rate", "-of", "default=nw=1", str(out / "scene1_hook.wav")]).decode()
        self.assertIn("channels=2", wav_probe)
        self.assertIn("sample_rate=48000", wav_probe)
        # verify POST payload
        posts = [c for c in self.server.calls if c[0] == "POST"]
        self.assertEqual(len(posts), before + 2)
        self.assertTrue("/text-to-speech/voice_abc/with-timestamps" in posts[-1][1])
        self.assertEqual(posts[-1][2]["model_id"], "eleven_multilingual_v2")
        # second run must hit cache (no extra POST calls)
        n_before = len([c for c in self.server.calls if c[0] == "POST"])
        r2 = self.run_cli(["--input", str(inp), "--out-dir", str(out), "--rate", "+0%"])
        self.assertEqual(r2.returncode, 0, r2.stderr)
        self.assertIn("(cached)", r2.stdout)
        self.assertEqual(len([c for c in self.server.calls if c[0] == "POST"]), n_before)

    def test_missing_voice_id(self):
        env = dict(self.env)
        env.pop("ELEVENLABS_VOICE_ID", None)
        inp = self.td / "scenes_missing_voice.json"
        inp.write_text(json.dumps([{"id": "a", "text": "Hello."}]))
        r = self.run_cli(["--input", str(inp), "--out-dir", str(self.td / "out2")], env=env)
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("No ElevenLabs voice id", r.stderr)
        self.assertIn("--list-voices", r.stderr)

    def test_missing_api_key(self):
        env = dict(self.env)
        env.pop("ELEVENLABS_API_KEY", None)
        inp = self.td / "scenes_missing_key.json"
        inp.write_text(json.dumps([{"id": "a", "text": "Hello."}]))
        r = self.run_cli(["--input", str(inp), "--out-dir", str(self.td / "out3")], env=env)
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("ELEVENLABS_API_KEY is not set", r.stderr)

    def test_gap_after_per_scene(self):
        inp = self.td / "scenes_gap.json"
        inp.write_text(json.dumps({"scenes": [
            {"id": "one", "text": "First line."},
            {"id": "hold", "text": "Big moment.", "gap_after": 0.9},
            {"id": "three", "text": "Next line."},
        ]}))
        out = self.td / "out_gap"
        r = self.run_cli(["--input", str(inp), "--out-dir", str(out), "--gap", "0.1"])
        self.assertEqual(r.returncode, 0, r.stderr + r.stdout)
        timings = json.loads((out / "timings_raw.json").read_text())
        one, hold, three = timings["scenes"]
        # default gap before "hold", overridden gap_after after "hold"
        self.assertAlmostEqual(hold["start"] - (one["start"] + one["audio_dur"]), 0.1, delta=0.02)
        self.assertAlmostEqual(three["start"] - (hold["start"] + hold["audio_dur"]), 0.9, delta=0.02)
        self.assertNotIn("gap_after", hold)

    def test_speed_422_fallback_to_tempo(self):
        inp = self.td / "scenes_speed.json"
        inp.write_text(json.dumps([{"id": "speedtest", "text": "SPEEDFALLBACK works fast."}]))
        out = self.td / "out4"
        r = self.run_cli(["--input", str(inp), "--out-dir", str(out), "--rate", "+15%", "--no-cache"])
        self.assertEqual(r.returncode, 0, r.stderr + r.stdout)
        timings = json.loads((out / "timings_raw.json").read_text())
        self.assertEqual(timings["provider"], "elevenlabs")
        self.assertIn("speedtest", timings["scenes"][0]["id"])
        words = timings["scenes"][0]["words"]
        self.assertEqual(len(words), 3)
        # audio was sped up 1.15x locally, so duration should be ~0.6/1.15
        self.assertAlmostEqual(timings["scenes"][0]["audio_dur"], 0.6 / 1.15, delta=0.08)
        self.assertTrue(all(a["start"] <= a["end"] for a in words))


if __name__ == "__main__":
    unittest.main(verbosity=2)

#!/usr/bin/env python3
"""Mocked unit tests for tools/imagegen/openrouter.py (no network / credits)."""
from __future__ import annotations

import base64
import json
import os
import sys
import tempfile
import threading
import unittest
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO_ROOT))

from tools.imagegen import openrouter as og  # noqa: E402
from tools.imagegen.cutout import remove_background  # noqa: E402

PNG_1X1 = (
    b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x02"
    b"\x00\x00\x00\x90wS\xde\x00\x00\x00\x0cIDATx\x9cc\xf8\xcf\xc0\x00\x00\x03\x01\x01"
    b"\x00\x18\xdd\x8d\xb0\x00\x00\x00\x00IEND\xaeB`\x82"
)


class FakeOpenRouter:
    """Tiny local HTTP server that mimics OpenRouter's chat-completions image response."""

    def __init__(self):
        self.requests = []
        self.mode = "data_url"
        self.reject_image_config = False
        outer = self

        class Handler(BaseHTTPRequestHandler):
            def log_message(self, *a):
                pass

            def do_POST(self):
                n = int(self.headers.get("Content-Length", 0))
                body = json.loads(self.rfile.read(n).decode())
                outer.requests.append({"path": self.path, "headers": dict(self.headers), "body": body})
                if outer.reject_image_config and "image_config" in body:
                    self.send_response(400)
                    self.send_header("Content-Type", "application/json")
                    self.end_headers()
                    self.wfile.write(b'{"error":{"message":"unknown field image_config"}}')
                    return
                b64 = base64.b64encode(PNG_1X1).decode()
                if outer.mode == "data_url":
                    msg = {"role": "assistant", "content": [{"type": "text", "text": "here"},
                           {"type": "image_url", "image_url": {"url": f"data:image/png;base64,{b64}"}}]}
                else:
                    msg = {"role": "assistant", "content": f"![img](data:image/png;base64,{b64})"}
                payload = {"id": "gen-test", "choices": [{"message": msg}],
                           "usage": {"prompt_tokens": 10, "completion_tokens": 20, "total_cost": 0.001}}
                raw = json.dumps(payload).encode()
                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(raw)))
                self.end_headers()
                self.wfile.write(raw)

            def do_GET(self):
                outer.requests.append({"path": self.path, "headers": dict(self.headers), "body": None})
                raw = json.dumps({"data": [
                    {"id": "google/gemini-3.1-flash-image", "name": "Nano Banana 2",
                     "architecture": {"output_modalities": ["image", "text"]},
                     "pricing": {"prompt": "0.0000005", "image": "0.000002"}},
                    {"id": "text/only-model", "name": "Text Only",
                     "architecture": {"output_modalities": ["text"]},
                     "pricing": {"prompt": "0", "image": "0"}},
                ]}).encode()
                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(raw)))
                self.end_headers()
                self.wfile.write(raw)

        self.server = HTTPServer(("127.0.0.1", 0), Handler)
        self.base = f"http://127.0.0.1:{self.server.server_port}/api/v1"
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()

    def close(self):
        self.server.shutdown()
        self.server.server_close()


class PromptTests(unittest.TestCase):
    def setUp(self):
        self.pack = og.load_art_pack("east-african-town")

    def test_character_prompt_uses_pack_and_negative(self):
        p = og.compose_prompt(self.pack, {"type": "character", "prompt": "Amina, 34, market tailor, warm smile"})
        self.assertIn("2D digital cartoon illustration", p)
        self.assertIn("East Africa", p)
        self.assertIn("deep-brown", p)
        self.assertIn("Amina, 34, market tailor", p)
        self.assertIn("NEGATIVE:", p)
        self.assertIn("3d render", p)
        self.assertIn("plain solid white background", p)

    def test_background_prompt_has_no_people_and_staging(self):
        p = og.compose_prompt(self.pack, {"type": "background", "prompt": "Rainy market street at dawn"})
        self.assertIn("no people", p.lower())
        self.assertIn("Rainy market street at dawn", p)
        self.assertIn("staging area", p.lower())

    def test_generic_neutral_has_no_region_stereotype(self):
        neutral = og.load_art_pack("generic-neutral")
        p = og.compose_prompt(neutral, {"type": "background", "prompt": "Small-town bus stop"})
        self.assertIn("generic / neutral", p)
        self.assertNotIn("India", p)
        self.assertNotIn("Africa", p)

    def test_all_presets_compose_all_types(self):
        for f in (REPO_ROOT / "art-packs" / "_presets").glob("*.json"):
            pack = json.loads(f.read_text())
            for atype in ("character", "background", "prop", "thumbnail"):
                p = og.compose_prompt(pack, {"type": atype, "prompt": "a simple scene"})
                self.assertIn("2D digital cartoon illustration", p, f"{f.name}/{atype}")
                self.assertIn("NEGATIVE:", p, f"{f.name}/{atype}")


class ServerTests(unittest.TestCase):
    def setUp(self):
        self.srv = FakeOpenRouter()
        self.tmp = tempfile.TemporaryDirectory()

    def tearDown(self):
        self.srv.close()
        self.tmp.cleanup()

    def test_list_models_filters_image_models(self):
        models = og.image_models(og.list_models(base=self.srv.base))
        self.assertEqual([m["id"] for m in models], ["google/gemini-3.1-flash-image"])

    def test_generate_image_payload_and_decode(self):
        img, meta = og.generate_image(
            "draw a cat", model="google/gemini-3.1-flash-image", references=[],
            aspect_ratio="3:4", image_size="2K", api_key="test-key", api_base=self.srv.base)
        self.assertTrue(img.startswith(b"\x89PNG"))
        self.assertEqual(meta["model"], "google/gemini-3.1-flash-image")
        req = self.srv.requests[0]
        self.assertEqual(req["path"], "/api/v1/chat/completions")
        self.assertEqual(req["headers"].get("Authorization"), "Bearer test-key")
        body = req["body"]
        self.assertEqual(body["modalities"], ["image", "text"])
        self.assertEqual(body["image_config"], {"aspect_ratio": "3:4", "image_size": "2K"})
        self.assertEqual(body["messages"][0]["content"][0]["text"], "draw a cat")

    def test_markdown_image_response_mode(self):
        self.srv.mode = "markdown"
        img, _ = og.generate_image("draw a cat", model="m", api_key="k", api_base=self.srv.base)
        self.assertTrue(img.startswith(b"\x89PNG"))

    def test_retries_without_image_config_on_400(self):
        self.srv.reject_image_config = True
        img, _ = og.generate_image("x", model="m", aspect_ratio="16:9", api_key="k", api_base=self.srv.base)
        self.assertTrue(img.startswith(b"\x89PNG"))
        self.assertEqual(len(self.srv.requests), 2)
        self.assertNotIn("image_config", self.srv.requests[1]["body"])

    def test_missing_key_raises(self):
        old = os.environ.pop("OPENROUTER_API_KEY", None)
        try:
            with self.assertRaises(og.ImageGenError):
                og.generate_image("x", model="m", api_key="", api_base=self.srv.base)
        finally:
            if old:
                os.environ["OPENROUTER_API_KEY"] = old

    def test_batch_dry_run_spends_nothing(self):
        out = Path(self.tmp.name)
        plan = {"art_pack": "generic-neutral", "assets": [
            {"id": "char_a", "type": "character", "out": "characters/a.png", "prompt": "Amina"},
            {"id": "bg_a", "type": "background", "out": "backgrounds/a.png", "prompt": "Bus stop"},
        ]}
        res = og.run_batch(plan, out, dry_run=True, api_key="k", api_base=self.srv.base, verbose=False)
        self.assertEqual([r["status"] for r in res], ["dry_run", "dry_run"])
        self.assertEqual(self.srv.requests, [])
        dry = json.loads((out / "dry-run-plan.json").read_text())
        self.assertEqual(len(dry["assets"]), 2)
        self.assertIn("2D digital cartoon illustration", dry["assets"][0]["prompt"])

    def test_batch_generates_caches_and_skips(self):
        out = Path(self.tmp.name)
        plan = {"art_pack": "generic-neutral", "assets": [
            {"id": "char_a", "type": "character", "out": "characters/a.png", "prompt": "Amina"},
        ]}
        r1 = og.run_batch(plan, out, api_key="k", api_base=self.srv.base, verbose=False)
        self.assertEqual(r1[0]["status"], "generated")
        self.assertTrue((out / "characters/a.png").is_file())
        side = json.loads((out / "characters/a.png.json").read_text())
        self.assertEqual(side["art_pack"], "generic-neutral")
        self.assertEqual(side["usage"]["total_cost"], 0.001)
        self.assertTrue((out / "imagegen-log.jsonl").is_file())
        n_req = len(self.srv.requests)
        r2 = og.run_batch(plan, out, api_key="k", api_base=self.srv.base, verbose=False)
        self.assertEqual(r2[0]["status"], "skipped")
        self.assertEqual(len(self.srv.requests), n_req)

    def test_batch_only_filter_and_errors(self):
        out = Path(self.tmp.name)
        plan = {"art_pack": "generic-neutral", "assets": [
            {"id": "char_a", "type": "character", "out": "characters/a.png", "prompt": "Amina"},
            {"id": "bg_a", "type": "background", "out": "backgrounds/a.png", "prompt": "Bus stop"},
        ]}
        res = og.run_batch(plan, out, only="bg_a", api_key="k", api_base=self.srv.base, verbose=False)
        self.assertEqual(len(res), 1)
        self.assertEqual(res[0]["id"], "bg_a")
        self.assertTrue((out / "backgrounds/a.png").is_file())
        self.assertFalse((out / "characters/a.png").exists())
        bad = og.run_batch(plan, Path(self.tmp.name) / "missingkey", only="bg_a", api_key="", api_base=self.srv.base, verbose=False)
        self.assertEqual(bad[0]["status"], "error")


class CutoutTests(unittest.TestCase):
    def test_remove_white_background(self):
        from PIL import Image
        with tempfile.TemporaryDirectory() as td:
            src = Path(td) / "in.png"
            im = Image.new("RGB", (40, 40), (255, 255, 255))
            for x in range(12, 28):
                for y in range(8, 34):
                    im.putpixel((x, y), (200, 30, 30))
            im.save(src)
            dst = Path(td) / "out.png"
            info = remove_background(src, dst, bg_hex="#ffffff", tol=20, trim=True, feather=False)
            out = Image.open(dst).convert("RGBA")
            self.assertEqual(out.getpixel((0, 0))[3], 0)
            self.assertEqual(out.getpixel((out.width // 2, out.height // 2))[3], 255)
            self.assertGreater(info["removed_pct"], 30)


if __name__ == "__main__":
    unittest.main(verbosity=2)

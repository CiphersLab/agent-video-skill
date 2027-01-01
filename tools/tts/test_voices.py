#!/usr/bin/env python3
"""Offline tests for the edge-tts voice catalog, preview cache, gallery and selection helpers."""
import asyncio
import copy
import json
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO_ROOT = HERE.parents[1]
sys.path.insert(0, str(HERE))
import voices  # noqa: E402


def raw_voice(short, locale, locale_name, gender="Female", categories=None, personalities=None):
    return {
        "ShortName": short,
        "Locale": locale,
        "LocaleName": locale_name,
        "Gender": gender,
        "VoiceTag": {
            "ContentCategories": categories or ["General"],
            "VoicePersonalities": personalities or ["Friendly"],
        },
    }


class CatalogTests(unittest.TestCase):
    def test_real_catalog_shape_and_samples(self):
        cat = voices.load_catalog()
        vs = cat["voices"]
        self.assertGreaterEqual(len(vs), 300)
        self.assertEqual(len({v["id"] for v in vs}), len(vs))
        self.assertEqual(len({v["alias"] for v in vs}), len(vs))
        languages = {v["language"] for v in vs}
        cfg = voices.load_sample_texts()
        self.assertTrue(languages.issubset(set(cfg["texts"])))
        for v in vs:
            self.assertTrue(v["sample_text"].strip(), v["id"])
            self.assertEqual(v["sample_file"], f"samples/{v['id']}.mp3")
            self.assertTrue(v["id"].endswith("Neural"))
            self.assertEqual(v["language"], v["locale"].split("-", 1)[0])
            self.assertTrue(v["alias"])
        # every voice has a sample file entry, even if the mp3 is generated later
        ids = {v["id"] for v in vs}
        self.assertIn("en-US-AndrewNeural", ids)
        self.assertIn("hi-IN-MadhurNeural", ids)
        self.assertIn("ar-SA-ZariyahNeural", ids)

    def test_build_catalog_names_aliases_and_collisions(self):
        raw = [
            raw_voice("en-US-AndrewNeural", "en-US", "English (United States)", "Male", ["Conversation"], ["Warm"]),
            raw_voice("en-US-AndrewMultilingualNeural", "en-US", "English (United States)", "Male", ["Conversation"], ["Warm"]),
            raw_voice("iu-Latn-CA-SiqiniqNeural", "iu-Latn-CA", "Inuktitut (Latin, Canada)", "Female"),
            raw_voice("iu-Cans-CA-SiqiniqNeural", "iu-Cans-CA", "Inuktitut (Syllabics, Canada)", "Female"),
            raw_voice("en-IN-NeerjaExpressiveNeural", "en-IN", "English (India)"),
            raw_voice("hi-IN-SwaraNeural", "hi-IN", "Hindi (India)"),
        ]
        cat = voices.build_catalog(raw, generated_at="2026-01-01T00:00:00Z", edge_version="test")
        by_id = {v["id"]: v for v in cat["voices"]}
        self.assertEqual(by_id["en-US-AndrewNeural"]["alias"], "andrew")
        self.assertEqual(by_id["en-US-AndrewNeural"]["name"], "Andrew")
        self.assertEqual(by_id["en-US-AndrewMultilingualNeural"]["alias"], "andrew-multilingual")
        self.assertTrue(by_id["en-US-AndrewMultilingualNeural"]["multilingual"])
        self.assertEqual(by_id["en-IN-NeerjaExpressiveNeural"]["name"], "Neerja Expressive")
        self.assertEqual(by_id["en-IN-NeerjaExpressiveNeural"]["alias"], "neerja-expressive")
        self.assertEqual(by_id["iu-Latn-CA-SiqiniqNeural"]["alias"], "iu-latn-ca-siqiniq")
        self.assertEqual(by_id["iu-Cans-CA-SiqiniqNeural"]["alias"], "iu-cans-ca-siqiniq")
        self.assertEqual(by_id["hi-IN-SwaraNeural"]["language_name"], "Hindi")
        self.assertEqual(cat["source"]["count"], 6)
        self.assertEqual(cat["source"]["version"], "test")

    def test_resolve_forms(self):
        for query in ("en-US-AndrewNeural", "en-us-andrewneural", "andrew", "Andrew",
                      "en-US-Andrew", "en-us-andrew", "andrew neural"):
            self.assertEqual(voices.resolve_voice(query)["id"], "en-US-AndrewNeural", query)
        for query in ("andrew-multilingual", "Andrew Multilingual", "en-US-AndrewMultilingual",
                      "en-US-AndrewMultilingualNeural"):
            self.assertEqual(voices.resolve_voice(query)["id"], "en-US-AndrewMultilingualNeural", query)
        self.assertEqual(voices.resolve_voice("en-IN-NeerjaExpressiveNeural")["id"], "en-IN-NeerjaExpressiveNeural")
        self.assertEqual(voices.resolve_voice("neerja-expressive")["id"], "en-IN-NeerjaExpressiveNeural")
        self.assertEqual(voices.resolve_voice("en-in-neerja-expressive")["id"], "en-IN-NeerjaExpressiveNeural")
        self.assertEqual(voices.resolve_voice("iu-cans-ca-siqiniq")["id"], "iu-Cans-CA-SiqiniqNeural")
        self.assertEqual(voices.resolve_voice("iu-cans-ca-siqiniq-neural")["id"], "iu-Cans-CA-SiqiniqNeural")

    def test_resolve_unknown_and_ambiguous(self):
        with self.assertRaises(voices.VoiceLookupError) as ctx:
            voices.resolve_voice("andru")
        self.assertIn("Unknown voice", str(ctx.exception))
        self.assertIn("andrew", str(ctx.exception).lower())
        synthetic = {"voices": [
            {"id": "en-US-AlexNeural", "alias": "alex-us", "name": "Alex", "locale": "en-US",
             "locale_name": "English (US)", "language": "en", "language_name": "English", "gender": "",
             "categories": [], "personalities": [], "multilingual": False},
            {"id": "en-GB-AlexNeural", "alias": "alex-gb", "name": "Alex", "locale": "en-GB",
             "locale_name": "English (UK)", "language": "en", "language_name": "English", "gender": "",
             "categories": [], "personalities": [], "multilingual": False},
        ]}
        with self.assertRaises(voices.VoiceLookupError) as ctx:
            voices.resolve_voice("Alex", synthetic)
        self.assertIn("ambiguous", str(ctx.exception).lower())
        self.assertEqual(voices.resolve_voice("alex-us", synthetic)["id"], "en-US-AlexNeural")

    def test_new_full_id_is_accepted_but_unknown_alias_is_not(self):
        unknown = "en-US-BrandNewVoiceNeural"
        self.assertTrue(voices.looks_like_edge_voice_id(unknown))
        v = voices.find_voice_for_query(unknown)
        self.assertEqual(v["id"], unknown)
        self.assertTrue(v.get("unlisted"))
        with self.assertRaises(voices.VoiceLookupError):
            voices.find_voice_for_query("brand-new-alias")

    def test_sample_text_selection(self):
        cfg = voices.load_sample_texts()
        cat = voices.load_catalog()
        by_id = {v["id"]: v for v in cat["voices"]}
        self.assertEqual(by_id["hi-IN-SwaraNeural"]["sample_lang"], "hi")
        self.assertTrue(any("\u0900" <= ch <= "\u097f" for ch in by_id["hi-IN-SwaraNeural"]["sample_text"]))
        self.assertEqual(by_id["zh-HK-HiuGaaiNeural"]["sample_lang"], "zh-HK")
        self.assertIn("呢個", by_id["zh-HK-HiuGaaiNeural"]["sample_text"])
        self.assertEqual(by_id["zh-TW-HsiaoChenNeural"]["sample_lang"], "zh-TW")
        self.assertEqual(by_id["iu-Latn-CA-SiqiniqNeural"]["sample_lang"], "iu-Latn-CA")
        self.assertEqual(by_id["en-US-AndrewNeural"]["sample_lang"], "en")
        fallback_voice = {"locale": "xx-XX", "language": "xx"}
        text, lang = voices.sample_text_for(fallback_voice, cfg)
        self.assertEqual(lang, "en")
        self.assertEqual(text, cfg["texts"]["en"])


class PreviewCacheTests(unittest.TestCase):
    def setUp(self):
        self.td = Path(tempfile.mkdtemp(prefix="voices_test_"))

    def tearDown(self):
        shutil.rmtree(self.td, ignore_errors=True)

    def _voices(self):
        voices_list = []
        for short in ("en-US-AndrewNeural", "en-US-AvaNeural", "hi-IN-SwaraNeural"):
            v = voices.resolve_voice(short)
            voices_list.append(v)
        return voices_list

    def test_generate_cache_force_and_failure(self):
        vs = self._voices()
        out = self.td / "samples"
        calls = []

        async def fake_synth(text, voice_id, path):
            calls.append((voice_id, text))
            if voice_id == "en-US-AvaNeural" and len([c for c in calls if c[0] == voice_id]) < 2:
                raise RuntimeError("temporary failure")
            Path(path).write_bytes(b"ID3" + b"x" * 600)

        summary = voices.run_preview_build(vs, out, workers=3, retries=1, synth=fake_synth)
        self.assertEqual(summary["total"], 3)
        self.assertEqual(summary["generated"], 3)
        self.assertEqual(summary["cached"], 0)
        self.assertEqual(summary["failed"], [])
        self.assertEqual(len(calls), 4)  # one transient failure retried
        for v in vs:
            self.assertTrue((out / Path(v["sample_file"]).name).is_file())

        calls.clear()
        summary2 = voices.run_preview_build(vs, out, workers=3, synth=fake_synth)
        self.assertEqual(summary2["generated"], 0)
        self.assertEqual(summary2["cached"], 3)
        self.assertEqual(calls, [])

        # force regenerates everything
        summary3 = voices.run_preview_build(vs, out, force=True, workers=3, synth=fake_synth)
        self.assertEqual(summary3["generated"], 3)
        self.assertEqual(summary3["cached"], 0)

    def test_failed_voice_is_reported_without_blocking_others(self):
        vs = self._voices()
        out = self.td / "samples"
        progress = []

        async def fake_synth(text, voice_id, path):
            if voice_id == "en-US-AvaNeural":
                raise RuntimeError("service unavailable")
            Path(path).write_bytes(b"ID3" + b"x" * 600)

        def on_progress(index, total, voice, status, error):
            progress.append((index, total, voice["id"], status, error))

        summary = voices.run_preview_build(vs, out, workers=2, retries=0, synth=fake_synth, progress=on_progress)
        self.assertEqual(summary["generated"], 2)
        self.assertEqual(len(summary["failed"]), 1)
        self.assertEqual(summary["failed"][0]["id"], "en-US-AvaNeural")
        self.assertIn("service unavailable", summary["failed"][0]["error"])
        self.assertFalse((out / "en-US-AvaNeural.mp3").exists())
        self.assertEqual(len(progress), 3)
        self.assertEqual(progress[-1][0], 3)
        self.assertTrue(any(p[3] == "failed" for p in progress))

    def test_synthesize_preview_retries_and_keeps_old_file_on_failure(self):
        target = self.td / "one.mp3"
        target.write_bytes(b"old-good-audio" * 100)
        attempts = {"n": 0}

        async def flaky(text, voice_id, path):
            attempts["n"] += 1
            if attempts["n"] < 2:
                raise RuntimeError("try again")
            Path(path).write_bytes(b"new-good-audio" * 100)

        asyncio.run(voices.synthesize_preview("hello", "en-US-AndrewNeural", target, retries=2, synth=flaky))
        self.assertEqual(attempts["n"], 2)
        self.assertTrue(target.read_bytes().startswith(b"new-good-audio"))

        async def always_fail(text, voice_id, path):
            raise RuntimeError("still down")

        with self.assertRaises(RuntimeError):
            asyncio.run(voices.synthesize_preview("hello", "en-US-AndrewNeural", target, retries=0, synth=always_fail))
        self.assertTrue(target.read_bytes().startswith(b"new-good-audio"))


class GalleryTests(unittest.TestCase):
    def setUp(self):
        self.td = Path(tempfile.mkdtemp(prefix="gallery_test_"))

    def tearDown(self):
        shutil.rmtree(self.td, ignore_errors=True)

    def test_gallery_render_availability_filters_and_escaping(self):
        vs = [voices.resolve_voice(q) for q in ("en-US-AndrewNeural", "en-US-AvaNeural", "hi-IN-SwaraNeural")]
        samples = self.td / "samples"
        samples.mkdir()
        (samples / "en-US-AndrewNeural.mp3").write_bytes(b"ID3" + b"x" * 600)
        evil = copy.deepcopy(vs[1])
        evil.update({
            "id": 'en-US-<script>alert("x")</script>Neural',
            "alias": '"><img src=x onerror=alert(1)>',
            "name": '<script>alert("name")</script>',
            "sample_text": '</script><script>alert("text")</script> & "quoted"',
            "sample_file": "samples/evil.mp3",
        })
        unknown = copy.deepcopy(vs[2])
        unknown["id"] = "hi-IN-SwaraNeural"
        page = voices.render_gallery(vs + [evil], output_dir=self.td, generated_at="2026-01-01T00:00:00Z")
        self.assertEqual(page.count('<article class="voice-card'), 4)
        self.assertIn("en-US-AndrewNeural", page)
        self.assertIn('data-sample="samples/en-US-AndrewNeural.mp3"', page)
        self.assertIn("Preview unavailable", page)
        self.assertIn('data-has-preview="0"', page)
        self.assertIn("en-US-AvaNeural.mp3", page)  # card exists, no sample file -> disabled
        self.assertIn("2026-01-01T00:00:00Z", page)
        self.assertNotIn('<script>alert("name")', page)
        self.assertNotIn('<img src=x onerror=', page)
        self.assertNotIn('<script>alert("x")</script>', page)
        self.assertNotIn('</script><script>alert("text")', page)
        self.assertIn("&lt;script&gt;alert(&quot;name&quot;)&lt;/script&gt;", page)
        # language option list carries all languages and sample counts
        self.assertIn('<option value="hi">Hindi (hi)</option>', page)
        self.assertIn('<option value="en">English (en)</option>', page)
        self.assertIn('data-lang="hi"', page)
        self.assertIn('data-gender="Female"', page)
        self.assertIn("1 / 4 previews ready", page)

    def test_write_gallery_creates_index(self):
        vs = [voices.resolve_voice("en-US-AndrewNeural")]
        page = voices.write_gallery(vs, self.td)
        self.assertEqual(page, self.td / "index.html")
        self.assertIn("Edge TTS Voice Gallery", page.read_text(encoding="utf-8"))
        self.assertIn("0 / 1 previews ready", page.read_text(encoding="utf-8"))


class SelectionTests(unittest.TestCase):
    def setUp(self):
        self.td = Path(tempfile.mkdtemp(prefix="select_test_"))
        self._old_env = {k: os.environ.get(k) for k in ("VOICE_DEFAULT_FILE", "BRAND_KITS_DIR")}
        os.environ["VOICE_DEFAULT_FILE"] = str(self.td / "voice-default.json")

    def tearDown(self):
        for k, v in self._old_env.items():
            if v is None:
                os.environ.pop(k, None)
            else:
                os.environ[k] = v
        shutil.rmtree(self.td, ignore_errors=True)

    def test_project_selection_updates_project_and_scenes(self):
        proj = self.td / "proj"
        proj.mkdir()
        (proj / "project.json").write_text(json.dumps({
            "title": "T", "tts_provider": "elevenlabs", "elevenlabs_voice_id": "keep_me", "other": 1,
        }))
        (proj / "scenes.json").write_text(json.dumps({"rate": "+10%", "scenes": [{"id": "a", "text": "Hi"}]}))
        v = voices.resolve_voice("andrew")
        updated = voices.select_for_project(proj, v)
        self.assertEqual(len(updated), 2)
        pj = json.loads((proj / "project.json").read_text())
        self.assertEqual(pj["tts_provider"], "edge-tts")
        self.assertEqual(pj["edge_voice"], "en-US-AndrewNeural")
        self.assertEqual(pj["other"], 1)
        self.assertEqual(pj["elevenlabs_voice_id"], "keep_me")
        sc = json.loads((proj / "scenes.json").read_text())
        self.assertEqual(sc["provider"], "edge-tts")
        self.assertEqual(sc["edge_voice"], "en-US-AndrewNeural")
        self.assertEqual(sc["rate"], "+10%")
        self.assertEqual(len(sc["scenes"]), 1)

    def test_project_selection_list_scenes_and_missing_project(self):
        proj = self.td / "proj_list"
        proj.mkdir()
        (proj / "project.json").write_text(json.dumps({"title": "T"}))
        (proj / "scenes.json").write_text(json.dumps([{"id": "a", "text": "Hi"}]))
        updated = voices.select_for_project(proj, voices.resolve_voice("en-IN-NeerjaExpressiveNeural"))
        self.assertEqual([p.name for p in updated], ["project.json"])
        self.assertIsInstance(json.loads((proj / "scenes.json").read_text()), list)
        with self.assertRaises(FileNotFoundError):
            voices.select_for_project(self.td / "nope", voices.resolve_voice("andrew"))

    def test_brand_kit_selection_and_validation(self):
        brand_kit = voices._brand_kit_module()
        old_root = brand_kit.BRAND_ROOT
        root = self.td / "brand-kits"
        (root / "_presets").mkdir(parents=True)
        (root / "acme").mkdir()
        preset_src = REPO_ROOT / "brand-kits" / "_presets" / "lime-studio.json"
        preset = json.loads(preset_src.read_text())
        (root / "_presets" / "lime-studio.json").write_text(json.dumps(preset))
        saved = copy.deepcopy(preset)
        saved["slug"] = "acme"
        saved["voice"] = {"provider": "elevenlabs", "voice_id": "old_el_id", "model_id": "eleven_multilingual_v2", "speed": 1.0}
        (root / "acme" / "brand-kit.json").write_text(json.dumps(saved))
        brand_kit.BRAND_ROOT = root
        try:
            v = voices.resolve_voice("swara")
            path = voices.select_for_brand("acme", v)
            kit = json.loads(path.read_text())
            self.assertEqual(kit["voice"]["provider"], "edge-tts")
            self.assertEqual(kit["voice"]["edge_voice"], "hi-IN-SwaraNeural")
            self.assertEqual(kit["voice"]["voice_id"], "hi-IN-SwaraNeural")
            self.assertEqual(brand_kit.validate_kit(kit), [])
            # starter presets are read-only
            with self.assertRaises(ValueError):
                voices.select_for_brand("lime-studio", v)

            # legacy edge kits (edge voice stored in voice_id) still validate
            legacy = copy.deepcopy(saved)
            legacy["voice"] = {"provider": "edge-tts", "voice_id": "en-US-ChristopherNeural", "speed": 0.92}
            self.assertEqual(brand_kit.validate_kit(legacy), [])
            bad = copy.deepcopy(saved)
            bad["voice"] = {"provider": "edge-tts", "model_id": "x"}
            self.assertTrue(any("edge_voice is required" in e for e in brand_kit.validate_kit(bad)))
            bad2 = copy.deepcopy(saved)
            bad2["voice"] = {"provider": "edge-tts", "voice_id": "not-an-edge-voice"}
            self.assertTrue(any("edge_voice is required" in e for e in brand_kit.validate_kit(bad2)))
        finally:
            brand_kit.BRAND_ROOT = old_root

    def test_default_voice_roundtrip(self):
        v = voices.resolve_voice("andrew")
        self.assertIsNone(voices.read_default_voice())
        path = voices.write_default_voice(v["id"], v["alias"])
        self.assertEqual(path, Path(os.environ["VOICE_DEFAULT_FILE"]))
        cfg = voices.read_default_voice(strict=True)
        self.assertEqual(cfg["provider"], "edge-tts")
        self.assertEqual(cfg["edge_voice"], "en-US-AndrewNeural")
        self.assertEqual(cfg["alias"], "andrew")
        self.assertTrue(voices.clear_default_voice())
        self.assertIsNone(voices.read_default_voice())
        self.assertFalse(voices.clear_default_voice())

    def test_select_everywhere_and_requires_target(self):
        proj = self.td / "proj2"
        proj.mkdir()
        (proj / "project.json").write_text(json.dumps({"title": "T"}))
        v = voices.resolve_voice("andrew")
        with self.assertRaises(ValueError):
            voices.select_everywhere(v)
        result = voices.select_everywhere(v, project_dir=proj, set_default=True)
        self.assertEqual(result["voice"], "en-US-AndrewNeural")
        self.assertEqual(result["alias"], "andrew")
        self.assertEqual(len(result["project"]), 1)
        self.assertTrue(Path(result["default"]).is_file())
        self.assertEqual(json.loads((proj / "project.json").read_text())["edge_voice"], "en-US-AndrewNeural")


class CliTests(unittest.TestCase):
    def test_resolve_and_default_cli(self):
        td = Path(tempfile.mkdtemp(prefix="voices_cli_"))
        env = dict(os.environ)
        env["VOICE_DEFAULT_FILE"] = str(td / "voice-default.json")
        try:
            r = subprocess.run([sys.executable, str(HERE / "voices.py"), "resolve", "andrew", "--quiet"],
                               capture_output=True, text=True, env=env)
            self.assertEqual(r.returncode, 0, r.stderr)
            self.assertEqual(r.stdout.strip(), "en-US-AndrewNeural")
            r = subprocess.run([sys.executable, str(HERE / "voices.py"), "resolve", "nope-nope"],
                               capture_output=True, text=True, env=env)
            self.assertNotEqual(r.returncode, 0)
            self.assertIn("Unknown voice", r.stderr)
            r = subprocess.run([sys.executable, str(HERE / "voices.py"), "select", "andrew", "--default"],
                               capture_output=True, text=True, env=env)
            self.assertEqual(r.returncode, 0, r.stderr)
            self.assertTrue((td / "voice-default.json").is_file())
            r = subprocess.run([sys.executable, str(HERE / "voices.py"), "default", "--json"],
                               capture_output=True, text=True, env=env)
            self.assertEqual(r.returncode, 0, r.stderr)
            self.assertEqual(json.loads(r.stdout)["edge_voice"], "en-US-AndrewNeural")
            r = subprocess.run([sys.executable, str(HERE / "voices.py"), "default", "--clear"],
                               capture_output=True, text=True, env=env)
            self.assertEqual(r.returncode, 0, r.stderr)
            self.assertFalse((td / "voice-default.json").exists())
        finally:
            shutil.rmtree(td, ignore_errors=True)

    def test_build_only_missing_and_summary_count_samples_dir(self):
        import contextlib, io
        from unittest import mock
        td = Path(tempfile.mkdtemp(prefix="voices_build_"))
        old = os.environ.get("VOICE_GALLERY_DIR")
        os.environ["VOICE_GALLERY_DIR"] = str(td)
        try:
            ids = ["en-US-AndrewNeural", "en-US-AvaNeural", "en-US-BrianNeural"]
            (td / "samples").mkdir(parents=True)
            (td / "samples" / f"{ids[0]}.mp3").write_bytes(b"x" * 500)
            seen = []

            def fake_build(targets, out_dir, **kw):
                seen.extend(v["id"] for v in targets)
                for v in targets:
                    (Path(out_dir) / Path(v["sample_file"]).name).write_bytes(b"x" * 500)
                return {"generated": len(targets), "cached": 0, "failed": [], "total": len(targets)}

            args = voices.build_parser().parse_args(["build", "--ids", ",".join(ids), "--only-missing", "--quiet"])
            out, err = io.StringIO(), io.StringIO()
            with mock.patch.object(voices, "run_preview_build", side_effect=fake_build):
                with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
                    rc = voices.cmd_build(args)
            self.assertEqual(rc, 0, err.getvalue())
            self.assertEqual(seen, ids[1:])  # existing sample was skipped
            self.assertIn("309 voices, 3 previews ready", out.getvalue())
            page = (td / "index.html").read_text(encoding="utf-8")
            self.assertIn("3 / 309 previews ready", page)
        finally:
            if old is None:
                os.environ.pop("VOICE_GALLERY_DIR", None)
            else:
                os.environ["VOICE_GALLERY_DIR"] = old
            shutil.rmtree(td, ignore_errors=True)


if __name__ == "__main__":
    unittest.main(verbosity=2)

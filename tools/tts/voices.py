#!/usr/bin/env python3
"""Edge TTS voice catalog, preview-mp3 builder and local listen-and-pick gallery.

The catalog snapshot lives next to this script in `edge_voices.json`; preview
sample scripts live in `sample_texts.json`. Previews and the gallery are
generated into `<repo>/voice-gallery/` (git-ignored).

Commands
--------
  voices.py sync [--from-json FILE]        refresh the catalog snapshot from edge-tts
  voices.py list [filters]                 list voices (ID, alias, locale, tags)
  voices.py resolve <name|alias|id>        map a name/alias to its canonical ID
  voices.py sample <name> [--out FILE]     synthesize one preview (default: gallery cache)
  voices.py build [filters]                generate previews + build voice-gallery/index.html
  voices.py select <name> [--project DIR] [--brand SLUG] [--default]
                                           save a choice to project / brand kit / repo default
  voices.py default [--clear]              show or clear the repo-wide default voice

Voice identity
--------------
* id    — exact edge-tts ShortName, e.g. `en-US-AndrewNeural` (canonical, saved).
* alias — unique friendly slug, e.g. `andrew`, `neerja-expressive`.
Resolution is case-insensitive; locale-prefixed forms like `en-us-andrew` also work.
"""
from __future__ import annotations

import argparse
import asyncio
import difflib
import hashlib
import html
import importlib.metadata
import json
import os
import re
import sys
import unicodedata
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO_ROOT = HERE.parents[1]
CATALOG_PATH_ENV = "VOICE_CATALOG_FILE"
DEFAULT_FILE_ENV = "VOICE_DEFAULT_FILE"
GALLERY_ENV = "VOICE_GALLERY_DIR"
DEFAULT_LANGUAGE = "en"
EDGE_VOICE_ID_RE = re.compile(r"^[a-z]{2,3}(?:-[A-Za-z0-9]+)+Neural$")


class VoiceLookupError(LookupError):
    """Raised when a voice name/alias cannot be resolved unambiguously."""


# --------------------------------------------------------------------------- paths
def catalog_path() -> Path:
    return Path(os.environ.get(CATALOG_PATH_ENV) or (HERE / "edge_voices.json"))


def sample_texts_path() -> Path:
    return Path(os.environ.get("VOICE_SAMPLE_TEXTS_FILE") or (HERE / "sample_texts.json"))


def default_voice_path() -> Path:
    return Path(os.environ.get(DEFAULT_FILE_ENV) or (HERE / "voice-default.json"))


def gallery_dir() -> Path:
    return Path(os.environ.get(GALLERY_ENV) or (REPO_ROOT / "voice-gallery"))


# --------------------------------------------------------------------------- helpers
def _utc_now() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def slugify(value: str) -> str:
    text = unicodedata.normalize("NFKD", str(value))
    text = "".join(ch for ch in text if not unicodedata.combining(ch))
    text = text.lower()
    text = re.sub(r"[^a-z0-9]+", "-", text).strip("-")
    return re.sub(r"-{2,}", "-", text)


def _display_name(short_name: str) -> str:
    tail = short_name.rsplit("-", 1)[-1]
    if tail.endswith("Neural"):
        tail = tail[: -len("Neural")]
    words = re.sub(r"(?<=[a-z0-9])(?=[A-Z])", " ", tail).strip()
    return words or tail or short_name


def _edge_package_version() -> str:
    try:
        return importlib.metadata.version("edge-tts")
    except Exception:
        return "unknown"


def looks_like_edge_voice_id(value: str) -> bool:
    return bool(EDGE_VOICE_ID_RE.match(str(value or "").strip()))


def _tag_text(voice: dict) -> str:
    tags = list(voice.get("categories") or []) + list(voice.get("personalities") or [])
    return " · ".join(tags)


# --------------------------------------------------------------------------- catalog
def build_catalog(raw_voices: list, *, generated_at: str | None = None,
                  edge_version: str | None = None) -> dict:
    """Turn the raw edge-tts voice list into the checked-in catalog shape."""
    records = []
    for raw in raw_voices:
        short = str(raw.get("ShortName") or "").strip()
        locale = str(raw.get("Locale") or "").strip()
        if not short or not locale:
            continue
        locale_name = str(raw.get("LocaleName") or locale)
        language = locale.split("-", 1)[0]
        language_name = locale_name.split(" (", 1)[0].strip() or language
        tag = raw.get("VoiceTag") or {}
        name = _display_name(short)
        records.append({
            "id": short,
            "name": name,
            "slug": slugify(name) or slugify(short),
            "locale": locale,
            "locale_name": locale_name,
            "language": language,
            "language_name": language_name,
            "gender": str(raw.get("Gender") or ""),
            "categories": list(tag.get("ContentCategories") or []),
            "personalities": list(tag.get("VoicePersonalities") or []),
            "multilingual": "Multilingual" in short,
        })

    slug_counts = Counter(r["slug"] for r in records)
    used_aliases: set[str] = set()
    voices = []
    for r in records:
        alias = r["slug"]
        if slug_counts[alias] > 1:
            alias = f"{slugify(r['locale'])}-{alias}"
        base = alias
        n = 2
        while alias in used_aliases:
            alias = f"{base}-{n}"
            n += 1
        used_aliases.add(alias)
        voices.append({
            "id": r["id"],
            "alias": alias,
            "name": r["name"],
            "locale": r["locale"],
            "locale_name": r["locale_name"],
            "language": r["language"],
            "language_name": r["language_name"],
            "gender": r["gender"],
            "categories": r["categories"],
            "personalities": r["personalities"],
            "multilingual": r["multilingual"],
        })

    voices.sort(key=lambda v: (v["language_name"].lower(), v["locale"], v["name"].lower(), v["id"]))
    return {
        "schema": 1,
        "generated_at": generated_at or _utc_now(),
        "source": {
            "package": "edge-tts",
            "version": edge_version or _edge_package_version(),
            "count": len(voices),
        },
        "voices": voices,
    }


def load_sample_texts(path: Path | None = None) -> dict:
    p = Path(path) if path else sample_texts_path()
    data = json.loads(p.read_text(encoding="utf-8"))
    data.setdefault("texts", {})
    data.setdefault("locale_texts", {})
    data.setdefault("default_language", DEFAULT_LANGUAGE)
    return data


def sample_text_for(voice: dict, texts_cfg: dict) -> tuple[str, str]:
    locale = voice.get("locale", "")
    language = voice.get("language", DEFAULT_LANGUAGE)
    locale_texts = texts_cfg.get("locale_texts") or {}
    if locale in locale_texts:
        return str(locale_texts[locale]), locale
    texts = texts_cfg.get("texts") or {}
    if language in texts:
        return str(texts[language]), language
    default_lang = texts_cfg.get("default_language", DEFAULT_LANGUAGE)
    if default_lang in texts:
        return str(texts[default_lang]), default_lang
    return "Hello! This is a preview of this voice.", DEFAULT_LANGUAGE


def annotate_voices(catalog: dict, texts_cfg: dict | None = None) -> dict:
    """Return a copy of the catalog with sample_text / sample_lang / sample_file filled in."""
    cfg = texts_cfg if texts_cfg is not None else load_sample_texts()
    out = dict(catalog)
    voices = []
    for v in catalog.get("voices", []):
        item = dict(v)
        text, lang = sample_text_for(item, cfg)
        item["sample_text"] = text
        item["sample_lang"] = lang
        item["sample_file"] = f"samples/{item['id']}.mp3"
        voices.append(item)
    out["voices"] = voices
    return out


def load_catalog(path: Path | None = None, *, annotate: bool = True) -> dict:
    p = Path(path) if path else catalog_path()
    try:
        data = json.loads(p.read_text(encoding="utf-8"))
    except FileNotFoundError as e:
        raise VoiceLookupError(
            f"Voice catalog not found: {p}. Run `python3 tools/tts/voices.py sync` to create it."
        ) from e
    except Exception as e:
        raise VoiceLookupError(f"Could not read voice catalog {p}: {e}") from e
    if not isinstance(data, dict) or not isinstance(data.get("voices"), list):
        raise VoiceLookupError(f"Voice catalog {p} is malformed (missing 'voices' list).")
    return annotate_voices(data) if annotate else data


def fetch_catalog() -> dict:
    """Fetch the live voice list from edge-tts and build a catalog snapshot."""
    try:
        import edge_tts  # lazy: only required for network/sample operations
    except ImportError as e:  # pragma: no cover - environment specific
        raise VoiceLookupError("edge-tts is not installed. Run `pip install edge-tts`.") from e

    async def _go():
        return await edge_tts.list_voices()

    raw = asyncio.run(_go())
    return build_catalog(raw, edge_version=_edge_package_version())


def write_catalog(catalog: dict, path: Path | None = None) -> Path:
    p = Path(path) if path else catalog_path()
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return p


# --------------------------------------------------------------------------- resolution
def _resolution_candidates(query: str, voices: list[dict]) -> list[dict]:
    q = str(query or "").strip().lower()
    if not q:
        return []
    exact = [v for v in voices if v["id"].lower() == q or v["alias"].lower() == q]
    if exact:
        # A canonical ID or a stored alias is authoritative.
        ids = {v["id"] for v in exact}
        return [v for v in voices if v["id"] in ids]

    q_slug = slugify(query)
    if q_slug.endswith("-neural"):
        q_slug = q_slug[: -len("-neural")]

    matched_ids: set[str] = set()
    for v in voices:
        keys = {
            v["id"].lower(),
            v["id"].lower()[: -len("neural")] if v["id"].lower().endswith("neural") else v["id"].lower(),
            slugify(v["alias"]),
            slugify(v["name"]),
            slugify(f"{v['locale']}-{v['alias']}"),
            slugify(f"{v['locale']}-{v['name']}"),
        }
        if q_slug and q_slug in keys:
            matched_ids.add(v["id"])
    return [v for v in voices if v["id"] in matched_ids]


def _suggestions(query: str, voices: list[dict], n: int = 5) -> list[str]:
    pool = []
    for v in voices:
        pool.extend([v["id"], v["alias"], f"{v['locale'].lower()}-{v['alias']}", v["name"]])
    q = str(query or "")
    out = []
    seen = set()
    for s in difflib.get_close_matches(q, pool, n=n * 2, cutoff=0.45) + difflib.get_close_matches(
        q.lower(), [p.lower() for p in pool], n=n * 2, cutoff=0.4
    ):
        if s.lower() not in seen:
            seen.add(s.lower())
            out.append(s)
    return out[:n]


def resolve_voice(query: str, catalog: dict | None = None) -> dict:
    """Resolve a canonical ID, alias, locale-prefixed alias or display name to a voice."""
    cat = catalog if catalog is not None else load_catalog()
    voices = cat.get("voices", []) if isinstance(cat, dict) else list(cat)
    candidates = _resolution_candidates(query, voices)
    if len(candidates) == 1:
        return candidates[0]
    if len(candidates) > 1:
        ids = ", ".join(v["id"] for v in candidates[:8])
        raise VoiceLookupError(f"Voice '{query}' is ambiguous. Use one of: {ids}")
    sugg = _suggestions(query, voices)
    hint = f" Did you mean: {', '.join(sugg)}?" if sugg else ""
    raise VoiceLookupError(
        f"Unknown voice '{query}'. Run `python3 tools/tts/voices.py list` or open the voice gallery.{hint}"
    )


def find_voice_for_query(query: str, catalog: dict | None = None) -> dict:
    """Resolve a voice, accepting a full edge-tts ID that is newer than the catalog."""
    try:
        return resolve_voice(query, catalog)
    except VoiceLookupError:
        q = str(query or "").strip()
        if looks_like_edge_voice_id(q):
            return {
                "id": q, "alias": slugify(q), "name": _display_name(q), "locale": "-".join(q.split("-")[:2]),
                "locale_name": "", "language": q.split("-", 1)[0], "language_name": q.split("-", 1)[0],
                "gender": "", "categories": [], "personalities": [], "multilingual": "Multilingual" in q,
                "unlisted": True, "sample_text": "", "sample_lang": DEFAULT_LANGUAGE,
                "sample_file": f"samples/{q}.mp3",
            }
        raise


# --------------------------------------------------------------------------- default voice config
def read_default_voice(path: Path | None = None, *, strict: bool = False) -> dict | None:
    p = Path(path) if path else default_voice_path()
    if not p.is_file():
        return None
    try:
        data = json.loads(p.read_text(encoding="utf-8"))
        if not isinstance(data, dict) or not data.get("provider"):
            raise ValueError("expected an object with 'provider'")
        provider = data.get("provider")
        if provider not in ("elevenlabs", "edge-tts", "auto"):
            raise ValueError(f"invalid provider '{provider}'")
        if data.get("edge_voice") is not None and not isinstance(data.get("edge_voice"), str):
            raise ValueError("edge_voice must be a string")
        return data
    except Exception as e:
        if strict:
            raise VoiceLookupError(f"Invalid default voice file {p}: {e}") from e
        return None


def write_default_voice(canonical_id: str, alias: str | None = None, path: Path | None = None) -> Path:
    p = Path(path) if path else default_voice_path()
    p.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "provider": "edge-tts",
        "edge_voice": canonical_id,
        "alias": alias,
        "set_at": _utc_now(),
    }
    p.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    return p


def clear_default_voice(path: Path | None = None) -> bool:
    p = Path(path) if path else default_voice_path()
    if p.exists():
        p.unlink()
        return True
    return False


# --------------------------------------------------------------------------- preview synthesis
async def _default_synth(text: str, voice_id: str, out_path: Path, timeout: float) -> None:
    import edge_tts  # lazy network dependency

    tmp = out_path.with_name(f".{out_path.name}.{os.getpid()}.tmp")
    try:
        comm = edge_tts.Communicate(
            text, voice_id, boundary="SentenceBoundary",
            connect_timeout=min(20, max(5, int(timeout))),
            receive_timeout=max(1, int(timeout)), max_retries=2, retry_delay=1.0,
        )
        with open(tmp, "wb") as f:
            async def _collect():
                async for chunk in comm.stream():
                    if chunk.get("type") == "audio" and chunk.get("data"):
                        f.write(chunk["data"])
            await asyncio.wait_for(_collect(), timeout=max(10.0, timeout * 2.5))
        if tmp.stat().st_size < 400:
            raise RuntimeError("edge-tts returned no audio")
        tmp.replace(out_path)
    finally:
        try:
            if tmp.exists():
                tmp.unlink()
        except OSError:
            pass


async def synthesize_preview(text: str, voice_id: str, out_path, *, timeout: float = 45.0,
                             retries: int = 2, synth=None) -> Path:
    """Synthesize one preview MP3 with retries; only replaces out_path on success."""
    out = Path(out_path)
    out.parent.mkdir(parents=True, exist_ok=True)
    last_err: Exception | None = None
    for attempt in range(max(0, retries) + 1):
        try:
            if synth is not None:
                await synth(text, voice_id, out)
            else:
                await _default_synth(text, voice_id, out, timeout)
            if not out.is_file() or out.stat().st_size < 400:
                raise RuntimeError("preview file is empty")
            return out
        except Exception as e:  # network, timeout, service errors
            last_err = e
            if attempt < retries:
                await asyncio.sleep(min(8.0, 1.2 * (2 ** attempt)))
    raise RuntimeError(f"{type(last_err).__name__}: {last_err}")


async def generate_previews(voices: list[dict], out_dir, *, force: bool = False, workers: int = 6,
                            timeout: float = 45.0, retries: int = 2, synth=None, progress=None) -> dict:
    """Generate cached preview MP3s for the given annotated voices.

    `synth(text, voice_id, path)` can be injected by tests. `progress(index, total,
    voice, status, error)` is called as each job finishes.
    """
    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    sem = asyncio.Semaphore(max(1, int(workers)))
    lock = asyncio.Lock()
    queue: list[dict] = []
    cached = 0
    for v in voices:
        target = out / Path(v["sample_file"]).name
        if not force and target.is_file() and target.stat().st_size >= 400:
            cached += 1
        else:
            queue.append(v)
    total = len(voices)
    generated = 0
    failed: list[dict] = []
    done = total - len(queue)
    if progress:
        for v in voices[:cached]:
            pass

    async def run_one(v: dict):
        nonlocal generated, done
        async with sem:
            target = out / Path(v["sample_file"]).name
            err = None
            try:
                await synthesize_preview(v.get("sample_text") or "Hello! This is a preview of this voice.",
                                         v["id"], target, timeout=timeout, retries=retries, synth=synth)
            except Exception as e:
                err = str(e)
            async with lock:
                done += 1
                if err:
                    failed.append({"id": v["id"], "error": err})
                else:
                    generated += 1
                if progress:
                    progress(done, total, v, "failed" if err else "generated", err)

    if queue:
        await asyncio.gather(*(run_one(v) for v in queue))
    return {"total": total, "generated": generated, "cached": cached, "failed": failed}


def run_preview_build(voices: list[dict], out_dir, *, force: bool = False, workers: int = 6,
                      timeout: float = 45.0, retries: int = 2, synth=None, progress=None) -> dict:
    return asyncio.run(generate_previews(
        voices, out_dir, force=force, workers=workers, timeout=timeout, retries=retries,
        synth=synth, progress=progress,
    ))


# --------------------------------------------------------------------------- gallery HTML
_CSS = r"""
:root{
  --ink:#0f1f1a; --muted:#5d7268; --line:#dbe7df; --paper:#f4f8f4; --card:#ffffff;
  --deep:#071712; --deep-2:#0f2b23; --lime:#c9f24d; --green:#16a066; --green-dark:#0f7a4d;
  --amber:#ffd166; --danger:#b42318; --shadow:0 14px 34px rgba(9,31,23,.10);
  --radius:18px; --font:"Inter","Avenir Next","Segoe UI",system-ui,-apple-system,sans-serif;
}
*{box-sizing:border-box}
[hidden]{display:none !important}
html{scroll-behavior:smooth}
body{margin:0;background:var(--paper);color:var(--ink);font-family:var(--font);line-height:1.45;-webkit-font-smoothing:antialiased;padding-bottom:96px}
button,input,select{font:inherit}
button{cursor:pointer}
button:disabled{cursor:not-allowed}
a{color:var(--green-dark)}
:focus-visible{outline:3px solid #2f9e68;outline-offset:2px;border-radius:8px}
.hero{position:relative;overflow:hidden;background:var(--deep);color:#f4fff8;padding:54px 24px 42px}
.hero::before,.hero::after{content:"";position:absolute;border-radius:50%;filter:blur(10px);pointer-events:none}
.hero::before{width:520px;height:520px;right:-140px;top:-260px;background:radial-gradient(circle at 40% 40%,rgba(201,242,77,.50),rgba(22,160,102,.16) 48%,transparent 70%)}
.hero::after{width:420px;height:420px;left:-180px;bottom:-280px;background:radial-gradient(circle at 50% 50%,rgba(34,211,238,.28),transparent 66%)}
.hero-inner{position:relative;z-index:1;max-width:1320px;margin:0 auto}
.eyebrow{display:inline-flex;align-items:center;gap:8px;font-size:12px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:var(--lime);border:1px solid rgba(201,242,77,.38);background:rgba(201,242,77,.08);padding:7px 12px;border-radius:999px}
.hero h1{font-size:clamp(34px,5vw,58px);line-height:1.04;letter-spacing:-.035em;margin:18px 0 12px;max-width:820px}
.hero p.lede{font-size:clamp(15px,1.8vw,19px);color:#c9dbd2;max-width:740px;margin:0 0 24px}
.steps{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 26px;padding:0;list-style:none}
.steps li{display:flex;align-items:center;gap:9px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);border-radius:999px;padding:8px 14px 8px 8px;font-size:13.5px;color:#e8f5ee}
.steps b{display:inline-grid;place-items:center;width:22px;height:22px;border-radius:50%;background:var(--lime);color:var(--deep);font-size:12px}
code{font-family:"SFMono-Regular",Consolas,"Liberation Mono",Menlo,monospace;font-size:.92em}
.stats{display:flex;flex-wrap:wrap;gap:26px}
.stat strong{display:block;font-size:26px;letter-spacing:-.02em;color:#fff}
.stat span{font-size:12px;color:#9db5aa;text-transform:uppercase;letter-spacing:.1em;font-weight:700}
main{max-width:1320px;margin:0 auto;padding:0 24px}
.toolbar{position:sticky;top:0;z-index:20;background:rgba(244,248,244,.93);backdrop-filter:blur(12px);border-bottom:1px solid var(--line);margin:0 -24px 22px;padding:14px 24px}
.toolbar-inner{max-width:1320px;margin:0 auto;display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.search-wrap{position:relative;flex:1 1 260px;min-width:220px}
.search-wrap svg{position:absolute;left:13px;top:50%;transform:translateY(-50%);width:17px;height:17px;color:var(--muted);pointer-events:none}
.search-wrap input{width:100%;padding:11px 13px 11px 38px;border:1px solid var(--line);border-radius:12px;background:#fff;color:var(--ink);box-shadow:0 1px 0 rgba(15,31,26,.03)}
.search-wrap input::placeholder{color:#83968c}
select{padding:10px 30px 10px 11px;border:1px solid var(--line);border-radius:11px;background:#fff;color:var(--ink);max-width:190px}
select:disabled{opacity:.55}
.toggle{display:inline-flex;align-items:center;gap:7px;font-size:13px;font-weight:600;color:#32473e;background:#fff;border:1px solid var(--line);border-radius:999px;padding:8px 12px;cursor:pointer;user-select:none;white-space:nowrap}
.toggle input{accent-color:var(--green-dark);margin:0}
.toggle.on{background:#e9f8ef;border-color:#9bd6b5;color:#0c5d3a}
.select-btn,.ghost-btn,.copy-btn,.play-btn,.use-btn,.icon-btn{border:1px solid transparent;border-radius:11px;font-weight:700;transition:transform .12s ease,background .12s ease,border-color .12s ease,color .12s ease}
.select-btn,.ghost-btn{padding:10px 13px;font-size:13px}
.select-btn{background:var(--ink);color:#fff}
.select-btn:hover:not(:disabled){background:#1b3a2f}
.select-btn:disabled{background:#ccd8d1;color:#f4f8f4}
.ghost-btn{background:#fff;border-color:var(--line);color:#31463d}
.ghost-btn:hover{border-color:#a9c4b6}
.toolbar .spacer{flex:1 1 auto}
.toolbar select:disabled{display:none}
.results-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin:0 0 16px}
#count{font-size:13.5px;color:var(--muted);font-weight:600}
#count strong{color:var(--ink)}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:16px}
.voice-card{position:relative;display:flex;flex-direction:column;gap:11px;background:var(--card);border:1px solid var(--line);border-radius:var(--radius);padding:17px;box-shadow:0 1px 0 rgba(15,31,26,.03);transition:transform .16s ease,box-shadow .16s ease,border-color .16s ease}
.voice-card:hover{transform:translateY(-2px);box-shadow:var(--shadow);border-color:#c2d8cb}
.voice-card.is-playing{border-color:#55b988;box-shadow:0 0 0 3px rgba(22,160,102,.12),var(--shadow)}
.voice-card.no-preview{background:#fbfcfb}
.card-top{display:flex;align-items:flex-start;gap:11px}
.avatar{flex:0 0 42px;height:42px;border-radius:13px;display:grid;place-items:center;font-weight:800;font-size:18px;color:#fff;background:linear-gradient(140deg,hsl(var(--hue) 62% 44%),hsl(calc(var(--hue) + 28) 70% 32%));box-shadow:inset 0 0 0 1px rgba(255,255,255,.18)}
.titles{min-width:0;flex:1 1 auto}
.titles h3{margin:1px 0 2px;font-size:16.5px;line-height:1.2;letter-spacing:-.01em;display:flex;flex-wrap:wrap;align-items:center;gap:6px}
.badge{display:inline-flex;align-items:center;border-radius:999px;font-size:10px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;padding:3px 7px;white-space:nowrap}
.badge.multi{background:#e8f1ff;color:#1d4f9c}
.badge.missing{background:#fdeceb;color:var(--danger)}
.badge.gender{background:#f1f5f2;color:#496155;text-transform:none;letter-spacing:0;font-size:11px;padding:2px 8px}
.locale{margin:0;font-size:12.5px;color:var(--muted);line-height:1.35}
.locale code{margin-left:5px;color:#476156;background:#eef4ef;border-radius:5px;padding:1px 5px;font-size:11px}
.star-btn{flex:0 0 34px;height:34px;border-radius:10px;border:1px solid var(--line);background:#fff;color:#9eb3a6;font-size:17px;line-height:1;display:grid;place-items:center}
.star-btn:hover{color:#c58a00;border-color:#ecd28b;background:#fffaf0}
.star-btn[aria-pressed="true"]{color:#d99a00;background:#fff5d9;border-color:#efd181}
.chips{display:flex;flex-wrap:wrap;gap:5px}
.chip{font-size:11px;font-weight:600;color:#52685d;background:#f1f5f2;border-radius:999px;padding:3px 8px;white-space:nowrap}
.id-row{display:flex;align-items:center;gap:8px;background:#f6faf7;border:1px solid #e2ece5;border-radius:10px;padding:7px 8px 7px 10px}
.id-row code{flex:1 1 auto;min-width:0;overflow-wrap:anywhere;font-size:12px;font-weight:700;color:#143a2c;line-height:1.35}
.alias-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:11.5px;color:var(--muted)}
.alias-row code{color:#274a3a;background:#eef5f0;border-radius:5px;padding:2px 6px;font-weight:700}
.copy-btn{border-color:#cfe0d6;background:#fff;color:#1d4a37;font-size:11px;padding:5px 8px;border-radius:8px;white-space:nowrap}
.copy-btn:hover{background:#eaf6ef;border-color:#a9cdb9}
.sample-text{margin:0;font-size:12.5px;color:#5a7065;font-style:italic;line-height:1.45;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.card-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:auto;padding-top:2px}
.play-btn{flex:1 1 140px;display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:10px 12px;background:var(--green-dark);color:#fff;font-size:13px}
.play-btn:hover:not(:disabled){background:#0b6841}
.play-btn:disabled{background:#d5e0da;color:#6f8579}
.play-btn .glyph{font-size:11px;line-height:1;letter-spacing:0}
.use-btn{flex:0 1 auto;padding:10px 11px;background:#f1f6f2;border-color:#d6e5dc;color:#27483a;font-size:12.5px}
.use-btn:hover{background:#e3f1e9}
.empty{text-align:center;padding:58px 20px;background:#fff;border:1px dashed #bbd0c3;border-radius:var(--radius);color:var(--muted)}
.empty strong{display:block;color:var(--ink);font-size:20px;margin-bottom:5px}
.player{position:fixed;left:0;right:0;bottom:0;z-index:40;background:rgba(7,23,18,.97);color:#f2fff8;border-top:1px solid rgba(255,255,255,.12);box-shadow:0 -12px 34px rgba(4,18,12,.25);backdrop-filter:blur(12px)}
.player-inner{max-width:1320px;margin:0 auto;display:flex;align-items:center;gap:14px;padding:11px 24px}
.now-playing{min-width:0;flex:0 1 260px}
.now-playing .label{font-size:10px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:var(--lime);display:block;margin-bottom:2px}
.now-playing strong{display:block;font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.now-playing span.id{display:block;font-size:10.5px;color:#9db5aa;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-family:"SFMono-Regular",Consolas,monospace}
.player audio{flex:1 1 auto;min-width:180px;height:38px;accent-color:var(--lime)}
.player .icon-btn{flex:0 0 34px;height:34px;border-radius:50%;background:rgba(255,255,255,.1);color:#fff;font-size:18px;line-height:1}
.player .icon-btn:hover{background:rgba(255,255,255,.18)}
.toast{position:fixed;left:50%;bottom:86px;transform:translate(-50%,12px);z-index:60;background:#0d261e;color:#f2fff8;border:1px solid rgba(201,242,77,.35);border-radius:999px;padding:9px 16px;font-size:13px;font-weight:600;box-shadow:0 10px 28px rgba(4,18,12,.28);opacity:0;pointer-events:none;transition:opacity .18s ease,transform .18s ease;max-width:min(90vw,560px);text-align:center;overflow-wrap:anywhere}
.toast.show{opacity:1;transform:translate(-50%,0)}
.footnote{color:var(--muted);font-size:12px;margin:24px 0 10px;text-align:center}
@media (max-width:700px){
  .hero{padding:36px 18px 30px}
  main{padding:0 14px}
  .toolbar{margin:0 -14px 16px;padding:11px 14px}
  .toolbar-inner{gap:8px}
  .search-wrap{flex-basis:100%}
  select{max-width:100%;flex:1 1 130px}
  .grid{grid-template-columns:1fr}
  .player-inner{padding:9px 14px;gap:9px;flex-wrap:wrap}
  .now-playing{flex:1 1 100%}
  .player audio{flex:1 1 auto;min-width:0}
  body{padding-bottom:136px}
  .stats{gap:18px}
}
@media (prefers-reduced-motion:reduce){
  *{transition:none !important;scroll-behavior:auto !important}
  .voice-card:hover{transform:none}
}
"""

_JS = r"""
(function(){
  "use strict";
  var cards = Array.prototype.slice.call(document.querySelectorAll(".voice-card"));
  var searchEl = document.getElementById("search");
  var langEl = document.getElementById("lang");
  var localeEl = document.getElementById("locale");
  var genderEl = document.getElementById("gender");
  var tagEl = document.getElementById("tag");
  var previewEl = document.getElementById("only-preview");
  var shortlistEl = document.getElementById("only-shortlist");
  var shortlistBtn = document.getElementById("shortlist-toggle");
  var resetBtn = document.getElementById("reset");
  var copyShortlistBtn = document.getElementById("copy-shortlist");
  var countEl = document.getElementById("count");
  var emptyEl = document.getElementById("empty");
  var toastEl = document.getElementById("toast");
  var playerEl = document.getElementById("player");
  var audioEl = document.getElementById("player-audio");
  var nowNameEl = document.getElementById("now-name");
  var nowIdEl = document.getElementById("now-id");
  var closePlayerBtn = document.getElementById("player-close");

  var STORE_KEY = "edgeVoiceGallery.shortlist.v1";
  var shortlist = loadShortlist();
  var activeCard = null;
  var activeId = null;
  var toastTimer = null;

  function loadShortlist(){
    try {
      var raw = window.localStorage.getItem(STORE_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(arr) ? arr.filter(function(x){ return typeof x === "string"; }) : []);
    } catch (e) { return new Set(); }
  }
  function saveShortlist(){
    try { window.localStorage.setItem(STORE_KEY, JSON.stringify(Array.from(shortlist))); } catch (e) {}
  }
  function toast(message){
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function(){ toastEl.classList.remove("show"); }, 1800);
  }
  function fallbackCopy(text){
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-1000px";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta);
    return ok;
  }
  function copyText(text){
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function(){ return true; }, function(){ return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function buildLocaleOptions(){
    var lang = langEl.value;
    var current = localeEl.value;
    var entries = [];
    var seen = new Set();
    cards.forEach(function(card){
      if (lang && card.dataset.lang !== lang) return;
      var loc = card.dataset.locale;
      if (!seen.has(loc)) {
        seen.add(loc);
        entries.push([loc, card.dataset.localeName || loc]);
      }
    });
    entries.sort(function(a, b){ return a[1].localeCompare(b[1]); });
    localeEl.innerHTML = "";
    var all = document.createElement("option");
    all.value = "";
    all.textContent = "All locales";
    localeEl.appendChild(all);
    entries.forEach(function(pair){
      var opt = document.createElement("option");
      opt.value = pair[0];
      opt.textContent = pair[1];
      localeEl.appendChild(opt);
    });
    if (seen.has(current)) localeEl.value = current; else localeEl.value = "";
  }

  function applyFilters(){
    var q = searchEl.value.trim().toLowerCase();
    var tokens = q ? q.split(/\s+/) : [];
    var lang = langEl.value;
    var locale = localeEl.value;
    var gender = genderEl.value;
    var tag = tagEl.value;
    var onlyPreview = previewEl.checked;
    var onlyShortlist = shortlistEl.checked;
    var shown = 0;
    cards.forEach(function(card){
      var hay = card.dataset.search || "";
      var ok = true;
      for (var i = 0; i < tokens.length; i++) {
        if (hay.indexOf(tokens[i]) === -1) { ok = false; break; }
      }
      if (ok && lang && card.dataset.lang !== lang) ok = false;
      if (ok && locale && card.dataset.locale !== locale) ok = false;
      if (ok && gender && card.dataset.gender !== gender) ok = false;
      if (ok && tag) {
        var tags = (card.dataset.tags || "").split("|");
        if (tags.indexOf(tag) === -1) ok = false;
      }
      if (ok && onlyPreview && card.dataset.hasPreview !== "1") ok = false;
      if (ok && onlyShortlist && !shortlist.has(card.dataset.id)) ok = false;
      card.hidden = !ok;
      if (ok) shown += 1;
    });
    countEl.innerHTML = "Showing <strong>" + shown + "</strong> of <strong>" + cards.length + "</strong> voices";
    emptyEl.hidden = shown !== 0;
    resetBtn.disabled = !(q || lang || locale || gender || tag || onlyPreview || onlyShortlist);
  }

  function refreshShortlist(){
    cards.forEach(function(card){
      var star = card.querySelector(".star-btn");
      if (!star) return;
      var on = shortlist.has(card.dataset.id);
      star.setAttribute("aria-pressed", on ? "true" : "false");
      star.setAttribute("aria-label", (on ? "Remove " : "Add ") + (card.dataset.name || card.dataset.id) + (on ? " from shortlist" : " to shortlist"));
      star.title = on ? "Remove from shortlist" : "Add to shortlist";
    });
    shortlistBtn.textContent = "★ Shortlist (" + shortlist.size + ")";
    shortlistBtn.classList.toggle("on", shortlist.size > 0);
    shortlistEl.disabled = shortlist.size === 0;
    copyShortlistBtn.disabled = shortlist.size === 0;
    if (shortlist.size === 0 && shortlistEl.checked) shortlistEl.checked = false;
  }

  function resetCard(card){
    if (!card) return;
    card.classList.remove("is-playing");
    var btn = card.querySelector(".play-btn");
    if (!btn) return;
    var glyph = btn.querySelector(".glyph");
    var label = btn.querySelector(".play-label");
    if (glyph) glyph.textContent = "▶";
    if (label) label.textContent = "Play sample";
  }

  function activateCard(card, autoplay){
    var btn = card.querySelector(".play-btn");
    if (!btn || btn.disabled) return;
    if (activeCard && activeCard !== card) resetCard(activeCard);
    if (activeId !== card.dataset.id) {
      activeId = card.dataset.id;
      activeCard = card;
      audioEl.src = btn.dataset.sample;
      audioEl.load();
      nowNameEl.textContent = (card.dataset.name || card.dataset.id) + (card.dataset.alias ? " · " + card.dataset.alias : "");
      nowIdEl.textContent = card.dataset.id;
    }
    activeCard = card;
    playerEl.hidden = false;
    if (autoplay) {
      var p = audioEl.play();
      if (p && typeof p.catch === "function") {
        p.catch(function(){
          resetCard(card);
          toast("Could not play this sample. Try rebuilding previews.");
        });
      }
    }
  }

  function setPlayingUI(card, playing){
    if (!card) return;
    var btn = card.querySelector(".play-btn");
    if (!btn) return;
    card.classList.toggle("is-playing", playing);
    var glyph = btn.querySelector(".glyph");
    var label = btn.querySelector(".play-label");
    if (glyph) glyph.textContent = playing ? "❚❚" : "▶";
    if (label) label.textContent = playing ? "Pause" : "Play sample";
  }

  function stopAndClose(){
    audioEl.pause();
    audioEl.removeAttribute("src");
    audioEl.load();
    resetCard(activeCard);
    activeCard = null;
    activeId = null;
    playerEl.hidden = true;
  }

  searchEl.addEventListener("input", applyFilters);
  langEl.addEventListener("change", function(){ buildLocaleOptions(); applyFilters(); });
  [localeEl, genderEl, tagEl].forEach(function(el){ el.addEventListener("change", applyFilters); });
  [previewEl, shortlistEl].forEach(function(el){ el.addEventListener("change", applyFilters); });
  shortlistBtn.addEventListener("click", function(){
    if (shortlist.size === 0) { toast("Star a few voices first"); return; }
    shortlistEl.checked = !shortlistEl.checked;
    applyFilters();
  });
  resetBtn.addEventListener("click", function(){
    searchEl.value = "";
    langEl.value = "";
    buildLocaleOptions();
    genderEl.value = "";
    tagEl.value = "";
    previewEl.checked = false;
    shortlistEl.checked = false;
    applyFilters();
  });
  copyShortlistBtn.addEventListener("click", function(){
    if (shortlist.size === 0) { toast("Shortlist is empty"); return; }
    var ids = cards.filter(function(c){ return shortlist.has(c.dataset.id); }).map(function(c){ return c.dataset.id; });
    copyText(ids.join("\n")).then(function(ok){ toast(ok ? "Copied " + ids.length + " shortlisted voice IDs" : "Copy failed"); });
  });

  cards.forEach(function(card){
    var playBtn = card.querySelector(".play-btn");
    if (playBtn) {
      playBtn.addEventListener("click", function(){
        if (playBtn.disabled) return;
        if (activeId === card.dataset.id) {
          if (audioEl.paused) { activateCard(card, true); } else { audioEl.pause(); }
        } else {
          activateCard(card, true);
        }
      });
    }
    var star = card.querySelector(".star-btn");
    if (star) {
      star.addEventListener("click", function(){
        var id = card.dataset.id;
        if (shortlist.has(id)) shortlist.delete(id); else shortlist.add(id);
        saveShortlist();
        refreshShortlist();
        applyFilters();
        toast(shortlist.has(id) ? "Added to shortlist" : "Removed from shortlist");
      });
    }
  });

  audioEl.addEventListener("play", function(){ setPlayingUI(activeCard, true); });
  audioEl.addEventListener("pause", function(){ setPlayingUI(activeCard, false); });
  audioEl.addEventListener("ended", function(){
    resetCard(activeCard);
    if (activeCard) {
      var btn = activeCard.querySelector(".play-btn");
      if (btn) { var label = btn.querySelector(".play-label"); if (label) label.textContent = "Replay"; }
    }
  });
  closePlayerBtn.addEventListener("click", stopAndClose);

  document.addEventListener("click", function(ev){
    var target = ev.target.closest ? ev.target.closest("[data-copy]") : null;
    if (!target) return;
    var text = target.getAttribute("data-copy") || "";
    copyText(text).then(function(ok){
      if (!ok) { toast("Copy failed — select the text manually"); return; }
      var msg = target.getAttribute("data-copy-label") || "Copied";
      toast(msg + ": " + (text.length > 54 ? text.slice(0, 51) + "…" : text));
    });
  });

  buildLocaleOptions();
  refreshShortlist();
  applyFilters();
})();
"""


def _hue_for(voice_id: str) -> int:
    return int(hashlib.sha256(voice_id.encode("utf-8")).hexdigest()[:2], 16) % 360


def _esc(value) -> str:
    return html.escape(str(value if value is not None else ""), quote=True)


def _card_html(v: dict, available: bool) -> str:
    eid = _esc(v["id"])
    ename = _esc(v.get("name") or v["id"])
    ealias = _esc(v.get("alias") or "")
    elocale = _esc(v.get("locale") or "")
    elocale_name = _esc(v.get("locale_name") or v.get("locale") or "")
    egender = _esc(v.get("gender") or "")
    emulti = _esc(v.get("multilingual") or False)
    tags = list(v.get("categories") or []) + list(v.get("personalities") or [])
    tags_lower = "|".join(t.lower() for t in tags)
    sample_text = v.get("sample_text") or ""
    search_parts = [v["id"], v.get("alias", ""), v.get("name", ""), v.get("locale", ""),
                    v.get("locale_name", ""), v.get("language_name", ""), v.get("gender", ""),
                    " ".join(tags), sample_text, v.get("language", "")]
    search = _esc(" ".join(str(p) for p in search_parts if p).lower())
    has_preview = "1" if available else "0"
    sample_rel = _esc(v.get("sample_file") or f"samples/{v['id']}.mp3")
    initial = _esc((v.get("name") or v["id"])[:1].upper())
    hue = _hue_for(v["id"])
    request = _esc(f"Use edge-tts voice {v.get('alias') or v['id']} ({v['id']}) for this video.")
    chips = ""
    if v.get("gender"):
        chips += f'<span class="chip">{_esc(v["gender"])}</span>'
    for tag in tags[:4]:
        chips += f'<span class="chip">{_esc(tag)}</span>'
    badges = ""
    if v.get("multilingual"):
        badges += '<span class="badge multi">Multilingual</span>'
    if not available:
        badges += '<span class="badge missing">No preview</span>'
    play_attr = f'data-sample="{sample_rel}" data-id="{eid}" data-name="{ename}" data-alias="{ealias}"'
    if available:
        play_label = "Play sample"
        missing_html = ""
    else:
        play_attr += " disabled"
        play_label = "Preview unavailable"
        missing_html = '<div class="sample-text" style="font-style:normal">Preview not generated yet — run <code>voices.py build</code>.</div>'
    alias_html = ""
    if v.get("alias") and v.get("alias") != v["id"]:
        alias_html = (
            f'<div class="alias-row">Alias <code>{ealias}</code>'
            f'<button type="button" class="copy-btn" data-copy="{ealias}" data-copy-label="Copied alias">Copy alias</button>'
            f'<button type="button" class="copy-btn" data-copy="{request}" data-copy-label="Copied request">Copy request</button></div>'
        )
    else:
        alias_html = (
            f'<div class="alias-row"><button type="button" class="copy-btn" data-copy="{request}" data-copy-label="Copied request">Copy request</button></div>'
        )
    return f"""
<article class="voice-card{' no-preview' if not available else ''}" data-id="{eid}" data-name="{ename}" data-alias="{ealias}" data-lang="{_esc(v.get('language'))}" data-locale="{elocale}" data-locale-name="{elocale_name}" data-gender="{egender}" data-multilingual="{emulti}" data-tags="{_esc(tags_lower)}" data-has-preview="{has_preview}" data-search="{search}">
  <div class="card-top">
    <div class="avatar" style="--hue:{hue}" aria-hidden="true">{initial}</div>
    <div class="titles">
      <h3>{ename} {badges}</h3>
      <p class="locale">{elocale_name} <code>{elocale}</code></p>
    </div>
    <button type="button" class="star-btn" aria-pressed="false" aria-label="Add {ename} to shortlist" title="Add to shortlist">★</button>
  </div>
  <div class="chips">{chips}</div>
  <div class="id-row">
    <code>{eid}</code>
    <button type="button" class="copy-btn" data-copy="{eid}" data-copy-label="Copied voice ID">Copy ID</button>
  </div>
  {alias_html}
  <p class="sample-text" title="{_esc(sample_text)}">{_esc(sample_text)}</p>
  {missing_html}
  <div class="card-actions">
    <button type="button" class="play-btn" {play_attr}>
      <span class="glyph" aria-hidden="true">▶</span><span class="play-label">{play_label}</span>
    </button>
    <button type="button" class="use-btn" data-copy="{request}" data-copy-label="Copied request">Copy request</button>
  </div>
</article>"""


def render_gallery(voices: list[dict], *, generated_at: str | None = None,
                   output_dir: Path | None = None) -> str:
    """Render the self-contained gallery page for annotated voices."""
    out_dir = Path(output_dir) if output_dir else None
    rendered_cards = []
    preview_count = 0
    for v in voices:
        if out_dir is not None:
            available = (out_dir / Path(v.get("sample_file") or f"samples/{v['id']}.mp3")).is_file()
        else:
            available = bool(v.get("available", True))
        if available:
            preview_count += 1
        card = _card_html(v, available)
        rendered_cards.append(card)

    languages = {}
    for v in voices:
        code = v.get("language") or ""
        if code and code not in languages:
            languages[code] = v.get("language_name") or code
    lang_options = "".join(
        f'<option value="{_esc(code)}">{_esc(name)} ({_esc(code)})</option>'
        for code, name in sorted(languages.items(), key=lambda kv: kv[1].lower())
    )
    genders = sorted({v.get("gender") for v in voices if v.get("gender")})
    gender_options = "".join(f'<option value="{_esc(g)}">{_esc(g)}</option>' for g in genders)
    all_tags: dict[str, str] = {}
    for v in voices:
        for t in list(v.get("categories") or []) + list(v.get("personalities") or []):
            if t:
                all_tags.setdefault(str(t).lower(), str(t))
    tag_options = "".join(
        f'<option value="{_esc(k)}">{_esc(label)}</option>'
        for k, label in sorted(all_tags.items(), key=lambda kv: kv[1].lower())
    )
    locale_count = len({v.get("locale") for v in voices if v.get("locale")})
    when = generated_at or _utc_now()
    catalog_note = f'{len(voices)} voices · {len(languages)} languages · {locale_count} locales'
    preview_note = f'{preview_count} / {len(voices)} previews ready'
    cards_html = "".join(rendered_cards)
    total = len(voices)
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Edge TTS Voice Gallery — listen &amp; pick</title>
<meta name="description" content="Listen to edge-tts voices and copy the exact voice ID for your next video.">
<style>{_CSS}</style>
</head>
<body>
<header class="hero">
  <div class="hero-inner">
    <span class="eyebrow">edge-tts voice library</span>
    <h1>Hear every voice. Pick the one for your video.</h1>
    <p class="lede">Play any sample, shortlist your favourites, then copy the exact voice ID and tell your agent to use it. Everything on this page runs locally — no account, no API key.</p>
    <ol class="steps">
      <li><b>1</b> Listen to samples</li>
      <li><b>2</b> Star your shortlist</li>
      <li><b>3</b> Copy the voice ID</li>
      <li><b>4</b> Tell the agent: <code>Use &lt;ID&gt; for this video</code></li>
    </ol>
    <div class="stats">
      <div class="stat"><strong>{total}</strong><span>voices</span></div>
      <div class="stat"><strong>{len(languages)}</strong><span>languages</span></div>
      <div class="stat"><strong>{locale_count}</strong><span>locales</span></div>
      <div class="stat"><strong>{preview_count}</strong><span>previews ready</span></div>
    </div>
  </div>
</header>
<main>
  <div class="toolbar">
    <div class="toolbar-inner">
      <div class="search-wrap">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.2-3.2"></path></svg>
        <input id="search" type="search" placeholder="Search voice, name, ID, language, tag…" aria-label="Search voices" autocomplete="off">
      </div>
      <select id="lang" aria-label="Filter by language"><option value="">All languages</option>{lang_options}</select>
      <select id="locale" aria-label="Filter by locale"><option value="">All locales</option></select>
      <select id="gender" aria-label="Filter by gender"><option value="">Any gender</option>{gender_options}</select>
      <select id="tag" aria-label="Filter by tag"><option value="">Any tag</option>{tag_options}</select>
      <label class="toggle" title="Show only voices with a generated preview"><input id="only-preview" type="checkbox"> With preview</label>
      <label class="toggle" id="shortlist-wrap" title="Show only shortlisted voices"><input id="only-shortlist" type="checkbox" disabled> Shortlist</label>
      <button type="button" id="shortlist-toggle" class="ghost-btn" title="Show or hide shortlisted voices">★ Shortlist (0)</button>
      <button type="button" id="copy-shortlist" class="select-btn" title="Copy all shortlisted voice IDs" disabled>Copy shortlist</button>
      <button type="button" id="reset" class="ghost-btn" disabled>Reset</button>
    </div>
  </div>
  <div class="results-bar">
    <div id="count" role="status" aria-live="polite">Showing <strong>{total}</strong> of <strong>{total}</strong> voices</div>
    <div style="font-size:12px;color:var(--muted)">{_esc(catalog_note)} · {_esc(preview_note)}</div>
  </div>
  <section class="grid" id="grid" aria-label="Voices">
    {cards_html}
  </section>
  <div class="empty" id="empty" hidden>
    <strong>No voices match those filters</strong>
    Try clearing the search or resetting the filters.
  </div>
  <p class="footnote">Generated locally {_esc(when)} · previews are cached in <code>voice-gallery/samples/</code> · page works offline</p>
</main>

<div class="player" id="player" hidden>
  <div class="player-inner">
    <div class="now-playing">
      <span class="label">Now playing</span>
      <strong id="now-name">—</strong>
      <span class="id" id="now-id">—</span>
    </div>
    <audio id="player-audio" controls preload="none"></audio>
    <button type="button" class="icon-btn" id="player-close" aria-label="Stop and close player" title="Stop and close">×</button>
  </div>
</div>
<div class="toast" id="toast" role="status" aria-live="polite"></div>
<script>{_JS}</script>
</body>
</html>
"""


def write_gallery(voices: list[dict], out_dir=None, *, generated_at: str | None = None) -> Path:
    out = Path(out_dir) if out_dir else gallery_dir()
    out.mkdir(parents=True, exist_ok=True)
    page = render_gallery(voices, generated_at=generated_at, output_dir=out)
    target = out / "index.html"
    target.write_text(page, encoding="utf-8")
    return target


# --------------------------------------------------------------------------- selection persistence
def _write_json(path: Path, data: dict) -> None:
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def _brand_kit_module():
    brand_dir = str(REPO_ROOT / "tools" / "brand")
    if brand_dir not in sys.path:
        sys.path.insert(0, brand_dir)
    import brand_kit  # type: ignore
    return brand_kit


def load_brand_kit(slug: str, *, brand_root: Path | None = None) -> dict | None:
    """Best-effort load of a saved kit or starter preset by slug (None if absent)."""
    if not slug:
        return None
    root = Path(brand_root) if brand_root else Path(os.environ.get("BRAND_KITS_DIR") or (REPO_ROOT / "brand-kits"))
    candidates = [root / str(slug) / "brand-kit.json", root / "_presets" / f"{slug}.json"]
    for p in candidates:
        if p.is_file():
            try:
                data = json.loads(p.read_text(encoding="utf-8"))
            except Exception:
                return None
            if isinstance(data, dict):
                return data
    return None


def brand_kit_voice_fields(kit: dict | None) -> dict:
    """Extract provider/edge/ElevenLabs voice hints from a brand kit."""
    if not isinstance(kit, dict):
        return {}
    voice = kit.get("voice")
    if not isinstance(voice, dict):
        return {}
    out: dict = {}
    provider = str(voice.get("provider") or "").strip().lower()
    if provider in ("elevenlabs", "edge-tts", "auto"):
        out["provider"] = provider
    voice_id = voice.get("voice_id")
    edge_voice = voice.get("edge_voice")
    if isinstance(edge_voice, str) and edge_voice.strip():
        out["edge_voice"] = edge_voice.strip()
    elif provider == "edge-tts" and isinstance(voice_id, str) and voice_id.strip().endswith("Neural"):
        # legacy kits stored the edge ShortName in voice_id
        out["edge_voice"] = voice_id.strip()
    elif isinstance(voice_id, str) and voice_id.strip():
        out["voice_id"] = voice_id.strip()
    if isinstance(voice.get("model_id"), str) and voice["model_id"].strip():
        out["model_id"] = voice["model_id"].strip()
    return out


def select_for_project(project_dir, voice: dict, *, provider: str = "edge-tts") -> list[Path]:
    proj = Path(project_dir)
    pj = proj / "project.json"
    if not pj.is_file():
        raise FileNotFoundError(f"project.json not found in {proj}")
    updated: list[Path] = []
    data = json.loads(pj.read_text(encoding="utf-8"))
    data["tts_provider"] = provider
    data["edge_voice"] = voice["id"]
    _write_json(pj, data)
    updated.append(pj)
    sc = proj / "scenes.json"
    if sc.is_file():
        try:
            scenes_data = json.loads(sc.read_text(encoding="utf-8"))
        except Exception:
            scenes_data = None
        if isinstance(scenes_data, dict):
            scenes_data["provider"] = provider
            scenes_data["edge_voice"] = voice["id"]
            _write_json(sc, scenes_data)
            updated.append(sc)
    return updated


def select_for_brand(brand_slug: str, voice: dict) -> Path:
    brand_kit = _brand_kit_module()
    kit, path = brand_kit.load_kit(brand_slug)
    if path.parent.name == "_presets":
        raise ValueError(
            f"'{brand_slug}' is a starter preset; create a saved kit first "
            f"(brand_kit.py new <slug> --from {brand_slug})."
        )
    voice_cfg = kit.setdefault("voice", {})
    voice_cfg["provider"] = "edge-tts"
    voice_cfg["edge_voice"] = voice["id"]
    # voice_id mirrors the active voice so older readers that only know voice_id still work.
    voice_cfg["voice_id"] = voice["id"]
    errs = brand_kit.validate_kit(kit)
    if errs:
        raise ValueError("Brand kit would be invalid: " + "; ".join(errs))
    _write_json(path, kit)
    return path


def select_everywhere(voice: dict, *, project_dir=None, brand_slug=None, set_default: bool = False) -> dict:
    """Persist a voice selection to the requested targets; returns updated paths."""
    if not (project_dir or brand_slug or set_default):
        raise ValueError("choose at least one of --project, --brand or --default")
    result = {"voice": voice["id"], "alias": voice.get("alias"), "project": [], "brand": None, "default": None}
    if project_dir:
        result["project"] = [str(p) for p in select_for_project(project_dir, voice)]
    if brand_slug:
        result["brand"] = str(select_for_brand(brand_slug, voice))
    if set_default:
        result["default"] = str(write_default_voice(voice["id"], voice.get("alias")))
    return result


# --------------------------------------------------------------------------- CLI commands
def _split_multi(values) -> list[str]:
    if not values:
        return []
    if isinstance(values, str):
        values = [values]
    out: list[str] = []
    for v in values:
        for part in str(v).split(","):
            part = part.strip()
            if part:
                out.append(part)
    return out


def _filter_voices(voices: list[dict], *, langs=None, locales=None, genders=None, tags=None,
                   search=None, ids=None) -> list[dict]:
    lang_set = {x.lower() for x in _split_multi(langs)}
    locale_set = {x.lower() for x in _split_multi(locales)}
    gender_set = {x.lower() for x in _split_multi(genders)}
    tag_list = [x.lower() for x in _split_multi(tags)]
    id_or_alias = _split_multi(ids)
    query = (search or "").strip().lower()
    out = []
    for v in voices:
        if lang_set and str(v.get("language", "")).lower() not in lang_set:
            continue
        if locale_set and str(v.get("locale", "")).lower() not in locale_set:
            continue
        if gender_set and str(v.get("gender", "")).lower() not in gender_set:
            continue
        if tag_list:
            vtags = {str(t).lower() for t in list(v.get("categories") or []) + list(v.get("personalities") or [])}
            if not all(t in vtags for t in tag_list):
                continue
        if id_or_alias:
            keys = {v["id"].lower(), str(v.get("alias", "")).lower()}
            wanted = {x.lower() for x in id_or_alias}
            if not (keys & wanted):
                continue
        if query:
            hay = " ".join(str(v.get(k, "")) for k in ("id", "alias", "name", "locale", "locale_name",
                                                        "language_name", "gender", "sample_text")).lower()
            hay += " " + " ".join(v.get("categories") or []).lower()
            hay += " " + " ".join(v.get("personalities") or []).lower()
            if not all(tok in hay for tok in query.split()):
                continue
        out.append(v)
    return out


def cmd_sync(args) -> int:
    try:
        if args.from_json:
            raw = json.loads(Path(args.from_json).read_text(encoding="utf-8"))
            if isinstance(raw, dict) and isinstance(raw.get("voices"), list):
                raw = raw["voices"]
            catalog = build_catalog(raw)
        else:
            catalog = fetch_catalog()
    except Exception as e:
        print(f"ERROR: {e}", file=sys.stderr)
        return 1
    if not catalog["voices"]:
        print("ERROR: edge-tts returned no voices; catalog not written.", file=sys.stderr)
        return 1
    path = write_catalog(catalog, Path(args.catalog) if args.catalog else None)
    print(f"✓ synced {len(catalog['voices'])} voices ({catalog['source']['version']}) → {path}")
    return 0


def cmd_list(args) -> int:
    try:
        cat = load_catalog()
    except VoiceLookupError as e:
        print(f"ERROR: {e}", file=sys.stderr)
        return 2
    voices = _filter_voices(cat["voices"], langs=args.lang, locales=args.locale, genders=args.gender,
                            tags=args.tag, search=args.search)
    if args.json:
        print(json.dumps(voices, ensure_ascii=False, indent=2))
        return 0
    if not voices:
        print("No voices match those filters.")
        return 0
    print(f"{'VOICE ID':<42} {'ALIAS':<30} {'GENDER':<7} TAGS")
    for v in voices:
        print(f"{v['id']:<42} {v['alias']:<30} {v.get('gender',''):<7} {_tag_text(v)}")
    print(f"\n{len(voices)} voice(s) · catalog: {catalog_path()}")
    return 0


def cmd_resolve(args) -> int:
    try:
        v = resolve_voice(args.name)
    except VoiceLookupError as e:
        print(f"ERROR: {e}", file=sys.stderr)
        return 1
    if args.json:
        print(json.dumps(v, ensure_ascii=False, indent=2))
    elif args.quiet:
        print(v["id"])
    else:
        print(f"{v['id']}")
        print(f"  Name:   {v['name']}{' (multilingual)' if v.get('multilingual') else ''}")
        print(f"  Alias:  {v['alias']}")
        print(f"  Locale: {v['locale']} — {v['locale_name']}")
        print(f"  Gender: {v.get('gender') or '—'}")
        print(f"  Tags:   {_tag_text(v) or '—'}")
        print(f"  Sample: {v.get('sample_text') or '—'}")
    return 0


def cmd_sample(args) -> int:
    try:
        v = find_voice_for_query(args.name)
    except VoiceLookupError as e:
        print(f"ERROR: {e}", file=sys.stderr)
        return 1
    text = args.text if args.text else (v.get("sample_text") or "Hello! This is a preview of this voice.")
    if args.text:
        digest = hashlib.sha1(text.encode("utf-8")).hexdigest()[:8]
        default_out = gallery_dir() / "samples" / "_custom" / f"{v['alias']}-{digest}.mp3"
    else:
        default_out = gallery_dir() / "samples" / f"{v['id']}.mp3"
    out = Path(args.out) if args.out else default_out
    if out.exists() and not args.force:
        print(f"✓ cached {out}")
        return 0
    try:
        asyncio.run(synthesize_preview(text, v["id"], out, timeout=args.timeout, retries=args.retries))
    except Exception as e:
        print(f"ERROR: sample failed for {v['id']}: {e}", file=sys.stderr)
        return 1
    print(f"✓ {out}  ({out.stat().st_size:,} bytes)")
    return 0


def cmd_build(args) -> int:
    try:
        cat = load_catalog()
    except VoiceLookupError as e:
        print(f"ERROR: {e}", file=sys.stderr)
        return 2
    all_voices = cat["voices"]
    target_voices = _filter_voices(all_voices, langs=args.lang, locales=args.locale,
                                  genders=args.gender, tags=args.tag, ids=args.ids, search=args.search)
    if not args.gallery_only:
        if args.only_missing:
            target_voices = [v for v in target_voices
                             if not (gallery_dir() / v["sample_file"]).is_file()]
        if not target_voices:
            print("All matching previews already exist; rebuilding gallery only. Use --force to regenerate.")
        else:
            verb = "Regenerating" if args.force else "Generating"
            print(f"{verb} {len(target_voices)} preview(s) with {args.workers} worker(s) → {gallery_dir() / 'samples'}")

            def on_progress(index, total, voice, status, error):
                if args.quiet and status != "failed":
                    return
                if status == "failed":
                    print(f"  ✗ [{index}/{total}] {voice['id']}: {error}", file=sys.stderr, flush=True)
                else:
                    print(f"  ✓ [{index}/{total}] {voice['id']}", flush=True)

            summary = run_preview_build(
                target_voices, gallery_dir() / "samples", force=args.force, workers=args.workers,
                timeout=args.timeout, retries=args.retries, progress=on_progress,
            )
            print(f"Previews: {summary['generated']} generated, {summary['cached']} cached, "
                  f"{len(summary['failed'])} failed (of {summary['total']} selected)")
            if summary["failed"]:
                for f in summary["failed"][:12]:
                    print(f"  ! {f['id']}: {f['error']}", file=sys.stderr)
    page = write_gallery(all_voices, gallery_dir())
    available = sum(1 for v in all_voices
                    if (gallery_dir() / v["sample_file"]).is_file())
    print(f"✓ gallery → {page}")
    print(f"  {len(all_voices)} voices, {available} previews ready · open: file://{page}")
    return 0


def cmd_select(args) -> int:
    try:
        v = resolve_voice(args.name)
    except VoiceLookupError as e:
        print(f"ERROR: {e}", file=sys.stderr)
        return 1
    if not (args.project or args.brand or args.default):
        print("ERROR: choose at least one target: --project DIR, --brand SLUG, --default", file=sys.stderr)
        return 2
    try:
        result = select_everywhere(v, project_dir=args.project, brand_slug=args.brand, set_default=args.default)
    except (FileNotFoundError, ValueError, VoiceLookupError) as e:
        print(f"ERROR: {e}", file=sys.stderr)
        return 1
    if args.json:
        print(json.dumps(result, indent=2))
        return 0
    print(f"✓ selected {v['id']} (alias: {v['alias']})")
    for p in result["project"]:
        print(f"  project → {p}")
    if result["brand"]:
        print(f"  brand kit → {result['brand']}")
    if result["default"]:
        print(f"  repo default → {result['default']}")
    return 0


def cmd_default(args) -> int:
    if args.clear:
        removed = clear_default_voice()
        print("✓ cleared repo-wide default voice" if removed else "No repo-wide default voice was set.")
        return 0
    try:
        cfg = read_default_voice(strict=True)
    except VoiceLookupError as e:
        print(f"ERROR: {e}", file=sys.stderr)
        return 1
    if not cfg:
        if args.json:
            print("null")
        else:
            print(f"No repo-wide default voice set.\nSet one with: python3 tools/tts/voices.py select <voice> --default")
        return 0
    if args.json:
        print(json.dumps(cfg, indent=2))
        return 0
    print(f"Default provider: {cfg.get('provider')}")
    print(f"Edge voice:       {cfg.get('edge_voice')} (alias: {cfg.get('alias') or '—'})")
    print(f"File:             {default_voice_path()}")
    return 0


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(
        description="Edge TTS voice catalog, preview builder and listen-and-pick gallery",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog=(
            "Examples:\n"
            "  python3 tools/tts/voices.py sync\n"
            "  python3 tools/tts/voices.py list --lang en,hi --gender Female\n"
            "  python3 tools/tts/voices.py resolve andrew\n"
            "  python3 tools/tts/voices.py build\n"
            "  python3 tools/tts/voices.py build --lang en,hi\n"
            "  python3 tools/tts/voices.py select andrew --project projects/my-video --default\n"
        ),
    )
    sub = p.add_subparsers(dest="cmd", required=True)

    s = sub.add_parser("sync", help="refresh edge_voices.json from the live edge-tts voice list")
    s.add_argument("--from-json", help="build from a saved raw edge-tts voice list instead of the network")
    s.add_argument("--catalog", help="write catalog to this path (default: tools/tts/edge_voices.json)")
    s.set_defaults(fn=cmd_sync)

    s = sub.add_parser("list", help="list voices from the catalog")
    s.add_argument("--lang", action="append", help="language code(s), e.g. en or en,hi (repeatable)")
    s.add_argument("--locale", action="append", help="locale code(s), e.g. en-IN or en-IN,hi-IN")
    s.add_argument("--gender", action="append", help="Male / Female")
    s.add_argument("--tag", action="append", help="category or personality, e.g. News, Warm, Cartoon")
    s.add_argument("--search", help="free-text filter")
    s.add_argument("--json", action="store_true", help="print full JSON")
    s.set_defaults(fn=cmd_list)

    s = sub.add_parser("resolve", help="resolve an ID, alias or name to the canonical voice")
    s.add_argument("name")
    s.add_argument("--json", action="store_true")
    s.add_argument("--quiet", action="store_true", help="print only the canonical voice ID")
    s.set_defaults(fn=cmd_resolve)

    s = sub.add_parser("sample", help="synthesize one preview MP3")
    s.add_argument("name")
    s.add_argument("--text", help="custom preview text (default: localized catalog sample)")
    s.add_argument("--out", help="output MP3 path (default: gallery samples cache)")
    s.add_argument("--timeout", type=float, default=45.0)
    s.add_argument("--retries", type=int, default=2)
    s.add_argument("--force", action="store_true", help="regenerate even if the file exists")
    s.set_defaults(fn=cmd_sample)

    s = sub.add_parser("build", help="generate previews and build voice-gallery/index.html")
    s.add_argument("--lang", action="append", help="only generate previews for these languages (repeatable/comma-separated)")
    s.add_argument("--locale", action="append", help="only generate previews for these locales")
    s.add_argument("--gender", action="append", help="only generate previews for this gender")
    s.add_argument("--tag", action="append", help="only generate previews with these tags")
    s.add_argument("--ids", action="append", help="only generate previews for these voice IDs/aliases")
    s.add_argument("--search", help="only generate previews matching this text")
    s.add_argument("--force", action="store_true", help="regenerate existing previews")
    s.add_argument("--only-missing", action="store_true", help="skip voices whose preview file already exists")
    s.add_argument("--gallery-only", action="store_true", help="only rebuild the HTML page (no network)")
    s.add_argument("--workers", type=int, default=6, help="parallel edge-tts requests (default: 6)")
    s.add_argument("--timeout", type=float, default=45.0, help="per-request receive timeout in seconds")
    s.add_argument("--retries", type=int, default=2, help="retries per failed preview")
    s.add_argument("--quiet", action="store_true", help="only print failures and the final summary")
    s.set_defaults(fn=cmd_build)

    s = sub.add_parser("select", help="save a voice choice to a project, brand kit and/or repo default")
    s.add_argument("name", help="voice ID, alias or display name")
    s.add_argument("--project", help="project directory containing project.json (and optionally scenes.json)")
    s.add_argument("--brand", help="saved brand kit slug (not a read-only starter preset)")
    s.add_argument("--default", action="store_true", help="set the repo-wide default voice")
    s.add_argument("--json", action="store_true", help="print machine-readable result")
    s.set_defaults(fn=cmd_select)

    s = sub.add_parser("default", help="show or clear the repo-wide default voice")
    s.add_argument("--clear", action="store_true")
    s.add_argument("--json", action="store_true")
    s.set_defaults(fn=cmd_default)
    return p


def main(argv=None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)
    return args.fn(args)


if __name__ == "__main__":
    sys.exit(main())

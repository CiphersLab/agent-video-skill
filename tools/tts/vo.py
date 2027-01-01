#!/usr/bin/env python3
"""Unified voiceover generator for all video skills.

Providers
---------
* elevenlabs (default) — ElevenLabs Text-to-Speech with character alignment
  (POST /v1/text-to-speech/{voice_id}/with-timestamps). Requires
  ELEVENLABS_API_KEY and a voice id (--voice-id or ELEVENLABS_VOICE_ID).
* edge-tts — free Microsoft Edge neural TTS fallback (WordBoundary timings).

Both providers emit the SAME output contract:
  <out-dir>/scene{i}_{id}.wav  (48 kHz stereo PCM)
  <out-dir>/timings_raw.json   {provider, voice, model, rate, scenes: [...], total_audio}

Each scene: {id, text, file, start, audio_dur, speech_end, words:[{text,start,end}]}
where start/end are absolute seconds from the beginning of the full VO timeline.

Usage
-----
  python3 tools/tts/vo.py --input scenes.json --out-dir audio
  python3 tools/tts/vo.py --list-voices
  python3 tools/tts/vo.py --input scenes.json --out-dir audio --provider edge-tts

Env vars
--------
  ELEVENLABS_API_KEY       required for ElevenLabs
  ELEVENLABS_VOICE_ID      default voice id (or pass --voice-id)
  ELEVENLABS_MODEL_ID      default eleven_multilingual_v2
  ELEVENLABS_OUTPUT_FORMAT default mp3_44100_128
  ELEVENLABS_API_BASE      default https://api.elevenlabs.io/v1
  EDGE_VOICE               edge-tts voice fallback when no catalog/project voice is set
  TTS_PROVIDER             elevenlabs | edge-tts | auto (lowest-priority default)

Edge voice selection can also be stored in a scenes.json top-level `edge_voice`
and `provider`, in a sibling project.json (`tts_provider`, `edge_voice`), in the
brand kit referenced by project.json (`voice.edge_voice` / `voice.provider`), or
as a repo-wide default (`voices.py select <voice> --default`). The voice may be
a canonical edge-tts ID or a gallery alias from voices.py.
See VOICES.md for the full gallery, selection and precedence contract.
"""
from __future__ import annotations

import argparse
import asyncio
import base64
import hashlib
import json
import math
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
import wave
from pathlib import Path

try:  # imported as a top-level script (python3 tools/tts/vo.py) or via tests
    import voices as voice_catalog
except ImportError:  # pragma: no cover - package-style import fallback
    from . import voices as voice_catalog

DEFAULT_MODEL_ID = "eleven_multilingual_v2"
DEFAULT_OUTPUT_FORMAT = "mp3_44100_128"
DEFAULT_API_BASE = "https://api.elevenlabs.io/v1"
DEFAULT_EDGE_VOICE = "en-US-AndrewNeural"

ELEVENLABS_VOICE_SETTINGS_DEFAULT = {
    "stability": 0.5,
    "similarity_boost": 0.75,
    "style": 0.0,
    "use_speaker_boost": True,
}


class TTSProviderError(RuntimeError):
    def __init__(self, message, status=None, body=None):
        super().__init__(message)
        self.status = status
        self.body = body


class TTSConfigError(ValueError):
    """Invalid TTS provider/voice configuration."""


# --------------------------------------------------------------------------- helpers
def load_env_file(path) -> None:
    """Load simple KEY=VALUE pairs into os.environ (existing env wins)."""
    p = Path(path)
    if not p.is_file():
        return
    for line in p.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        k = k.strip()
        v = v.strip().strip('"').strip("'")
        if k and k not in os.environ:
            os.environ[k] = v


def maybe_load_dotenv(args) -> None:
    if getattr(args, "env_file", None):
        load_env_file(args.env_file)
        return
    # project-local .env next to the input file, then cwd .env
    inp = getattr(args, "input", None)
    if inp:
        load_env_file(Path(inp).resolve().parent / ".env")
    load_env_file(Path.cwd() / ".env")


def parse_rate_percent(rate: str) -> float:
    """'+15%' -> 1.15, '-10%' -> 0.90, '+0%' -> 1.0."""
    m = re.match(r"^\s*([+-]?\d+(?:\.\d+)?)\s*%\s*$", str(rate or "+0%"))
    if not m:
        return 1.0
    return 1.0 + float(m.group(1)) / 100.0


def probe_duration(path) -> float:
    out = subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "default=nw=1:nk=1", str(path)
    ]).decode().strip()
    return float(out)


def normalize_audio(mp3_path, wav_path, atempo: float | None = None) -> None:
    af = []
    if atempo and abs(atempo - 1.0) > 1e-3 and abs(atempo - 1.0) > 1e-3:
        # ffmpeg atempo accepts 0.5..2.0; our ranges (0.7..1.2) fit directly
        af = ["-af", f"atempo={atempo:.6f}"]
    subprocess.check_call([
        "ffmpeg", "-y", "-v", "error", "-i", str(mp3_path), *af,
        "-ar", "48000", "-ac", "2", str(wav_path)
    ])


# --------------------------------------------------------------------------- ElevenLabs
def _el_headers(api_key: str) -> dict:
    return {"xi-api-key": api_key, "Content-Type": "application/json", "Accept": "application/json"}


def elevenlabs_list_voices(api_key: str, base: str | None = None) -> list:
    base = (base or os.environ.get("ELEVENLABS_API_BASE") or DEFAULT_API_BASE).rstrip("/")
    req = urllib.request.Request(f"{base}/voices", headers={"xi-api-key": api_key, "Accept": "application/json"}, method="GET")
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            data = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        body = e.read().decode("utf-8", "replace")[:500]
        raise TTSProviderError(f"ElevenLabs /voices failed (HTTP {e.code}): {body}", e.code, body)
    except Exception as e:  # network etc.
        raise TTSProviderError(f"ElevenLabs /voices request failed: {e}")
    return data.get("voices", [])


def elevenlabs_synthesize_scene(text: str, *, api_key: str, voice_id: str, model_id: str,
                                output_format: str, voice_settings: dict, base: str | None = None,
                                timeout: int = 180):
    """Return (audio_bytes_mp3, alignment_dict, tempo_applied).

    tempo_applied is set when the account/model rejects voice_settings.speed and
    we had to fall back to FFmpeg atempo (timestamps are then divided by tempo).
    """
    base = (base or os.environ.get("ELEVENLABS_API_BASE") or DEFAULT_API_BASE).rstrip("/")
    url = f"{base}/text-to-speech/{urllib.parse.quote(voice_id)}/with-timestamps?output_format={urllib.parse.quote(output_format)}"
    settings = dict(voice_settings)
    tempo_applied = None

    def call(vs):
        payload = {"text": text, "model_id": model_id, "voice_settings": vs}
        body = json.dumps(payload).encode("utf-8")
        req = urllib.request.Request(url, data=body, headers=_el_headers(api_key), method="POST")
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            err_body = e.read().decode("utf-8", "replace")
            raise TTSProviderError(f"ElevenLabs TTS failed (HTTP {e.code}): {err_body[:500]}", e.code, err_body)
        except urllib.error.URLError as e:
            raise TTSProviderError(f"ElevenLabs TTS network error: {e}")
        except Exception as e:
            raise TTSProviderError(f"ElevenLabs TTS request failed: {e}")

    try:
        data = call(settings)
    except TTSProviderError as e:
        # Some voices/models reject the `speed` field (HTTP 422). Retry without it and
        # apply the requested speed locally with FFmpeg atempo.
        if e.status == 422 and "speed" in settings and "speed" in (e.body or "").lower():
            wanted_speed = settings.pop("speed")
            data = call(settings)
            if abs(wanted_speed - 1.0) > 1e-3:
                tempo_applied = wanted_speed
        else:
            raise

    if "audio_base64" not in data:
        raise TTSProviderError(f"ElevenLabs response missing audio_base64: keys={list(data.keys())[:8]}")
    audio = base64.b64decode(data["audio_base64"])
    alignment = data.get("alignment") or data.get("normalized_alignment") or {}
    return audio, alignment, tempo_applied


# --------------------------------------------------------------------------- alignment -> words
def _norm_key(s: str) -> str:
    return re.sub(r"[^a-z0-9]", "", s.lower())


def words_from_alignment(text: str, alignment: dict, audio_dur: float | None = None) -> list:
    """Convert ElevenLabs character alignment into word-level timings.

    Returns [{text, start, end}] in seconds relative to the scene audio, one item
    per whitespace token of `text` (original spelling preserved).
    """
    tokens = text.split()
    if not tokens:
        return []
    chars = (alignment or {}).get("characters") or []
    starts = (alignment or {}).get("character_start_times_seconds") or []
    ends = (alignment or {}).get("character_end_times_seconds") or []
    total_dur = float(audio_dur) if audio_dur else (float(ends[-1]) if ends else max(0.05 * len(tokens), 0.2))
    if not chars or len(chars) != len(starts) or len(chars) != len(ends):
        # no usable alignment: distribute proportionally by character length
        return _proportional_words(tokens, 0.0, total_dur)

    joined = "".join(chars)
    # Case: alignment omits whitespace (joined == text with spaces removed)
    stripped = re.sub(r"\s+", "", text)
    if joined == stripped:
        non_space_before = []
        cnt = 0
        for ch in re.sub(r"\n", "", text):
            non_space_before.append(cnt)
            if not ch.isspace():
                cnt += 1
        non_space_before.append(cnt)
        out = []
        for m in re.finditer(r"\S+", text):
            s, e = m.span()
            i0 = non_space_before[s]
            i1 = non_space_before[e] - 1
            i0 = max(0, min(i0, len(starts) - 1))
            i1 = max(i0, min(i1, len(ends) - 1))
            out.append({"text": m.group(0), "start": round(float(starts[i0]), 4), "end": round(float(ends[i1]), 4)})
        return out
    awords = []
    for m in re.finditer(r"\S+", joined):
        s, e = m.span()
        sub = m.group(0)
        awords.append({
            "key": _norm_key(sub),
            "start": float(starts[s]),
            "end": float(ends[e - 1]),
        })
    awords = [a for a in awords if a["key"] or a["end"] > a["start"]]
    okeys = [_norm_key(t) for t in tokens]
    res = [None] * len(tokens)

    # Fast path: identical normalized word sequence
    if len(awords) == len(tokens) and all(a["key"] == k for a, k in zip(awords, okeys)):
        return [{"text": tok, "start": round(aw["start"], 4), "end": round(aw["end"], 4)}
                for tok, aw in zip(tokens, awords)]

    # Greedy alignment with concatenation handling (e.g. "A.E.D." vs "A E D",
    # "WhatsApp" split into "whats" + "app", numbers spoken as words fall through
    # to the proportional gap filler below).
    j = 0
    for i, ok in enumerate(okeys):
        if j >= len(awords):
            break
        best = None
        if awords[j]["key"] == ok:
            best = (j, j + 1)
        else:
            # aligned tokens concatenating into the original token
            cat = ""
            for k in range(j, min(j + 8, len(awords))):
                cat += awords[k]["key"]
                if cat == ok:
                    best = (j, k + 1)
                    break
                if len(cat) > len(ok) + 2:
                    break
            if best is None:
                # skip a few aligned tokens to find this original token
                for k in range(j + 1, min(j + 6, len(awords))):
                    if awords[k]["key"] == ok:
                        best = (k, k + 1)
                        break
                if best is None and awords[j]["key"] and ok and (awords[j]["key"].startswith(ok) or ok.startswith(awords[j]["key"])):
                    best = (j, j + 1)
        if best is not None:
            k0, k1 = best
            res[i] = {"text": tokens[i], "start": float(awords[k0]["start"]), "end": float(awords[k1 - 1]["end"])}
            j = k1

    first_start = float(starts[0]) if starts else 0.0
    last_end = float(ends[-1]) if ends else total_dur
    if last_end <= first_start:
        last_end = max(total_dur, first_start + 0.05 * len(tokens))

    # Fill unmatched runs proportionally between anchors
    prev_end = first_start
    i = 0
    n = len(tokens)
    while i < n:
        if res[i] is not None:
            prev_end = max(prev_end, res[i]["end"])
            i += 1
            continue
        a = i
        while i < n and res[i] is None:
            i += 1
        b = i - 1
        next_start = res[i]["start"] if i < n else last_end
        span_start = prev_end
        span_end = max(span_start, next_start)
        weights = [max(1, len(tokens[k])) for k in range(a, b + 1)]
        total = sum(weights)
        cursor = span_start
        for k, w in zip(range(a, b + 1), weights):
            d = (span_end - span_start) * w / total
            res[k] = {"text": tokens[k], "start": cursor, "end": cursor + d}
            cursor += d
        prev_end = span_end
    return [{"text": r["text"], "start": round(r["start"], 4), "end": round(r["end"], 4)} for r in res]


def _proportional_words(tokens, start, end):
    weights = [max(1, len(t)) for t in tokens]
    total = sum(weights)
    cur = start
    out = []
    for t, w in zip(tokens, weights):
        d = (end - start) * w / total
        out.append({"text": t, "start": round(cur, 4), "end": round(cur + d, 4)})
        cur += d
    return out


# --------------------------------------------------------------------------- edge-tts
async def _edge_scene_async(text: str, voice: str, rate: str, pitch: str, mp3_path: Path):
    import edge_tts  # imported lazily: only needed for edge-tts provider
    words = []
    comm = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch, boundary="WordBoundary")
    with open(mp3_path, "wb") as f:
        async for chunk in comm.stream():
            if chunk["type"] == "audio":
                f.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                words.append({
                    "text": chunk["text"],
                    "start": round(chunk["offset"] / 1e7, 4),
                    "end": round((chunk["offset"] + chunk["duration"]) / 1e7, 4),
                })
    return words


def edge_synthesize_scene(text: str, *, voice: str, rate: str, pitch: str, mp3_path: Path) -> list:
    try:
        return asyncio.run(_edge_scene_async(text, voice, rate, pitch, mp3_path))
    except Exception as e:
        raise TTSProviderError(f"edge-tts failed: {e}")


# --------------------------------------------------------------------------- caching + orchestration
def _cache_key(payload: dict) -> str:
    return hashlib.sha256(json.dumps(payload, sort_keys=True).encode("utf-8")).hexdigest()[:24]


def _resolve_scenes(data) -> list:
    if isinstance(data, dict):
        scenes = data.get("scenes")
    else:
        scenes = data
    if not isinstance(scenes, list) or not scenes:
        raise SystemExit("Input JSON must be a list of scenes or {'scenes': [...]} with {id, text}")
    out = []
    for i, s in enumerate(scenes):
        if isinstance(s, str):
            s = {"id": f"scene{i + 1}", "text": s}
        if "text" not in s:
            raise SystemExit(f"Scene {i} missing 'text'")
        item = {"id": str(s.get("id", f"scene{i + 1}")), "text": str(s["text"])}
        if s.get("gap_after") is not None:
            item["gap_after"] = max(0.0, float(s["gap_after"]))
        out.append(item)
    return out


def canonicalize_edge_voice(name: str | None) -> str:
    """Resolve an edge voice ID/alias to its canonical ShortName.

    Full ShortNames that are newer than the local catalog snapshot are accepted
    as-is; unknown aliases raise a representative lookup error.
    """
    raw = str(name or "").strip() or DEFAULT_EDGE_VOICE
    try:
        return voice_catalog.resolve_voice(raw)["id"]
    except voice_catalog.VoiceLookupError:
        if voice_catalog.looks_like_edge_voice_id(raw):
            return raw
        raise


def _first_value(*values):
    for v in values:
        if v is not None and str(v).strip() != "":
            return v
    return None


def resolve_run_config(args, scenes_data=None, project_data=None, *, env=None, default_cfg="__load__",
                       kit_data="__load__") -> dict:
    """Merge CLI args with scenes.json, sibling project.json, brand kit, repo default and env.

    Precedence (highest first):
      provider:  --provider › scenes.json › project.json › explicit edge voice
                 (unless --fallback) › brand-kit voice.provider › brand-kit edge_voice
                 › repo default › $TTS_PROVIDER › elevenlabs
      edge voice: --edge-voice › scenes.json › project.json › brand kit ›
                  repo default › $EDGE_VOICE › en-US-AndrewNeural
      ElevenLabs voice: --voice-id › $ELEVENLABS_VOICE_ID › scenes.json ›
                        project.elevenlabs_voice_id › brand kit
    """
    env = os.environ if env is None else env
    if default_cfg == "__load__":
        default_cfg = voice_catalog.read_default_voice(strict=False) or {}
    default_cfg = default_cfg or {}
    scene_dict = scenes_data if isinstance(scenes_data, dict) else {}
    project_dict = project_data if isinstance(project_data, dict) else {}
    if kit_data == "__load__":
        slug = project_dict.get("brand_kit")
        kit_data = voice_catalog.load_brand_kit(slug) if isinstance(slug, str) and slug else None
    kit_voice = voice_catalog.brand_kit_voice_fields(kit_data)

    scene_provider = _first_value(scene_dict.get("provider"), scene_dict.get("tts_provider"))
    project_provider = _first_value(project_dict.get("tts_provider"), project_dict.get("provider"))
    kit_provider = _first_value(kit_voice.get("provider"))
    scene_edge = _first_value(scene_dict.get("edge_voice"))
    project_edge = _first_value(project_dict.get("edge_voice"))
    kit_edge = _first_value(kit_voice.get("edge_voice"))
    default_provider = _first_value(default_cfg.get("provider"))
    default_edge = _first_value(default_cfg.get("edge_voice"))
    cli_provider = _first_value(getattr(args, "provider", None))
    cli_edge = _first_value(getattr(args, "edge_voice", None))
    allow_fallback = bool(getattr(args, "fallback", False))

    edge_source = _first_value(cli_edge, scene_edge, project_edge)
    provider = _first_value(cli_provider, scene_provider, project_provider)
    if provider is None and edge_source is not None and not allow_fallback:
        provider = "edge-tts"
    if provider is None:
        provider = kit_provider
    if provider is None and kit_edge is not None and not allow_fallback:
        provider = "edge-tts"
    if provider is None:
        provider = default_provider
    if provider is None:
        provider = _first_value(env.get("TTS_PROVIDER"))
    provider = str(provider or "elevenlabs").strip().lower()
    if provider not in ("elevenlabs", "edge-tts", "auto"):
        raise TTSConfigError(f"Unknown provider '{provider}' (use elevenlabs | edge-tts | auto)")

    edge_voice_raw = _first_value(
        cli_edge, scene_edge, project_edge, kit_edge, default_edge, env.get("EDGE_VOICE"), DEFAULT_EDGE_VOICE
    )
    try:
        edge_voice = canonicalize_edge_voice(str(edge_voice_raw))
    except voice_catalog.VoiceLookupError as e:
        raise TTSConfigError(str(e)) from e

    voice_id = _first_value(
        getattr(args, "voice_id", None),
        env.get("ELEVENLABS_VOICE_ID"),
        scene_dict.get("voice_id"),
        project_dict.get("elevenlabs_voice_id"),
        kit_voice.get("voice_id"),
    )
    model_id = _first_value(
        getattr(args, "model_id", None),
        env.get("ELEVENLABS_MODEL_ID"),
        scene_dict.get("model_id"),
        project_dict.get("model_id"),
        kit_voice.get("model_id"),
        DEFAULT_MODEL_ID,
    )
    output_format = _first_value(
        getattr(args, "output_format", None),
        env.get("ELEVENLABS_OUTPUT_FORMAT"),
        DEFAULT_OUTPUT_FORMAT,
    )
    api_base = _first_value(getattr(args, "api_base", None), env.get("ELEVENLABS_API_BASE"))

    rate = getattr(args, "rate", "+0%") or "+0%"
    if rate == "+0%" and _first_value(scene_dict.get("rate")):
        rate = str(scene_dict["rate"])
    if rate == "+0%" and _first_value(project_dict.get("voice_rate")):
        rate = str(project_dict["voice_rate"])
    speed = getattr(args, "speed", None)
    if speed is None and scene_dict.get("speed") is not None:
        speed = float(scene_dict["speed"])

    return {
        "provider": provider,
        "edge_voice": edge_voice,
        "voice_id": voice_id,
        "model_id": model_id,
        "output_format": output_format,
        "api_base": api_base,
        "rate": rate,
        "speed": speed,
    }


def synthesize_scenes(
    scenes: list,
    out_dir,
    *,
    provider: str | None = None,
    allow_fallback: bool = False,
    api_key: str | None = None,
    voice_id: str | None = None,
    model_id: str | None = None,
    output_format: str | None = None,
    api_base: str | None = None,
    speed: float | None = None,
    rate: str = "+0%",
    pitch: str = "+0Hz",
    edge_voice: str | None = None,
    gap: float = 0.18,
    stability: float = 0.5,
    similarity: float = 0.75,
    style: float = 0.0,
    speaker_boost: bool = True,
    use_cache: bool = True,
    verbose: bool = True,
) -> dict:
    """Synthesize all scenes and write wav files + timings_raw.json. Returns the timings dict."""
    norm_scenes = []
    for i, s in enumerate(scenes):
        item = {"id": str(s.get("id", f"scene{i + 1}")), "text": str(s["text"])}
        if s.get("gap_after") is not None:
            item["gap_after"] = max(0.0, float(s["gap_after"]))
        norm_scenes.append(item)
    scenes = norm_scenes
    out_dir = Path(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    cache_dir = out_dir / ".tts_cache"
    cache_dir.mkdir(exist_ok=True)

    default_cfg = voice_catalog.read_default_voice(strict=False) or {}
    if provider is None:
        provider = default_cfg.get("provider") or os.environ.get("TTS_PROVIDER") or "elevenlabs"
    provider = str(provider).strip().lower()
    if provider not in ("elevenlabs", "edge-tts", "auto"):
        raise TTSProviderError(f"Unknown provider '{provider}' (use elevenlabs | edge-tts | auto)")

    api_key = api_key or os.environ.get("ELEVENLABS_API_KEY") or ""
    voice_id = voice_id or os.environ.get("ELEVENLABS_VOICE_ID") or ""
    model_id = model_id or os.environ.get("ELEVENLABS_MODEL_ID") or DEFAULT_MODEL_ID
    output_format = output_format or os.environ.get("ELEVENLABS_OUTPUT_FORMAT") or DEFAULT_OUTPUT_FORMAT
    edge_voice_raw = edge_voice or default_cfg.get("edge_voice") or os.environ.get("EDGE_VOICE") or DEFAULT_EDGE_VOICE
    try:
        edge_voice = canonicalize_edge_voice(edge_voice_raw)
    except voice_catalog.VoiceLookupError as e:
        raise TTSProviderError(str(e)) from e
    base_speed = speed if speed is not None else parse_rate_percent(rate)
    base_speed = max(0.7, min(1.2, base_speed)) if provider in ("elevenlabs", "auto") else base_speed

    def log(*a):
        if verbose:
            print(*a, flush=True)

    chosen = provider
    if chosen == "auto":
        chosen = "elevenlabs" if api_key else "edge-tts"
    if chosen not in ("elevenlabs", "edge-tts"):
        raise TTSProviderError(f"Unknown provider '{provider}' (use elevenlabs | edge-tts | auto)")

    def check_elevenlabs_ready():
        if not api_key:
            raise TTSProviderError(
                "ELEVENLABS_API_KEY is not set. Export your key (or add it to .env), "
                "or run with --provider edge-tts / --fallback for the free fallback.")
        if not voice_id:
            raise TTSProviderError(
                "No ElevenLabs voice id. Set ELEVENLABS_VOICE_ID or pass --voice-id <id>. "
                "Run `python3 tools/tts/vo.py --list-voices` (needs ELEVENLABS_API_KEY) to see available voices.")

    def run_provider(prov: str):
        results = []
        for i, sc in enumerate(scenes):
            text = sc["text"]
            sid = re.sub(r"[^A-Za-z0-9_-]", "", sc["id"]) or f"scene{i + 1}"
            wav_path = out_dir / f"scene{i + 1}_{sid}.wav"
            scene_meta = {}
            if prov == "elevenlabs":
                vs = {
                    "stability": float(stability),
                    "similarity_boost": float(similarity),
                    "style": float(style),
                    "use_speaker_boost": bool(speaker_boost),
                }
                if abs(base_speed - 1.0) > 1e-3:
                    vs["speed"] = round(float(base_speed), 4)
                ckey_payload = {
                    "provider": "elevenlabs", "voice": voice_id, "model": model_id,
                    "output_format": output_format, "voice_settings": vs, "text": text,
                }
                scene_meta = {"voice": voice_id, "model": model_id, "speech_rate": base_speed}
            else:
                ckey_payload = {
                    "provider": "edge-tts", "voice": edge_voice, "rate": rate, "pitch": pitch, "text": text,
                }
                scene_meta = {"voice": edge_voice, "model": "edge-tts", "speech_rate": rate}
            ckey = _cache_key(ckey_payload)
            cache_wav = cache_dir / f"{ckey}.wav"
            cache_json = cache_dir / f"{ckey}.json"
            if use_cache and cache_wav.is_file() and cache_json.is_file():
                meta = json.loads(cache_json.read_text())
                shutil.copyfile(cache_wav, wav_path)
                results.append({"scene": sc, "wav": wav_path, "audio_dur": float(meta["audio_dur"]),
                                "words": meta["words"], "meta": meta})
                log(f"{sc['id']:8s} {meta['audio_dur']:6.2f}s  words={len(meta['words'])}  (cached)")
                continue

            tmp_md = Path(tempfile.mkdtemp(prefix="tts_"))
            try:
                tmp_mp3 = tmp_md / "scene.mp3"
                if prov == "elevenlabs":
                    audio, alignment, tempo = elevenlabs_synthesize_scene(
                        text, api_key=api_key, voice_id=voice_id, model_id=model_id,
                        output_format=output_format, voice_settings=vs, base=api_base)
                    tmp_mp3.write_bytes(audio)
                    # duration after optional local tempo; measure later after conversion
                    tmp_wav = tmp_md / "scene_tempo.wav"
                    normalize_audio(tmp_mp3, tmp_wav, atempo=tempo)
                    audio_dur = probe_duration(tmp_wav)
                    words = words_from_alignment(text, alignment, audio_dur=audio_dur)
                    if tempo and abs(tempo - 1.0) > 1e-3:
                        if tempo > 1.0:
                            words = [{"text": w["text"], "start": round(w["start"] / tempo, 4), "end": round(w["end"] / tempo, 4)} for w in words]
                        else:
                            f = 1.0 / tempo
                            words = [{"text": w["text"], "start": round(w["start"] * f, 4), "end": round(w["end"] * f, 4)} for w in words]
                        normalize_audio(tmp_mp3, tmp_wav, atempo=tempo)
                    if not words:
                        words = words_from_alignment(text, alignment, audio_dur=audio_dur)
                    shutil.copyfile(tmp_wav, wav_path)
                    scene_meta["tempo_fallback"] = tempo
                else:
                    words = edge_synthesize_scene(text, voice=edge_voice, rate=rate, pitch=pitch, mp3_path=tmp_mp3)
                    normalize_audio(tmp_mp3, wav_path)
                    audio_dur = probe_duration(wav_path)
                    if not words:
                        words = words_from_alignment(text, {}, audio_dur=audio_dur)
                # sanity-trim / sort words
                if words:
                    words = sorted(words, key=lambda w: w["start"])
                    for w in words:
                        w["start"] = round(max(0.0, min(float(w["start"]), audio_dur)), 4)
                        w["end"] = round(max(w["start"], min(float(w["end"]), audio_dur)), 4)
                cache_meta = {"audio_dur": round(audio_dur, 4), "words": words,
                              "provider": prov, "voice": scene_meta["voice"], "model": scene_meta["model"]}
                shutil.copyfile(wav_path, cache_wav)
                cache_json.write_text(json.dumps(cache_meta, indent=1))
                results.append({"scene": sc, "wav": wav_path, "audio_dur": audio_dur, "words": words, "meta": scene_meta})
                log(f"{sc['id']:8s} {audio_dur:6.2f}s  words={len(words)}")
            finally:
                shutil.rmtree(tmp_md, ignore_errors=True)
        return results

    try:
        if chosen == "elevenlabs":
            check_elevenlabs_ready()
            total_chars = sum(len(sc["text"]) for sc in scenes)
            log(f"TTS provider: ElevenLabs (voice={voice_id}, model={model_id}, rate~{base_speed:.2f}) — {total_chars} characters across {len(scenes)} scenes")
        else:
            log(f"TTS provider: edge-tts (voice={edge_voice}, rate={rate})")
        results = run_provider(chosen)
    except TTSProviderError as e:
        if allow_fallback and chosen == "elevenlabs":
            print(f"⚠️  ElevenLabs failed ({e}); falling back to edge-tts.", file=sys.stderr)
            chosen = "edge-tts"
            log(f"TTS provider: edge-tts fallback (voice={edge_voice}, rate={rate})")
            results = run_provider("edge-tts")
        else:
            raise

    # build absolute timeline
    cursor = 0.0
    scenes_out = []
    for i, r in enumerate(results):
        sc = r["scene"]
        rel_words = r["words"]
        abs_words = [{"text": w["text"], "start": round(cursor + w["start"], 4), "end": round(cursor + w["end"], 4)} for w in rel_words]
        audio_dur = round(float(r["audio_dur"]), 4)
        speech_end = round(cursor + (max([w["end"] for w in rel_words]) if rel_words else audio_dur), 4)
        meta = r.get("meta", {})
        scenes_out.append({
            "id": sc["id"],
            "text": sc["text"],
            "file": str(Path(r["wav"]).resolve().relative_to(Path.cwd())) if Path(r["wav"]).resolve().is_relative_to(Path.cwd()) else str(r["wav"]),
            "start": round(cursor, 4),
            "audio_dur": audio_dur,
            "speech_end": speech_end,
            "words": abs_words,
            "voice": meta.get("voice"),
            "model": meta.get("model"),
        })
        cursor += audio_dur + float(sc.get("gap_after", gap))
    timings = {
        "provider": chosen,
        "voice": (voice_id if chosen == "elevenlabs" else edge_voice),
        "model": (model_id if chosen == "elevenlabs" else "edge-tts"),
        "rate": (f"speed={base_speed:.2f}" if chosen == "elevenlabs" else rate),
        "scenes": scenes_out,
        "total_audio": round(cursor, 4),
    }
    timings_path = out_dir / "timings_raw.json"
    timings_path.write_text(json.dumps(timings, indent=2))
    log(f"total with gaps: {cursor:.2f}s  -> {timings_path}")
    log(f"TOTAL VO: {chosen} ({len(scenes)} scenes, {sum(len(s['words']) for s in scenes_out)} words)")
    return timings


# --------------------------------------------------------------------------- CLI
def build_parser():
    p = argparse.ArgumentParser(description="Unified voiceover generator (ElevenLabs default, edge-tts fallback)")
    p.add_argument("--input", "-i", help="JSON file: list of {id,text} or {'scenes':[{id,text}]}")
    p.add_argument("--out-dir", default="audio", help="output directory (default: audio)")
    p.add_argument("--provider", choices=["elevenlabs", "edge-tts", "auto"], default=None,
                   help="default: scenes.json › sibling project.json › repo default › $TTS_PROVIDER › elevenlabs "
                        "(auto = ElevenLabs if key present else edge-tts)")
    p.add_argument("--fallback", action="store_true", help="if ElevenLabs fails, fall back to edge-tts")
    p.add_argument("--voice-id", default=None, help="ElevenLabs voice id (default: $ELEVENLABS_VOICE_ID)")
    p.add_argument("--model-id", default=None, help=f"ElevenLabs model (default: ${'ELEVENLABS_MODEL_ID'} or {DEFAULT_MODEL_ID})")
    p.add_argument("--output-format", default=None, help=f"ElevenLabs output format (default: {DEFAULT_OUTPUT_FORMAT})")
    p.add_argument("--api-base", default=None, help=f"ElevenLabs API base (default: {DEFAULT_API_BASE})")
    p.add_argument("--list-voices", action="store_true", help="list ElevenLabs voices for $ELEVENLABS_API_KEY and exit")
    p.add_argument("--speed", type=float, default=None, help="ElevenLabs voice speed 0.7..1.2 (overrides --rate mapping)")
    p.add_argument("--rate", default="+0%", help="pacing percent: edge-tts rate / mapped to ElevenLabs speed (e.g. +15%%)")
    p.add_argument("--pitch", default="+0Hz", help="pitch (edge-tts only)")
    p.add_argument("--edge-voice", default=None,
                   help="edge-tts voice ID or gallery alias (e.g. andrew); default: scenes.json › project.json › "
                        "repo default › $EDGE_VOICE › " + DEFAULT_EDGE_VOICE)
    p.add_argument("--gap", type=float, default=0.18, help="silence gap between scenes in seconds")
    p.add_argument("--stability", type=float, default=0.5)
    p.add_argument("--similarity", type=float, default=0.75, help="ElevenLabs similarity_boost")
    p.add_argument("--style", type=float, default=0.0)
    p.add_argument("--no-speaker-boost", action="store_true", help="disable ElevenLabs speaker boost")
    p.add_argument("--no-cache", action="store_true")
    p.add_argument("--env-file", default=None, help="load KEY=VALUE pairs from this file (default: ./.env or input-dir/.env)")
    p.add_argument("--quiet", action="store_true")
    return p


def main(argv=None):
    parser = build_parser()
    args = parser.parse_args(argv)
    maybe_load_dotenv(args)

    if args.list_voices:
        key = os.environ.get("ELEVENLABS_API_KEY")
        if not key:
            print("ELEVENLABS_API_KEY is not set; export it to list your voices.", file=sys.stderr)
            return 2
        try:
            voices = elevenlabs_list_voices(key, args.api_base)
        except TTSProviderError as e:
            print(str(e), file=sys.stderr)
            return 1
        if not voices:
            print("No voices returned for this account.")
            return 0
        print(f"{'voice_id':<24} {'name':<26} {'category':<14} labels")
        for v in voices:
            labels = v.get("labels") or {}
            lab = ", ".join(f"{k}={val}" for k, val in list(labels.items())[:4])
            print(f"{str(v.get('voice_id','')):<24} {str(v.get('name',''))[:26]:<26} {str(v.get('category','')):<14} {lab}")
        return 0

    if not args.input:
        parser.error("--input is required (or use --list-voices)")
    data = json.loads(Path(args.input).read_text(encoding="utf-8"))
    scenes = _resolve_scenes(data)
    project_data = None
    project_json = Path(args.input).resolve().parent / "project.json"
    if project_json.is_file():
        try:
            project_data = json.loads(project_json.read_text(encoding="utf-8"))
        except Exception:
            project_data = None
    try:
        cfg = resolve_run_config(args, data, project_data)
    except (TTSConfigError, voice_catalog.VoiceLookupError) as e:
        print(f"ERROR: {e}", file=sys.stderr)
        return 1
    try:
        synthesize_scenes(
            scenes, args.out_dir,
            provider=cfg["provider"], allow_fallback=args.fallback,
            voice_id=cfg["voice_id"], model_id=cfg["model_id"],
            output_format=cfg["output_format"], api_base=cfg["api_base"],
            speed=cfg["speed"], rate=cfg["rate"], pitch=args.pitch,
            edge_voice=cfg["edge_voice"], gap=args.gap,
            stability=args.stability, similarity=args.similarity,
            style=args.style, speaker_boost=not args.no_speaker_boost,
            use_cache=not args.no_cache, verbose=not args.quiet,
        )
    except TTSProviderError as e:
        print(f"ERROR: {e}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())

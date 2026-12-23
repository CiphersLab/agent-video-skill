#!/usr/bin/env python3
"""OpenRouter image generation helper for 2D cartoon story assets.

Generates character sheets, expression/mouth variants, background plates and props,
builds prompts from an art-direction pack (art-packs/<slug>.json), caches every
asset, and supports dry-run planning so no credits are spent before approval.

Env:
  OPENROUTER_API_KEY      required for real generation (never stored in project files)
  OPENROUTER_IMAGE_MODEL  optional default model id
  OPENROUTER_API_BASE     optional default https://openrouter.ai/api/v1
  OPENROUTER_SITE_URL / OPENROUTER_APP_TITLE  optional attribution headers

CLI:
  python3 tools/imagegen/openrouter.py list-models [--all]
  python3 tools/imagegen/openrouter.py generate --prompt "..." --out assets/char.png
      [--ref reference.png ...] [--aspect-ratio 3:4] [--image-size 2K] [--model ID]
      [--art-pack generic-neutral] [--type character|background|prop|thumbnail]
      [--force] [--dry-run]
  python3 tools/imagegen/openrouter.py batch --plan assets-plan.json --out-dir assets
      [--art-pack SLUG] [--model ID] [--only id1,id2] [--force] [--dry-run]

Plan format (JSON):
  {
    "art_pack": "east-african-town",
    "assets": [
      {"id": "char_amina_sheet", "type": "character", "out": "characters/amina_sheet.png",
       "prompt": "Full-body character sheet ...", "aspect_ratio": "3:4", "references": []},
      {"id": "bg_home", "type": "background", "out": "backgrounds/home.png",
       "prompt": "Simple village home interior ...", "aspect_ratio": "16:9"}
    ]
  }
"""
from __future__ import annotations

import argparse
import base64
import hashlib
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_API_BASE = "https://openrouter.ai/api/v1"
DEFAULT_IMAGE_MODEL = os.environ.get("OPENROUTER_IMAGE_MODEL", "google/gemini-3.1-flash-image")
DEFAULT_ART_PACK = "generic-neutral"
NEGATIVE_BASE = (
    "3d render, CGI, photorealistic, photograph, text, letters, caption, watermark, logo, signature, "
    "UI elements, frame, border, extra limbs, extra fingers, deformed hands, blurry, low resolution, "
    "cropped head, cut-off feet, cluttered background, horror, gore"
)


class ImageGenError(RuntimeError):
    def __init__(self, message, status=None, body=None):
        super().__init__(message)
        self.status = status
        self.body = body


# --------------------------------------------------------------------------- art packs
def load_art_pack(slug_or_path=None):
    slug = slug_or_path or DEFAULT_ART_PACK
    p = Path(slug)
    cands = [p, Path(str(p) + ".json")]
    if not p.is_absolute():
        cands += [REPO_ROOT / "art-packs" / f"{slug}.json", REPO_ROOT / "art-packs" / "_presets" / f"{slug}.json",
                  REPO_ROOT / "art-packs" / slug / "art-pack.json", REPO_ROOT / "art-packs" / (slug + ".json")]
    for c in cands:
        if c.is_file():
            return json.loads(c.read_text())
    raise SystemExit(
        f"Art pack not found: {slug}. Looked in {REPO_ROOT / 'art-packs'} and _presets/.\n"
        "Run `python3 tools/artpack/art_pack.py list` or create one.")


def _join(v, sep=", "):
    if isinstance(v, list):
        return sep.join(str(x) for x in v if x)
    return str(v or "")


def compose_prompt(art_pack: dict, item: dict) -> str:
    """Build a style-locked prompt from the art pack + the asset-specific description."""
    frag = (art_pack or {}).get("prompt_fragments", {}) or {}
    style_lock = (frag.get("style_lock") or "").strip()
    neg = (frag.get("negative") or "").strip()
    atype = (item.get("type") or "background").lower()
    cg = (art_pack or {}).get("character_guide") or {}
    eg = (art_pack or {}).get("environment_guide") or {}
    region = (art_pack or {}).get("region") or "generic / neutral, not tied to one culture"
    palette = _join((art_pack or {}).get("palette") or art_pack.get("colors") or [])
    props = _join((art_pack or {}).get("props_food") or [])
    avoid = _join(cg.get("avoid") or "")
    asset_prompt = (item.get("prompt") or "").strip()
    parts = []
    if atype == "character":
        suffix = frag.get("character_suffix") or "Full-body cutout character reference, neutral standing pose, whole body visible, plain solid white background, no scenery."
        parts.append(f"{style_lock} {suffix}".strip())
        parts.append(f"Art direction: {region}. Character guide — skin tones: {_join(cg.get('skin_tones'))}; hair: {_join(cg.get('hair'))}; outfits: {_join(cg.get('outfits'))}. Palette: {palette}.")
        parts.append(f"ASSET: {asset_prompt}")
        if avoid:
            parts.append(f"Avoid stereotypes and caricature: {avoid}.")
    elif atype in ("prop", "thumbnail"):
        suffix = frag.get("prop_suffix") or frag.get("background_suffix") or "Clean 2D cartoon illustration on a simple readable background."
        parts.append(f"{style_lock} {suffix}".strip())
        parts.append(f"Art direction: {region}. Palette: {palette}. Props/food motifs if relevant: {props}.")
        parts.append(f"ASSET: {asset_prompt}")
    else:
        suffix = frag.get("background_suffix") or "Empty 2D cartoon background plate, no characters, no people, no text, full-bleed 16:9 scenery."
        parts.append(f"{style_lock} {suffix}".strip())
        parts.append(
            f"Art direction: {region}. Architecture: {eg.get('architecture') or '-'}. Street: {eg.get('street') or '-'}. "
            f"Interior: {eg.get('interior') or '-'}. Props/food motifs: {props or '-'}. Palette: {palette}.")
        parts.append(f"ASSET: {asset_prompt}")
        parts.append("Composition: leave open floor/foreground space where 2–4 full-body characters can later be placed; keep the centre readable.")
    seen_terms, neg_terms = set(), []
    for chunk in (NEGATIVE_BASE, neg, avoid):
        for term in str(chunk or "").split(","):
            t = term.strip()
            if t and t.lower() not in seen_terms:
                seen_terms.add(t.lower())
                neg_terms.append(t)
    neg_full = ", ".join(neg_terms)
    parts.append(f"NEGATIVE: {neg_full}")
    return "\n\n".join(p for p in parts if p.strip())


# --------------------------------------------------------------------------- HTTP
def _key(explicit=None):
    key = explicit or os.environ.get("OPENROUTER_API_KEY") or ""
    return key.strip()


def _headers(key, json_body=True):
    h = {
        "HTTP-Referer": os.environ.get("OPENROUTER_SITE_URL", "https://github.com/CiphersLab/agent-video-skill"),
        "X-Title": os.environ.get("OPENROUTER_APP_TITLE", "agent-video-skill"),
    }
    if key:
        h["Authorization"] = f"Bearer {key}"
    if json_body:
        h["Content-Type"] = "application/json"
    return h


def _request_json(url, data=None, key=None, timeout=240, method=None):
    headers = _headers(key or "", json_body=(data is not None))
    if data is not None and isinstance(data, (dict, list)):
        data = json.dumps(data).encode("utf-8")
    req = urllib.request.Request(url, data=data, headers=headers, method=method or ("POST" if data is not None else "GET"))
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        body = e.read().decode("utf-8", "replace")[:1200]
        hint = ""
        if e.code == 401: hint = " — invalid OPENROUTER_API_KEY?"
        elif e.code == 402: hint = " — insufficient OpenRouter credits; top up or approve fewer assets."
        elif e.code == 404: hint = " — model not found; run `list-models` and pass --model."
        elif e.code == 429: hint = " — rate limited; retry later."
        raise ImageGenError(f"OpenRouter HTTP {e.code}{hint}: {body}", e.code, body)
    except urllib.error.URLError as e:
        raise ImageGenError(f"OpenRouter network error: {e}")
    except Exception as e:
        raise ImageGenError(f"OpenRouter request failed: {e}")


def list_models(api_key="", base=None):
    base = (base or os.environ.get("OPENROUTER_API_BASE") or DEFAULT_API_BASE).rstrip("/")
    data = _request_json(f"{base}/models", data=None, key=api_key)
    return data.get("data", [])


def image_models(models):
    out = []
    for m in models:
        arch = m.get("architecture") or {}
        outs = arch.get("output_modalities") or arch.get("output_modalities") or []
        if "image" in outs:
            out.append(m)
    return out


def _data_url_from_path(path: Path):
    mime = {".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp"}.get(path.suffix.lower(), "image/png")
    return f"data:{mime};base64," + base64.b64encode(path.read_bytes()).decode("ascii")


_DATA_URL_RE = re.compile(r"data:image/[a-zA-Z0-9.+-]+;base64,[A-Za-z0-9+/=\s]+")


def _collect_urls(msg):
    urls = []
    for im in (msg.get("images") or []):
        if isinstance(im, dict):
            iu = im.get("image_url") or im.get("url")
            if isinstance(iu, dict): iu = iu.get("url")
            if iu: urls.append(iu)
        elif isinstance(im, str):
            urls.append(im)
    content = msg.get("content")
    if isinstance(content, list):
        for part in content:
            if not isinstance(part, dict): continue
            if part.get("type") in ("image_url", "output_image", "image"):
                iu = part.get("image_url") or part.get("url") or part.get("data")
                if isinstance(iu, dict): iu = iu.get("url")
                if iu: urls.append(iu)
            if part.get("type") == "text" and part.get("text"):
                urls.extend(_DATA_URL_RE.findall(part["text"]))
    elif isinstance(content, str):
        urls.extend(_DATA_URL_RE.findall(content))
        for m in re.findall(r"!\[[^\]]*\]\(([^)]+)\)", content):
            if m.startswith("data:image") or m.startswith("http"): urls.append(m)
    # dedupe preserving order
    seen, out = set(), []
    for u in urls:
        if u not in seen:
            seen.add(u); out.append(u)
    return out


def _decode_one(url):
    if url.startswith("data:"):
        head, _, b64 = url.partition(",")
        return base64.b64decode(re.sub(r"\s+", "", b64))
    if url.startswith("http://") or url.startswith("https://"):
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=120) as r:
            return r.read()
    try:
        return base64.b64decode(url)
    except Exception:
        raise ImageGenError("Could not decode generated image payload")


def generate_image(prompt, *, model=None, references=None, aspect_ratio=None, image_size=None,
                   api_key=None, api_base=None, timeout=240):
    """Call OpenRouter chat completions with image output. Returns (image_bytes, meta_dict)."""
    key = _key(api_key)
    if not key:
        raise ImageGenError(
            "OPENROUTER_API_KEY is not set. Export it (or add it to a git-ignored .env) before generating images. "
            "Use --dry-run to preview prompts without spending credits.")
    base = (api_base or os.environ.get("OPENROUTER_API_BASE") or DEFAULT_API_BASE).rstrip("/")
    model = model or DEFAULT_IMAGE_MODEL
    refs = [Path(r) for r in (references or [])]
    for r in refs:
        if not r.is_file():
            raise ImageGenError(f"Reference image not found: {r}")
    content = [{"type": "text", "text": prompt}]
    for r in refs:
        content.append({"type": "image_url", "image_url": {"url": _data_url_from_path(r)}})
    payload = {
        "model": model,
        "messages": [{"role": "user", "content": content}],
        "modalities": ["image", "text"],
    }
    image_config = {}
    if aspect_ratio: image_config["aspect_ratio"] = aspect_ratio
    if image_size: image_config["image_size"] = image_size
    if image_config: payload["image_config"] = image_config

    def call(p):
        return _request_json(f"{base}/chat/completions", data=p, key=key, timeout=timeout)

    try:
        data = call(payload)
    except ImageGenError as e:
        # Some image models/providers reject image_config; retry without it once.
        if payload.get("image_config") and e.status == 400 and any(k in (e.body or "").lower() for k in ("image_config", "aspect_ratio", "image_size", "unknown", "extra")):
            payload.pop("image_config", None)
            data = call(payload)
        else:
            raise
    choices = data.get("choices") or []
    if not choices:
        raise ImageGenError(f"OpenRouter returned no choices: {str(data)[:500]}")
    msg = choices[0].get("message") or {}
    urls = _collect_urls(msg)
    if not urls:
        preview = (msg.get("content") if isinstance(msg.get("content"), str) else str(msg))[:500]
        raise ImageGenError(f"OpenRouter response contained no image. Content preview: {preview}")
    img = _decode_one(urls[0])
    meta = {"model": model, "usage": data.get("usage"), "id": data.get("id"),
            "created": int(time.time()), "aspect_ratio": aspect_ratio, "image_size": image_size,
            "references": [str(r) for r in refs]}
    return img, meta


# --------------------------------------------------------------------------- caching / batch
def _cache_key(model, prompt, aspect_ratio, image_size, refs):
    h = hashlib.sha256()
    h.update(json.dumps({"model": model, "prompt": prompt, "aspect_ratio": aspect_ratio,
                         "image_size": image_size}).encode("utf-8"))
    for r in refs:
        p = Path(r); h.update(p.name.encode()); h.update(hashlib.sha256(p.read_bytes()).hexdigest().encode())
    return h.hexdigest()[:24]


def run_batch(plan: dict, out_dir, *, art_pack=None, model=None, force=False, dry_run=False,
              only=None, api_key=None, api_base=None, verbose=True):
    """Generate all assets from a plan. Returns list of result dicts."""
    out_dir = Path(out_dir); out_dir.mkdir(parents=True, exist_ok=True)
    cache_dir = out_dir / ".openrouter-cache"; cache_dir.mkdir(exist_ok=True)
    log_path = out_dir / "imagegen-log.jsonl"
    ap = art_pack or plan.get("art_pack") or DEFAULT_ART_PACK
    pack_obj = load_art_pack(ap) if isinstance(ap, (str, Path)) else ap
    model = model or plan.get("model") or DEFAULT_IMAGE_MODEL
    assets = plan.get("assets") or []
    if only:
        want = {s.strip() for s in str(only).split(",") if s.strip()}
        assets = [a for a in assets if a.get("id") in want]
    results = []
    plan_for_dry = []
    for i, a in enumerate(assets):
        atype = a.get("type", "background")
        aid = a.get("id") or f"asset_{i + 1}"
        prompt = compose_prompt(pack_obj, a) if a.get("raw_prompt") is not True else a.get("prompt", "")
        out_rel = a.get("out") or f"{atype}/{aid}.png"
        out_path = Path(out_rel) if Path(out_rel).is_absolute() else out_dir / out_rel
        refs = []
        for r in (a.get("references") or []):
            rp = Path(r) if Path(r).is_absolute() else out_dir / r
            if not rp.is_file(): rp = Path(r)
            refs.append(str(rp))
        aspect = a.get("aspect_ratio") or ("3:4" if atype == "character" else "16:9")
        image_size = a.get("image_size") or ("2K" if atype == "character" else "1K")
        if dry_run:
            plan_for_dry.append({"id": aid, "type": atype, "out": str(out_path), "model": model,
                                 "aspect_ratio": aspect, "image_size": image_size, "references": refs, "prompt": prompt})
            if verbose:
                print(f"\n=== [dry-run] {aid} ({atype}) → {out_path}\nmodel={model} aspect={aspect} size={image_size} refs={len(refs)}\n{prompt}")
            results.append({"id": aid, "status": "dry_run", "out": str(out_path), "prompt": prompt})
            continue
        if out_path.is_file() and not force:
            if verbose: print(f"[skip] {aid}: {out_path} exists (use --force to regenerate)")
            results.append({"id": aid, "status": "skipped", "out": str(out_path)}); continue
        ck = _cache_key(model, prompt, aspect, image_size, refs)
        c_img = cache_dir / f"{ck}.png"; c_meta = cache_dir / f"{ck}.json"
        t0 = time.time()
        try:
            if c_img.is_file() and not force:
                img = c_img.read_bytes(); meta = json.loads(c_meta.read_text())
                status = "cached"
            else:
                img, meta = generate_image(prompt, model=model, references=refs, aspect_ratio=aspect,
                                           image_size=image_size, api_key=api_key, api_base=api_base)
                c_img.write_bytes(img); c_meta.write_text(json.dumps(meta, indent=2)); status = "generated"
            out_path.parent.mkdir(parents=True, exist_ok=True); out_path.write_bytes(img)
            # sidecar metadata next to the asset
            Path(str(out_path) + ".json").write_text(json.dumps({"id": aid, "type": atype, "art_pack": pack_obj.get("slug"),
                "model": model, "prompt": prompt, "references": refs, "usage": meta.get("usage"),
                "cached": status == "cached", "seconds": round(time.time() - t0, 1)}, indent=2))
            with open(log_path, "a") as lf:
                lf.write(json.dumps({"t": time.time(), "id": aid, "type": atype, "out": str(out_path), "model": model,
                                     "status": status, "usage": meta.get("usage")}) + "\n")
            if verbose: print(f"[{status}] {aid} → {out_path} ({len(img)} bytes, {time.time() - t0:.1f}s)")
            results.append({"id": aid, "status": status, "out": str(out_path), "usage": meta.get("usage")})
        except ImageGenError as e:
            if verbose: print(f"[error] {aid}: {e}", file=sys.stderr)
            results.append({"id": aid, "status": "error", "out": str(out_path), "error": str(e)})
    if dry_run:
        (out_dir / "dry-run-plan.json").write_text(json.dumps({"model": model, "art_pack": pack_obj.get("slug"), "assets": plan_for_dry}, indent=2))
        if verbose:
            print(f"\n[dry-run] {len(plan_for_dry)} asset(s) planned. No credits spent. "
                  f"Review prompts, then run without --dry-run (or asset-by-asset with --only).")
    return results


# --------------------------------------------------------------------------- CLI
def build_parser():
    p = argparse.ArgumentParser(description="OpenRouter image generator for 2D cartoon story assets")
    sub = p.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("list-models", help="list OpenRouter models that can output images")
    s.add_argument("--all", action="store_true", help="list all models, not only image-output")
    s.add_argument("--json", action="store_true")
    s.add_argument("--api-base", default=None)
    s = sub.add_parser("generate", help="generate one image")
    s.add_argument("--prompt", required=True)
    s.add_argument("--out", required=True)
    s.add_argument("--model", default=None)
    s.add_argument("--ref", action="append", default=[])
    s.add_argument("--aspect-ratio", default=None)
    s.add_argument("--image-size", default=None)
    s.add_argument("--art-pack", default=None)
    s.add_argument("--type", default=None, choices=["character", "background", "prop", "thumbnail"])
    s.add_argument("--raw-prompt", action="store_true", help="do not wrap prompt with an art pack")
    s.add_argument("--force", action="store_true")
    s.add_argument("--dry-run", action="store_true")
    s.add_argument("--api-base", default=None)
    s = sub.add_parser("batch", help="generate assets from a plan JSON")
    s.add_argument("--plan", required=True)
    s.add_argument("--out-dir", required=True)
    s.add_argument("--art-pack", default=None)
    s.add_argument("--model", default=None)
    s.add_argument("--only", default=None)
    s.add_argument("--force", action="store_true")
    s.add_argument("--dry-run", action="store_true")
    s.add_argument("--api-base", default=None)
    return p


def main(argv=None):
    args = build_parser().parse_args(argv)
    if args.cmd == "list-models":
        try:
            models = list_models(api_key=_key(), base=args.api_base)
        except ImageGenError as e:
            print(f"ERROR: {e}", file=sys.stderr); return 1
        if not args.all:
            models = image_models(models)
        if args.json:
            print(json.dumps([{"id": m.get("id"), "name": m.get("name"), "pricing": m.get("pricing"),
                               "output_modalities": (m.get("architecture") or {}).get("output_modalities")} for m in models], indent=2))
            return 0
        print(f"{'model id':<48} {'name':<46} prompt $/tok   image $")
        for m in models:
            pr = m.get("pricing") or {}
            print(f"{str(m.get('id','')):<48} {str(m.get('name',''))[:46]:<46} {str(pr.get('prompt','')):<14} {pr.get('image','')}")
        print(f"\n{len(models)} model(s). Set OPENROUTER_IMAGE_MODEL or pass --model.")
        return 0
    if args.cmd == "generate":
        item = {"type": args.type or "background", "prompt": args.prompt}
        plan = {"art_pack": args.art_pack or DEFAULT_ART_PACK,
                "assets": [{"id": Path(args.out).stem, "type": item["type"], "out": str(Path(args.out).resolve()),
                            "prompt": args.prompt, "raw_prompt": bool(args.raw_prompt), "references": args.ref,
                            "aspect_ratio": args.aspect_ratio, "image_size": args.image_size}]}
        res = run_batch(plan, out_dir=Path(args.out).resolve().parent, model=args.model, force=args.force,
                        dry_run=args.dry_run, api_key=_key(), api_base=args.api_base)
        return 0 if res and res[0].get("status") != "error" else 1
    if args.cmd == "batch":
        plan = json.loads(Path(args.plan).read_text())
        res = run_batch(plan, out_dir=args.out_dir, art_pack=args.art_pack, model=args.model,
                        force=args.force, dry_run=args.dry_run, only=args.only, api_key=_key(), api_base=args.api_base)
        errs = [r for r in res if r.get("status") == "error"]
        print(f"\nBatch complete: {len(res)} asset(s), {len(errs)} error(s)")
        return 1 if errs else 0
    return 0


if __name__ == "__main__":
    sys.exit(main())

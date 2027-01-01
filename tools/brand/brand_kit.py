#!/usr/bin/env python3
"""Brand Kit manager for the video skills.

Brand kits live in <repo>/brand-kits/<slug>/brand-kit.json (starter presets in
brand-kits/_presets/<slug>.json). Every skill can reuse a saved kit across
videos: backdrop gradients, caption colours, chat UI colours, logo/fonts,
voice (ElevenLabs voice id/model/speed), CTA keyword and defaults.

Commands
--------
  brand_kit.py list [--json]
  brand_kit.py show <slug>
  brand_kit.py validate <slug|path> [...]
  brand_kit.py new <slug> --from <preset> [--name "..."] [--logo path] [--force]
  brand_kit.py set <slug> palette.primary "#12b886"     (dot path, JSON-parsed value)
  brand_kit.py export <slug> --out brand-kit.json
  brand_kit.py import <file> [--slug <new-slug>] [--force]
  brand_kit.py apply --project <dir> --brand <slug>
"""
from __future__ import annotations

import argparse
import copy
import json
import os
import re
import shutil
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
BRAND_ROOT = Path(os.environ.get("BRAND_KITS_DIR") or (REPO_ROOT / "brand-kits"))
HEX_RE = re.compile(r"^#[0-9a-fA-F]{6}$")
SLUG_RE = re.compile(r"^[a-z0-9][a-z0-9-]{1,40}$")


def presets_dir() -> Path:
    return BRAND_ROOT / "_presets"


def saved_path(slug: str) -> Path:
    return BRAND_ROOT / slug / "brand-kit.json"


def preset_path(slug: str) -> Path:
    return presets_dir() / f"{slug}.json"


def load_kit(slug_or_path) -> tuple[dict, Path]:
    p = Path(slug_or_path)
    for cand in (p, Path(str(p) + ".json")):
        if cand.is_file():
            return json.loads(cand.read_text()), cand
    slug = Path(str(slug_or_path)).name
    if slug.startswith("_presets"):
        slug = slug[len("_presets"):]
    if str(slug_or_path).startswith("_presets") or str(slug_or_path).startswith("presets/"):
        slug = Path(str(slug_or_path)).stem
        if preset_path(slug).is_file():
            return json.loads(preset_path(slug).read_text()), preset_path(slug)
    if saved_path(slug).is_file():
        return json.loads(saved_path(slug).read_text()), saved_path(slug)
    if preset_path(slug).is_file():
        return json.loads(preset_path(slug).read_text()), preset_path(slug)
    raise SystemExit(f"Brand kit not found: {slug} (looked in {BRAND_ROOT})")


def _hex_ok(v):
    return isinstance(v, str) and bool(HEX_RE.match(v))


def validate_kit(kit: dict) -> list[str]:
    errs = []
    if not isinstance(kit, dict):
        return ["brand kit must be a JSON object"]
    for k in ("slug", "name", "palette", "voice", "defaults"):
        if k not in kit:
            errs.append(f"missing top-level key '{k}'")
    slug = kit.get("slug", "")
    if slug and not SLUG_RE.match(str(slug)):
        errs.append(f"slug '{slug}' must be lowercase letters/digits/hyphen (2-41 chars)")
    pal = kit.get("palette") or {}
    bd = pal.get("backdrop") or {}
    stops = bd.get("stops")
    if not (isinstance(stops, list) and len(stops) >= 2 and all(_hex_ok(c) for c in stops)):
        errs.append("palette.backdrop.stops must be a list of >=2 #RRGGBB colours")
    for scene, sc_stops in (bd.get("scene_overrides") or {}).items():
        if not (isinstance(sc_stops, list) and len(sc_stops) >= 2 and all(_hex_ok(c) for c in sc_stops)):
            errs.append(f"palette.backdrop.scene_overrides.{scene} must be a list of >=2 #RRGGBB colours")
    for key in ("primary", "accent", "surface", "ink"):
        if not _hex_ok(pal.get(key)):
            errs.append(f"palette.{key} must be #RRGGBB")
    cap = pal.get("caption") or {}
    if cap.get("style") not in ("pill", "outline", "highlight", "chip", "inline", None):
        errs.append("palette.caption.style must be pill | outline | highlight | chip | inline")
    for key in ("bg", "text", "highlight_bg", "highlight_text", "outline"):
        v = cap.get(key)
        if v is not None and not _hex_ok(v):
            errs.append(f"palette.caption.{key} must be #RRGGBB or null")
    for key in ("text", "highlight_bg", "highlight_text"):
        if not _hex_ok(cap.get(key)):
            errs.append(f"palette.caption.{key} is required (#RRGGBB)")
    chat = pal.get("chat") or {}
    for key in ("header_from", "header_to", "bubble_out", "bubble_in", "chat_bg", "ink"):
        if not _hex_ok(chat.get(key)):
            errs.append(f"palette.chat.{key} must be #RRGGBB")
    voice = kit.get("voice") or {}
    provider = voice.get("provider")
    if provider not in ("elevenlabs", "edge-tts", "auto"):
        errs.append("voice.provider must be elevenlabs | edge-tts | auto")
    voice_id = voice.get("voice_id")
    edge_voice = voice.get("edge_voice")
    if provider == "elevenlabs" and voice_id is not None and not isinstance(voice_id, str):
        errs.append("voice.voice_id must be a string or null")
    if edge_voice is not None and not isinstance(edge_voice, str):
        errs.append("voice.edge_voice must be a string or null")
    if provider == "edge-tts":
        # `edge_voice` is canonical. Older kits stored the edge voice in `voice_id`;
        # accept that only when it looks like an edge-tts ShortName.
        has_edge = isinstance(edge_voice, str) and bool(edge_voice.strip())
        legacy_edge = isinstance(voice_id, str) and voice_id.strip().endswith("Neural")
        if not (has_edge or legacy_edge):
            errs.append("voice.edge_voice is required when voice.provider is edge-tts (e.g. en-US-AndrewNeural)")
    defaults = kit.get("defaults") or {}
    if defaults.get("aspect_ratio") not in ("9:16", "16:9", "1:1"):
        errs.append("defaults.aspect_ratio must be 9:16 | 16:9 | 1:1")
    if not isinstance(defaults.get("duration"), (int, float)) or not (5 <= defaults.get("duration", 0) <= 300):
        errs.append("defaults.duration must be a number of seconds (5-300)")
    if defaults.get("channel_skin") not in ("whatsapp", "instagram", "messenger", "web", "sms", "generic"):
        errs.append("defaults.channel_skin must be whatsapp | instagram | messenger | web | sms | generic")
    if defaults.get("cta_keyword") is not None and not isinstance(defaults.get("cta_keyword"), str):
        errs.append("defaults.cta_keyword must be a string")
    return errs


def all_saved() -> list[tuple[str, dict, Path]]:
    out = []
    if BRAND_ROOT.is_dir():
        for d in sorted(BRAND_ROOT.iterdir()):
            f = d / "brand-kit.json"
            if d.is_dir() and not d.name.startswith("_") and f.is_file():
                try:
                    out.append(("saved", json.loads(f.read_text()), f))
                except Exception as e:
                    print(f"warning: {f}: {e}", file=sys.stderr)
    return out


def all_presets() -> list[tuple[str, dict, Path]]:
    out = []
    if presets_dir().is_dir():
        for f in sorted(presets_dir().glob("*.json")):
            try:
                out.append(("preset", json.loads(f.read_text()), f))
            except Exception as e:
                print(f"warning: {f}: {e}", file=sys.stderr)
    return out


def dump(kit: dict) -> str:
    return json.dumps(kit, indent=2)


def cmd_list(args):
    rows = []
    for kind, kit, f in all_saved() + all_presets():
        rows.append({"source": kind, "slug": kit.get("slug", f.stem), "name": kit.get("name", ""),
                     "description": kit.get("description", ""), "path": str(f)})
    if args.json:
        print(json.dumps(rows, indent=2))
        return 0
    print(f"{'SOURCE':<7} {'SLUG':<16} NAME / DESCRIPTION")
    for r in rows:
        print(f"{r['source']:<7} {r['slug']:<16} {r['name']}  —  {r['description'][:80]}")
    print(f"\nBrand kits folder: {BRAND_ROOT}")
    return 0


def cmd_show(args):
    kit, _ = load_kit(args.slug)
    print(dump(kit))
    return 0


def cmd_validate(args):
    bad = 0
    for target in args.targets:
        try:
            kit, path = load_kit(target)
        except SystemExit as e:
            print(f"✗ {target}: {e}"); bad += 1; continue
        errs = validate_kit(kit)
        if errs:
            bad += 1
            print(f"✗ {path}")
            for e in errs:
                print("   -", e)
        else:
            print(f"✓ {path} ({kit.get('slug')})")
    return 1 if bad else 0


def cmd_new(args):
    src = preset_path(args.from_) if preset_path(args.from_).is_file() else saved_path(args.from_)
    if not src.is_file():
        print(f"source kit/preset not found: {args.from_}", file=sys.stderr); return 1
    if not SLUG_RE.match(args.slug):
        print("slug must be lowercase letters/digits/hyphen (2-41 chars)", file=sys.stderr); return 1
    dest = saved_path(args.slug)
    if dest.exists() and not args.force:
        print(f"{dest} already exists (use --force to overwrite)", file=sys.stderr); return 1
    kit = json.loads(src.read_text())
    kit["slug"] = args.slug
    if args.name:
        kit["name"] = args.name
    if args.logo:
        kit["logo"] = args.logo
    errs = validate_kit(kit)
    if errs:
        print("Cannot save invalid kit:\n  - " + "\n  - ".join(errs), file=sys.stderr); return 1
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(dump(kit))
    print(f"✓ created brand kit '{args.slug}' → {dest}")
    return 0


def _set_path(obj, dotted, value):
    parts = dotted.split(".")
    cur = obj
    for p in parts[:-1]:
        cur = cur.setdefault(p, {})
    cur[parts[-1]] = value


def cmd_set(args):
    kit, path = load_kit(args.slug)
    if path.parent.name == "_presets":
        print("Refusing to edit a starter preset — create a saved kit with `new <slug> --from <preset>` first.", file=sys.stderr)
        return 1
    try:
        value = json.loads(args.value)
    except Exception:
        value = args.value
    _set_path(kit, args.key, value)
    errs = validate_kit(kit)
    if errs:
        print("Invalid change:\n  - " + "\n  - ".join(errs), file=sys.stderr); return 1
    path.write_text(dump(kit))
    print(f"✓ {args.slug}: {args.key} = {value!r} → {path}")
    return 0


def cmd_export(args):
    kit, _ = load_kit(args.slug)
    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(dump(kit))
    print(f"✓ exported '{kit.get('slug')}' → {out}")
    return 0


def cmd_import(args):
    kit = json.loads(Path(args.file).read_text())
    if args.slug:
        kit["slug"] = args.slug
    errs = validate_kit(kit)
    if errs:
        print("Invalid kit:\n  - " + "\n  - ".join(errs), file=sys.stderr); return 1
    slug = kit["slug"]
    dest = saved_path(slug)
    if dest.exists() and not args.force:
        print(f"{dest} already exists (use --force)", file=sys.stderr); return 1
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(dump(kit))
    print(f"✓ imported '{slug}' → {dest}")
    return 0


def cmd_apply(args):
    proj = Path(args.project)
    proj.mkdir(parents=True, exist_ok=True)
    kit, _ = load_kit(args.brand)
    errs = validate_kit(kit)
    if errs:
        print("Invalid kit:\n  - " + "\n  - ".join(errs), file=sys.stderr); return 1
    pj = proj / "project.json"
    data = json.loads(pj.read_text()) if pj.is_file() else {}
    data["brand_kit"] = kit["slug"]
    if kit.get("defaults", {}).get("cta_keyword") and not data.get("cta_keyword"):
        data["cta_keyword"] = kit["defaults"]["cta_keyword"]
    pj.write_text(dump(data))
    print(f"✓ {pj}: brand_kit = {kit['slug']}")
    return 0


def main(argv=None):
    p = argparse.ArgumentParser(description="Brand Kit manager (saved kits + starter presets)")
    sub = p.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("list"); s.add_argument("--json", action="store_true"); s.set_defaults(fn=cmd_list)
    s = sub.add_parser("show"); s.add_argument("slug"); s.set_defaults(fn=cmd_show)
    s = sub.add_parser("validate"); s.add_argument("targets", nargs="+"); s.set_defaults(fn=cmd_validate)
    s = sub.add_parser("new"); s.add_argument("slug"); s.add_argument("--from", dest="from_", required=True); s.add_argument("--name"); s.add_argument("--logo"); s.add_argument("--force", action="store_true"); s.set_defaults(fn=cmd_new)
    s = sub.add_parser("set"); s.add_argument("slug"); s.add_argument("key"); s.add_argument("value"); s.set_defaults(fn=cmd_set)
    s = sub.add_parser("export"); s.add_argument("slug"); s.add_argument("--out", required=True); s.set_defaults(fn=cmd_export)
    s = sub.add_parser("import"); s.add_argument("file"); s.add_argument("--slug"); s.add_argument("--force", action="store_true"); s.set_defaults(fn=cmd_import)
    s = sub.add_parser("apply"); s.add_argument("--project", required=True); s.add_argument("--brand", required=True); s.set_defaults(fn=cmd_apply)
    args = p.parse_args(argv)
    return args.fn(args)


if __name__ == "__main__":
    sys.exit(main())

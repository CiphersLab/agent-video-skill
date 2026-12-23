#!/usr/bin/env python3
"""Art-Direction Pack manager for the 2D cartoon story skill.

Art packs describe the *mold* for characters, world, palette, props, music,
fonts and prompt fragments, while the cartoon style DNA stays locked in the
skill. Saved packs live in <repo>/art-packs/<slug>/art-pack.json (starter
presets in art-packs/_presets/<slug>.json). Presets are editable starting
points, never stereotypes: a user can pick their own region/origin styling,
a neutral generic world, or build and save a custom pack once.

Commands
--------
  art_pack.py list [--json]
  art_pack.py show <slug>
  art_pack.py validate <slug|path> [...]
  art_pack.py new <slug> --from <preset> [--name "..."] [--region "..."] [--force]
  art_pack.py set <slug> region "West Africa — Lagos"      (dot path, JSON-parsed value)
  art_pack.py export <slug> --out art-pack.json
  art_pack.py import <file> [--slug <new-slug>] [--force]
  art_pack.py apply --project <dir> --art-pack <slug>
  art_pack.py prompt <slug> --type background|character|prop|thumbnail --text "..."
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
ART_ROOT = Path(os.environ.get("ART_PACKS_DIR") or (REPO_ROOT / "art-packs"))
HEX_RE = re.compile(r"^#[0-9a-fA-F]{6}$")
SLUG_RE = re.compile(r"^[a-z0-9][a-z0-9-]{1,40}$")


def presets_dir() -> Path:
    return ART_ROOT / "_presets"


def saved_path(slug: str) -> Path:
    return ART_ROOT / slug / "art-pack.json"


def preset_path(slug: str) -> Path:
    return presets_dir() / f"{slug}.json"


def load_pack(slug_or_path) -> tuple[dict, Path]:
    p = Path(slug_or_path)
    for cand in (p, Path(str(p) + ".json")):
        if cand.is_file():
            return json.loads(cand.read_text()), cand
    raw = str(slug_or_path)
    if raw.startswith("_presets") or raw.startswith("presets/"):
        slug = Path(raw).stem
        if preset_path(slug).is_file():
            return json.loads(preset_path(slug).read_text()), preset_path(slug)
    slug = Path(raw).name
    if saved_path(slug).is_file():
        return json.loads(saved_path(slug).read_text()), saved_path(slug)
    if preset_path(slug).is_file():
        return json.loads(preset_path(slug).read_text()), preset_path(slug)
    raise SystemExit(f"Art pack not found: {slug} (looked in {ART_ROOT} and _presets/)")


def _hex_ok(v):
    return isinstance(v, str) and bool(HEX_RE.match(v))


def validate_pack(pack: dict) -> list[str]:
    errs = []
    if not isinstance(pack, dict):
        return ["art pack must be a JSON object"]
    for k in ("slug", "name", "region", "palette", "character_guide", "environment_guide", "prompt_fragments"):
        if k not in pack:
            errs.append(f"missing top-level key '{k}'")
    slug = pack.get("slug", "")
    if slug and not SLUG_RE.match(str(slug)):
        errs.append(f"slug '{slug}' must be lowercase letters/digits/hyphen (2-41 chars)")
    pal = pack.get("palette")
    if pal is not None:
        if not (isinstance(pal, list) and len(pal) >= 3 and all(_hex_ok(c) for c in pal)):
            errs.append("palette must be a list of >=3 #RRGGBB colours")
    cg = pack.get("character_guide")
    if cg is not None:
        if not isinstance(cg, dict):
            errs.append("character_guide must be an object")
        else:
            for key in ("skin_tones", "hair", "outfits"):
                v = cg.get(key)
                if not (isinstance(v, (list, str)) and v):
                    errs.append(f"character_guide.{key} must be a non-empty list or string")
    eg = pack.get("environment_guide")
    if eg is not None:
        if not isinstance(eg, dict):
            errs.append("environment_guide must be an object")
        else:
            for key in ("architecture", "street", "interior"):
                if not eg.get(key):
                    errs.append(f"environment_guide.{key} is required")
    frag = pack.get("prompt_fragments")
    if frag is not None:
        if not isinstance(frag, dict):
            errs.append("prompt_fragments must be an object")
        else:
            for key in ("style_lock", "character_suffix", "background_suffix"):
                if not (isinstance(frag.get(key), str) and frag.get(key).strip()):
                    errs.append(f"prompt_fragments.{key} must be a non-empty string")
    return errs


def all_saved() -> list[tuple[str, dict, Path]]:
    out = []
    if ART_ROOT.is_dir():
        for d in sorted(ART_ROOT.iterdir()):
            f = d / "art-pack.json"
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


def dump(pack: dict) -> str:
    return json.dumps(pack, indent=2, ensure_ascii=False) + "\n"


def cmd_list(args):
    rows = []
    for kind, pack, f in all_saved() + all_presets():
        rows.append({"source": kind, "slug": pack.get("slug", f.stem), "name": pack.get("name", ""),
                     "region": pack.get("region", ""), "description": pack.get("description", ""),
                     "path": str(f)})
    if args.json:
        print(json.dumps(rows, indent=2, ensure_ascii=False))
        return 0
    print(f"{'SOURCE':<7} {'SLUG':<22} NAME / REGION")
    for r in rows:
        print(f"{r['source']:<7} {r['slug']:<22} {r['name']}  —  {r['region'][:70]}")
    print(f"\nArt packs folder: {ART_ROOT}")
    return 0


def cmd_show(args):
    pack, _ = load_pack(args.slug)
    print(dump(pack))
    return 0


def cmd_validate(args):
    bad = 0
    for target in args.targets:
        try:
            pack, path = load_pack(target)
        except SystemExit as e:
            print(f"✗ {target}: {e}")
            bad += 1
            continue
        errs = validate_pack(pack)
        if errs:
            bad += 1
            print(f"✗ {path}")
            for e in errs:
                print("   -", e)
        else:
            print(f"✓ {path} ({pack.get('slug')})")
    return 1 if bad else 0


def cmd_new(args):
    src = preset_path(args.from_) if preset_path(args.from_).is_file() else saved_path(args.from_)
    if not src.is_file():
        print(f"source art pack/preset not found: {args.from_}", file=sys.stderr)
        return 1
    if not SLUG_RE.match(args.slug):
        print("slug must be lowercase letters/digits/hyphen (2-41 chars)", file=sys.stderr)
        return 1
    dest = saved_path(args.slug)
    if dest.exists() and not args.force:
        print(f"{dest} already exists (use --force to overwrite)", file=sys.stderr)
        return 1
    pack = json.loads(src.read_text())
    pack["slug"] = args.slug
    if args.name:
        pack["name"] = args.name
    if args.region:
        pack["region"] = args.region
    if args.description:
        pack["description"] = args.description
    errs = validate_pack(pack)
    if errs:
        print("Cannot save invalid art pack:\n  - " + "\n  - ".join(errs), file=sys.stderr)
        return 1
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(dump(pack))
    print(f"✓ created art pack '{args.slug}' → {dest}")
    return 0


def _set_path(obj, dotted, value):
    parts = dotted.split(".")
    cur = obj
    for p in parts[:-1]:
        cur = cur.setdefault(p, {})
    cur[parts[-1]] = value


def cmd_set(args):
    pack, path = load_pack(args.slug)
    if path.parent.name == "_presets":
        print("Refusing to edit a starter preset — create a saved pack with `new <slug> --from <preset>` first.", file=sys.stderr)
        return 1
    try:
        value = json.loads(args.value)
    except Exception:
        value = args.value
    _set_path(pack, args.key, value)
    errs = validate_pack(pack)
    if errs:
        print("Invalid change:\n  - " + "\n  - ".join(errs), file=sys.stderr)
        return 1
    path.write_text(dump(pack))
    print(f"✓ {args.slug}: {args.key} = {value!r} → {path}")
    return 0


def cmd_export(args):
    pack, _ = load_pack(args.slug)
    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(dump(pack))
    print(f"✓ exported '{pack.get('slug')}' → {out}")
    return 0


def cmd_import(args):
    pack = json.loads(Path(args.file).read_text())
    if args.slug:
        pack["slug"] = args.slug
    errs = validate_pack(pack)
    if errs:
        print("Invalid art pack:\n  - " + "\n  - ".join(errs), file=sys.stderr)
        return 1
    slug = pack["slug"]
    dest = saved_path(slug)
    if dest.exists() and not args.force:
        print(f"{dest} already exists (use --force)", file=sys.stderr)
        return 1
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(dump(pack))
    print(f"✓ imported '{slug}' → {dest}")
    return 0


def cmd_apply(args):
    proj = Path(args.project)
    proj.mkdir(parents=True, exist_ok=True)
    pack, _ = load_pack(args.art_pack)
    errs = validate_pack(pack)
    if errs:
        print("Invalid art pack:\n  - " + "\n  - ".join(errs), file=sys.stderr)
        return 1
    pj = proj / "project.json"
    data = json.loads(pj.read_text()) if pj.is_file() else {}
    data["art_pack"] = pack["slug"]
    pj.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n")
    print(f"✓ {pj}: art_pack = {pack['slug']}")
    return 0


def cmd_prompt(args):
    pack, _ = load_pack(args.slug)
    sys.path.insert(0, str(REPO_ROOT))
    from tools.imagegen.openrouter import compose_prompt  # lazy import; stdlib-only call
    print(compose_prompt(pack, {"type": args.type, "prompt": args.text}))
    return 0


def main(argv=None):
    p = argparse.ArgumentParser(description="Art-Direction Pack manager (saved packs + starter presets)")
    sub = p.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("list"); s.add_argument("--json", action="store_true"); s.set_defaults(fn=cmd_list)
    s = sub.add_parser("show"); s.add_argument("slug"); s.set_defaults(fn=cmd_show)
    s = sub.add_parser("validate"); s.add_argument("targets", nargs="+"); s.set_defaults(fn=cmd_validate)
    s = sub.add_parser("new"); s.add_argument("slug"); s.add_argument("--from", dest="from_", required=True); s.add_argument("--name"); s.add_argument("--region"); s.add_argument("--description"); s.add_argument("--force", action="store_true"); s.set_defaults(fn=cmd_new)
    s = sub.add_parser("set"); s.add_argument("slug"); s.add_argument("key"); s.add_argument("value"); s.set_defaults(fn=cmd_set)
    s = sub.add_parser("export"); s.add_argument("slug"); s.add_argument("--out", required=True); s.set_defaults(fn=cmd_export)
    s = sub.add_parser("import"); s.add_argument("file"); s.add_argument("--slug"); s.add_argument("--force", action="store_true"); s.set_defaults(fn=cmd_import)
    s = sub.add_parser("apply"); s.add_argument("--project", required=True); s.add_argument("--art-pack", required=True); s.set_defaults(fn=cmd_apply)
    s = sub.add_parser("prompt"); s.add_argument("slug"); s.add_argument("--type", default="background", choices=["background", "character", "prop", "thumbnail"]); s.add_argument("--text", required=True); s.set_defaults(fn=cmd_prompt)
    args = p.parse_args(argv)
    return args.fn(args)


if __name__ == "__main__":
    sys.exit(main())

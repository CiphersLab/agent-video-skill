#!/usr/bin/env python3
"""Prepare real photos for video scenes (chat-flow image messages, photo stickers, problem cards).

Three deterministic, offline transforms built on Pillow — no network, no credits:

  cover    Crop-to-fill an exact WxH frame around a focus point (no stretching) and
           save a compact JPEG/PNG. Use for chat image messages / photo cards.
  sticker  Die-cut photo sticker with a white border and transparent rounded corners
           (or `--cutout` for plain-background product/object photos: removes the
           background, then adds a white silhouette border). Output is RGBA PNG.
  scrim    Darken a photo with a colour overlay for "problem"/"closed" cards and
           headline backdrops while keeping the image readable.

Usage:
  python3 tools/imagegen/prep.py cover   --in raw/house.jpg --out assets/images/house.jpg --w 1000 --h 750
  python3 tools/imagegen/prep.py sticker --in raw/interior.jpg --out assets/images/interior_sticker.png --w 720 --h 560 --border 18 --radius 36
  python3 tools/imagegen/prep.py sticker --in raw/product.png --out assets/images/product_sticker.png --cutout
  python3 tools/imagegen/prep.py scrim   --in raw/closed.jpg --out assets/images/closed_dark.jpg --darken 0.55 --color "#0a1424"

`--in` may be any Pillow-readable image (JPEG/PNG/WebP). Every command overwrites
`--out` (creating parent folders) and prints a one-line JSON summary.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

try:
    from cutout import remove_background
except Exception:  # pragma: no cover - imported as a script from repo root
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    from cutout import remove_background


def _hex_rgb(value: str, default=(255, 255, 255)):
    if not value:
        return default
    s = value.strip().lstrip("#")
    if len(s) == 3:
        s = "".join(c * 2 for c in s)
    if len(s) != 6:
        raise ValueError(f"colour must be #RRGGBB: {value!r}")
    return tuple(int(s[i : i + 2], 16) for i in (0, 2, 4))


def _focus(value) -> tuple[float, float]:
    if isinstance(value, str):
        parts = [p for p in value.replace(" ", "").split(",") if p]
        if len(parts) == 2:
            value = (float(parts[0]), float(parts[1]))
        else:
            value = 0.5
    if isinstance(value, (int, float)):
        return (float(value), float(value))
    fx, fy = value
    return (max(0.0, min(1.0, float(fx))), max(0.0, min(1.0, float(fy))))


def _open_rgba(path: str | Path) -> Image.Image:
    im = Image.open(path)
    if im.mode in ("RGBA", "LA") or (im.mode == "P" and "transparency" in im.info):
        return im.convert("RGBA")
    return im.convert("RGB")


def crop_cover(im: Image.Image, w: int, h: int, focus=(0.5, 0.5)) -> Image.Image:
    """Crop-to-fill to w×h keeping aspect ratio, biased to the focus point (0..1)."""
    w, h = int(w), int(h)
    if w <= 0 or h <= 0:
        raise ValueError("w and h must be positive")
    sw, sh = im.size
    target_ar = w / h
    src_ar = sw / sh
    if src_ar > target_ar:
        # source is wider — crop width
        cw = max(1, int(round(sh * target_ar)))
        ch = sh
        fx, _ = _focus(focus)
        left = int(round((sw - cw) * fx))
        box = (max(0, min(sw - cw, left)), 0, max(0, min(sw - cw, left)) + cw, ch)
    else:
        ch = max(1, int(round(sw / target_ar)))
        cw = sw
        _, fy = _focus(focus)
        top = int(round((sh - ch) * fy))
        box = (0, max(0, min(sh - ch, top)), cw, max(0, min(sh - ch, top)) + ch)
    cropped = im.crop(box)
    return cropped.resize((w, h), Image.LANCZOS)


def _rounded_mask(size: tuple[int, int], radius: int) -> Image.Image:
    w, h = size
    r = max(0, min(int(radius), w // 2, h // 2))
    # Draw at 4× and downsample for a smooth anti-aliased edge.
    scale = 4
    big = Image.new("L", (w * scale, h * scale), 0)
    d = ImageDraw.Draw(big)
    d.rounded_rectangle([0, 0, w * scale - 1, h * scale - 1], radius=r * scale, fill=255)
    return big.resize((w, h), Image.LANCZOS)


def make_cover(src: str | Path, dst: str | Path, w: int, h: int, focus=(0.5, 0.5), quality: int = 88) -> dict:
    im = _open_rgba(src)
    if im.mode == "RGBA":
        # flatten any transparency onto white before JPEG output
        bg = Image.new("RGB", im.size, (255, 255, 255))
        bg.paste(im, mask=im.split()[-1])
        im = bg
    out = crop_cover(im.convert("RGB"), w, h, focus)
    dst = Path(dst)
    dst.parent.mkdir(parents=True, exist_ok=True)
    if dst.suffix.lower() in (".jpg", ".jpeg"):
        out.save(dst, "JPEG", quality=int(quality), optimize=True, progressive=True)
    else:
        out.save(dst, optimize=True)
    return {"op": "cover", "out": str(dst), "size": [w, h], "source_size": list(im.size)}


def make_sticker(
    src: str | Path,
    dst: str | Path,
    w: int | None = None,
    h: int | None = None,
    border: int = 16,
    radius: int = 32,
    focus=(0.5, 0.5),
    cutout: bool = False,
    bg: str | None = None,
    tol: int = 42,
    feather: bool = True,
) -> dict:
    """Die-cut photo sticker: rounded white-bordered card, or (`cutout=True`) a
    plain-background photo with the background removed and a white silhouette border."""
    dst = Path(dst)
    dst.parent.mkdir(parents=True, exist_ok=True)
    border = max(0, int(border))

    if cutout:
        # Reuse the existing background remover: write a temp PNG, flood-fill, reload.
        tmp_in = dst.with_suffix(".tmp_src.png")
        tmp_out = dst.with_suffix(".tmp_cutout.png")
        Image.open(src).save(tmp_in)
        try:
            remove_background(str(tmp_in), str(tmp_out), bg_hex=bg, tol=int(tol), trim=True, feather=feather)
            cut = Image.open(tmp_out).convert("RGBA")
        finally:
            for p in (tmp_in, tmp_out):
                try:
                    p.unlink()
                except OSError:
                    pass
        if border > 0:
            # Dilate the alpha channel to grow the silhouette, then use it as a white backing.
            alpha = cut.split()[-1]
            k = border * 2 + 1
            grown = alpha.filter(ImageFilter.MaxFilter(k if k % 2 == 1 else k + 1))
            if feather:
                grown = grown.filter(ImageFilter.GaussianBlur(radius=max(0.6, border * 0.08)))
            pad = border + 2
            canvas = Image.new("RGBA", (cut.width + pad * 2, cut.height + pad * 2), (0, 0, 0, 0))
            grown_big = Image.new("L", canvas.size, 0)
            grown_big.paste(grown, (pad, pad))
            white = Image.new("RGBA", canvas.size, (255, 255, 255, 255))
            canvas.paste(white, mask=grown_big)
            canvas.paste(cut, (pad, pad), cut)
            out = canvas
        else:
            out = cut
        out.save(dst)
        return {
            "op": "sticker", "mode": "cutout", "out": str(dst),
            "size": list(out.size), "border": border,
        }

    im = _open_rgba(src)
    if im.mode == "RGBA":
        bgc = Image.new("RGB", im.size, (255, 255, 255))
        bgc.paste(im, mask=im.split()[-1])
        im = bgc
    inner_w = int(w) if w else im.width
    inner_h = int(h) if h else im.height
    # Keep the source aspect when only one dimension is given.
    if w and not h:
        inner_h = int(round(inner_w * im.height / im.width))
    if h and not w:
        inner_w = int(round(inner_h * im.width / im.height))
    photo = crop_cover(im.convert("RGB"), inner_w, inner_h, focus)
    cw, ch = inner_w + border * 2, inner_h + border * 2
    card = Image.new("RGB", (cw, ch), (255, 255, 255))
    card.paste(photo, (border, border))
    mask = _rounded_mask((cw, ch), radius if radius else border)
    out = card.convert("RGBA")
    out.putalpha(mask)
    out.save(dst)
    return {
        "op": "sticker", "mode": "card", "out": str(dst),
        "size": [cw, ch], "inner": [inner_w, inner_h], "border": border, "radius": int(radius),
    }


def make_scrim(src: str | Path, dst: str | Path, darken: float = 0.55, color: str = "#0a1424", quality: int = 86) -> dict:
    """Darken a photo with a colour overlay (for 'closed'/'problem' cards)."""
    darken = max(0.0, min(0.95, float(darken)))
    r, g, b = _hex_rgb(color, (10, 20, 36))
    im = _open_rgba(src)
    if im.mode == "RGBA":
        base = Image.new("RGB", im.size, (255, 255, 255))
        base.paste(im, mask=im.split()[-1])
        im = base
    im = im.convert("RGB")
    overlay = Image.new("RGB", im.size, (r, g, b))
    out = Image.blend(im, overlay, darken)
    dst = Path(dst)
    dst.parent.mkdir(parents=True, exist_ok=True)
    if dst.suffix.lower() in (".jpg", ".jpeg"):
        out.save(dst, "JPEG", quality=int(quality), optimize=True, progressive=True)
    else:
        out.save(dst, optimize=True)
    return {"op": "scrim", "out": str(dst), "size": list(out.size), "darken": darken, "color": color}


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(description="Prepare real photos for video scenes (cover / sticker / scrim)")
    sub = p.add_subparsers(dest="cmd", required=True)

    c = sub.add_parser("cover", help="crop-to-fill an exact WxH frame")
    c.add_argument("--in", dest="inp", required=True)
    c.add_argument("--out", required=True)
    c.add_argument("--w", type=int, required=True)
    c.add_argument("--h", type=int, required=True)
    c.add_argument("--focus", default="0.5,0.5", help="focus point fx,fy (0..1), default centre")
    c.add_argument("--quality", type=int, default=88)

    s = sub.add_parser("sticker", help="die-cut white-bordered photo sticker PNG")
    s.add_argument("--in", dest="inp", required=True)
    s.add_argument("--out", required=True)
    s.add_argument("--w", type=int, default=None, help="inner photo width (px)")
    s.add_argument("--h", type=int, default=None, help="inner photo height (px)")
    s.add_argument("--border", type=int, default=16, help="white border width (px)")
    s.add_argument("--radius", type=int, default=32, help="corner radius (px), card mode")
    s.add_argument("--focus", default="0.5,0.5")
    s.add_argument("--cutout", action="store_true", help="remove plain background, add white silhouette border")
    s.add_argument("--bg", default=None, help="background colour for --cutout (default: median border)")
    s.add_argument("--tol", type=int, default=42)

    d = sub.add_parser("scrim", help="darken a photo with a colour scrim")
    d.add_argument("--in", dest="inp", required=True)
    d.add_argument("--out", required=True)
    d.add_argument("--darken", type=float, default=0.55)
    d.add_argument("--color", default="#0a1424")
    d.add_argument("--quality", type=int, default=86)
    return p


def main(argv=None) -> int:
    args = build_parser().parse_args(argv)
    try:
        if args.cmd == "cover":
            info = make_cover(args.inp, args.out, args.w, args.h, focus=args.focus, quality=args.quality)
        elif args.cmd == "sticker":
            info = make_sticker(
                args.inp, args.out, w=args.w, h=args.h, border=args.border, radius=args.radius,
                focus=args.focus, cutout=args.cutout, bg=args.bg, tol=args.tol,
            )
        else:
            info = make_scrim(args.inp, args.out, darken=args.darken, color=args.color, quality=args.quality)
        print(json.dumps(info))
        return 0
    except Exception as e:  # noqa: BLE001 - CLI reports a clean error
        print(f"prep failed: {e}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())

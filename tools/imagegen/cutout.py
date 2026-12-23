#!/usr/bin/env python3
"""Remove a solid/chroma backdrop from a generated character image → transparent PNG.

Usage:
  python3 tools/imagegen/cutout.py --in assets/characters/amina_raw.png --out assets/characters/amina.png
      [--bg "#ffffff"] [--tol 42] [--trim] [--no-feather]

Generates character sheets on a plain solid background (white / green), then flood-fills
from the borders so background-coloured areas inside the character are preserved.
Best for flat cartoon art; review results and re-run with --tol / --bg as needed.
"""
from __future__ import annotations
import argparse, sys
from collections import deque
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter


def hex_rgb(s):
    s = s.lstrip("#"); return (int(s[0:2], 16), int(s[2:4], 16), int(s[4:6], 16))


def remove_background(src, dst, bg_hex=None, tol=42, trim=True, feather=True):
    im = Image.open(src).convert("RGB")
    arr = np.asarray(im).astype(np.int32)
    h, w, _ = arr.shape
    if bg_hex:
        bg = np.array(hex_rgb(bg_hex), dtype=np.int32)
    else:
        # sample the border pixels and take the median colour
        border = np.concatenate([arr[0, :], arr[-1, :], arr[:, 0], arr[:, -1]], axis=0)
        bg = np.median(border, axis=0).astype(np.int32)
    dist = np.abs(arr - bg).sum(axis=2)  # manhattan colour distance
    is_bg = np.zeros((h, w), dtype=bool)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if dist[y, x] <= tol and not is_bg[y, x]:
                is_bg[y, x] = True; q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if dist[y, x] <= tol and not is_bg[y, x]:
                is_bg[y, x] = True; q.append((y, x))
    while q:
        y, x = q.popleft()
        for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
            if 0 <= ny < h and 0 <= nx < w and not is_bg[ny, nx] and dist[ny, nx] <= tol:
                is_bg[ny, nx] = True; q.append((ny, nx))
    alpha = np.where(is_bg, 0, 255).astype(np.uint8)
    a_img = Image.fromarray(alpha, mode="L")
    if feather:
        a_img = a_img.filter(ImageFilter.GaussianBlur(radius=0.8))
    rgba = im.convert("RGBA"); rgba.putalpha(a_img)
    if trim:
        bbox = a_img.point(lambda v: 255 if v > 8 else 0).getbbox()
        if bbox:
            pad = 6
            l, t, r, b = bbox
            rgba = rgba.crop((max(0, l - pad), max(0, t - pad), min(w, r + pad), min(h, b + pad)))
    dst = Path(dst); dst.parent.mkdir(parents=True, exist_ok=True)
    rgba.save(dst)
    bg_pct = 100.0 * float(is_bg.mean())
    return {"out": str(dst), "removed_pct": round(bg_pct, 1), "size": list(rgba.size), "bg": [int(v) for v in bg]}


def main(argv=None):
    p = argparse.ArgumentParser(description="Cut out solid background from image (for character sheets)")
    p.add_argument("--in", dest="inp", required=True)
    p.add_argument("--out", required=True)
    p.add_argument("--bg", default=None, help="background colour hex (default: median border colour)")
    p.add_argument("--tol", type=int, default=42, help="Manhattan RGB tolerance (default 42)")
    p.add_argument("--trim", action="store_true", default=True)
    p.add_argument("--no-trim", dest="trim", action="store_false")
    p.add_argument("--no-feather", dest="feather", action="store_false", default=True)
    a = p.parse_args(argv)
    try:
        info = remove_background(a.inp, a.out, bg_hex=a.bg, tol=a.tol, trim=a.trim, feather=a.feather)
        print(f"✓ {info['out']}  size={info['size']}  removed={info['removed_pct']}%  bg={info['bg']}")
        return 0
    except Exception as e:
        print(f"cutout failed: {e}", file=sys.stderr); return 1


if __name__ == "__main__":
    sys.exit(main())

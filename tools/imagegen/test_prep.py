#!/usr/bin/env python3
"""Offline tests for tools/imagegen/prep.py (cover / sticker / scrim) — no network, no credits."""
import io
import json
import sys
import tempfile
from contextlib import redirect_stdout
from pathlib import Path

from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
import prep  # noqa: E402


def synthetic_photo(path: Path, size=(800, 600)) -> Path:
    im = Image.new("RGB", size, (30, 90, 150))
    d = ImageDraw.Draw(im)
    w, h = size
    d.rectangle([0, int(h * 0.62), w, h], fill=(46, 125, 50))          # ground
    d.rectangle([w * 0.2, h * 0.25, w * 0.8, h * 0.75], fill=(240, 220, 180))  # house wall
    d.polygon([(w * 0.15, h * 0.25), (w * 0.5, h * 0.05), (w * 0.85, h * 0.25)], fill=(160, 60, 40))
    d.rectangle([w * 0.42, h * 0.48, w * 0.58, h * 0.75], fill=(90, 55, 30))
    im.save(path, quality=92)
    return path


def synthetic_plain_object(path: Path, size=(400, 400)) -> Path:
    im = Image.new("RGB", size, (255, 255, 255))
    d = ImageDraw.Draw(im)
    d.ellipse([110, 110, 290, 290], fill=(210, 120, 40))
    im.save(path)
    return path


def test_cover(tmp: Path):
    src = synthetic_photo(tmp / "raw.jpg", (800, 600))
    out = tmp / "out" / "cover.jpg"
    info = prep.make_cover(src, out, 400, 400)
    im = Image.open(out)
    assert im.size == (400, 400), im.size
    assert info["size"] == [400, 400]
    # focus bias must change the crop, not stretch it
    out2 = tmp / "out" / "cover_left.jpg"
    prep.make_cover(src, out2, 400, 800, focus=(0.0, 0.5))
    out3 = tmp / "out" / "cover_right.jpg"
    prep.make_cover(src, out3, 400, 800, focus=(1.0, 0.5))
    assert Image.open(out2).tobytes() != Image.open(out3).tobytes()
    # landscape target keeps full width
    out4 = tmp / "out" / "wide.jpg"
    prep.make_cover(src, out4, 800, 400)
    assert Image.open(out4).size == (800, 400)
    print("ok cover")


def test_sticker_card(tmp: Path):
    src = synthetic_photo(tmp / "raw.jpg")
    out = tmp / "out" / "sticker.png"
    info = prep.make_sticker(src, out, w=360, h=280, border=14, radius=36)
    im = Image.open(out)
    assert im.mode == "RGBA", im.mode
    assert im.size == (388, 308), im.size
    assert info["mode"] == "card" and info["border"] == 14
    # corners transparent, centre opaque white border
    assert im.getpixel((0, 0))[3] == 0
    assert im.getpixel((im.width - 1, im.height - 1))[3] == 0
    assert im.getpixel((im.width // 2, 4))[:3] == (255, 255, 255) and im.getpixel((im.width // 2, 4))[3] > 200
    # photo area is opaque
    assert im.getpixel((im.width // 2, im.height // 2))[3] == 255
    # single dimension keeps source aspect
    info2 = prep.make_sticker(src, tmp / "out" / "sticker_w.png", w=300, border=10)
    im2 = Image.open(tmp / "out" / "sticker_w.png")
    assert im2.size == (320, 10 * 2 + 225), im2.size
    assert info2["inner"][0] == 300
    print("ok sticker card")


def test_sticker_cutout(tmp: Path):
    src = synthetic_plain_object(tmp / "object.png")
    out = tmp / "out" / "product_sticker.png"
    info = prep.make_sticker(src, out, border=12, cutout=True, bg="#ffffff", tol=60)
    im = Image.open(out)
    assert info["mode"] == "cutout" and im.mode == "RGBA"
    assert im.getpixel((0, 0))[3] == 0, "corner should stay transparent"
    # centre pixel belongs to the orange object
    r, g, b, a = im.getpixel((im.width // 2, im.height // 2))
    assert a == 255 and r > 150 and b < 120, (r, g, b, a)
    # white border exists somewhere along the horizontal centre line outside the object
    row = [im.getpixel((x, im.height // 2)) for x in range(im.width)]
    whites = [p for p in row if p[3] > 200 and p[0] > 240 and p[1] > 240 and p[2] > 240]
    assert whites, "expected a white silhouette border around the cutout"
    print("ok sticker cutout")


def test_scrim(tmp: Path):
    src = synthetic_photo(tmp / "raw.jpg")
    out = tmp / "out" / "dark.jpg"
    info = prep.make_scrim(src, out, darken=0.6, color="#000000")
    orig = Image.open(src).convert("RGB").getpixel((400, 300))
    dark = Image.open(out).convert("RGB").getpixel((400, 300))
    assert sum(dark) < sum(orig) * 0.6, (orig, dark)
    assert info["size"] == list(Image.open(src).size)
    # darken=0 leaves pixels untouched
    out2 = tmp / "out" / "same.jpg"
    prep.make_scrim(src, out2, darken=0.0)
    assert Image.open(out2).convert("RGB").getpixel((400, 300)) == orig
    print("ok scrim")


def test_cli(tmp: Path):
    src = synthetic_photo(tmp / "cli_raw.jpg")
    out = tmp / "out" / "cli_cover.jpg"
    buf = io.StringIO()
    with redirect_stdout(buf):
        code = prep.main(["cover", "--in", str(src), "--out", str(out), "--w", "320", "--h", "180"])
    assert code == 0
    info = json.loads(buf.getvalue())
    assert info["op"] == "cover" and Image.open(out).size == (320, 180)
    assert prep.main(["cover", "--in", str(tmp / "missing.jpg"), "--out", str(out), "--w", "10", "--h", "10"]) == 1
    print("ok cli")


def main():
    with tempfile.TemporaryDirectory() as td:
        tmp = Path(td)
        test_cover(tmp)
        test_sticker_card(tmp)
        test_sticker_cutout(tmp)
        test_scrim(tmp)
        test_cli(tmp)
    print("all prep tests passed")


if __name__ == "__main__":
    main()

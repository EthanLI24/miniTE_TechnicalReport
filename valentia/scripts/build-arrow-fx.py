#!/usr/bin/env python3
"""Build public/art/arrow-fx.png from bank003 bow-flight CHR (24×8)."""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
BANK03 = ROOT / "public/art/chr/bank003.png"
OUT = ROOT / "public/art/arrow-fx.png"

ARROW_TILES = [(11, 7), (12, 7)]
OUT_W, OUT_H = 24, 8
GOLD = ((40, 28, 8), (180, 130, 40), (248, 208, 48))


def tile8(im: Image.Image, tx: int, ty: int) -> Image.Image:
    return im.crop((tx * 8, ty * 8, tx * 8 + 8, ty * 8 + 8))


def colorize(sprite: Image.Image) -> Image.Image:
    dark, mid, hi = GOLD
    px = sprite.load()
    out = Image.new("RGBA", sprite.size, (0, 0, 0, 0))
    op = out.load()
    for y in range(sprite.size[1]):
        for x in range(sprite.size[0]):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            v = (r + g + b) // 3
            if v < 18:
                continue
            if v < 70:
                op[x, y] = (*dark, 255)
            elif v < 150:
                op[x, y] = (*mid, 255)
            else:
                op[x, y] = (*hi, 255)
    return out


def main() -> None:
    if not BANK03.exists():
        raise SystemExit(f"missing {BANK03}")
    b3 = Image.open(BANK03).convert("RGBA")
    strip = Image.new("RGBA", (len(ARROW_TILES) * 8, 8), (0, 0, 0, 0))
    for i, (tx, ty) in enumerate(ARROW_TILES):
        strip.paste(tile8(b3, tx, ty), (i * 8, 0))
    arrow = colorize(strip.resize((OUT_W, OUT_H), Image.NEAREST))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    arrow.save(OUT)
    print(f"wrote {OUT.name} size={OUT_W}x{OUT_H} tiles={ARROW_TILES}")


if __name__ == "__main__":
    main()
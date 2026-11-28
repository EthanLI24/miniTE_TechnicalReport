#!/usr/bin/env python3
"""Build public/art/arrow-fx.png — NES Gaiden bow projectile from bank003 CHR.

Gaiden stores arrow / javelin shaft tiles in battle-anim banks; bank003 holds
a clear horizontal projectile meta used as the flying arrow in combat.
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
BANK = ROOT / "public/art/chr/bank003.png"
OUT = ROOT / "public/art/arrow-fx.png"

# 8×8 tile coords (tx, ty) — shaft + forked tip projectile in bank003
ARROW_TILES = [(11, 7), (12, 7)]


def colorize(sprite: Image.Image) -> Image.Image:
    """Gold NES arrow — light shaft, white tip."""
    dark, mid, hi, tip = (120, 80, 16), (200, 160, 40), (248, 208, 48), (248, 248, 248)
    px = sprite.load()
    out = Image.new("RGBA", sprite.size)
    op = out.load()
    for y in range(sprite.size[1]):
        for x in range(sprite.size[0]):
            r, g, b, a = px[x, y]
            if a == 0:
                op[x, y] = (0, 0, 0, 0)
                continue
            v = (r + g + b) // 3
            if v < 18:
                op[x, y] = (0, 0, 0, 0)
            elif v < 70:
                op[x, y] = (*dark, 255)
            elif v < 140:
                op[x, y] = (*mid, 255)
            elif v < 200:
                op[x, y] = (*hi, 255)
            else:
                op[x, y] = (*tip, 255)
    return out


def main() -> None:
    if not BANK.exists():
        raise SystemExit(f"missing {BANK}")
    bank = Image.open(BANK).convert("RGBA")
    w = 8 * len(ARROW_TILES)
    strip = Image.new("RGBA", (w, 8), (0, 0, 0, 0))
    for i, (tx, ty) in enumerate(ARROW_TILES):
        strip.paste(bank.crop((tx * 8, ty * 8, tx * 8 + 8, ty * 8 + 8)), (i * 8, 0))
    # Pad to 24×8 for a readable projectile when scaled
    canvas = Image.new("RGBA", (24, 8), (0, 0, 0, 0))
    canvas.paste(colorize(strip), (4, 0))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(OUT)
    print(f"wrote {OUT} {canvas.size[0]}x{canvas.size[1]} from bank003 {ARROW_TILES}")


if __name__ == "__main__":
    main()

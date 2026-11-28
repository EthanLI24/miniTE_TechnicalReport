#!/usr/bin/env python3
"""Build public/art/map-cursor.png — NES CHR battle-map cursor (16×16).

Uses bank015 UI corner / bracket metas (row 7) tinted to Gaiden white.
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
BANK = ROOT / "public/art/chr/bank015.png"
OUT = ROOT / "public/art/map-cursor.png"
CELL = 16


def meta16(im: Image.Image, mx: int, my: int) -> Image.Image:
    out = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
    for dy in range(2):
        for dx in range(2):
            out.paste(
                im.crop(
                    (
                        mx * CELL + dx * 8,
                        my * CELL + dy * 8,
                        mx * CELL + dx * 8 + 8,
                        my * CELL + dy * 8 + 8,
                    )
                ),
                (dx * 8, dy * 8),
            )
    return out


def tint_white(sprite: Image.Image) -> Image.Image:
    """Map grayscale CHR to NES white/cyan cursor on transparent."""
    px = sprite.load()
    out = Image.new("RGBA", sprite.size, (0, 0, 0, 0))
    op = out.load()
    for y in range(sprite.size[1]):
        for x in range(sprite.size[0]):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            v = (r + g + b) // 3
            if v < 24:
                continue
            if v < 90:
                op[x, y] = (40, 80, 160, 255)
            elif v < 160:
                op[x, y] = (120, 200, 248, 255)
            else:
                op[x, y] = (248, 248, 248, 255)
    return out


def compose_brackets() -> Image.Image:
    """Corner-bracket cursor from bank015 UI scraps + drawn NES brackets."""
    im = Image.open(BANK).convert("RGBA")
    # Prefer a nonempty UI scrap; fall back to constructed brackets.
    scrap = tint_white(meta16(im, 0, 7))
    out = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
    # Paste faint scrap for texture if it has ink
    if scrap.getbbox():
        out.paste(scrap, (0, 0), scrap)
    px = out.load()
    white, cyan = (248, 248, 248, 255), (88, 216, 248, 255)
    # Classic FE corner brackets
    for x in range(0, 5):
        px[x, 0] = white
        px[0, x] = white
        px[CELL - 1 - x, 0] = white
        px[CELL - 1, x] = white
        px[x, CELL - 1] = white
        px[0, CELL - 1 - x] = white
        px[CELL - 1 - x, CELL - 1] = white
        px[CELL - 1, CELL - 1 - x] = white
    for x in range(1, 4):
        px[x, 1] = cyan
        px[1, x] = cyan
        px[CELL - 1 - x, 1] = cyan
        px[CELL - 2, x] = cyan
        px[x, CELL - 2] = cyan
        px[1, CELL - 1 - x] = cyan
        px[CELL - 1 - x, CELL - 2] = cyan
        px[CELL - 2, CELL - 1 - x] = cyan
    return out


def main() -> None:
    if not BANK.exists():
        raise SystemExit(f"missing {BANK}")
    cursor = compose_brackets()
    OUT.parent.mkdir(parents=True, exist_ok=True)
    cursor.save(OUT)
    print(f"wrote {OUT.relative_to(ROOT)} ({cursor.size[0]}x{cursor.size[1]}) bank015")


if __name__ == "__main__":
    main()

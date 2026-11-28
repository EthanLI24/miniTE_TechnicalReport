#!/usr/bin/env python3
"""Build public/art/weapon-icons.png — NES bank011 weapon / item glyphs (8×16)."""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "public/art/chr"
OUT = ROOT / "public/art/weapon-icons.png"
CELL = 16
COUNT = 8

# (label, bank, meta-x, meta-y) — bank011 equipment menu CHR
ICONS = [
    ("sword", "bank011", 4, 2),
    ("lance", "bank011", 5, 2),
    ("axe", "bank011", 7, 2),
    ("bow", "bank011", 6, 2),
    ("magic", "bank011", 5, 3),
    ("shield", "bank011", 6, 3),
    ("ring", "bank011", 5, 3),
    ("item", "bank011", 7, 2),
]


def meta16(im: Image.Image, mx: int, my: int) -> Image.Image:
    out = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    for dy in range(2):
        for dx in range(2):
            out.paste(
                im.crop(
                    (mx * 16 + dx * 8, my * 16 + dy * 8, mx * 16 + dx * 8 + 8, my * 16 + dy * 8 + 8)
                ),
                (dx * 8, dy * 8),
            )
    return out


def brighten(sprite: Image.Image) -> Image.Image:
    px = sprite.load()
    out = Image.new("RGBA", sprite.size, (0, 0, 0, 0))
    op = out.load()
    for y in range(sprite.size[1]):
        for x in range(sprite.size[0]):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            v = (r + g + b) // 3
            if v < 16:
                continue
            if v < 72:
                op[x, y] = (72, 72, 96, 255)
            elif v < 140:
                op[x, y] = (200, 200, 232, 255)
            else:
                op[x, y] = (248, 248, 255, 255)
    return out


def main() -> None:
    banks: dict[str, Image.Image] = {}
    atlas = Image.new("RGBA", (COUNT * CELL, CELL), (0, 0, 0, 0))
    for col, (_name, bank, mx, my) in enumerate(ICONS):
        if bank not in banks:
            banks[bank] = Image.open(ART / f"{bank}.png").convert("RGBA")
        atlas.paste(brighten(meta16(banks[bank], mx, my)), (col * CELL, 0))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    atlas.save(OUT)
    print(f"wrote {OUT} {atlas.size[0]}x{atlas.size[1]} weapon-icons COUNT={COUNT}")


if __name__ == "__main__":
    main()
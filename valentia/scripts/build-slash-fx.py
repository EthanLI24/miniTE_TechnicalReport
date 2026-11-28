#!/usr/bin/env python3
"""Build public/art/slash-fx.png — NES CHR melee slash / bow dart frames.

Layout: 2 rows × 4 frames × 16×16
  Row 0 melee slash — bank002 diagonal slash metas
  Row 1 bow dart   — bank001 / bank011 projectile-ish metas
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "public/art/chr"
OUT = ROOT / "public/art/slash-fx.png"
CELL = 16
FRAMES = 4

MELEE = [
    ("bank002", 0, 8),
    ("bank002", 1, 8),
    ("bank002", 2, 8),
    ("bank002", 0, 12),
]
BOW = [
    ("bank001", 0, 6),
    ("bank001", 1, 6),
    ("bank001", 2, 6),
    ("bank011", 6, 2),
]

COLORS = {
    "melee": ((40, 40, 48), (200, 200, 216), (248, 248, 248)),
    "bow": ((48, 32, 16), (200, 140, 64), (248, 216, 120)),
}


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


def colorize(
    sprite: Image.Image,
    dark: tuple[int, int, int],
    mid: tuple[int, int, int],
    hi: tuple[int, int, int],
) -> Image.Image:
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
    banks: dict[str, Image.Image] = {}
    atlas = Image.new("RGBA", (FRAMES * CELL, 2 * CELL), (0, 0, 0, 0))
    for row, (kind, srcs) in enumerate((("melee", MELEE), ("bow", BOW))):
        dark, mid, hi = COLORS[kind]
        for col, (bank, mx, my) in enumerate(srcs):
            if bank not in banks:
                banks[bank] = Image.open(ART / f"{bank}.png").convert("RGBA")
            fr = colorize(meta16(banks[bank], mx, my), dark, mid, hi)
            atlas.paste(fr, (col * CELL, row * CELL))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    atlas.save(OUT)
    print(f"wrote {OUT} {atlas.size[0]}x{atlas.size[1]} melee+bow bank002/001/011")


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""Rebuild public/art/unit-atlas-{player,enemy}.png from bank012/013 CHR.

Layout: 32×16 cells wide, 2 frames tall.
  Row 0 = bank012 idle/frame A (ATLAS_INDEX slots)
  Row 1 = bank013 walk/frame B (same slot layout)
CSS steps between rows for NES map-unit bobbing.
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
BANK_A = ROOT / "public/art/chr/bank012.png"
BANK_B = ROOT / "public/art/chr/bank013.png"
COUNT = 32
CELL = 16


def meta16(im: Image.Image, mx: int, my: int) -> Image.Image:
    out = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
    for dy in range(2):
        for dx in range(2):
            tile = im.crop(
                (mx * 16 + dx * 8, my * 16 + dy * 8, mx * 16 + dx * 8 + 8, my * 16 + dy * 8 + 8)
            )
            out.paste(tile, (dx * 8, dy * 8))
    return out


def colorize(sprite: Image.Image, rgb: tuple[int, int, int]) -> Image.Image:
    dark = tuple(max(0, c // 3) for c in rgb)
    mid = tuple((c + dark[i]) // 2 for i, c in enumerate(rgb))
    hi = tuple(min(255, int(c * 1.45 + 35)) for c in rgb)
    px = sprite.load()
    out = Image.new("RGBA", sprite.size)
    op = out.load()
    for y in range(CELL):
        for x in range(CELL):
            r, g, b, a = px[x, y]
            if a == 0:
                op[x, y] = (0, 0, 0, 0)
                continue
            v = (r + g + b) // 3
            if v < 18:
                op[x, y] = (0, 0, 0, 0)
            elif v < 70:
                op[x, y] = (*dark, 255)
            elif v < 130:
                op[x, y] = (*mid, 255)
            elif v < 190:
                op[x, y] = (*rgb, 255)
            else:
                op[x, y] = (*hi, 255)
    return out


def build_frame(bank: Image.Image, rgb: tuple[int, int, int]) -> Image.Image:
    row = Image.new("RGBA", (COUNT * CELL, CELL), (0, 0, 0, 0))
    i = 0
    for my in range(4):
        for mx in range(8):
            row.paste(colorize(meta16(bank, mx, my), rgb), (i * CELL, 0))
            i += 1
    return row


def build(rgb: tuple[int, int, int]) -> Image.Image:
    bank_a = Image.open(BANK_A).convert("RGBA")
    bank_b = Image.open(BANK_B).convert("RGBA") if BANK_B.exists() else bank_a
    atlas = Image.new("RGBA", (COUNT * CELL, 2 * CELL), (0, 0, 0, 0))
    atlas.paste(build_frame(bank_a, rgb), (0, 0))
    atlas.paste(build_frame(bank_b, rgb), (0, CELL))
    return atlas


def main() -> None:
    if not BANK_A.exists():
        raise SystemExit(f"missing {BANK_A}")
    player = build((70, 150, 210))
    enemy = build((200, 70, 70))
    player.save(ROOT / "public/art/unit-atlas-player.png")
    enemy.save(ROOT / "public/art/unit-atlas-enemy.png")
    print(
        "wrote unit atlases 32x2 frames from",
        BANK_A.name,
        "+",
        BANK_B.name if BANK_B.exists() else "bank012",
    )


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""Build dungeon floor/wall tiles + room-kind glyph atlas from bank014 CHR."""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "public" / "art"
BANK14 = ART / "chr" / "bank014.png"
CELL = 16

# Gaiden dungeon object tiles on bank014 (meta 16×16)
FLOOR_CHR = (5, 9)
WALL_CHR = (3, 13)

# Room-kind glyphs (order must match DungeonView DUNGEON_GLYPH_INDEX)
# entrance / hall / battle / treasure / spring / boss
GLYPH_CHR: list[tuple[str, tuple[int, int], tuple[int, int, int]]] = [
    ("entrance", (1, 8), (200, 180, 120)),
    ("hall", (5, 9), (120, 110, 200)),
    ("battle", (5, 2), (200, 120, 120)),
    ("treasure", (5, 11), (220, 180, 80)),
    ("spring", (5, 10), (80, 180, 200)),
    ("boss", (0, 2), (200, 70, 70)),
]


def meta16_chr(im: Image.Image, mx: int, my: int) -> Image.Image:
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
            elif v < 130:
                op[x, y] = (*mid, 255)
            elif v < 190:
                op[x, y] = (*rgb, 255)
            else:
                op[x, y] = (*hi, 255)
    return out


def main() -> None:
    if not BANK14.exists():
        raise SystemExit(f"missing {BANK14}")
    bank = Image.open(BANK14).convert("RGBA")
    floor = colorize(meta16_chr(bank, *FLOOR_CHR), (72, 68, 152))
    wall = colorize(meta16_chr(bank, *WALL_CHR), (104, 96, 200))
    floor_path = ART / "dungeon-floor.png"
    wall_path = ART / "dungeon-wall.png"
    floor.save(floor_path)
    wall.save(wall_path)

    glyphs = Image.new("RGBA", (CELL * len(GLYPH_CHR), CELL), (0, 0, 0, 0))
    for i, (_kind, xy, rgb) in enumerate(GLYPH_CHR):
        glyphs.paste(colorize(meta16_chr(bank, *xy), rgb), (i * CELL, 0))
    glyphs_path = ART / "dungeon-glyphs.png"
    glyphs.save(glyphs_path)
    print(
        f"wrote {floor_path} {floor.size}; wrote {wall_path} {wall.size}; "
        f"wrote {glyphs_path} {glyphs.size} kinds={len(GLYPH_CHR)}"
    )


if __name__ == "__main__":
    main()
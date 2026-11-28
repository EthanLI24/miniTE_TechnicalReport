#!/usr/bin/env python3
"""Build public/art/dungeon-{floor,wall}.png from bank014 indoor/architecture CHR.

Gaiden dungeon roam uses tiled floor stone + wall molding strips.
Floor: checkered shrine stone meta; wall: brick molding meta — both colorized
to the deep-blue / gold Gaiden dungeon chrome.
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "public" / "art"
BANK = ART / "chr" / "bank014.png"

# Dense architecture metas (see bank014 lower half)
FLOOR_CHR = (5, 9)  # patterned shrine floor medallion
WALL_CHR = (3, 13)  # jagged stone / molding


def meta16_chr(im: Image.Image, mx: int, my: int) -> Image.Image:
    out = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    for dy in range(2):
        for dx in range(2):
            tile = im.crop(
                (mx * 16 + dx * 8, my * 16 + dy * 8, mx * 16 + dx * 8 + 8, my * 16 + dy * 8 + 8)
            )
            out.paste(tile, (dx * 8, dy * 8))
    return out


def colorize(
    sprite: Image.Image,
    dark: tuple[int, int, int],
    mid: tuple[int, int, int],
    hi: tuple[int, int, int],
    accent: tuple[int, int, int] | None = None,
) -> Image.Image:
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
                op[x, y] = (0, 0, 0, 255)
            elif v < 70:
                op[x, y] = (*dark, 255)
            elif v < 140:
                op[x, y] = (*mid, 255)
            elif v < 200:
                op[x, y] = (*hi, 255)
            else:
                op[x, y] = (*(accent or hi), 255)
    return out


def main() -> None:
    if not BANK.exists():
        raise SystemExit(f"missing {BANK}")
    bank = Image.open(BANK).convert("RGBA")
    floor = colorize(
        meta16_chr(bank, *FLOOR_CHR),
        dark=(8, 12, 48),
        mid=(24, 32, 96),
        hi=(56, 72, 160),
        accent=(200, 180, 72),
    )
    wall = colorize(
        meta16_chr(bank, *WALL_CHR),
        dark=(16, 20, 40),
        mid=(40, 48, 80),
        hi=(88, 96, 128),
        accent=(248, 208, 48),
    )
    ART.mkdir(parents=True, exist_ok=True)
    floor.save(ART / "dungeon-floor.png")
    wall.save(ART / "dungeon-wall.png")
    print(f"wrote dungeon-floor.png + dungeon-wall.png from bank014 {FLOOR_CHR}/{WALL_CHR}")


if __name__ == "__main__":
    main()

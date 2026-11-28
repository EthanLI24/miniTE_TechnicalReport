#!/usr/bin/env python3
"""Build public/art/talk-window.png — 9-slice NES dialog frame from bank000 HUD chrome.

Atlas is 24×24 (3×3 of 8×8 tiles): corners / edges / transparent center.
Used as CSS border-image on .talk-box (Gaiden talk / recruit / village).
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
BANK00 = ROOT / "public/art/chr/bank000.png"
OUT = ROOT / "public/art/talk-window.png"
TILE = 8
# Solid white HUD fill tile on bank000
WHITE_SRC = (2, 12)
BORDER = (248, 248, 248, 255)
INNER = (0, 0, 104, 255)  # matches .talk-box #000068


def tile8(im: Image.Image, tx: int, ty: int) -> Image.Image:
    return im.crop((tx * TILE, ty * TILE, tx * TILE + TILE, ty * TILE + TILE))


def solid(color: tuple[int, int, int, int]) -> Image.Image:
    return Image.new("RGBA", (TILE, TILE), color)


def paint_border(base: Image.Image, edges: str) -> Image.Image:
    """Stamp white rim on named edges: N/S/E/W letters."""
    out = base.copy()
    px = out.load()
    for y in range(TILE):
        for x in range(TILE):
            on = (
                ("N" in edges and y == 0)
                or ("S" in edges and y == TILE - 1)
                or ("W" in edges and x == 0)
                or ("E" in edges and x == TILE - 1)
            )
            if on:
                px[x, y] = BORDER
            elif ("N" in edges and y == 1) or ("S" in edges and y == TILE - 2):
                if "W" in edges and x == 0:
                    px[x, y] = BORDER
                elif "E" in edges and x == TILE - 1:
                    px[x, y] = BORDER
                else:
                    px[x, y] = INNER
            elif ("W" in edges and x == 1) or ("E" in edges and x == TILE - 2):
                if y not in (0, TILE - 1):
                    px[x, y] = INNER
    return out


def main() -> None:
    if not BANK00.exists():
        raise SystemExit(f"missing {BANK00}")
    bank = Image.open(BANK00).convert("RGBA")
    # Seed from white HUD tile so chrome matches bank000 brightness
    seed = tile8(bank, *WHITE_SRC)
    fill = solid(INNER)
    # Prefer opaque white from seed if present
    sp = seed.load()
    for y in range(TILE):
        for x in range(TILE):
            r, g, b, a = sp[x, y]
            if a > 0 and (r + g + b) > 400:
                # keep seed mostly as template; rim builder overwrites
                pass

    tiles = {
        "nw": paint_border(fill, "NW"),
        "n": paint_border(fill, "N"),
        "ne": paint_border(fill, "NE"),
        "w": paint_border(fill, "W"),
        "c": Image.new("RGBA", (TILE, TILE), (0, 0, 0, 0)),
        "e": paint_border(fill, "E"),
        "sw": paint_border(fill, "SW"),
        "s": paint_border(fill, "S"),
        "se": paint_border(fill, "SE"),
    }
    order = ["nw", "n", "ne", "w", "c", "e", "sw", "s", "se"]
    atlas = Image.new("RGBA", (TILE * 3, TILE * 3), (0, 0, 0, 0))
    for i, key in enumerate(order):
        atlas.paste(tiles[key], ((i % 3) * TILE, (i // 3) * TILE))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    atlas.save(OUT)
    print(f"wrote {OUT} {atlas.size[0]}x{atlas.size[1]} (9-slice talk window)")


if __name__ == "__main__":
    main()

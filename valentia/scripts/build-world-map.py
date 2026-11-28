#!/usr/bin/env python3
"""Compose public/art/world-map.png — Gaiden-like Valentia overworld from NES tiles."""
from pathlib import Path
from PIL import Image
import math
import random

ROOT = Path(__file__).resolve().parents[1]
SHEET = ROOT / "public/art/nes-worldtiles.png"
OUT = ROOT / "public/art/world-map.png"
TW = 16


def tile(sheet: Image.Image, tx: int, ty: int) -> Image.Image:
    return sheet.crop((tx * TW, ty * TW, tx * TW + TW, ty * TW + TW))


def main() -> None:
    rng = random.Random(42)
    sheet = Image.open(SHEET).convert("RGBA")
    # Wide canvas matching UI stage aspect (~2.2:1)
    W, H = 48, 28
    out = Image.new("RGBA", (W * TW, H * TW))

    sea = tile(sheet, 12, 1)
    sea2 = tile(sheet, 13, 1)
    grass = tile(sheet, 2, 4)
    grass2 = tile(sheet, 3, 4)
    forest = tile(sheet, 4, 6)
    forest2 = tile(sheet, 5, 6)
    mountain = tile(sheet, 1, 8)
    mountain2 = tile(sheet, 2, 8)
    desert = tile(sheet, 8, 10)
    desert2 = tile(sheet, 9, 10)
    coast = tile(sheet, 10, 3)

    def pick(*opts):
        return opts[rng.randrange(len(opts))]

    # Base ocean
    for y in range(H):
        for x in range(W):
            out.paste(pick(sea, sea2), (x * TW, y * TW))

    def in_ellipse(x, y, cx, cy, rx, ry):
        return ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1

    def stamp_land(cx, cy, rx, ry, kind: str):
        for y in range(H):
            for x in range(W):
                if not in_ellipse(x, y, cx, cy, rx, ry):
                    continue
                # coastal fringe
                edge = in_ellipse(x, y, cx, cy, rx * 0.92, ry * 0.92)
                if not edge and rng.random() < 0.55:
                    out.paste(coast, (x * TW, y * TW))
                    continue
                if kind == "grass":
                    t = pick(grass, grass2, forest if rng.random() < 0.22 else grass)
                elif kind == "forest":
                    t = pick(forest, forest2, grass)
                elif kind == "mountain":
                    t = pick(mountain, mountain2, forest if rng.random() < 0.15 else mountain)
                elif kind == "desert":
                    t = pick(desert, desert2)
                else:
                    t = grass
                out.paste(t, (x * TW, y * TW))

    # Geography (tile coords): south=high y
    # Sofia heartland (center)
    stamp_land(20, 16, 10, 7, "grass")
    stamp_land(18, 15, 5, 4, "forest")
    # Ram / SW foothills
    stamp_land(8, 20, 6, 5, "forest")
    stamp_land(10, 18, 4, 3, "grass")
    # Novis / SE island + desert coast
    stamp_land(28, 22, 5, 3, "grass")
    stamp_land(34, 20, 7, 4, "desert")
    stamp_land(38, 17, 5, 4, "desert")
    # Eastern highlands toward Mila
    stamp_land(40, 12, 6, 5, "mountain")
    stamp_land(38, 10, 4, 3, "forest")
    # Northern Rigel
    stamp_land(24, 6, 9, 5, "mountain")
    stamp_land(22, 7, 5, 3, "grass")
    # Duma peninsula NE
    stamp_land(40, 4, 6, 3, "mountain")
    stamp_land(42, 5, 3, 2, "grass")

    # Landmarks
    castle = tile(sheet, 14, 8)
    village = tile(sheet, 13, 10)
    shrine = tile(sheet, 15, 10)
    fort = tile(sheet, 14, 11)
    for x, y, t in [
        (7, 21, village),   # Ram
        (20, 14, castle),   # Zofia
        (24, 5, castle),    # Rigel
        (28, 22, village),  # Novis
        (36, 19, fort),     # Grieth-ish
        (40, 11, shrine),   # Mila
        (41, 3, shrine),    # Duma
        (14, 9, fort),
    ]:
        if 0 <= x < W and 0 <= y < H:
            out.paste(t, (x * TW, y * TW))

    OUT.parent.mkdir(parents=True, exist_ok=True)
    out.save(OUT)
    print(f"wrote {OUT} {out.size}")


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""Extract FE2 overworld landmark icons into public/art/world-landmarks.png.

Each landmark is a 32×16 (two adjacent 16×16 CHR cells) so castles, temples,
towers, and villages read as the authentic NES world-map glyphs.
"""

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "public" / "art" / "nes-worldtiles.png"
OUT = ROOT / "public" / "art" / "world-landmarks.png"
CELL = 16
W = CELL * 2  # two-tile-wide landmark

# hub, battle, dungeon, ending, village, shrine, tower, fort
# Left cell (gx, gy); right cell is (gx+1, gy) unless noted as single.
PICKS = [
    (0, 8),   # hub — Sofia/Rigel castle facade
    (4, 9),   # battle — mountain skirmish peaks
    (12, 8),  # dungeon — rocky cave mouth
    (8, 9),   # ending — Duma range
    (10, 8),  # village — pitched-roof house (pad right)
    (14, 8),  # shrine — pillared Mila temple
    (0, 9),   # tower — tall white tower
    (10, 9),  # fort — heavy gatehouse
]

# Single-tile landmarks (village house is one cell) — duplicate/pad right.
SINGLES = {(10, 8)}


def main() -> None:
    im = Image.open(SRC).convert("RGBA")
    atlas = Image.new("RGBA", (len(PICKS) * W, CELL), (0, 0, 0, 0))
    for i, (gx, gy) in enumerate(PICKS):
        left = im.crop((gx * CELL, gy * CELL, (gx + 1) * CELL, (gy + 1) * CELL))
        if (gx, gy) in SINGLES:
            # Center a single house tile; clear right half keeps map readable.
            right = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
        else:
            right = im.crop(
                ((gx + 1) * CELL, gy * CELL, (gx + 2) * CELL, (gy + 1) * CELL)
            )
        pair = Image.new("RGBA", (W, CELL), (0, 0, 0, 0))
        pair.paste(left, (0, 0))
        pair.paste(right, (CELL, 0))
        atlas.paste(pair, (i * W, 0))
    atlas.save(OUT)
    print(f"wrote {OUT.relative_to(ROOT)} ({atlas.size[0]}x{atlas.size[1]})")


if __name__ == "__main__":
    main()

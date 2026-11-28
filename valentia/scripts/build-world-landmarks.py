#!/usr/bin/env python3
"""Extract FE2 overworld landmark icons into public/art/world-landmarks.png."""

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "public" / "art" / "nes-worldtiles.png"
OUT = ROOT / "public" / "art" / "world-landmarks.png"
CELL = 16

# hub, battle, dungeon, ending, village, shrine, tower, fort — each 2 tiles wide
PICKS = [
    (0, 8),
    (5, 9),
    (4, 9),
    (8, 9),
    (1, 8),
    (7, 9),
    (6, 9),
    (2, 8),
]


def main() -> None:
    im = Image.open(SRC).convert("RGBA")
    atlas_w = len(PICKS) * CELL * 2
    atlas = Image.new("RGBA", (atlas_w, CELL), (0, 0, 0, 0))
    for i, (gx, gy) in enumerate(PICKS):
        dest_x = i * CELL * 2
        for t in range(2):
            sx = (gx + t) * CELL
            tile = im.crop((sx, gy * CELL, sx + CELL, (gy + 1) * CELL))
            atlas.paste(tile, (dest_x + t * CELL, 0))
    atlas.save(OUT)
    print(f"wrote {OUT.relative_to(ROOT)} ({atlas.size[0]}x{atlas.size[1]})")


if __name__ == "__main__":
    main()
#!/usr/bin/env python3
"""Build public/art/map-cursor.png — 2-frame NES map cursor from bank015 UI brackets."""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
BANK = ROOT / "public/art/chr/bank015.png"
OUT = ROOT / "public/art/map-cursor.png"
CELL = 16

# Gaiden battle map cursor: corner brackets on / blink-off (bank015 UI)
FRAME_ON = (4, 12)
FRAME_OFF = (1, 12)


def meta16_chr(im: Image.Image, mx: int, my: int) -> Image.Image:
    out = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
    for dy in range(2):
        for dx in range(2):
            tile = im.crop(
                (mx * CELL + dx * 8, my * CELL + dy * 8, mx * CELL + dx * 8 + 8, my * CELL + dy * 8 + 8)
            )
            out.paste(tile, (dx * 8, dy * 8))
    return out


def main() -> None:
    if not BANK.exists():
        raise SystemExit(f"missing {BANK}")
    bank = Image.open(BANK).convert("RGBA")
    on = meta16_chr(bank, *FRAME_ON)
    off = meta16_chr(bank, *FRAME_OFF)
    atlas = Image.new("RGBA", (CELL, CELL * 2), (0, 0, 0, 0))
    atlas.paste(on, (0, 0))
    atlas.paste(off, (0, CELL))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    atlas.save(OUT)
    print(f"wrote {OUT.relative_to(ROOT)} ({atlas.size[0]}x{atlas.size[1]}) frames=2")


if __name__ == "__main__":
    main()
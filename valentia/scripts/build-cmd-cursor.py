#!/usr/bin/env python3
"""Build public/art/cmd-cursor.png — Gaiden ▶ caret using bank000 palette sample."""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
BANK00 = ROOT / "public/art/chr/bank000.png"
OUT = ROOT / "public/art/cmd-cursor.png"
TILE = 8
CELL = 16
# UI chrome palette reference on bank000
PALETTE_TILE = (0, 13)
# Source ▶ caret glyph (level-up pointer CHR)
CARET_SRC = (3, 12)


def tile8(im: Image.Image, tx: int, ty: int) -> Image.Image:
    return im.crop((tx * TILE, ty * TILE, tx * TILE + TILE, ty * TILE + TILE))


def palette_from_ref(ref: Image.Image) -> tuple[tuple[int, int, int], tuple[int, int, int], tuple[int, int, int]]:
    px = ref.load()
    samples: list[tuple[int, int, int]] = []
    for y in range(ref.size[1]):
        for x in range(ref.size[0]):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            v = (r + g + b) // 3
            if v < 24:
                continue
            samples.append((r, g, b))
    if not samples:
        return ((168, 120, 0), (232, 184, 48), (248, 216, 80))
    samples.sort(key=lambda c: (c[0] + c[1] + c[2]) // 3)
    dark = samples[len(samples) // 5]
    mid = samples[len(samples) // 2]
    hi = samples[-1]
    return (
        tuple(max(0, c // 2) for c in dark),
        mid,
        tuple(min(255, int(c * 1.2 + 24)) for c in hi),
    )


def colorize_caret(sprite: Image.Image, dark, mid, hi) -> Image.Image:
    px = sprite.load()
    out = Image.new("RGBA", sprite.size, (0, 0, 0, 0))
    op = out.load()
    for y in range(sprite.size[1]):
        for x in range(sprite.size[0]):
            r, g, b, a = px[x, y]
            if a == 0 or (r + g + b) < 30:
                continue
            v = (r + g + b) // 3
            if v < 70:
                op[x, y] = (*dark, 255)
            elif v < 140:
                op[x, y] = (*mid, 255)
            else:
                op[x, y] = (*hi, 255)
    return out


def main() -> None:
    if not BANK00.exists():
        raise SystemExit(f"missing {BANK00}")
    bank000 = Image.open(BANK00).convert("RGBA")
    ref = tile8(bank000, *PALETTE_TILE)
    dark, mid, hi = palette_from_ref(ref)
    caret_on = colorize_caret(tile8(bank000, *CARET_SRC), dark, mid, hi)
    caret_off = Image.new("RGBA", (TILE, TILE), (0, 0, 0, 0))
    # 2-frame vertical atlas for cmd-caret-blink (on / off)
    atlas = Image.new("RGBA", (CELL, CELL * 2), (0, 0, 0, 0))
    atlas.paste(caret_on.resize((CELL, CELL), Image.NEAREST), (4, 4))
    atlas.paste(caret_off, (0, CELL))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    atlas.save(OUT)
    print(
        f"wrote {OUT.relative_to(ROOT)} bank000",
        BANK00.exists(),
        "PALETTE_TILE",
        PALETTE_TILE,
        "cmd-cursor.png",
        "caret",
        "frames=2",
    )


if __name__ == "__main__":
    main()
#!/usr/bin/env python3
"""Build public/art/spell-fx.png — NES CHR spell/projectile + impact frames.

Layout: 6 palettes (fire/thunder/holy/dark/arcane/heal) × 6 frames, each 16×16.
Frames 0–1: bank001 orbs · 2–3: bank008 spirals · 4–5: bank008 impact burst.
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "public/art/chr"
OUT = ROOT / "public/art/spell-fx.png"
CELL = 16
FRAMES = 6
PALETTES = ("fire", "thunder", "holy", "dark", "arcane", "heal")

# (bank, mx, my) — fly-in orbs → spiral charge → impact burst
FRAME_SRC = [
    ("bank001", 4, 12),
    ("bank001", 5, 12),
    ("bank008", 1, 2),
    ("bank008", 2, 2),
    ("bank008", 3, 5),
    ("bank008", 4, 5),
]

# RGB triples: dark, mid, hi
COLORS: dict[str, tuple[tuple[int, int, int], tuple[int, int, int], tuple[int, int, int]]] = {
    "fire": ((120, 32, 8), (248, 104, 24), (248, 208, 48)),
    "thunder": ((24, 48, 120), (88, 168, 248), (248, 248, 0)),
    "holy": ((120, 96, 24), (248, 216, 80), (248, 248, 248)),
    "dark": ((40, 8, 64), (160, 80, 200), (200, 112, 232)),
    "arcane": ((32, 64, 120), (88, 168, 248), (248, 248, 248)),
    # Recover / Physic / Fortify — soft Gaiden heal green
    "heal": ((16, 88, 40), (64, 200, 96), (200, 248, 168)),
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
    frames: list[Image.Image] = []
    for bank, mx, my in FRAME_SRC:
        if bank not in banks:
            banks[bank] = Image.open(ART / f"{bank}.png").convert("RGBA")
        frames.append(meta16(banks[bank], mx, my))

    atlas = Image.new("RGBA", (FRAMES * CELL, len(PALETTES) * CELL), (0, 0, 0, 0))
    for row, name in enumerate(PALETTES):
        dark, mid, hi = COLORS[name]
        for col, fr in enumerate(frames):
            atlas.paste(colorize(fr, dark, mid, hi), (col * CELL, row * CELL))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    atlas.save(OUT)
    print(
        f"wrote {OUT} {atlas.size[0]}x{atlas.size[1]} "
        f"palettes={len(PALETTES)} frames={FRAMES} bank008=impact"
    )


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""Rebuild public/art/portrait-atlas.png from NES CHR portraits.

Slot map (must match src/data/portraits.ts):
  0 Celica  — bank003 talk face (0,12) 3×3 metas → 32²
  1 Saber   — bank010 (2,0)
  2 Alm     — bank003 talk face (3,12) 3×3 metas → 32²
  3 Lukas   — bank010 (6,0)
  4+        — remaining bank010/009 faces in scan order
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "public/art/chr"

CELICA_SLOT = 0
SABER_SLOT = 1
ALM_SLOT = 2
LUKAS_SLOT = 3

# Gaiden bank003 lower half — cinematic talk portraits (meta16 grid).
CELICA_BANK003 = (0, 12)
ALM_BANK003 = (3, 12)
HERO_FACE_WH = (3, 3)  # 48×48 metas, then nearest downscale to 32×32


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


def portrait32(im: Image.Image, mx: int, my: int) -> Image.Image:
    out = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    for dy in range(2):
        for dx in range(2):
            out.paste(meta16(im, mx + dx, my + dy), (dx * 16, dy * 16))
    return out


def assemble_face(
    im: Image.Image, mx0: int, my0: int, mw: int, mh: int
) -> Image.Image:
    """Assemble contiguous meta16 tiles into a larger talk portrait, then fit 32×32."""
    big = Image.new("RGBA", (mw * 16, mh * 16), (0, 0, 0, 0))
    for my in range(mh):
        for mx in range(mw):
            big.paste(meta16(im, mx0 + mx, my0 + my), (mx * 16, my * 16))
    return big.resize((32, 32), Image.NEAREST)


def colorize(sprite: Image.Image) -> Image.Image:
    skin, shadow, hair, outline, white = (
        (232, 190, 150),
        (120, 70, 50),
        (60, 40, 30),
        (20, 12, 10),
        (245, 235, 220),
    )
    px, out = sprite.load(), Image.new("RGBA", sprite.size)
    op = out.load()
    for y in range(sprite.size[1]):
        for x in range(sprite.size[0]):
            r, g, b, a = px[x, y]
            if a == 0:
                op[x, y] = (0, 0, 0, 0)
                continue
            v = (r + g + b) // 3
            op[x, y] = (
                (*outline, 255)
                if v < 20
                else (*hair, 255)
                if v < 80
                else (*shadow, 255)
                if v < 140
                else (*skin, 255)
                if v < 200
                else (*white, 255)
            )
    return out


def main() -> None:
    b10 = Image.open(ART / "bank010.png").convert("RGBA")
    b09 = Image.open(ART / "bank009.png").convert("RGBA")
    b03 = Image.open(ART / "bank003.png").convert("RGBA")

    mw, mh = HERO_FACE_WH
    # Hero row first so indices 0–3 stay stable for portraits.ts
    ordered: list[Image.Image] = [
        colorize(assemble_face(b03, *CELICA_BANK003, mw, mh)),  # Celica
        colorize(portrait32(b10, 2, 0)),  # Saber
        colorize(assemble_face(b03, *ALM_BANK003, mw, mh)),  # Alm
        colorize(portrait32(b10, 6, 0)),  # Lukas-like knight
    ]

    # Fill remaining from bank010 row2 then bank009
    for im in (b10, b09):
        for my in (0, 2):
            for mx in range(0, 8, 2):
                face = colorize(portrait32(im, mx, my))
                # skip duplicates of the hero row already placed from b10 my=0
                if im is b10 and my == 0:
                    continue
                ordered.append(face)

    while len(ordered) < 32:
        ordered.append(ordered[len(ordered) % 16])

    atlas = Image.new("RGBA", (32 * 32, 32), (0, 0, 0, 0))
    for i, p in enumerate(ordered[:32]):
        atlas.paste(p, (i * 32, 0))
    out = ROOT / "public/art/portrait-atlas.png"
    atlas.save(out)
    print(
        f"wrote {out.name} slots=32 "
        f"celica@{CELICA_SLOT} saber@{SABER_SLOT} alm@{ALM_SLOT} lukas@{LUKAS_SLOT}"
    )


if __name__ == "__main__":
    main()

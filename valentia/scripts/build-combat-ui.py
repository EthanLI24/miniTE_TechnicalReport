#!/usr/bin/env python3
"""Build public/art/combat-ui.png from bank000 NES Gaiden HUD CHR.

Atlas (8×8 tiles):
  Row 0: digits 0–9 | heart | pip | empty          (13 tiles)
  Row 1: HIT(3) ATC(3) DEF(3) EXP.(4)              (13 tiles)
  Row 2: up-caret | 守 | 速 | 技 | 兵 | EX box(2) | blank… (level-up)
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
BANK = ROOT / "public/art/chr/bank000.png"
OUT = ROOT / "public/art/combat-ui.png"
TILE = 8
COLS = 13
ROWS = 3


def tile8(im: Image.Image, tx: int, ty: int) -> Image.Image:
    return im.crop((tx * TILE, ty * TILE, tx * TILE + TILE, ty * TILE + TILE))


def remap(sprite: Image.Image, dark, mid, hi) -> Image.Image:
    px = sprite.load()
    out = Image.new("RGBA", sprite.size, (0, 0, 0, 0))
    op = out.load()
    for y in range(sprite.size[1]):
        for x in range(sprite.size[0]):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            v = (r + g + b) // 3
            if v < 20:
                continue
            if v < 90:
                op[x, y] = (*dark, 255)
            elif v < 160:
                op[x, y] = (*mid, 255)
            else:
                op[x, y] = (*hi, 255)
    return out


def to_white(sprite: Image.Image) -> Image.Image:
    return remap(sprite, (160, 160, 200), (220, 220, 240), (248, 248, 248))


def to_gold(sprite: Image.Image) -> Image.Image:
    return remap(sprite, (168, 120, 0), (232, 184, 48), (248, 216, 80))


def to_red(sprite: Image.Image) -> Image.Image:
    return remap(sprite, (160, 32, 48), (216, 64, 80), (248, 120, 136))


def to_lime(sprite: Image.Image) -> Image.Image:
    """Level-up caret / gain flash."""
    return remap(sprite, (32, 120, 32), (80, 200, 64), (168, 248, 120))


def paste_strip(dst: Image.Image, tiles: list[Image.Image], x0: int, y0: int) -> None:
    for i, t in enumerate(tiles):
        dst.paste(t, (x0 + i * TILE, y0))


def main() -> None:
    if not BANK.exists():
        raise SystemExit(f"missing {BANK}")
    bank = Image.open(BANK).convert("RGBA")

    digits = [to_white(tile8(bank, tx, 6)) for tx in range(10)]
    heart = to_red(tile8(bank, 13, 14))
    pip = to_white(tile8(bank, 0, 14))
    pip_empty = to_white(tile8(bank, 1, 14))

    hit = [to_gold(tile8(bank, tx, 13)) for tx in range(3, 6)]
    atc = [to_gold(tile8(bank, tx, 13)) for tx in range(6, 9)]
    deff = [to_gold(tile8(bank, tx, 13)) for tx in range(9, 12)]
    exp = [to_gold(tile8(bank, tx, 12)) for tx in range(7, 11)]

    # Level-up: caret from row12 (stat-up markers ~tx 3-5), kanji 守速技, 兵, EX
    caret = to_lime(tile8(bank, 3, 12))
    kan_def = to_white(tile8(bank, 0, 15))  # 守
    kan_spd = to_white(tile8(bank, 1, 15))  # 速
    kan_skl = to_white(tile8(bank, 2, 15))  # 技
    kan_troop = to_white(tile8(bank, 13, 14))  # 兵 (near heart row)
    # EX box tiles 0-1 on row 12
    ex0 = to_gold(tile8(bank, 0, 12))
    ex1 = to_gold(tile8(bank, 1, 12))
    # blank fillers to 13
    blank = Image.new("RGBA", (TILE, TILE), (0, 0, 0, 0))
    row2 = [caret, kan_def, kan_spd, kan_skl, kan_troop, ex0, ex1] + [blank] * 6

    atlas = Image.new("RGBA", (COLS * TILE, ROWS * TILE), (0, 0, 0, 0))
    paste_strip(atlas, digits + [heart, pip, pip_empty], 0, 0)
    paste_strip(atlas, hit + atc + deff + exp, 0, TILE)
    paste_strip(atlas, row2[:COLS], 0, TILE * 2)

    OUT.parent.mkdir(parents=True, exist_ok=True)
    atlas.save(OUT)
    print(f"wrote {OUT} {atlas.size[0]}x{atlas.size[1]} rows={ROWS} (NES bank000 HUD)")


if __name__ == "__main__":
    main()

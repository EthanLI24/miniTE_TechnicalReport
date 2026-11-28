#!/usr/bin/env python3
"""Build public/art/battle-terrain.png — one 16×16 tile per battle terrain kind."""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "public" / "art"


def tile(im: Image.Image, tx: int, ty: int) -> Image.Image:
    return im.crop((tx * 16, ty * 16, tx * 16 + 16, ty * 16 + 16))


def compose_village(plains: Image.Image) -> Image.Image:
    """Small pitched-roof house on plains — distinct from fort/castle."""
    house = plains.copy()
    px = house.load()
    brown, white, gray = (168, 80, 0, 255), (252, 252, 252, 255), (180, 180, 180, 255)
    dkgray, black = (100, 100, 100, 255), (0, 0, 0, 255)
    for y in range(3, 7):
        for x in range(4 + (6 - y), 12 - (6 - y)):
            if 0 <= x < 16:
                px[x, y] = brown
    for y in range(7, 13):
        for x in range(5, 11):
            px[x, y] = gray if (x + y) % 2 == 0 else white
    for y in range(9, 13):
        for x in range(7, 9):
            px[x, y] = black
    px[10, 4] = dkgray
    px[10, 5] = dkgray
    return house


def compose_fort(base: Image.Image) -> Image.Image:
    """Keep NES fort silhouette but ensure battlements read as a fort."""
    out = base.copy()
    px = out.load()
    for x in range(16):
        for y in range(0, 4):
            r, g, b, a = px[x, y]
            if a and (r + g + b) > 200:
                px[x, y] = (max(0, r - 40), max(0, g - 40), max(0, b - 40), 255)
    return out


def compose_swamp(water: Image.Image, plains: Image.Image) -> Image.Image:
    """Bog: muddy plains with water mottling."""
    out = plains.copy()
    wp = water.load()
    op = out.load()
    for y in range(16):
        for x in range(16):
            if (x + y * 3) % 5 == 0 or (x * 2 + y) % 7 == 0:
                wr, wg, wb, wa = wp[x, y]
                if wa:
                    r, g, b, _ = op[x, y]
                    op[x, y] = (
                        (r + wr) // 2,
                        (g + wg) // 2,
                        max(0, (b + wb) // 2 - 20),
                        255,
                    )
    return out


def compose_warp(base: Image.Image) -> Image.Image:
    """Warp pad: concentric NES-blue ring on stone."""
    out = base.copy()
    px = out.load()
    blue, white, dark = (48, 80, 200, 255), (248, 248, 248, 255), (16, 24, 64, 255)
    cx, cy = 7.5, 7.5
    for y in range(16):
        for x in range(16):
            d = ((x - cx) ** 2 + (y - cy) ** 2) ** 0.5
            if 5.2 <= d <= 6.4:
                px[x, y] = white
            elif 3.5 <= d <= 5.2:
                px[x, y] = blue
            elif d <= 2.2:
                px[x, y] = dark
    return out


def meta16_chr(im: Image.Image, mx: int, my: int) -> Image.Image:
    """Assemble 16×16 from CHR 8×8 cells (bank014/015 style)."""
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


def colorize_terrain(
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
                op[x, y] = (*dark, 255)
            elif v < 90:
                op[x, y] = (*mid, 255)
            elif v < 160:
                op[x, y] = (*hi, 255)
            else:
                op[x, y] = (min(255, hi[0] + 40), min(255, hi[1] + 40), min(255, hi[2] + 40), 255)
    return out


def main() -> None:
    nes = Image.open(ART / "nes-tileset.png").convert("RGBA")
    world = Image.open(ART / "nes-worldtiles.png").convert("RGBA")
    bldg = Image.open(ART / "nes-buildings.png").convert("RGBA")
    bank15 = Image.open(ART / "chr" / "bank015.png").convert("RGBA")
    plains = tile(nes, 0, 3)
    water = tile(nes, 1, 6)
    # bank015 indoor brick / shrine / stairs for castle & shrine fidelity
    castle_chr = colorize_terrain(
        meta16_chr(bank15, 0, 12),
        (40, 40, 48),
        (100, 100, 120),
        (180, 180, 200),
    )
    shrine_chr = colorize_terrain(
        meta16_chr(bank15, 0, 10),
        (48, 32, 64),
        (120, 90, 160),
        (200, 180, 220),
    )
    # Index order must match BattleView.css .cell--* positions
    tiles = [
        plains,  # 0 plains
        tile(nes, 1, 3),  # 1 forest
        tile(world, 0, 10),  # 2 mountain
        compose_fort(tile(world, 1, 8)),  # 3 fort
        compose_village(plains),  # 4 village
        water,  # 5 water
        tile(nes, 2, 15),  # 6 sand
        castle_chr,  # 7 castle — bank015 brick
        shrine_chr,  # 8 shrine — bank015 colonnade
        compose_swamp(water, plains),  # 9 swamp
        compose_warp(castle_chr),  # 10 warp on bank015 stone
    ]
    kinds = [
        "plains",
        "forest",
        "mountain",
        "fort",
        "village",
        "water",
        "sand",
        "castle",
        "shrine",
        "swamp",
        "warp",
    ]
    atlas = Image.new("RGBA", (16 * len(tiles), 16), (0, 0, 0, 0))
    terrain_dir = ART / "terrain"
    terrain_dir.mkdir(parents=True, exist_ok=True)
    for i, t in enumerate(tiles):
        atlas.paste(t, (i * 16, 0))
        # Per-kind 16×16 tiles so combat arenas can repeat a single terrain.
        kind = kinds[i] if i < len(kinds) else f"t{i}"
        t.save(terrain_dir / f"{kind}.png")
    out = ART / "battle-terrain.png"
    atlas.save(out)
    print(
        f"wrote {out} ({atlas.size[0]}x{atlas.size[1]}) kinds={len(tiles)}; "
        f"also {terrain_dir}/*.png"
    )


if __name__ == "__main__":
    main()

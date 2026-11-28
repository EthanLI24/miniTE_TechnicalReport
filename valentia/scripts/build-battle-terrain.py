#!/usr/bin/env python3
"""Build public/art/battle-terrain.png — one 16×16 tile per battle terrain kind."""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "public" / "art"
BANK15 = ART / "chr" / "bank015.png"
LANDMARKS = ART / "world-landmarks.png"
BUILDINGS = ART / "nes-buildings.png"

# Gaiden battle object CHR — castle / shrine / warp map tiles (bank015 meta16_chr)
CASTLE_CHR = (1, 10)
SHRINE_CHR = (2, 8)

# world-landmarks.png pick indices (see build-world-landmarks.py PICKS)
LANDMARK_VILLAGE = 4
LANDMARK_FORT = 7


def meta16_chr(im: Image.Image, mx: int, my: int) -> Image.Image:
    out = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    for dy in range(2):
        for dx in range(2):
            tile = im.crop(
                (mx * 16 + dx * 8, my * 16 + dy * 8, mx * 16 + dx * 8 + 8, my * 16 + dy * 8 + 8)
            )
            out.paste(tile, (dx * 8, dy * 8))
    return out


def tile(im: Image.Image, tx: int, ty: int) -> Image.Image:
    return im.crop((tx * 16, ty * 16, tx * 16 + 16, ty * 16 + 16))


def landmark_icon(landmarks: Image.Image, pick: int) -> Image.Image:
    """32×16 overworld landmark pair → 16×16 battle-map icon."""
    pair = landmarks.crop((pick * 32, 0, pick * 32 + 32, 16))
    return pair.resize((16, 16), Image.NEAREST)


def compose_village(plains: Image.Image, landmarks: Image.Image, buildings: Image.Image) -> Image.Image:
    """Gaiden village: overworld house landmark + nes-buildings wood grain."""
    icon = landmark_icon(landmarks, LANDMARK_VILLAGE)
    wood = tile(buildings, 0, 2)
    out = plains.copy()
    op = out.load()
    ip = icon.load()
    wp = wood.load()
    for y in range(16):
        for x in range(16):
            r, g, b, a = ip[x, y]
            if a < 10:
                continue
            # Keep plains fringe; replace landmark green with plains, structures stay
            if g > r + 25 and g > b + 25 and g > 140:
                continue
            # Soft wood tint on mid grays (walls) from nes-buildings CHR
            if abs(r - g) < 30 and abs(g - b) < 30 and 80 < r < 220:
                wr, wg, wb, _ = wp[x, y]
                r = (r * 2 + wr) // 3
                g = (g * 2 + wg) // 3
                b = (b * 2 + wb) // 3
            op[x, y] = (r, g, b, 255)
    return out


def compose_fort(plains: Image.Image, landmarks: Image.Image) -> Image.Image:
    """Gaiden fort: overworld fort landmark on plains."""
    icon = landmark_icon(landmarks, LANDMARK_FORT)
    out = plains.copy()
    op = out.load()
    ip = icon.load()
    for y in range(16):
        for x in range(16):
            r, g, b, a = ip[x, y]
            if a < 10:
                continue
            if g > r + 25 and g > b + 25 and g > 140:
                continue
            op[x, y] = (r, g, b, 255)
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


def main() -> None:
    if not BANK15.exists():
        raise SystemExit(f"missing {BANK15}")
    if not LANDMARKS.exists():
        raise SystemExit(f"missing {LANDMARKS} — run scripts/build-world-landmarks.py first")
    if not BUILDINGS.exists():
        raise SystemExit(f"missing {BUILDINGS}")
    bank15 = Image.open(BANK15).convert("RGBA")
    nes = Image.open(ART / "nes-tileset.png").convert("RGBA")
    world = Image.open(ART / "nes-worldtiles.png").convert("RGBA")
    landmarks = Image.open(LANDMARKS).convert("RGBA")
    buildings = Image.open(BUILDINGS).convert("RGBA")
    plains = tile(nes, 0, 3)
    water = tile(nes, 1, 6)
    shrine_tile = meta16_chr(bank15, *SHRINE_CHR)
    # Index order must match BattleView.css .cell--* positions
    tiles = [
        plains,  # 0 plains
        tile(nes, 1, 3),  # 1 forest
        tile(world, 0, 10),  # 2 mountain
        compose_fort(plains, landmarks),  # 3 fort — landmark fort icon
        compose_village(plains, landmarks, buildings),  # 4 village — landmark + nes-buildings
        water,  # 5 water
        tile(nes, 2, 15),  # 6 sand
        meta16_chr(bank15, *CASTLE_CHR),  # 7 castle
        shrine_tile,  # 8 shrine
        compose_swamp(water, plains),  # 9 swamp
        compose_warp(shrine_tile.copy()),  # 10 warp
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

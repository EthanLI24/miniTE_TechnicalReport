#!/usr/bin/env python3
"""Build public/art/battler-atlas-{player,enemy}.png — 6-frame NES strike cycles.

Atlas slot N matches ATLAS_INDEX / bank012 meta N (same as unit atlases).
Rows (top→bottom):
  0 idle    — bank012 map-unit meta
  1 windup  — bank001 curated prep / wind-up
  2 mid     — bank001 mid-swing
  3 strike  — bank001 impact
  4 recover — bank001 follow-through (else mid)
  5 hurt    — recoil / flash pose (bank002 slash or offset idle)
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
BANK12 = ROOT / "public/art/chr/bank012.png"
BANK01 = ROOT / "public/art/chr/bank001.png"
BANK02 = ROOT / "public/art/chr/bank002.png"
BANK00 = ROOT / "public/art/chr/bank000.png"
BANK06 = ROOT / "public/art/chr/bank006.png"
BANK07 = ROOT / "public/art/chr/bank007.png"
CELL = 48
COUNT = 32
FRAMES = 6  # idle / windup / mid / strike / recover / hurt

# Representative class for each bank012 atlas slot (matches src/data/sprites.ts).
SLOT_CLASS: dict[int, str] = {
    0: "fighter",
    1: "soldier",
    2: "cavalier",
    3: "paladin",
    4: "gold_knight",
    5: "archer",
    6: "sniper",
    7: "bow_knight",
    8: "mercenary",
    9: "myrmidon",
    10: "dread_fighter",
    11: "mage",
    12: "sage",
    13: "villager",
    14: "knight",
    15: "baron",
    16: "priestess",
    17: "cleric",
    18: "saint",
    19: "pegasus_knight",
    20: "falcon_knight",
    21: "witch",
    22: "revenant",
    23: "bonewalker",
    24: "gargoyle",
    25: "mogall",
    26: "brigand",
    27: "necrodragon",
    28: "mogall",
    29: "boss",
    30: "beast",
}

# bank, (mx,my) ×4: windup / mid / strike / recover
# Prefer bank001 combat metas; bank002 for armor / robe classes.
StrikeSeq = tuple[str, tuple[int, int], tuple[int, int], tuple[int, int], tuple[int, int]]

STRIKE_FRAMES: dict[str, StrikeSeq] = {
    # bank002 shield-soldier metas (rows 4–5)
    "soldier": ("bank002", (0, 4), (1, 4), (5, 4), (1, 4)),
    # bank000 lower armor metas — denser knight/baron strike poses
    "knight": ("bank000", (0, 8), (1, 8), (0, 13), (1, 8)),
    "baron": ("bank000", (0, 8), (0, 13), (1, 13), (1, 8)),
    # Distinct infantry sequences (no more shared fighter/merc/brigand/lord)
    "mercenary": ("bank001", (4, 0), (5, 0), (6, 0), (5, 0)),
    "fighter": ("bank001", (0, 0), (1, 0), (2, 0), (3, 0)),
    "lord": ("bank001", (4, 2), (5, 2), (6, 2), (7, 2)),
    "brigand": ("bank001", (0, 2), (1, 2), (2, 2), (3, 2)),
    "myrmidon": ("bank001", (4, 0), (5, 0), (6, 0), (7, 0)),
    "hero": ("bank001", (4, 2), (5, 2), (6, 2), (5, 2)),
    "dread_fighter": ("bank002", (0, 8), (1, 8), (2, 8), (1, 8)),
    "cavalier": ("bank001", (0, 4), (1, 4), (2, 4), (1, 4)),
    "paladin": ("bank001", (0, 4), (2, 4), (4, 4), (2, 4)),
    "gold_knight": ("bank001", (4, 4), (5, 4), (6, 4), (5, 4)),
    # bank006 bow ready/draw metas blended with bank001 swing
    "archer": ("bank006", (1, 11), (2, 10), (1, 10), (2, 11)),
    "sniper": ("bank006", (2, 11), (1, 10), (2, 10), (1, 11)),
    "bow_knight": ("bank001", (4, 6), (5, 6), (6, 6), (5, 6)),
    # Mage cast vs dread slash — no longer shared
    "mage": ("bank001", (0, 8), (1, 8), (2, 8), (1, 8)),
    "sage": ("bank001", (2, 8), (3, 8), (4, 8), (3, 8)),
    "witch": ("bank001", (0, 8), (2, 8), (4, 8), (2, 8)),
    "cantor": ("bank001", (2, 8), (4, 8), (6, 8), (4, 8)),
    "cleric": ("bank002", (3, 2), (4, 2), (5, 2), (4, 2)),
    "saint": ("bank002", (3, 2), (4, 2), (6, 2), (4, 2)),
    "priestess": ("bank002", (5, 2), (6, 2), (4, 2), (6, 2)),
    "princess": ("bank002", (6, 2), (5, 2), (3, 2), (5, 2)),
    "villager": ("bank001", (0, 0), (0, 0), (1, 0), (0, 0)),
    "pegasus_knight": ("bank001", (0, 10), (1, 10), (2, 10), (1, 10)),
    "falcon_knight": ("bank001", (2, 10), (3, 10), (4, 10), (3, 10)),
    "gargoyle": ("bank001", (0, 10), (2, 10), (4, 10), (2, 10)),
    "deathgoyle": ("bank001", (2, 10), (4, 10), (6, 10), (4, 10)),
    "necrodragon": ("bank001", (0, 12), (1, 12), (2, 12), (1, 12)),
    "mogall": ("bank001", (4, 12), (5, 12), (6, 12), (5, 12)),
    "beast": ("bank001", (0, 12), (2, 12), (4, 12), (2, 12)),
    "boss": ("bank001", (0, 14), (1, 14), (2, 14), (1, 14)),
    "revenant": ("bank001", (5, 14), (6, 14), (5, 14), (6, 14)),
    "bonewalker": ("bank001", (5, 14), (6, 14), (4, 0), (5, 14)),
}

# Reserved for future OAM-assembled 32×32 bank007 battle poses (needs ROM tables).
FLYING_32: set[str] = set()


def meta16(im: Image.Image, mx: int, my: int) -> Image.Image:
    out = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    for dy in range(2):
        for dx in range(2):
            tile = im.crop(
                (mx * 16 + dx * 8, my * 16 + dy * 8, mx * 16 + dx * 8 + 8, my * 16 + dy * 8 + 8)
            )
            out.paste(tile, (dx * 8, dy * 8))
    return out


def meta32(im: Image.Image, mx: int, my: int) -> Image.Image:
    """2×2 of 16×16 metas — bank007 assembled battle-anim stance."""
    out = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    for dy in range(2):
        for dx in range(2):
            out.paste(meta16(im, mx + dx, my + dy), (dx * 16, dy * 16))
    return out


def colorize(sprite: Image.Image, rgb: tuple[int, int, int]) -> Image.Image:
    dark = tuple(max(0, c // 3) for c in rgb)
    mid = tuple((c + dark[i]) // 2 for i, c in enumerate(rgb))
    hi = tuple(min(255, int(c * 1.45 + 35)) for c in rgb)
    px = sprite.load()
    out = Image.new("RGBA", sprite.size)
    op = out.load()
    for y in range(sprite.size[1]):
        for x in range(sprite.size[0]):
            r, g, b, a = px[x, y]
            if a == 0:
                op[x, y] = (0, 0, 0, 0)
                continue
            v = (r + g + b) // 3
            if v < 18:
                op[x, y] = (0, 0, 0, 0)
            elif v < 70:
                op[x, y] = (*dark, 255)
            elif v < 130:
                op[x, y] = (*mid, 255)
            elif v < 190:
                op[x, y] = (*rgb, 255)
            else:
                op[x, y] = (*hi, 255)
    return out


def strike_pose(idle: Image.Image, dx: int = 2, dy: int = -1) -> Image.Image:
    out = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    out.paste(idle, (dx, dy))
    return out


def nonempty(im: Image.Image) -> bool:
    px = im.load()
    for y in range(im.size[1]):
        for x in range(im.size[0]):
            r, g, b, a = px[x, y]
            if a > 0 and (r + g + b) > 40:
                return True
    return False


def bank_frame(
    banks: dict[str, Image.Image | None],
    bank: str,
    xy: tuple[int, int],
    *,
    size32: bool = False,
) -> Image.Image | None:
    im = banks.get(bank)
    if im is None:
        return None
    sx, sy = xy
    if size32:
        if not (0 <= sx <= 6 and 0 <= sy <= 14):
            return None
        cand = meta32(im, sx, sy)
    else:
        if not (0 <= sx < 8 and 0 <= sy < 16):
            return None
        cand = meta16(im, sx, sy)
    return cand if nonempty(cand) else None


def build(rgb: tuple[int, int, int]) -> Image.Image:
    banks: dict[str, Image.Image | None] = {
        "bank000": Image.open(BANK00).convert("RGBA") if BANK00.exists() else None,
        "bank001": Image.open(BANK01).convert("RGBA") if BANK01.exists() else None,
        "bank002": Image.open(BANK02).convert("RGBA") if BANK02.exists() else None,
        "bank006": Image.open(BANK06).convert("RGBA") if BANK06.exists() else None,
        "bank007": Image.open(BANK07).convert("RGBA") if BANK07.exists() else None,
    }
    bank12 = Image.open(BANK12).convert("RGBA")
    atlas = Image.new("RGBA", (COUNT * CELL, FRAMES * CELL), (0, 0, 0, 0))
    for slot in range(COUNT):
        mx, my = slot % 8, slot // 8
        idle = meta16(bank12, mx, my)
        name = SLOT_CLASS.get(slot, "fighter")
        windup = strike_pose(idle, 1, 0)
        mid = strike_pose(idle, 2, -1)
        strike = strike_pose(idle, 3, -1)
        recover = strike_pose(idle, 1, 0)
        hurt = strike_pose(idle, -2, 1)
        use32 = name in FLYING_32
        if name in STRIKE_FRAMES:
            bank, w_xy, m_xy, s_xy, r_xy = STRIKE_FRAMES[name]
            for dest, xy in (
                ("windup", w_xy),
                ("mid", m_xy),
                ("strike", s_xy),
                ("recover", r_xy),
            ):
                cand = bank_frame(banks, bank, xy, size32=use32)
                if cand is None and bank not in ("bank001", "bank007"):
                    cand = bank_frame(banks, "bank001", xy)
                if cand is not None:
                    if dest == "windup":
                        windup = cand
                    elif dest == "mid":
                        mid = cand
                    elif dest == "strike":
                        strike = cand
                    else:
                        recover = cand
            # Flying: also replace idle with first 32×32 stance
            if use32:
                idle_cand = bank_frame(banks, bank, w_xy, size32=True)
                if idle_cand is not None:
                    idle = idle_cand
            # Prefer bank002 recoil / slash meta for hurt flash when available
            hurt_cand = bank_frame(banks, "bank002", (0, 10)) or bank_frame(
                banks, "bank002", r_xy if bank == "bank002" else (1, 8)
            )
            if hurt_cand is not None:
                hurt = hurt_cand
            elif strike.size[0] == 16:
                hurt = strike_pose(strike, -3, 2)
            else:
                # 32×32: nudge left for recoil without resizing yet
                hurt = Image.new("RGBA", strike.size, (0, 0, 0, 0))
                hurt.paste(strike, (-4, 2))
        for row, frame in enumerate((idle, windup, mid, strike, recover, hurt)):
            colored = colorize(frame, rgb).resize((CELL, CELL), Image.NEAREST)
            atlas.paste(colored, (slot * CELL, row * CELL))
    return atlas


def main() -> None:
    if not BANK12.exists():
        raise SystemExit(f"missing {BANK12}")
    player = build((70, 150, 210))
    enemy = build((200, 70, 70))
    out = ROOT / "public" / "art"
    player.save(out / "battler-atlas-player.png")
    enemy.save(out / "battler-atlas-enemy.png")
    print(
        "wrote battler atlases 6-frame (idle/windup/mid/strike/recover/hurt)",
        "cell",
        CELL,
        "bank006",
        BANK06.exists(),
        "bank007",
        BANK07.exists(),
    )


if __name__ == "__main__":
    main()

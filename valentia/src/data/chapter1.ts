import type { ChapterDef, TileKind } from "./types";

/**
 * Chapter 1 — Ram Woods skirmish (inspired by Gaiden opening, not a byte-accurate port).
 * Edit this file to reshape the map, swap classes, or add units.
 */
const W = 14;
const H = 10;

function row(chars: string): TileKind[] {
  const map: Record<string, TileKind> = {
    ".": "plains",
    f: "forest",
    m: "mountain",
    F: "fort",
    v: "village",
    w: "water",
  };
  if (chars.length !== W) throw new Error(`row length ${chars.length} != ${W}`);
  return [...chars].map((c) => map[c] ?? "plains");
}

const tiles: TileKind[] = [
  ...row("mmffffffffffmm"),
  ...row("mff........ffm"),
  ...row("ff....vv....ff"),
  ...row("f......F.....f"),
  ...row("f............f"),
  ...row("ff..........ff"),
  ...row("mff........ffm"),
  ...row("mmff......ffmm"),
  ...row("mmmffffffmmmmm"),
  ...row("mmmmmmmmmmmmmm"),
].flat();

export const CHAPTER_1: ChapterDef = {
  id: "ch1",
  title: "第一章",
  subtitle: "拉姆之森",
  route: "alm",
  map: {
    id: "ram-woods",
    name: "拉姆之森",
    width: W,
    height: H,
    tiles,
    objective: "击败全部敌人",
  },
  units: [
    {
      id: "alm",
      name: "阿尔姆",
      classId: "villager",
      team: "player",
      x: 4,
      y: 6,
      overrides: { maxHp: 28, atk: 9, skl: 6, spd: 7, lck: 7, def: 4 },
    },
    {
      id: "lukas",
      name: "鲁卡思",
      classId: "soldier",
      team: "player",
      x: 3,
      y: 7,
    },
    {
      id: "gray",
      name: "格雷",
      classId: "villager",
      team: "player",
      x: 5,
      y: 7,
      overrides: { atk: 8, spd: 6 },
    },
    {
      id: "robin",
      name: "罗宾",
      classId: "villager",
      team: "player",
      x: 2,
      y: 6,
      overrides: { skl: 7, lck: 8 },
    },
    {
      id: "cliff",
      name: "克里夫",
      classId: "villager",
      team: "player",
      x: 6,
      y: 6,
      overrides: { atk: 7, def: 5 },
    },
    {
      id: "e1",
      name: "盗贼兵",
      classId: "mercenary",
      team: "enemy",
      x: 9,
      y: 3,
    },
    {
      id: "e2",
      name: "弓兵",
      classId: "archer",
      team: "enemy",
      x: 11,
      y: 4,
    },
    {
      id: "e3",
      name: "枪兵",
      classId: "soldier",
      team: "enemy",
      x: 8,
      y: 2,
    },
    {
      id: "e4",
      name: "骑士",
      classId: "cavalier",
      team: "enemy",
      x: 10,
      y: 2,
    },
    {
      id: "e5",
      name: "法师",
      classId: "mage",
      team: "enemy",
      x: 7,
      y: 3,
    },
  ],
};

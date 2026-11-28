import type { ChapterDef } from "./types";
import { makeMap, unitFromCharacter, enemy } from "./mapFactory";

/**
 * Chapter 1 — Ram Woods (Gaiden opening skirmish layout, NES-scale 14×10).
 */
const rows = [
  "mmffffffffffmm",
  "mff..ff..ff.fm",
  "ff....vv....ff",
  "f..f...F...f.f",
  "f.fff......f.f",
  "ff....ff....ff",
  "mff..f..f..ffm",
  "mmff......ffmm",
  "mmmffffffmmmmm",
  "mmmmmmmmmmmmmm",
];

export const CHAPTER_1: ChapterDef = {
  id: "ch1",
  title: "第一章",
  subtitle: "拉姆之森",
  route: "alm",
  map: makeMap("ram-woods", "拉姆之森", rows, "击败全部敌人"),
  units: [
    unitFromCharacter("alm", "player", 4, 6),
    unitFromCharacter("lukas", "player", 3, 7),
    unitFromCharacter("gray", "player", 5, 7),
    unitFromCharacter("tobin", "player", 2, 6),
    unitFromCharacter("kliff", "player", 6, 6),
    enemy("e1", "盗贼兵", "mercenary", 9, 3),
    enemy("e2", "弓兵", "archer", 11, 4),
    enemy("e3", "枪兵", "soldier", 8, 2),
    enemy("e4", "骑士", "cavalier", 10, 2),
    enemy("e5", "法师", "mage_m", 7, 3),
  ],
};

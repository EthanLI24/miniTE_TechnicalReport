import type { ChapterDef } from "./types";
import { MAPS } from "./maps";
import { makeMap, unitFromCharacter, enemy } from "./mapFactory";

/**
 * Chapter 1 — Ram Woods (layout imported from fe2 maps/ram-woods.tmx at native 16×15).
 */
export const CHAPTER_1: ChapterDef = {
  id: "ch1",
  title: "第一章",
  subtitle: "拉姆之森",
  route: "alm",
  map: makeMap("ram-woods", "拉姆之森", [...MAPS.ch1], "击败全部敌人"),
  units: [
    unitFromCharacter("alm", "player", 4, 12),
    unitFromCharacter("lukas", "player", 3, 13),
    unitFromCharacter("gray", "player", 5, 13),
    unitFromCharacter("tobin", "player", 2, 12),
    unitFromCharacter("kliff", "player", 6, 12),
    enemy("e1", "盗贼兵", "mercenary", 11, 3),
    enemy("e2", "弓兵", "archer", 13, 4),
    enemy("e3", "枪兵", "soldier", 9, 2),
    enemy("e4", "骑士", "cavalier", 12, 2),
    enemy("e5", "法师", "mage_m", 10, 3),
  ],
};

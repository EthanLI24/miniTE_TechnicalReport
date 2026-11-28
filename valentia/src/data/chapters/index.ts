import type { ChapterDef } from "../types";
import { CHAPTER_1 } from "../chapter1";
import {
  enemy,
  makeChapter,
  makeMap,
  TEMPLATES,
  unitFromCharacter,
} from "../mapFactory";

function almParty(spots: [number, number][]) {
  const ids = ["alm", "lukas", "gray", "tobin", "kliff"] as const;
  return ids.map((id, i) => {
    const [x, y] = spots[i] ?? spots[spots.length - 1]!;
    return unitFromCharacter(id, "player", x, y);
  });
}

function celicaParty(spots: [number, number][]) {
  const ids = ["celica", "mae", "boey", "genny", "saber"] as const;
  return ids.map((id, i) => {
    const [x, y] = spots[i] ?? spots[spots.length - 1]!;
    return unitFromCharacter(id, "player", x, y);
  });
}

function foes(list: [string, string, string, number, number][]) {
  return list.map(([id, name, classId, x, y], i) =>
    enemy(id || `e${i}`, name, classId, x, y),
  );
}

const ch = (
  id: string,
  title: string,
  subtitle: string,
  route: ChapterDef["route"],
  template: keyof typeof TEMPLATES,
  mapName: string,
  units: ChapterDef["units"],
): ChapterDef =>
  makeChapter({
    id,
    title,
    subtitle,
    route,
    map: makeMap(id, mapName, [...TEMPLATES[template]]),
    units,
  });

/** All campaign battles. ch1 keeps the hand-authored Ram Woods layout. */
export const CHAPTERS: Record<string, ChapterDef> = {
  ch1: { ...CHAPTER_1, route: "alm" },

  "alm-south-zofia-1": ch(
    "alm-south-zofia-1",
    "第一章",
    "南索菲亚之战",
    "alm",
    "plains",
    "南索菲亚",
    [
      ...almParty([
        [2, 7],
        [3, 7],
        [4, 7],
        [1, 6],
        [5, 6],
      ]),
      ...foes([
        ["e1", "索菲亚兵", "soldier", 10, 2],
        ["e2", "弓兵", "archer", 11, 3],
        ["e3", "骑兵", "cavalier", 9, 2],
        ["e4", "佣兵", "mercenary", 12, 4],
      ]),
    ],
  ),

  "alm-south-zofia-2": ch(
    "alm-south-zofia-2",
    "第一章",
    "索菲亚再战",
    "alm",
    "woods",
    "索菲亚森林",
    [
      ...almParty([
        [2, 7],
        [3, 7],
        [4, 7],
        [2, 6],
        [5, 7],
      ]),
      unitFromCharacter("clair", "player", 6, 6),
      ...foes([
        ["e1", "重装", "knight", 9, 2],
        ["e2", "法师", "mage_m", 11, 3],
        ["e3", "枪兵", "soldier", 8, 3],
        ["e4", "弓兵", "archer", 12, 2],
        ["e5", "骑兵", "cavalier", 10, 4],
      ]),
    ],
  ),

  "alm-desaix": ch(
    "alm-desaix",
    "第一章",
    "德塞之城",
    "alm",
    "castle",
    "德塞要塞",
    [
      ...almParty([
        [2, 8],
        [3, 8],
        [4, 8],
        [1, 7],
        [5, 7],
      ]),
      unitFromCharacter("clive", "player", 6, 8),
      unitFromCharacter("forsyth", "player", 7, 8),
      ...foes([
        ["e1", "德塞亲兵", "knight", 7, 2],
        ["e2", "德塞亲兵", "soldier", 6, 3],
        ["e3", "弓兵", "archer", 9, 2],
        ["e4", "法师", "mage_m", 5, 2],
        ["boss", "德塞", "baron", 7, 1],
      ]),
    ],
  ),

  "alm-rigel-forest": ch(
    "alm-rigel-forest",
    "第三章",
    "利格尔森林",
    "alm",
    "woods",
    "利格尔森林",
    [
      ...almParty([
        [2, 7],
        [3, 7],
        [4, 7],
        [2, 6],
        [5, 7],
      ]),
      unitFromCharacter("python", "player", 6, 7),
      ...foes([
        ["e1", "利格尔兵", "soldier", 10, 2],
        ["e2", "女巫", "mage_f", 11, 3],
        ["e3", "重装", "knight", 9, 3],
        ["e4", "弓兵", "archer", 12, 2],
      ]),
    ],
  ),

  "alm-fear-mountain": ch(
    "alm-fear-mountain",
    "第三章",
    "恐惧山地",
    "alm",
    "mountain",
    "恐惧山",
    [
      ...almParty([
        [2, 7],
        [3, 8],
        [4, 7],
        [1, 7],
        [5, 8],
      ]),
      ...foes([
        ["e1", "魔物", "mercenary", 9, 2],
        ["e2", "魔物", "mage_f", 10, 3],
        ["e3", "魔物", "knight", 8, 2],
        ["e4", "魔物", "archer", 11, 4],
        ["boss", "奴伊芭芭", "sage", 7, 1],
      ]),
    ],
  ),

  "alm-rigel-castle": ch(
    "alm-rigel-castle",
    "第三章",
    "利格尔城",
    "alm",
    "castle",
    "利格尔城",
    [
      ...almParty([
        [2, 8],
        [3, 8],
        [4, 8],
        [1, 7],
        [5, 7],
      ]),
      unitFromCharacter("mathilda", "player", 6, 8),
      ...foes([
        ["e1", "禁卫", "gold_knight", 7, 2],
        ["e2", "禁卫", "sniper", 9, 3],
        ["e3", "禁卫", "baron", 5, 2],
        ["e4", "法师", "sage", 6, 3],
        ["boss", "鲁道夫亲卫", "hero", 7, 1],
      ]),
    ],
  ),

  "alm-duma-gate": ch(
    "alm-duma-gate",
    "第四章",
    "杜马之门",
    "alm",
    "tower",
    "杜马之门",
    [
      ...almParty([
        [2, 8],
        [3, 8],
        [4, 8],
        [2, 7],
        [5, 8],
      ]),
      ...foes([
        ["e1", "教团兵", "knight", 7, 2],
        ["e2", "教团巫", "mage_f", 8, 3],
        ["e3", "教团弓", "sniper", 6, 3],
        ["e4", "教团骑", "gold_knight", 9, 2],
        ["boss", "杰达亲信", "baron", 7, 1],
      ]),
    ],
  ),

  "celica-novis": ch(
    "celica-novis",
    "第二章",
    "诺维斯之岛",
    "celica",
    "coast",
    "诺维斯海岸",
    [
      ...celicaParty([
        [2, 7],
        [3, 7],
        [4, 7],
        [1, 6],
        [5, 6],
      ]),
      ...foes([
        ["e1", "海盗", "mercenary", 10, 3],
        ["e2", "海盗弓", "archer", 11, 4],
        ["e3", "海盗", "fighter", 9, 2],
      ]),
    ],
  ),

  "celica-pirate": ch(
    "celica-pirate",
    "第二章",
    "海盗袭来",
    "celica",
    "coast",
    "海盗据点",
    [
      ...celicaParty([
        [2, 7],
        [3, 7],
        [4, 7],
        [2, 6],
        [5, 7],
      ]),
      unitFromCharacter("kamui", "player", 6, 7),
      unitFromCharacter("valbar", "player", 1, 7),
      ...foes([
        ["e1", "海盗头目", "hero", 10, 2],
        ["e2", "海盗", "mercenary", 11, 3],
        ["e3", "海盗弓", "archer", 9, 3],
        ["e4", "海盗", "soldier", 12, 4],
      ]),
    ],
  ),

  "celica-desert": ch(
    "celica-desert",
    "第二章",
    "沙漠之战",
    "celica",
    "desert",
    "沙漠",
    [
      ...celicaParty([
        [2, 7],
        [3, 8],
        [4, 7],
        [1, 7],
        [5, 8],
      ]),
      unitFromCharacter("leo", "player", 6, 7),
      unitFromCharacter("atlas", "player", 7, 7),
      ...foes([
        ["e1", "沙漠匪", "mercenary", 10, 2],
        ["e2", "女巫", "mage_f", 11, 3],
        ["e3", "弓兵", "archer", 9, 3],
        ["e4", "重装", "knight", 8, 2],
      ]),
    ],
  ),

  "celica-grieth": ch(
    "celica-grieth",
    "第二章",
    "格里斯要塞",
    "celica",
    "castle",
    "格里斯城",
    [
      ...celicaParty([
        [2, 8],
        [3, 8],
        [4, 8],
        [1, 7],
        [5, 7],
      ]),
      unitFromCharacter("jesse", "player", 6, 8),
      ...foes([
        ["e1", "格里斯兵", "knight", 7, 2],
        ["e2", "剑士", "myrmidon", 8, 3],
        ["e3", "法师", "mage_m", 6, 3],
        ["e4", "弓兵", "sniper", 9, 2],
        ["boss", "格里斯", "hero", 7, 1],
      ]),
    ],
  ),

  "celica-mila": ch(
    "celica-mila",
    "第二章",
    "米拉神殿",
    "celica",
    "shrine",
    "米拉神殿",
    [
      ...celicaParty([
        [2, 7],
        [3, 8],
        [4, 7],
        [1, 7],
        [5, 8],
      ]),
      unitFromCharacter("nomah", "player", 6, 7),
      ...foes([
        ["e1", "魔物", "mage_f", 9, 2],
        ["e2", "魔物", "knight", 10, 3],
        ["e3", "魔物", "mercenary", 8, 2],
        ["e4", "魔物", "archer", 11, 4],
      ]),
    ],
  ),

  "celica-duma-tower": ch(
    "celica-duma-tower",
    "第四章",
    "杜马之塔",
    "celica",
    "tower",
    "杜马之塔",
    [
      ...celicaParty([
        [2, 8],
        [3, 8],
        [4, 8],
        [2, 7],
        [5, 8],
      ]),
      unitFromCharacter("deen", "player", 6, 8),
      unitFromCharacter("sonya", "player", 7, 8),
      ...foes([
        ["e1", "教团", "sage", 7, 2],
        ["e2", "教团", "dread_fighter", 8, 3],
        ["e3", "教团", "baron", 6, 3],
        ["e4", "教团", "falcon_knight", 9, 2],
        ["boss", "杰达", "sage", 7, 1],
      ]),
    ],
  ),

  "final-duma": ch(
    "final-duma",
    "终章",
    "邪神杜马",
    "shared",
    "tower",
    "杜马神殿最深部",
    [
      unitFromCharacter("alm", "player", 3, 8),
      unitFromCharacter("celica", "player", 4, 8),
      unitFromCharacter("lukas", "player", 2, 8),
      unitFromCharacter("saber", "player", 5, 8),
      unitFromCharacter("clair", "player", 1, 7),
      unitFromCharacter("mae", "player", 6, 7),
      ...foes([
        ["e1", "杜马使徒", "baron", 6, 2],
        ["e2", "杜马使徒", "sage", 8, 2],
        ["e3", "杜马使徒", "dread_fighter", 7, 3],
        ["e4", "杜马使徒", "gold_knight", 5, 3],
        ["boss", "杜马", "hero", 7, 1],
      ]),
    ],
  ),
};

export function getChapter(id: string): ChapterDef {
  const c = CHAPTERS[id];
  if (!c) throw new Error(`Unknown chapter ${id}`);
  return c;
}

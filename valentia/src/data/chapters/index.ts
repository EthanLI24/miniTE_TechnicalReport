import type { ChapterDef } from "../types";
import { CHAPTER_1 } from "../chapter1";
import { MAPS, type MapId } from "../maps";
import {
  dungeonizeTiles,
  enemy,
  makeChapter,
  makeMap,
  autoPairWarps,
  mapWantsFog,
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
  // Gaiden: Saber is hired at Novis Port (hub), not a free fifth starter.
  const ids = ["celica", "mae", "boey", "genny"] as const;
  return ids.map((id, i) => {
    const [x, y] = spots[i] ?? spots[spots.length - 1]!;
    return unitFromCharacter(id, "player", x, y);
  });
}

function foes(list: [string, string, string, number, number][]) {
  return list.map(([id, name, classId, x, y], i) =>
    enemy(id || `e${i}`, name, classId, x, y, undefined, id === "boss"),
  );
}

function clampUnits(
  units: ChapterDef["units"],
  width: number,
  height: number,
  tiles?: string[],
): ChapterDef["units"] {
  const used = new Set<string>();
  return units.map((u) => {
    let x = Math.max(0, Math.min(width - 1, u.x));
    let y = Math.max(0, Math.min(height - 1, u.y));
    const passable = (tx: number, ty: number) => {
      if (!tiles) return true;
      const t = tiles[ty * width + tx];
      return t !== "water";
    };
    if (!passable(x, y) || used.has(`${x},${y}`)) {
      outer: for (let yy = height - 1; yy >= 0; yy--) {
        for (let xx = 0; xx < width; xx++) {
          if (passable(xx, yy) && !used.has(`${xx},${yy}`)) {
            x = xx;
            y = yy;
            break outer;
          }
        }
      }
    }
    used.add(`${x},${y}`);
    return { ...u, x, y };
  });
}

const ch = (
  id: string,
  title: string,
  subtitle: string,
  route: ChapterDef["route"],
  template: keyof typeof TEMPLATES,
  mapName: string,
  units: ChapterDef["units"],
): ChapterDef => {
  const rows =
    id in MAPS
      ? [...MAPS[id as MapId]]
      : [...TEMPLATES[template]];
  const hasBoss = units.some((u) => u.boss);
  const fortIdx = rows
    .join("")
    .split("")
    .findIndex((c) => c === "F" || c === "S");
  const wantSeize =
    fortIdx >= 0 &&
    (id.includes("castle") || id.includes("mila") || id.includes("desaix"));
  const seize =
    wantSeize
      ? {
          objectiveKind: "seize" as const,
          seizeKey: `${fortIdx % rows[0]!.length},${Math.floor(fortIdx / rows[0]!.length)}`,
          objective: id.includes("mila")
            ? "君主进入神殿深处并占领"
            : "君主登上王座并占领",
        }
      : hasBoss
        ? { objectiveKind: "boss" as const, objective: "击败首领" }
        : { objectiveKind: "rout" as const, objective: "击败全部敌人" };
  const fog = mapWantsFog(id);
  let map = makeMap(id, mapName, rows, seize.objective, {
    objectiveKind: seize.objectiveKind,
    seizeKey: "seizeKey" in seize ? seize.seizeKey : undefined,
    ...(fog ? { fog: true, sightRange: 3 } : {}),
  });
  if (fog) {
    map = { ...map, tiles: dungeonizeTiles(map.tiles) };
  }
  // Pair any warp-pad tiles into a cyclic teleport graph (Duma temple etc.).
  map = autoPairWarps(map);
  return makeChapter({
    id,
    title,
    subtitle,
    route,
    map,
    units: clampUnits(units, map.width, map.height, map.tiles),
  });
};

/** All campaign battles. ch1 keeps the hand-authored Ram Woods layout. */
export const CHAPTERS: Record<string, ChapterDef> = {
  ch1: { ...CHAPTER_1, route: "alm" },

  "alm-thieves-shrine": ch(
    "alm-thieves-shrine",
    "第一章",
    "盗贼神殿",
    "alm",
    "shrine",
    "盗贼神殿",
    [
      ...almParty([
        [2, 7],
        [3, 7],
        [4, 7],
        [1, 6],
        [5, 6],
      ]),
      // Silque is held in the shrine — Talk (Alm) to recruit (Gaiden).
      unitFromCharacter("silque", "enemy", 7, 1),
      ...foes([
        ["e1", "山贼", "brigand", 6, 2],
        ["e2", "山贼", "brigand", 8, 3],
        ["e3", "弓贼", "archer", 10, 2],
        ["boss", "盗贼头目", "mercenary", 7, 3],
      ]),
    ],
  ),

  "alm-ram-valley": ch(
    "alm-ram-valley",
    "第一章",
    "拉姆谷地",
    "alm",
    "mountain",
    "拉姆谷地",
    [
      ...almParty([
        [2, 7],
        [3, 7],
        [4, 7],
        [2, 6],
        [5, 7],
      ]),
      ...foes([
        ["e1", "索菲亚兵", "soldier", 6, 2],
        ["e2", "枪兵", "soldier", 8, 3],
        ["e3", "弓兵", "archer", 9, 2],
        ["e4", "骑兵", "cavalier", 7, 4],
        ["boss", "队长", "knight", 7, 3],
      ]),
    ],
  ),

  "alm-deliverance": ch(
    "alm-deliverance",
    "第一章",
    "解放军隐匿处",
    "alm",
    "castle",
    "解放军隐匿处",
    [
      ...almParty([
        [2, 7],
        [3, 7],
        [4, 7],
        [1, 6],
        [5, 6],
      ]),
      // Clive & Forsyth hold the hideout — Talk (Alm) to join Deliverance.
      unitFromCharacter("clive", "enemy", 6, 3),
      unitFromCharacter("forsyth", "enemy", 7, 3),
      ...foes([
        ["e1", "帝国兵", "soldier", 9, 2],
        ["e2", "重装", "knight", 10, 3],
        ["e3", "法师", "mage_m", 11, 2],
        ["boss", "德塞亲信", "mercenary", 7, 3],
      ]),
    ],
  ),

  "celica-seabound": ch(
    "celica-seabound",
    "第二章",
    "海上神殿",
    "celica",
    "coast",
    "海上神殿",
    [
      ...celicaParty([
        [2, 7],
        [3, 7],
        [4, 7],
        [1, 6],
        [5, 6],
      ]),
      // Atlas waits near the shrine — Talk to recruit (Gaiden mountain/coast join).
      unitFromCharacter("atlas", "enemy", 5, 3),
      ...foes([
        ["e1", "海盗", "brigand", 8, 2],
        ["e2", "海盗", "brigand", 10, 3],
        ["e3", "弓手", "archer", 9, 2],
        ["boss", "神殿守卫", "mercenary", 7, 3],
      ]),
    ],
  ),

  "celica-sylvan": ch(
    "celica-sylvan",
    "第三章",
    "森之神殿",
    "celica",
    "shrine",
    "森之神殿",
    [
      ...celicaParty([
        [2, 7],
        [3, 7],
        [4, 7],
        [2, 6],
        [5, 7],
      ]),
      ...foes([
        ["e1", "亡者", "revenant", 6, 2],
        ["e2", "骨兵", "bonewalker", 8, 3],
        ["e3", "魔女", "witch", 10, 2],
        ["boss", "神殿祭司", "cantor", 7, 3],
      ]),
    ],
  ),

  "alm-swamps": ch(
    "alm-swamps",
    "第四章",
    "杜马沼泽",
    "alm",
    "coast",
    "杜马沼泽",
    [
      ...almParty([
        [2, 7],
        [3, 7],
        [4, 7],
        [1, 6],
        [5, 6],
      ]),
      ...foes([
        ["e1", "沼怪", "mogall", 8, 2],
        ["e2", "亡者", "revenant", 9, 3],
        ["e3", "石像鬼", "gargoyle", 10, 2],
        ["boss", "沼泽领主", "baron", 7, 3],
      ]),
    ],
  ),

  "merge-border": ch(
    "merge-border",
    "终章",
    "国境之战",
    "shared",
    "woods",
    "国境战场",
    [
      ...almParty([
        [1, 7],
        [2, 7],
        [3, 7],
        [1, 6],
        [2, 6],
      ]),
      ...celicaParty([
        [11, 7],
        [10, 7],
        [9, 7],
        [11, 6],
        [10, 6],
      ]),
      ...foes([
        ["e1", "帝国兵", "soldier", 6, 2],
        ["e2", "重装", "knight", 7, 3],
        ["e3", "法师", "mage_m", 8, 2],
        ["e4", "石像鬼", "gargoyle", 5, 3],
        ["boss", "国境队长", "gold_knight", 7, 4],
      ]),
    ],
  ),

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
      // Clair flies in to aid Alm — Talk to recruit (Gaiden).
      unitFromCharacter("clair", "enemy", 6, 3),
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
      // Mathilda imprisoned by Desaix — Talk (Clive/Alm) to recruit (Gaiden).
      unitFromCharacter("mathilda", "enemy", 8, 1),
      ...foes([
        ["e1", "德塞亲兵", "knight", 7, 2],
        ["e2", "德塞亲兵", "soldier", 6, 3],
        ["e3", "弓兵", "archer", 9, 2],
        ["e4", "法师", "mage_m", 5, 2],
        ["boss", "德塞", "baron", 7, 1],
      ]),
    ],
  ),

  "alm-northern-gate": ch(
    "alm-northern-gate",
    "第一章",
    "索菲亚北门",
    "alm",
    "castle",
    "索菲亚北门",
    [
      ...almParty([
        [2, 7],
        [3, 7],
        [4, 7],
        [1, 6],
        [5, 6],
      ]),
      ...foes([
        ["e1", "守门兵", "soldier", 10, 2],
        ["e2", "弓兵", "archer", 11, 3],
        ["e3", "骑士", "cavalier", 9, 2],
        ["e4", "重装", "knight", 12, 4],
        ["boss", "门将", "baron", 7, 1],
      ]),
    ],
  ),

  "alm-sofia-port": ch(
    "alm-sofia-port",
    "第一章",
    "南方前哨",
    "alm",
    "plains",
    "南方前哨",
    [
      ...almParty([
        [2, 7],
        [3, 7],
        [4, 7],
        [1, 6],
        [5, 6],
      ]),
      ...foes([
        ["e1", "帝国兵", "soldier", 10, 2],
        ["e2", "弓兵", "archer", 11, 3],
        ["e3", "骑兵", "cavalier", 9, 2],
        ["e4", "佣兵", "mercenary", 12, 4],
        ["boss", "前哨队长", "knight", 11, 1],
      ]),
    ],
  ),

  "alm-sluice": ch(
    "alm-sluice",
    "第二章",
    "水门之战",
    "alm",
    "coast",
    "水门",
    [
      ...almParty([
        [2, 7],
        [3, 7],
        [4, 7],
        [1, 6],
        [5, 6],
      ]),
      // Python lounges at the sluice — Talk (Alm/Clive) to recruit.
      unitFromCharacter("python", "enemy", 6, 3),
      ...foes([
        ["e1", "帝国兵", "soldier", 10, 2],
        ["e2", "弓兵", "archer", 11, 3],
        ["e3", "法师", "mage_m", 9, 2],
        ["e4", "骑兵", "cavalier", 12, 4],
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
      unitFromCharacter("luthier", "enemy", 1, 3),
      ...foes([
        ["e1", "利格尔兵", "soldier", 10, 2],
        ["e2", "女巫", "mage_f", 11, 3],
        ["e3", "重装", "knight", 9, 3],
        ["e4", "弓兵", "archer", 12, 2],
      ]),
    ],
  ),

  "alm-rigel-falls": ch(
    "alm-rigel-falls",
    "第三章",
    "利格尔瀑布",
    "alm",
    "mountain",
    "利格尔瀑布",
    [
      ...almParty([
        [2, 7],
        [3, 7],
        [4, 7],
        [1, 6],
        [5, 6],
      ]),
      ...foes([
        ["e1", "利格尔兵", "soldier", 10, 2],
        ["e2", "弓兵", "archer", 11, 3],
        ["e3", "骑士", "cavalier", 9, 2],
        ["e4", "法师", "mage_m", 12, 4],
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
        ["e1", "魔物", "gargoyle", 9, 2],
        ["e2", "魔女", "witch", 10, 3],
        ["e3", "魔物", "knight", 8, 2],
        ["e4", "魔物", "archer", 11, 4],
        ["boss", "奴伊芭芭", "cantor", 7, 1],
      ]),
    ],
  ),

  "alm-fear-shrine": ch(
    "alm-fear-shrine",
    "第三章",
    "恐惧山神殿",
    "alm",
    "shrine",
    "恐惧山神殿",
    [
      ...almParty([
        [2, 7],
        [3, 7],
        [4, 7],
        [1, 6],
        [5, 6],
      ]),
      ...foes([
        ["e1", "魔女", "witch", 10, 2],
        ["e2", "石像鬼", "gargoyle", 11, 3],
        ["e3", "巫师", "cantor", 9, 2],
        ["e4", "魔物", "dread_fighter", 12, 4],
      ]),
    ],
  ),

  "alm-nuibaba": ch(
    "alm-nuibaba",
    "第三章",
    "奴伊芭芭巢穴",
    "alm",
    "shrine",
    "魔女居城",
    [
      ...almParty([
        [2, 7],
        [3, 7],
        [4, 7],
        [1, 6],
        [5, 6],
      ]),
      // Tatiana captive — Talk (Alm) before Zeke will join for her.
      unitFromCharacter("tatiana", "enemy", 6, 1),
      unitFromCharacter("delthea", "enemy", 10, 3),
      unitFromCharacter("zeke", "enemy", 0, 7),
      ...foes([
        ["e1", "石像鬼", "gargoyle", 11, 2],
        ["e2", "魔女", "witch", 12, 3],
        ["e3", "魔物", "knight", 9, 2],
        ["e4", "巫师", "cantor", 12, 4],
        // Gaiden: Nuibaba herself is the map boss (Arcanist).
        ["boss", "奴伊芭芭", "arcanist", 7, 1],
      ]),
    ],
  ),

  "alm-rigel-plains": ch(
    "alm-rigel-plains",
    "第四章",
    "利格尔平原",
    "alm",
    "plains",
    "利格尔平原",
    [
      ...almParty([
        [2, 11],
        [3, 11],
        [4, 11],
        [1, 10],
        [5, 10],
      ]),
      ...foes([
        ["e1", "利格尔骑兵", "cavalier", 10, 2],
        ["e2", "利格尔弓兵", "archer", 12, 3],
        ["e3", "利格尔步兵", "soldier", 9, 2],
        ["e4", "利格尔骑士", "paladin", 11, 4],
        ["boss", "平原队长", "gold_knight", 7, 1],
      ]),
    ],
  ),

  "alm-dragons-maw": ch(
    "alm-dragons-maw",
    "第四章",
    "龙之口",
    "alm",
    "mountain",
    "龙之口",
    [
      ...almParty([
        [2, 9],
        [3, 9],
        [4, 9],
        [1, 8],
        [5, 8],
      ]),
      ...foes([
        ["e1", "死灵龙", "necrodragon", 10, 2],
        ["e2", "石像鬼", "gargoyle", 12, 3],
        ["e3", "魔女", "witch", 9, 2],
        ["e4", "巫师", "cantor", 11, 4],
        ["boss", "古龙", "necrodragon", 7, 1],
      ]),
    ],
  ),

  "alm-border": ch(
    "alm-border",
    "第四章",
    "国境之战",
    "alm",
    "woods",
    "索菲亚—利格尔国境",
    [
      ...almParty([
        [2, 12],
        [3, 12],
        [4, 12],
        [1, 11],
        [5, 11],
      ]),
      ...foes([
        ["e1", "国境守军", "soldier", 10, 2],
        ["e2", "国境弓兵", "archer", 12, 3],
        ["e3", "国境骑士", "cavalier", 9, 2],
        ["e4", "国境法师", "mage_m", 11, 4],
        ["boss", "国境队长", "paladin", 7, 1],
      ]),
    ],
  ),

  "alm-secret-shrine": ch(
    "alm-secret-shrine",
    "第四章",
    "秘密神殿",
    "alm",
    "shrine",
    "秘密神殿",
    [
      ...almParty([
        [2, 9],
        [3, 9],
        [4, 9],
        [1, 8],
        [5, 8],
      ]),
      ...foes([
        ["e1", "神殿守卫", "knight", 10, 2],
        ["e2", "魔女", "witch", 11, 3],
        ["e3", "巫师", "cantor", 9, 2],
        ["e4", "石像鬼", "gargoyle", 12, 4],
        ["boss", "神殿守护", "baron", 7, 3],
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
      ...foes([
        ["e1", "禁卫", "gold_knight", 7, 2],
        ["e2", "禁卫", "sniper", 9, 3],
        ["e3", "禁卫", "baron", 5, 2],
        ["e4", "法师", "sage", 6, 3],
        ["boss", "鲁道夫", "baron", 7, 1],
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
    "诺维斯墓地",
    "celica",
    "coast",
    "诺维斯墓地",
    [
      ...celicaParty([
        [2, 7],
        [3, 7],
        [4, 7],
        [1, 6],
        [5, 6],
      ]),
      ...foes([
        ["e1", "亡灵", "revenant", 10, 3],
        ["e2", "亡灵", "bonewalker", 11, 4],
        ["e3", "海盗", "brigand", 9, 2],
      ]),
    ],
  ),

  "celica-coast": ch(
    "celica-coast",
    "第二章",
    "索菲亚海岸",
    "celica",
    "coast",
    "索菲亚海岸",
    [
      ...celicaParty([
        [2, 8],
        [3, 8],
        [4, 8],
        [1, 7],
        [5, 7],
      ]),
      // Saber waits on the coast if not yet hired at Novis — Talk to recruit.
      unitFromCharacter("saber", "enemy", 6, 6),
      ...foes([
        ["e1", "海盗", "brigand", 12, 2],
        ["e2", "海盗弓", "archer", 14, 3],
        ["e3", "海盗", "fighter", 11, 2],
        ["e4", "海盗", "mercenary", 13, 4],
        ["boss", "海盗头目", "hero", 10, 1],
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
      // Valbar & Kamui fight the same pirates — Talk (Celica) to recruit.
      unitFromCharacter("valbar", "enemy", 1, 4),
      unitFromCharacter("kamui", "enemy", 6, 4),
      ...foes([
        ["e1", "海盗头目", "hero", 10, 2],
        ["e2", "海盗", "brigand", 11, 3],
        ["e3", "海盗弓", "archer", 9, 3],
        ["e4", "海盗", "soldier", 12, 4],
      ]),
    ],
  ),

  "celica-pirate-throne": ch(
    "celica-pirate-throne",
    "第二章",
    "海盗王座",
    "celica",
    "coast",
    "海盗王座",
    [
      ...celicaParty([
        [2, 7],
        [3, 7],
        [4, 7],
        [1, 6],
        [5, 6],
      ]),
      ...foes([
        ["e1", "海盗", "brigand", 10, 2],
        ["e2", "海盗", "fighter", 11, 3],
        ["e3", "海盗弓", "archer", 9, 2],
        ["e4", "海盗", "soldier", 12, 4],
        ["boss", "海盗王", "hero", 7, 1],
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
      // Leo in the desert sands — Talk (Celica) to recruit (Gaiden).
      unitFromCharacter("leo", "enemy", 6, 3),
      ...foes([
        ["e1", "沙漠匪", "brigand", 10, 2],
        ["e2", "女巫", "mage_f", 11, 3],
        ["e3", "弓兵", "archer", 9, 3],
        ["e4", "重装", "knight", 8, 2],
      ]),
    ],
  ),

  "celica-desert-keep": ch(
    "celica-desert-keep",
    "第二章",
    "沙漠要塞",
    "celica",
    "desert",
    "沙漠要塞",
    [
      ...celicaParty([
        [2, 7],
        [3, 7],
        [4, 7],
        [1, 6],
        [5, 6],
      ]),
      // Jesse held at the Desert Stronghold — Talk (Celica/Saber).
      unitFromCharacter("jesse", "enemy", 10, 2),
      ...foes([
        ["e1", "沙漠兵", "mercenary", 11, 3],
        ["e2", "弓兵", "archer", 12, 3],
        ["e3", "重装", "knight", 9, 2],
        ["e4", "女巫", "mage_f", 12, 4],
        ["boss", "要塞队长", "baron", 7, 1],
      ]),
    ],
  ),

  "celica-valley": ch(
    "celica-valley",
    "第二章",
    "峡谷伏击",
    "celica",
    "mountain",
    "峡谷",
    [
      ...celicaParty([
        [2, 7],
        [3, 7],
        [4, 7],
        [1, 6],
        [5, 6],
      ]),
      ...foes([
        ["e1", "山贼", "brigand", 11, 3],
        ["e2", "山贼", "fighter", 12, 3],
        ["e3", "女巫", "mage_f", 9, 2],
        ["e4", "弓兵", "archer", 12, 4],
        ["e5", "重装", "knight", 8, 3],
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
      // Gaiden exclusive choice: Talk Sonya XOR Deen (not both).
      unitFromCharacter("sonya", "enemy", 0, 2),
      unitFromCharacter("deen", "enemy", 9, 2),
      ...foes([
        ["e1", "格里斯兵", "knight", 7, 2],
        ["e2", "剑士", "myrmidon", 8, 3],
        ["e3", "法师", "mage_m", 6, 3],
        ["e4", "弓兵", "sniper", 10, 2],
        ["boss", "格里斯", "hero", 7, 1],
      ]),
    ],
  ),

  "celica-dolth": ch(
    "celica-dolth",
    "第二章",
    "多尔斯砦",
    "celica",
    "mountain",
    "多尔斯砦",
    [
      ...celicaParty([
        [2, 7],
        [3, 7],
        [4, 7],
        [1, 6],
        [5, 6],
      ]),
      // Catria appears seeking Celica — Talk to recruit (Gaiden Whitewing).
      unitFromCharacter("catria", "enemy", 6, 3),
      ...foes([
        ["e1", "魔物", "revenant", 10, 2],
        ["e2", "魔物", "mage_f", 11, 3],
        ["e3", "魔物", "knight", 9, 2],
        ["e4", "魔物", "archer", 12, 4],
        ["boss", "多尔斯", "dread_fighter", 7, 1],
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
      // Nomah tends the temple — Talk (Celica) to recruit (Gaiden).
      unitFromCharacter("nomah", "enemy", 6, 3),
      ...foes([
        ["e1", "魔女", "witch", 9, 2],
        ["e2", "石像鬼", "gargoyle", 10, 3],
        ["e3", "魔物", "revenant", 8, 2],
        ["e4", "巫师", "cantor", 11, 4],
      ]),
    ],
  ),

  "celica-mila-statue": ch(
    "celica-mila-statue",
    "第二章",
    "米拉雕像",
    "celica",
    "shrine",
    "米拉雕像",
    [
      ...celicaParty([
        [2, 7],
        [3, 7],
        [4, 7],
        [1, 6],
        [5, 6],
      ]),
      // Palla searches for Est — Talk (Celica) to recruit.
      unitFromCharacter("palla", "enemy", 6, 3),
      ...foes([
        ["e1", "教团", "soldier", 10, 2],
        ["e2", "魔女", "witch", 11, 3],
        ["e3", "石像鬼", "gargoyle", 9, 2],
        ["e4", "巫师", "cantor", 12, 4],
      ]),
    ],
  ),

  "celica-duma-tower-1": ch(
    "celica-duma-tower-1",
    "第四章",
    "杜马之塔·一",
    "celica",
    "tower",
    "杜马之塔下层",
    [
      ...celicaParty([
        [2, 8],
        [3, 8],
        [4, 8],
        [2, 7],
        [5, 8],
      ]),
      // Est held in Duma Tower — Talk (Palla/Catria/Celica) to recruit.
      unitFromCharacter("est", "enemy", 7, 1),
      ...foes([
        ["e1", "教团", "knight", 7, 2],
        ["e2", "教团", "mage_m", 8, 3],
        ["e3", "教团", "archer", 6, 3],
        ["e4", "骨兵", "bonewalker", 9, 2],
      ]),
    ],
  ),

  "celica-duma-tower": ch(
    "celica-duma-tower",
    "第四章",
    "杜马之塔·二",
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
      ...foes([
        ["e1", "教团", "sage", 7, 2],
        ["e2", "教团", "dread_fighter", 8, 3],
        ["e3", "教团", "baron", 6, 3],
        ["e4", "教团", "falcon_knight", 9, 2],
      ]),
      // Jedah: Gaiden high priest — tanky cantor who conjures necrodragons
      enemy("boss", "杰达", "cantor", 7, 1, {
        maxHp: 52,
        atk: 18,
        skl: 14,
        spd: 12,
        lck: 5,
        def: 12,
        res: 16,
      }, true),
    ],
  ),

  "celica-duma-tower-3": ch(
    "celica-duma-tower-3",
    "第四章",
    "杜马之塔·三",
    "celica",
    "tower",
    "杜马之塔顶层",
    [
      ...celicaParty([
        [2, 8],
        [3, 8],
        [4, 8],
        [2, 7],
        [5, 8],
      ]),
      ...foes([
        ["e1", "教团", "dread_fighter", 7, 2],
        ["e2", "魔女", "witch", 8, 3],
        ["e3", "巫师", "cantor", 6, 3],
        ["e4", "石像鬼", "gargoyle", 9, 2],
        ["boss", "教团长老", "sage", 7, 1],
      ]),
    ],
  ),

  "duma-temple-1": ch(
    "duma-temple-1",
    "终章",
    "杜马神殿·一",
    "shared",
    "tower",
    "神殿入口",
    [
      unitFromCharacter("alm", "player", 3, 8),
      unitFromCharacter("celica", "player", 4, 8),
      unitFromCharacter("lukas", "player", 2, 8),
      unitFromCharacter("saber", "player", 5, 8),
      unitFromCharacter("clair", "player", 1, 7),
      unitFromCharacter("mae", "player", 6, 7),
      ...foes([
        ["e1", "杜马使徒", "knight", 9, 2],
        ["e2", "杜马使徒", "mage_f", 10, 3],
        ["e3", "骨兵", "bonewalker", 8, 2],
        ["e4", "杜马使徒", "archer", 11, 4],
      ]),
    ],
  ),

  "duma-temple-2": ch(
    "duma-temple-2",
    "终章",
    "杜马神殿·二",
    "shared",
    "tower",
    "祭坛层",
    [
      unitFromCharacter("alm", "player", 3, 8),
      unitFromCharacter("celica", "player", 4, 8),
      unitFromCharacter("mycen", "player", 2, 8),
      unitFromCharacter("nomah", "player", 5, 8),
      unitFromCharacter("palla", "player", 1, 7),
      unitFromCharacter("est", "player", 6, 7),
      ...foes([
        ["e1", "杜马使徒", "baron", 9, 2],
        ["e2", "杜马使徒", "sage", 10, 3],
        ["e3", "杜马使徒", "dread_fighter", 8, 2],
        ["e4", "杜马使徒", "sniper", 11, 4],
        ["boss", "高阶祭司", "sage", 7, 1],
      ]),
    ],
  ),

  "duma-temple-3": ch(
    "duma-temple-3",
    "终章",
    "杜马神殿·三",
    "shared",
    "tower",
    "邪神回廊",
    [
      unitFromCharacter("alm", "player", 3, 8),
      unitFromCharacter("celica", "player", 4, 8),
      unitFromCharacter("zeke", "player", 2, 8),
      unitFromCharacter("mathilda", "player", 5, 8),
      unitFromCharacter("silque", "player", 1, 7),
      unitFromCharacter("genny", "player", 6, 7),
      ...foes([
        ["e1", "杜马使徒", "gold_knight", 9, 2],
        ["e2", "杜马使徒", "falcon_knight", 10, 3],
        ["e3", "杜马使徒", "baron", 8, 2],
        ["e4", "杜马使徒", "sage", 11, 4],
        ["boss", "杜马卫士", "hero", 7, 1],
      ]),
    ],
  ),

  "duma-temple-4": ch(
    "duma-temple-4",
    "终章",
    "杜马神殿·四",
    "shared",
    "tower",
    "石像鬼层",
    [
      unitFromCharacter("alm", "player", 3, 8),
      unitFromCharacter("celica", "player", 4, 8),
      unitFromCharacter("clair", "player", 2, 8),
      unitFromCharacter("palla", "player", 5, 8),
      unitFromCharacter("est", "player", 1, 7),
      unitFromCharacter("catria", "player", 6, 7),
      ...foes([
        ["e1", "石像鬼", "gargoyle", 9, 2],
        ["e2", "石像鬼", "gargoyle", 10, 3],
        ["e3", "魔女", "witch", 8, 2],
        ["e4", "巫师", "cantor", 11, 4],
        ["boss", "石像鬼王", "gargoyle", 7, 1],
      ]),
    ],
  ),

  "duma-temple-5": ch(
    "duma-temple-5",
    "终章",
    "杜马神殿·五",
    "shared",
    "tower",
    "死灵龙巢",
    [
      unitFromCharacter("alm", "player", 3, 8),
      unitFromCharacter("celica", "player", 4, 8),
      unitFromCharacter("mycen", "player", 2, 8),
      unitFromCharacter("nomah", "player", 5, 8),
      unitFromCharacter("saber", "player", 1, 7),
      unitFromCharacter("zeke", "player", 6, 7),
      ...foes([
        ["e1", "死灵龙", "necrodragon", 9, 2],
        ["e2", "石像鬼", "gargoyle", 10, 3],
        ["e3", "巫师", "cantor", 8, 2],
        ["e4", "魔女", "witch", 11, 4],
        ["boss", "古龙", "necrodragon", 7, 1],
      ]),
    ],
  ),

  "duma-temple-6": ch(
    "duma-temple-6",
    "终章",
    "杜马神殿·六",
    "shared",
    "tower",
    "邪神前厅",
    [
      unitFromCharacter("alm", "player", 3, 8),
      unitFromCharacter("celica", "player", 4, 8),
      unitFromCharacter("lukas", "player", 2, 8),
      unitFromCharacter("mae", "player", 5, 8),
      unitFromCharacter("boey", "player", 1, 7),
      unitFromCharacter("genny", "player", 6, 7),
      ...foes([
        ["e1", "杜马使徒", "baron", 9, 2],
        ["e2", "杜马使徒", "cantor", 10, 3],
        ["e3", "死灵龙", "necrodragon", 8, 2],
        ["e4", "石像鬼", "gargoyle", 11, 4],
        ["boss", "杜马亲卫", "dread_fighter", 7, 1],
      ]),
    ],
  ),


  "alm-zofia-forest": ch(
    "alm-zofia-forest",
    "第二章",
    "索菲亚森林",
    "alm",
    "woods",
    "索菲亚森林",
    [
      ...almParty([[2, 7], [3, 7], [4, 7], [1, 6], [5, 6]]),
      ...foes([
        ["e1", "山贼", "brigand", 10, 2],
        ["e2", "弓兵", "archer", 11, 3],
        ["e3", "枪兵", "soldier", 9, 2],
        ["e4", "法师", "mage_m", 12, 4],
      ]),
    ],
  ),


  "alm-fleecer": ch(
    "alm-fleecer",
    "第一章",
    "剪羊毛者之林",
    "alm",
    "woods",
    "剪羊毛者之林",
    [
      ...almParty([[2, 7], [3, 7], [4, 7], [1, 6], [5, 6]]),
      unitFromCharacter("gray", "player", 6, 7),
      ...foes([
        ["e1", "盗贼", "brigand", 10, 2],
        ["e2", "盗贼", "archer", 11, 3],
        ["e3", "盗贼", "fighter", 9, 2],
        ["e4", "盗贼头目", "hero", 12, 4],
      ]),
    ],
  ),


  "alm-last-bastion": ch(
    "alm-last-bastion",
    "第三章",
    "最后堡垒",
    "alm",
    "castle",
    "最后堡垒",
    [
      ...almParty([[2, 8], [3, 8], [4, 8], [1, 7], [5, 7]]),
      // Mycen returns for the final Alm push — Talk (Alm) if not yet recruited.
      unitFromCharacter("mycen", "enemy", 6, 4),
      ...foes([
        ["e1", "帝国残兵", "knight", 7, 2],
        ["e2", "帝国残兵", "sniper", 8, 3],
        ["e3", "帝国残兵", "sage", 6, 3],
        ["e4", "帝国残兵", "gold_knight", 9, 2],
        ["boss", "堡垒司令", "baron", 7, 1],
      ]),
    ],
  ),


  "celica-pirate-2": ch(
    "celica-pirate-2",
    "第二章",
    "海盗再袭",
    "celica",
    "coast",
    "海盗海岸",
    [
      ...celicaParty([[2, 7], [3, 7], [4, 7], [1, 6], [5, 6]]),
      ...foes([
        ["e1", "海盗", "brigand", 10, 2],
        ["e2", "海盗弓", "archer", 11, 3],
        ["e3", "海盗", "soldier", 9, 2],
        ["e4", "海盗", "fighter", 12, 4],
      ]),
    ],
  ),


  "celica-mire": ch(
    "celica-mire",
    "第二章",
    "死者沼泽",
    "celica",
    "woods",
    "死者沼泽",
    [
      ...celicaParty([[2, 7], [3, 7], [4, 7], [1, 6], [5, 6]]),
      ...foes([
        ["e1", "魔物", "gargoyle", 10, 2],
        ["e2", "魔女", "witch", 11, 3],
        ["e3", "巫师", "cantor", 9, 2],
        ["e4", "魔物", "dread_fighter", 12, 4],
      ]),
    ],
  ),


  "celica-dragons-maw": ch(
    "celica-dragons-maw",
    "第四章",
    "龙之口",
    "celica",
    "mountain",
    "龙之口",
    [
      ...celicaParty([[2, 7], [3, 7], [4, 7], [1, 6], [5, 6]]),
      ...foes([
        ["e1", "死灵龙", "necrodragon", 10, 2],
        ["e2", "石像鬼", "gargoyle", 11, 3],
        ["e3", "魔女", "witch", 9, 2],
        ["e4", "巫师", "cantor", 12, 4],
        ["boss", "古龙", "necrodragon", 7, 1],
      ]),
    ],
  ),


  "alm-zofia-castle": ch(
    "alm-zofia-castle",
    "第一章",
    "索菲亚城内",
    "alm",
    "castle",
    "索菲亚城",
    [
      ...almParty([[2, 8], [3, 8], [4, 8], [1, 7], [5, 7]]),
      ...foes([
        ["e1", "残兵", "soldier", 7, 2],
        ["e2", "残兵", "archer", 8, 3],
        ["e3", "残兵", "knight", 6, 3],
        ["e4", "残兵", "mage_m", 9, 2],
        ["boss", "守城队长", "baron", 7, 1],
      ]),
    ],
  ),


  "alm-forest-cross": ch(
    "alm-forest-cross",
    "第二章",
    "密林十字路",
    "alm",
    "woods",
    "密林十字路",
    [
      ...almParty([[2, 7], [3, 7], [4, 7], [1, 6], [5, 6]]),
      ...foes([
        ["e1", "山贼", "brigand", 10, 2],
        ["e2", "弓兵", "archer", 11, 3],
        ["e3", "枪兵", "soldier", 9, 2],
        ["e4", "骑兵", "cavalier", 12, 4],
      ]),
    ],
  ),


  "alm-forest-skirmish": ch(
    "alm-forest-skirmish",
    "第二章",
    "密林遭遇",
    "alm",
    "woods",
    "密林遭遇",
    [
      ...almParty([[2, 7], [3, 7], [4, 7], [1, 6], [5, 6]]),
      ...foes([
        ["e1", "帝国兵", "soldier", 10, 2],
        ["e2", "帝国兵", "archer", 11, 3],
        ["e3", "帝国兵", "mage_m", 9, 2],
        ["e4", "帝国兵", "knight", 12, 4],
      ]),
    ],
  ),


  "alm-lost-treescape": ch(
    "alm-lost-treescape",
    "第三章",
    "迷途密林",
    "alm",
    "woods",
    "迷途密林",
    [
      ...almParty([[2, 7], [3, 7], [4, 7], [1, 6], [5, 6]]),
      ...foes([
        ["e1", "魔物", "gargoyle", 10, 2],
        ["e2", "魔女", "witch", 11, 3],
        ["e3", "魔球", "mogall", 9, 2],
        ["e4", "死石像鬼", "deathgoyle", 12, 4],
      ]),
    ],
  ),


  "celica-mouth": ch(
    "celica-mouth",
    "第二章",
    "真理之口",
    "celica",
    "mountain",
    "真理之口",
    [
      ...celicaParty([[2, 7], [3, 7], [4, 7], [1, 6], [5, 6]]),
      ...foes([
        ["e1", "魔物", "gargoyle", 10, 2],
        ["e2", "魔女", "witch", 11, 3],
        ["e3", "巫师", "cantor", 9, 2],
        ["e4", "魔球", "mogall", 12, 4],
        ["boss", "试炼守护", "deathgoyle", 7, 1],
      ]),
    ],
  ),


  "celica-beast-hunt": ch(
    "celica-beast-hunt",
    "第四章",
    "猎兽",
    "celica",
    "plains",
    "猎兽荒原",
    [
      ...celicaParty([[2, 7], [3, 7], [4, 7], [1, 6], [5, 6]]),
      ...foes([
        ["e1", "魔物", "gargoyle", 10, 2],
        ["e2", "石像鬼", "gargoyle", 11, 3],
        ["e3", "魔球", "mogall", 9, 2],
        ["e4", "死灵龙", "necrodragon", 12, 4],
      ]),
    ],
  ),


  "celica-fire-skirmish": ch(
    "celica-fire-skirmish",
    "第四章",
    "炎之遭遇",
    "celica",
    "desert",
    "炎之遭遇",
    [
      ...celicaParty([[2, 7], [3, 7], [4, 7], [1, 6], [5, 6]]),
      ...foes([
        ["e1", "教团", "mage_m", 10, 2],
        ["e2", "教团", "witch", 11, 3],
        ["e3", "教团", "cantor", 9, 2],
        ["e4", "教团", "dread_fighter", 12, 4],
        ["boss", "炎之祭司", "sage", 7, 1],
      ]),
    ],
  ),


  "celica-white-door": ch(
    "celica-white-door",
    "第四章",
    "白之扉",
    "celica",
    "shrine",
    "白之扉",
    [
      ...celicaParty([[2, 7], [3, 7], [4, 7], [1, 6], [5, 6]]),
      ...foes([
        ["e1", "教团", "knight", 10, 2],
        ["e2", "魔女", "witch", 11, 3],
        ["e3", "巫师", "cantor", 9, 2],
        ["e4", "死石像鬼", "deathgoyle", 12, 4],
        ["boss", "扉之守护", "baron", 7, 1],
      ]),
    ],
  ),

  "celica-arena": ch(
    "celica-arena",
    "竞技场",
    "试炼之斗",
    "celica",
    "castle",
    "竞技场",
    [
      ...celicaParty([
        [2, 7],
        [3, 7],
        [4, 7],
        [1, 6],
        [5, 6],
      ]),
      ...foes([
        ["e1", "挑战者", "mercenary", 10, 2],
        ["e2", "挑战者", "archer", 11, 3],
        ["e3", "挑战者", "fighter", 9, 2],
        ["e4", "挑战者", "cavalier", 12, 4],
        ["boss", "竞技场主", "myrmidon", 7, 1],
      ]),
    ],
  ),

  /** Gaiden overworld marauding band — no campaign advance on clear. */
  "overworld-skirmish": ch(
    "overworld-skirmish",
    "遭遇战",
    "游荡敌军",
    "shared",
    "plains",
    "野外遭遇",
    [
      ...almParty([
        [2, 10],
        [3, 10],
        [4, 10],
        [1, 9],
        [5, 9],
      ]),
      ...foes([
        ["e1", "游荡兵", "soldier", 10, 2],
        ["e2", "游荡弓", "archer", 12, 3],
        ["e3", "游荡骑", "cavalier", 9, 2],
        ["e4", "游荡贼", "brigand", 11, 4],
        ["boss", "巡逻队长", "mercenary", 7, 1],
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
        ["e5", "死灵龙", "necrodragon", 9, 3],
      ]),
      // NES Gaiden Fell God: 182 HP; seal below 52 (Falchion / Nosferatu only).
      enemy("boss", "杜马", "necrodragon", 7, 1, {
        maxHp: 182,
        atk: 20,
        skl: 10,
        spd: 10,
        lck: 0,
        def: 20,
        res: 20,
      }, true),
    ],
  ),
};

export function getChapter(id: string): ChapterDef {
  const c = CHAPTERS[id];
  if (!c) throw new Error(`Unknown chapter ${id}`);
  return c;
}

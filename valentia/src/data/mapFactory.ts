import type { ChapterDef, MapDef, RouteId, TileKind, UnitDef } from "./types";
import { CHARACTERS } from "./characters";

const CHAR_TILE: Record<string, TileKind> = {
  ".": "plains",
  f: "forest",
  m: "mountain",
  F: "fort",
  v: "village",
  w: "water",
  s: "sand",
  c: "castle",
  S: "shrine",
};

export function rowsToTiles(rows: string[]): { width: number; height: number; tiles: TileKind[] } {
  const height = rows.length;
  const width = rows[0]?.length ?? 0;
  const tiles: TileKind[] = [];
  for (const r of rows) {
    if (r.length !== width) throw new Error(`row width ${r.length} != ${width}`);
    for (const ch of r) tiles.push(CHAR_TILE[ch] ?? "plains");
  }
  return { width, height, tiles };
}

export function makeMap(
  id: string,
  name: string,
  rows: string[],
  objective = "击败全部敌人",
  extras?: Pick<MapDef, "objectiveKind" | "seizeKey" | "fog" | "sightRange">,
): MapDef {
  const { width, height, tiles } = rowsToTiles(rows);
  return { id, name, width, height, tiles, objective, ...extras };
}

/** Gaiden dungeon / temple interiors use fog of war. */
export function mapWantsFog(chapterId: string): boolean {
  return (
    chapterId.includes("duma-temple") ||
    chapterId.includes("duma-tower") ||
    chapterId.includes("mouth") ||
    chapterId.includes("white-door") ||
    chapterId.includes("dragons-maw")
  );
}

/**
 * FE2 indoor maps reuse outdoor GIDs (solid green floors tagged as forest).
 * Remap dungeon floors to castle/shrine terrain for authentic interiors.
 */
export function dungeonizeTiles(tiles: TileKind[]): TileKind[] {
  return tiles.map((t) => {
    if (t === "forest") return "castle";
    if (t === "plains") return "shrine";
    if (t === "sand") return "castle";
    return t;
  });
}

export function unitFromCharacter(
  characterId: string,
  team: UnitDef["team"],
  x: number,
  y: number,
  id = characterId,
): UnitDef {
  const c = CHARACTERS[characterId];
  if (!c) throw new Error(`Unknown character ${characterId}`);
  return {
    id,
    name: c.name,
    classId: c.classId,
    team,
    x,
    y,
    characterId,
    overrides: {
      maxHp: c.maxHp,
      atk: c.atk,
      skl: c.skl,
      spd: c.spd,
      lck: c.lck,
      def: c.def,
      res: c.res,
    },
  };
}

export function enemy(
  id: string,
  name: string,
  classId: string,
  x: number,
  y: number,
  overrides?: UnitDef["overrides"],
  boss = false,
): UnitDef {
  return { id, name, classId, team: "enemy", x, y, overrides, boss };
}

export function makeChapter(opts: {
  id: string;
  title: string;
  subtitle: string;
  route: RouteId;
  map: MapDef;
  units: UnitDef[];
}): ChapterDef {
  return opts;
}

/** Compact skirmish templates — distinct layouts per biome (NES-scale ~14×10). */
export const TEMPLATES = {
  woods: [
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
  ],
  plains: [
    "..............",
    "...ff.........",
    "....vv...ff...",
    "..............",
    "......F.......",
    "..ff..........",
    ".........ff...",
    "..............",
    "....ff........",
    "..............",
  ],
  castle: [
    "cccccccccccccc",
    "c............c",
    "c....cccc....c",
    "c....cFFc....c",
    "c..cc....cc..c",
    "c....vvvv....c",
    "c............c",
    "c...cc..cc...c",
    "c............c",
    "cccccccccccccc",
  ],
  desert: [
    "ssssssssssssss",
    "ss..mmss..mmss",
    "s............s",
    "s.....F......s",
    "s..ss....ss..s",
    "ss..........ss",
    "s.....vv.....s",
    "s..F.........s",
    "ss....ss....ss",
    "ssssssssssssss",
  ],
  coast: [
    "wwwwwwwwwwwwww",
    "www........www",
    "ww...ff.....ww",
    "w.....F......w",
    "w..ff........w",
    "ww....vv....ww",
    "w.........ff.w",
    "ww...F......ww",
    "www........www",
    "wwffffffffffww",
  ],
  shrine: [
    "mmSSSSSSmmmmmm",
    "mS........SSmm",
    "S....ff....SSm",
    "S.....F.....Sm",
    "S...........Sm",
    "SS....vv....SS",
    "mS..........Sm",
    "mmS...FF...Smm",
    "mmmSSSSSSSSmmm",
    "mmmmmmmmmmmmmm",
  ],
  tower: [
    "cccccccccccccc",
    "cmmmmmmmmmmmmc",
    "cm..........mc",
    "cm....FF....mc",
    "cm..SS..SS..mc",
    "cm...vvvv...mc",
    "cm..........mc",
    "cm....FF....mc",
    "cmmmmmmmmmmmmc",
    "cccccccccccccc",
  ],
  mountain: [
    "mmmmmmmmmmmmmm",
    "mmfff....fffmm",
    "mff........ffm",
    "mf....FF....fm",
    "m.....vv.....m",
    "mf..........fm",
    "mff...F....ffm",
    "mmff......ffmm",
    "mmmffffffmmmmm",
    "mmmmmmmmmmmmmm",
  ],
} as const;

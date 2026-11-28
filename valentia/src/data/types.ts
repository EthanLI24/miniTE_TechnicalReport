export type TileKind = "plains" | "forest" | "mountain" | "fort" | "village" | "water";

export type Team = "player" | "enemy";

export interface ClassDef {
  id: string;
  name: string;
  move: number;
  attackRange: [number, number];
  maxHp: number;
  atk: number;
  skl: number;
  spd: number;
  lck: number;
  def: number;
  res: number;
}

export interface UnitDef {
  id: string;
  name: string;
  classId: string;
  team: Team;
  x: number;
  y: number;
  /** Optional stat overrides on top of class defaults */
  overrides?: Partial<Omit<ClassDef, "id" | "name" | "move" | "attackRange">>;
}

export interface MapDef {
  id: string;
  name: string;
  width: number;
  height: number;
  /** row-major tile kinds, length = width * height */
  tiles: TileKind[];
  objective: string;
}

export interface ChapterDef {
  id: string;
  title: string;
  subtitle: string;
  map: MapDef;
  units: UnitDef[];
}

export interface BattleUnit {
  id: string;
  name: string;
  classId: string;
  team: Team;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  atk: number;
  skl: number;
  spd: number;
  lck: number;
  def: number;
  res: number;
  move: number;
  attackRange: [number, number];
  moved: boolean;
  alive: boolean;
}

export type Phase = "player" | "enemy" | "victory" | "defeat";

export type UiMode =
  | { kind: "idle" }
  | { kind: "selected"; unitId: string; moveCells: string[]; attackCells: string[] }
  | { kind: "moved"; unitId: string; attackCells: string[]; fromX: number; fromY: number }
  | { kind: "animating" };

export interface BattleLogEntry {
  id: number;
  text: string;
}

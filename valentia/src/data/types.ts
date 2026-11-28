export type TileKind =
  | "plains"
  | "forest"
  | "mountain"
  | "fort"
  | "village"
  | "water"
  | "sand"
  | "castle"
  | "shrine";

export type Team = "player" | "enemy";

export type RouteId = "alm" | "celica" | "shared";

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
  /** Class this promotes into (Gaiden shrine/promotion). */
  promotesTo?: string;
  /** Magical attacker uses res instead of def when striking. */
  magical?: boolean;
}

export interface CharacterDef {
  id: string;
  name: string;
  classId: string;
  route: RouteId | "both";
  level: number;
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
  overrides?: Partial<Omit<ClassDef, "id" | "name" | "move" | "attackRange" | "promotesTo" | "magical">>;
  characterId?: string;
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
  route: RouteId;
  map: MapDef;
  units: UnitDef[];
}

export interface CampaignNode {
  id: string;
  kind: "battle" | "hub" | "ending";
  title: string;
  blurb: string;
  route: RouteId;
  /** Battle chapter id when kind === "battle" */
  chapterId?: string;
  /** Next node ids unlocked after clearing / leaving this node */
  next: string[];
  /** World-map layout (0–100) */
  x: number;
  y: number;
}

export interface RosterUnitState {
  characterId: string;
  classId: string;
  level: number;
  exp: number;
  maxHp: number;
  atk: number;
  skl: number;
  spd: number;
  lck: number;
  def: number;
  res: number;
}

export interface CampaignProgress {
  version: 1;
  /** Cleared battle/hub node ids */
  cleared: string[];
  /** Current selectable / last position node */
  locationId: string;
  /** Active route focus for UI (both routes still advance independently) */
  focusRoute: "alm" | "celica";
  /** Party character ids recruited so far */
  roster: string[];
  /** Persistent grown stats / class for roster members */
  units: Record<string, RosterUnitState>;
  /** Party gold for shops */
  gold: number;
  /** Equipped weapon id per character */
  equipment: Record<string, string>;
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
  characterId?: string;
  level?: number;
  weaponId?: string;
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

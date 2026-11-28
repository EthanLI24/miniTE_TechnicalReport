export type TileKind =
  | "plains"
  | "forest"
  | "mountain"
  | "fort"
  | "village"
  | "water"
  | "sand"
  | "castle"
  | "shrine"
  /** Gaiden bog/swamp — damages units each phase. */
  | "swamp"
  /** Indoor warp pad (Duma temple etc.). */
  | "warp";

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
  /**
   * Gaiden villagers choose among several first-tier classes at a shrine.
   * When set, takes precedence over `promotesTo` for promotion UI.
   */
  promoteOptions?: string[];
  /** Magical attacker uses res instead of def when striking. */
  magical?: boolean;
  /**
   * Gaiden monster quirk: multiplier on physical damage taken after mitigation.
   * Default 1. e.g. 0.5 = half physical damage.
   */
  physTaken?: number;
  /** Multiplier on magical damage taken after mitigation. Default 1. */
  magTaken?: number;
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

export type ObjectiveKind = "rout" | "boss" | "seize";

export interface UnitDef {
  id: string;
  name: string;
  classId: string;
  team: Team;
  x: number;
  y: number;
  /** Optional stat overrides on top of class defaults */
  overrides?: Partial<
    Omit<
      ClassDef,
      "id" | "name" | "move" | "attackRange" | "promotesTo" | "promoteOptions" | "magical"
    >
  >;
  characterId?: string;
  /** Defeat-boss objective target */
  boss?: boolean;
}

export interface MapDef {
  id: string;
  name: string;
  width: number;
  height: number;
  /** row-major tile kinds, length = width * height */
  tiles: TileKind[];
  objective: string;
  objectiveKind?: ObjectiveKind;
  /** Seize target tile key "x,y" when objectiveKind === "seize" */
  seizeKey?: string;
  /** Dungeon / temple fog of war (player vision + explored memory). */
  fog?: boolean;
  /** Chebyshev sight radius when fog is on (default 3). */
  sightRange?: number;
  /**
   * Gaiden warp pads: map from tile key "x,y" to destination "x,y".
   * Waiting on a pad teleports the unit if the landing tile is free.
   */
  warps?: Record<string, string>;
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
  /** Current selectable / last position node (active army). */
  locationId: string;
  /** Alm army last hub/battle node (Gaiden dual overworld). */
  locationIdAlm?: string;
  /** Celica army last hub/battle node (Gaiden dual overworld). */
  locationIdCelica?: string;
  /** Active route focus for UI (both routes still advance independently) */
  focusRoute: "alm" | "celica";
  /**
   * Free-roam overworld party position in map percent coords (active army).
   * Prefer mapXAlm/mapYAlm and mapXCelica/mapYCelica for dual-army roam.
   */
  mapX?: number;
  mapY?: number;
  mapXAlm?: number;
  mapYAlm?: number;
  mapXCelica?: number;
  mapYCelica?: number;
  /** Party character ids recruited so far */
  roster: string[];
  /** Persistent grown stats / class for roster members */
  units: Record<string, RosterUnitState>;
  /**
   * Legacy single purse (migrated into goldAlm/goldCelica on load).
   * Prefer route purses — Gaiden keeps Alm/Celica gold separate until merge.
   */
  gold?: number;
  /** Alm army gold (Gaiden dual purse). */
  goldAlm: number;
  /** Celica army gold (Gaiden dual purse). */
  goldCelica: number;
  /** Equipped weapon id per character */
  equipment: Record<string, string>;
  /** Owned weapon ids per character (inventory bag) */
  bags: Record<string, string[]>;
  /** Permanent deaths (Gaiden: fallen units leave the army) */
  fallen: string[];
  /** Equipped accessory id per character (Angel Ring, etc.) */
  accessories: Record<string, string>;
  /**
   * Cleared dungeon room ids per dungeon (campaign node id).
   * Treasure/spring rooms stay claimed across visits.
   */
  dungeonRooms?: Record<string, string[]>;
  /** Last room visited per dungeon (resume position). */
  dungeonRoomAt?: Record<string, string>;
  /**
   * Gaiden overworld turn clock — advances on Rest / entering a location.
   * Marauding bands spawn from uncleared forts on this cadence.
   */
  worldTurn?: number;
  /** Active marauding enemy bands on the overworld. */
  marauders?: {
    id: string;
    x: number;
    y: number;
    chapterId: string;
    sourceId: string;
    label: string;
  }[];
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
  /** Equipped accessory (Angel Ring, etc.). */
  accessoryId?: string;
  boss?: boolean;
  /** NES map facing — true mirrors the CHR sprite (faces left). */
  faceLeft?: boolean;
}

export type Phase = "player" | "enemy" | "victory" | "defeat";

export type UiMode =
  | { kind: "idle" }
  | {
      kind: "selected";
      unitId: string;
      moveCells: string[];
      attackCells: string[];
      healCells: string[];
      talkCells: string[];
      /** Empty tiles for Rewarp accessory (consumes on use). */
      warpCells?: string[];
    }
  | {
      kind: "moved";
      unitId: string;
      attackCells: string[];
      healCells: string[];
      talkCells: string[];
      /** Adjacent allied units eligible for free trade. */
      tradeCells: string[];
      fromX: number;
      fromY: number;
    }
  | {
      /** Mid-battle adjacent trade (Gaiden free trade). */
      kind: "trade";
      unitId: string;
      partnerId: string;
      attackCells: string[];
      healCells: string[];
      talkCells: string[];
      tradeCells: string[];
      fromX: number;
      fromY: number;
    }
  | {
      /** Gaiden Warp: pick landing tile for an adjacent ally. */
      kind: "allyWarp";
      unitId: string;
      allyId: string;
      landCells: string[];
    }
  | { kind: "animating" };

export interface BattleLogEntry {
  id: number;
  text: string;
}

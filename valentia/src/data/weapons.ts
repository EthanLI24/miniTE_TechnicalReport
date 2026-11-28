/** Gaiden NES weapons & magic — mt added to atk, range may override class. */

/**
 * NES Gaiden weapons: No durability / uses — gear is permanent until sold.
 * Black magic spends HP (hpCost); blessed arms restore HP each phase (phaseRegen).
 */
export type WeaponKind = "sword" | "lance" | "axe" | "bow" | "magic" | "ring" | "shield";

export type RingPassive =
  | "regen"
  | "rewarp"
  | "angel"
  | "mage"
  | "prayer"
  | "speed"
  | "hexlock"
  | "expel"
  | "warp";

export interface WeaponDef {
  id: string;
  name: string;
  kind: WeaponKind;
  mt: number;
  hit: number;
  crit: number;
  range: [number, number];
  magical?: boolean;
  /** Gaiden black/white magic spends HP to cast. */
  hpCost?: number;
  /** Bonus mt vs these class ids (e.g. Falchion vs dragons). */
  effectiveVs?: string[];
  /** Gold cost at shops (0 = unbuyable / story). */
  cost: number;
  /** Equippable accessory passive (Angel Ring regen, etc.). */
  passive?: RingPassive;
  /** HP restored per player phase when passive === "regen" / ring regen. */
  passiveAmount?: number;
  /** Blessed weapons: restore this many HP at phase start while equipped. */
  phaseRegen?: number;
  /** Lightning Sword: damage = mt vs res, ignore user atk. */
  ignoreAtk?: boolean;
  /** Nosferatu: heal for damage dealt. */
  drain?: boolean;
  /** Medusa: set foe HP to 1 (or kill if already 1). */
  setHpToOne?: boolean;
  /** Shadow Sword: (21 − luck)% chance to damage wielder after a hit. */
  selfHurt?: boolean;
  /** Shield / ring combat bonuses while equipped as accessory. */
  defBonus?: number;
  resBonus?: number;
  moveBonus?: number;
  /** Fix luck / speed to this value while equipped (Gaiden Angel / Speed Ring). */
  fixLck?: number;
  fixSpd?: number;
  /** Mage Ring: black magic max range becomes this. */
  magicRange?: number;
  /** Angel Ring: double growth rolls on level-up. */
  doubleGrowth?: boolean;
  /** Blessed Shield: extra def vs terror classes. */
  terrorDefBonus?: number;
  /** Expel: remove terror units instead of dealing damage. */
  expelTerrors?: boolean;
  /** Gaiden weapon weight — subtracted from spd for attack speed / doubling. */
  weight?: number;
  /** Only these character ids may equip (Alm's Royal Sword / Falchion). */
  exclusiveTo?: string[];
}

const TERRORS = [
  "necrodragon",
  "gargoyle",
  "deathgoyle",
  "mogall",
  "revenant",
  "bonewalker",
  "witch",
  "cantor",
] as const;

const MOUNTED = [
  "cavalier",
  "paladin",
  "gold_knight",
  "pegasus_knight",
  "falcon_knight",
  "bow_knight",
] as const;

const FLYING = ["pegasus_knight", "falcon_knight", "gargoyle", "deathgoyle", "necrodragon"] as const;

export const WEAPONS: Record<string, WeaponDef> = {
  // —— Swords ——
  sword: { id: "sword", name: "铁剑", kind: "sword", mt: 0, hit: 90, crit: 0, range: [1, 1], cost: 100 },
  steel_sword: {
    id: "steel_sword",
    name: "钢剑",
    kind: "sword",
    mt: 4,
    hit: 80,
    crit: 0,
    range: [1, 1],
    cost: 200,
  },
  silver_sword: {
    id: "silver_sword",
    name: "银剑",
    kind: "sword",
    mt: 8,
    hit: 90,
    crit: 0,
    range: [1, 1],
    cost: 420,
  },
  brave_sword: {
    id: "brave_sword",
    name: "勇者剑",
    kind: "sword",
    mt: 5,
    hit: 100,
    crit: 30,
    range: [1, 1],
    cost: 0,
  },
  shadow_sword: {
    id: "shadow_sword",
    name: "影之剑",
    kind: "sword",
    mt: 13,
    hit: 70,
    crit: 0,
    range: [1, 1],
    cost: 0,
    selfHurt: true,
  },
  lightning_sword: {
    id: "lightning_sword",
    name: "闪电剑",
    kind: "sword",
    mt: 15,
    hit: 80,
    crit: 0,
    range: [1, 2],
    magical: true,
    ignoreAtk: true,
    cost: 0,
  },
  blessed_sword: {
    id: "blessed_sword",
    name: "祝福之剑",
    kind: "sword",
    mt: 3,
    hit: 100,
    crit: 15,
    range: [1, 1],
    effectiveVs: [...TERRORS],
    phaseRegen: 5,
    cost: 0,
  },
  royal_sword: {
    id: "royal_sword",
    name: "王者之剑",
    kind: "sword",
    mt: 7,
    hit: 100,
    crit: 20,
    range: [1, 1],
    phaseRegen: 5,
    cost: 0,
    weight: 1,
    exclusiveTo: ["alm"],
  },
  falchion: {
    id: "falchion",
    name: "法尔西昂",
    kind: "sword",
    mt: 10,
    hit: 100,
    crit: 0,
    range: [1, 1],
    effectiveVs: [...TERRORS],
    phaseRegen: 5,
    cost: 0,
    weight: 0,
    exclusiveTo: ["alm"],
  },
  tentacle: {
    id: "tentacle",
    name: "触手",
    kind: "sword",
    mt: 12,
    hit: 80,
    crit: 0,
    range: [1, 1],
    cost: 0,
  },

  // —— Lances ——
  lance: { id: "lance", name: "铁枪", kind: "lance", mt: 0, hit: 90, crit: 0, range: [1, 1], cost: 100 },
  steel_lance: {
    id: "steel_lance",
    name: "钢枪",
    kind: "lance",
    mt: 4,
    hit: 80,
    crit: 0,
    range: [1, 1],
    cost: 200,
  },
  silver_lance: {
    id: "silver_lance",
    name: "银枪",
    kind: "lance",
    mt: 8,
    hit: 90,
    crit: 0,
    range: [1, 1],
    cost: 400,
  },
  javelin: {
    id: "javelin",
    name: "投枪",
    kind: "lance",
    mt: 3,
    hit: 70,
    crit: 0,
    range: [1, 2],
    cost: 180,
  },
  blessed_lance: {
    id: "blessed_lance",
    name: "祝福之枪",
    kind: "lance",
    mt: 3,
    hit: 90,
    crit: 10,
    range: [1, 1],
    effectiveVs: [...TERRORS],
    phaseRegen: 5,
    cost: 0,
  },
  ridersbane: {
    id: "ridersbane",
    name: "斩马枪",
    kind: "lance",
    mt: 3,
    hit: 85,
    crit: 0,
    range: [1, 1],
    effectiveVs: [...MOUNTED],
    cost: 280,
  },
  gradivus: {
    id: "gradivus",
    name: "グラディウス",
    kind: "lance",
    mt: 15,
    hit: 100,
    crit: 0,
    range: [1, 2],
    phaseRegen: 5,
    cost: 0,
  },
  astra: {
    id: "astra",
    name: "流星",
    kind: "lance",
    mt: 10,
    hit: 100,
    crit: 50,
    range: [1, 1],
    phaseRegen: 5,
    cost: 0,
  },
  sol: {
    id: "sol",
    name: "日阳",
    kind: "lance",
    mt: 20,
    hit: 80,
    crit: 0,
    range: [1, 1],
    phaseRegen: 5,
    cost: 0,
  },
  luna: {
    id: "luna",
    name: "月光",
    kind: "lance",
    mt: 10,
    hit: 100,
    crit: 0,
    range: [1, 1],
    phaseRegen: 5,
    cost: 0,
  },

  // —— Axes (enemy Brigand) ——
  axe: { id: "axe", name: "铁斧", kind: "axe", mt: 4, hit: 75, crit: 0, range: [1, 1], cost: 100 },

  // —— Bows (Gaiden ranges are long) ——
  bow: { id: "bow", name: "铁弓", kind: "bow", mt: 0, hit: 70, crit: 0, range: [1, 3], cost: 120 },
  steel_bow: {
    id: "steel_bow",
    name: "钢弓",
    kind: "bow",
    mt: 3,
    hit: 70,
    crit: 0,
    range: [1, 5],
    effectiveVs: [...FLYING],
    cost: 240,
  },
  silver_bow: {
    id: "silver_bow",
    name: "银弓",
    kind: "bow",
    mt: 7,
    hit: 80,
    crit: 0,
    range: [1, 5],
    effectiveVs: [...FLYING],
    cost: 420,
  },
  blessed_bow: {
    id: "blessed_bow",
    name: "祝福之弓",
    kind: "bow",
    mt: 5,
    hit: 100,
    crit: 10,
    range: [1, 5],
    effectiveVs: [...FLYING, ...TERRORS],
    cost: 0,
  },

  // —— Black magic ——
  fire: {
    id: "fire",
    name: "火焰",
    kind: "magic",
    mt: 3,
    hit: 80,
    crit: 0,
    range: [1, 2],
    magical: true,
    hpCost: 1,
    cost: 160,
  },
  thunder: {
    id: "thunder",
    name: "雷电",
    kind: "magic",
    mt: 4,
    hit: 70,
    crit: 0,
    range: [1, 3],
    magical: true,
    hpCost: 2,
    cost: 280,
  },
  excalibur: {
    id: "excalibur",
    name: "エクスカリバー",
    kind: "magic",
    mt: 5,
    hit: 100,
    crit: 20,
    range: [1, 2],
    magical: true,
    hpCost: 3,
    cost: 520,
  },
  seraphim: {
    id: "seraphim",
    name: "セラフィム",
    kind: "magic",
    mt: 8,
    hit: 90,
    crit: 0,
    range: [1, 2],
    magical: true,
    hpCost: 4,
    effectiveVs: [...TERRORS],
    cost: 360,
  },
  /** Alias kept for older chapter / shop data */
  angel: {
    id: "angel",
    name: "天使",
    kind: "magic",
    mt: 8,
    hit: 90,
    crit: 0,
    range: [1, 2],
    magical: true,
    hpCost: 4,
    effectiveVs: [...TERRORS],
    cost: 360,
  },
  aura: {
    id: "aura",
    name: "オーラ",
    kind: "magic",
    mt: 13,
    hit: 80,
    crit: 0,
    range: [1, 2],
    magical: true,
    hpCost: 6,
    cost: 600,
  },
  sagittae: {
    id: "sagittae",
    name: "アロー",
    kind: "magic",
    mt: 16,
    hit: 70,
    crit: 0,
    range: [1, 2],
    magical: true,
    hpCost: 8,
    cost: 0,
  },
  ragnarok: {
    id: "ragnarok",
    name: "ラグナロク",
    kind: "magic",
    mt: 24,
    hit: 100,
    crit: 0,
    range: [1, 2],
    magical: true,
    hpCost: 10,
    cost: 0,
  },
  miasma: {
    id: "miasma",
    name: "ミアズマ",
    kind: "magic",
    mt: 3,
    hit: 80,
    crit: 0,
    range: [1, 2],
    magical: true,
    hpCost: 1,
    cost: 0,
  },
  mire: {
    id: "mire",
    name: "マイア",
    kind: "magic",
    mt: 10,
    hit: 70,
    crit: 0,
    range: [1, 2],
    magical: true,
    hpCost: 2,
    cost: 0,
  },
  death: {
    id: "death",
    name: "デス",
    kind: "magic",
    mt: 15,
    hit: 70,
    crit: 0,
    range: [1, 2],
    magical: true,
    hpCost: 5,
    cost: 0,
  },
  medusa: {
    id: "medusa",
    name: "メデューサ",
    kind: "magic",
    mt: 0,
    hit: 70,
    crit: 0,
    range: [1, 2],
    magical: true,
    hpCost: 7,
    setHpToOne: true,
    cost: 0,
  },
  nosferatu: {
    id: "nosferatu",
    name: "リザイア",
    kind: "magic",
    mt: 0,
    hit: 50,
    crit: 0,
    range: [1, 1],
    magical: true,
    hpCost: 0,
    drain: true,
    cost: 0,
  },
  ocular_beam: {
    id: "ocular_beam",
    name: "アイビーム",
    kind: "magic",
    mt: 10,
    hit: 70,
    crit: 0,
    range: [1, 2],
    magical: true,
    hpCost: 0,
    cost: 0,
  },
  /** Legacy alias used by witches */
  arrow: {
    id: "arrow",
    name: "阴影之箭",
    kind: "magic",
    mt: 6,
    hit: 80,
    crit: 0,
    range: [1, 3],
    magical: true,
    hpCost: 3,
    cost: 320,
  },
  lightning: {
    id: "lightning",
    name: "闪电",
    kind: "magic",
    mt: 5,
    hit: 85,
    crit: 5,
    range: [1, 3],
    magical: true,
    hpCost: 3,
    cost: 340,
  },

  // —— White magic ——
  recover: {
    id: "recover",
    name: "リカバー",
    kind: "ring",
    mt: 0,
    hit: 100,
    crit: 0,
    range: [1, 1],
    magical: true,
    hpCost: 1,
    cost: 240,
  },
  physic: {
    id: "physic",
    name: "リブロー",
    kind: "ring",
    mt: 0,
    hit: 100,
    crit: 0,
    range: [1, 10],
    magical: true,
    hpCost: 3,
    cost: 0,
  },
  fortify: {
    id: "fortify",
    name: "リブート",
    kind: "ring",
    mt: 0,
    hit: 100,
    crit: 0,
    range: [1, 10],
    magical: true,
    hpCost: 12,
    cost: 0,
  },
  heal_ring: {
    id: "heal_ring",
    name: "恢复之环",
    kind: "ring",
    mt: 0,
    hit: 100,
    crit: 0,
    range: [1, 1],
    hpCost: 0,
    cost: 200,
  },
  blessed_ring: {
    id: "blessed_ring",
    name: "祝福戒指",
    kind: "ring",
    mt: 0,
    hit: 0,
    crit: 0,
    range: [0, 0],
    cost: 360,
    passive: "regen",
    passiveAmount: 5,
  },
  angel_ring: {
    id: "angel_ring",
    name: "天使戒指",
    kind: "ring",
    mt: 0,
    hit: 0,
    crit: 0,
    range: [0, 0],
    cost: 480,
    passive: "angel",
    passiveAmount: 5,
    fixLck: 40,
    doubleGrowth: true,
  },
  mage_ring: {
    id: "mage_ring",
    name: "魔法戒指",
    kind: "ring",
    mt: 0,
    hit: 0,
    crit: 0,
    range: [0, 0],
    cost: 500,
    passive: "mage",
    passiveAmount: 5,
    magicRange: 5,
  },
  prayer_ring: {
    id: "prayer_ring",
    name: "祈祷戒指",
    kind: "ring",
    mt: 0,
    hit: 0,
    crit: 0,
    range: [0, 0],
    cost: 520,
    passive: "prayer",
    passiveAmount: 5,
  },
  speed_ring: {
    id: "speed_ring",
    name: "速度戒指",
    kind: "ring",
    mt: 0,
    hit: 0,
    crit: 0,
    range: [0, 0],
    cost: 540,
    passive: "speed",
    passiveAmount: 5,
    moveBonus: 5,
    fixSpd: 40,
  },
  rewarp: {
    id: "rewarp",
    name: "再移动之环",
    kind: "ring",
    mt: 0,
    hit: 0,
    crit: 0,
    range: [0, 0],
    cost: 520,
    passive: "rewarp",
  },
  leather_shield: {
    id: "leather_shield",
    name: "皮盾",
    kind: "shield",
    mt: 0,
    hit: 0,
    crit: 0,
    range: [0, 0],
    cost: 120,
    defBonus: 3,
  },
  steel_shield: {
    id: "steel_shield",
    name: "钢盾",
    kind: "shield",
    mt: 0,
    hit: 0,
    crit: 0,
    range: [0, 0],
    cost: 240,
    defBonus: 5,
  },
  silver_shield: {
    id: "silver_shield",
    name: "银盾",
    kind: "shield",
    mt: 0,
    hit: 0,
    crit: 0,
    range: [0, 0],
    cost: 420,
    defBonus: 7,
  },
  blessed_shield: {
    id: "blessed_shield",
    name: "祝福之盾",
    kind: "shield",
    mt: 0,
    hit: 0,
    crit: 0,
    range: [0, 0],
    cost: 0,
    terrorDefBonus: 13,
    phaseRegen: 5,
  },
  hexlock_shield: {
    id: "hexlock_shield",
    name: "咒封盾",
    kind: "shield",
    mt: 0,
    hit: 0,
    crit: 0,
    range: [0, 0],
    cost: 0,
    passive: "hexlock",
  },
  dracoshield: {
    id: "dracoshield",
    name: "龙盾",
    kind: "shield",
    mt: 0,
    hit: 0,
    crit: 0,
    range: [0, 0],
    cost: 0,
    defBonus: 13,
    resBonus: 13,
    phaseRegen: 5,
  },
  expel: {
    id: "expel",
    name: "净驱",
    kind: "ring",
    mt: 0,
    hit: 100,
    crit: 0,
    range: [1, 10],
    magical: true,
    hpCost: 14,
    passive: "expel",
    expelTerrors: true,
    cost: 680,
  },
  warp: {
    id: "warp",
    name: "传送",
    kind: "ring",
    mt: 0,
    hit: 100,
    crit: 0,
    range: [1, 1],
    magical: true,
    hpCost: 8,
    passive: "warp",
    cost: 600,
  },

  // —— Monster naturals ——
  claw: {
    id: "claw",
    name: "利爪",
    kind: "sword",
    mt: 5,
    hit: 85,
    crit: 0,
    range: [1, 1],
    cost: 0,
  },
  fang: {
    id: "fang",
    name: "龙牙",
    kind: "sword",
    mt: 10,
    hit: 75,
    crit: 5,
    range: [1, 1],
    cost: 0,
  },
};

/** Default equipped weapon id by class. */
export const CLASS_DEFAULT_WEAPON: Record<string, string> = {
  villager: "sword",
  fighter: "steel_sword",
  hero: "steel_sword",
  soldier: "lance",
  knight: "steel_lance",
  baron: "silver_lance",
  cavalier: "lance",
  paladin: "blessed_lance",
  gold_knight: "silver_lance",
  pegasus_knight: "blessed_lance",
  falcon_knight: "blessed_lance",
  mercenary: "sword",
  myrmidon: "steel_sword",
  dread_fighter: "shadow_sword",
  archer: "bow",
  sniper: "steel_bow",
  bow_knight: "silver_bow",
  mage_m: "fire",
  mage_f: "fire",
  mage: "fire",
  sage: "excalibur",
  cleric: "recover",
  saint: "physic",
  priestess: "seraphim",
  princess: "ragnarok",
  witch: "miasma",
  cantor: "death",
  // NES Gaiden Nuibaba: Arcanist with Medusa (set HP to 1).
  arcanist: "medusa",
  brigand: "axe",
  revenant: "claw",
  bonewalker: "sword",
  gargoyle: "claw",
  deathgoyle: "claw",
  necrodragon: "fang",
  mogall: "ocular_beam",
  duma: "tentacle",
};

export function weaponForClass(classId: string): WeaponDef {
  const id = CLASS_DEFAULT_WEAPON[classId] ?? "sword";
  return WEAPONS[id] ?? WEAPONS.sword!;
}

export const SHOP_STOCK = [
  "sword",
  "steel_sword",
  "silver_sword",
  "lance",
  "steel_lance",
  "javelin",
  "silver_lance",
  "ridersbane",
  "axe",
  "bow",
  "steel_bow",
  "silver_bow",
  "fire",
  "thunder",
  "seraphim",
  "angel",
  "recover",
  "heal_ring",
] as const;

const SHOP_TIER_BASIC = [
  "sword",
  "lance",
  "axe",
  "bow",
  "fire",
  "recover",
  "heal_ring",
  "leather_shield",
] as const;
const SHOP_TIER_MID = [
  ...SHOP_TIER_BASIC,
  "steel_sword",
  "steel_lance",
  "javelin",
  "steel_bow",
  "thunder",
  "seraphim",
  "ridersbane",
  "steel_shield",
  "blessed_ring",
] as const;
const SHOP_TIER_LATE = [
  ...SHOP_TIER_MID,
  "silver_sword",
  "silver_lance",
  "silver_bow",
  "excalibur",
  "aura",
  "nosferatu",
  "angel_ring",
  "mage_ring",
  "prayer_ring",
  "speed_ring",
  "silver_shield",
  "rewarp",
  "warp",
  "expel",
] as const;

/**
 * Per-location Gaiden shop tables (node id → stock).
 * Exact ROM lists vary by translation dump; these mirror act progression:
 * early villages = iron + leather; Zofia/ports = steel/javelin/thunder;
 * Rigel/merge/Duma = silver + rings + white magic.
 */
export const SHOP_BY_HUB: Record<string, readonly string[]> = {
  // Act 1 — Ram / early Alm
  "alm-start": [
    "sword",
    "lance",
    "axe",
    "bow",
    "leather_shield",
    "recover",
    "heal_ring",
  ],
  "alm-thieves-shrine": ["sword", "lance", "bow", "recover", "leather_shield"],
  "alm-deliverance": [
    "sword",
    "steel_sword",
    "lance",
    "javelin",
    "bow",
    "steel_bow",
    "leather_shield",
    "recover",
  ],
  // Act 2 — Zofia
  "alm-hub-zofia": [
    "sword",
    "steel_sword",
    "lance",
    "steel_lance",
    "javelin",
    "axe",
    "bow",
    "steel_bow",
    "fire",
    "thunder",
    "seraphim",
    "recover",
    "leather_shield",
    "steel_shield",
    "heal_ring",
    "blessed_ring",
  ],
  "alm-zofia-castle": [
    "steel_sword",
    "steel_lance",
    "javelin",
    "steel_bow",
    "thunder",
    "seraphim",
    "recover",
    "steel_shield",
    "blessed_ring",
  ],
  "alm-forest-village": [
    "sword",
    "lance",
    "bow",
    "fire",
    "recover",
    "leather_shield",
    "heal_ring",
  ],
  // Act 3 — Rigel approach
  "alm-fear-shrine": [
    "steel_sword",
    "steel_lance",
    "javelin",
    "steel_bow",
    "thunder",
    "nosferatu",
    "recover",
    "steel_shield",
    "blessed_shield",
  ],
  "alm-secret-shrine": [
    "steel_sword",
    "ridersbane",
    "steel_bow",
    "thunder",
    "seraphim",
    "recover",
    "steel_shield",
  ],
  "alm-rigel-castle": [...SHOP_TIER_LATE],
  "alm-last-bastion": [
    "silver_sword",
    "silver_lance",
    "silver_bow",
    "excalibur",
    "seraphim",
    "physic",
    "angel_ring",
    "silver_shield",
    "rewarp",
  ],
  // Celica — Novis / sea / desert
  "celica-start": [
    "sword",
    "lance",
    "bow",
    "fire",
    "recover",
    "leather_shield",
    "heal_ring",
  ],
  "celica-pirate-throne": [
    "sword",
    "steel_sword",
    "lance",
    "javelin",
    "axe",
    "bow",
    "steel_bow",
    "fire",
    "recover",
    "leather_shield",
    "steel_shield",
  ],
  "celica-mountain-village": [
    "sword",
    "lance",
    "axe",
    "bow",
    "fire",
    "recover",
    "leather_shield",
  ],
  "celica-desert-keep": [
    "steel_sword",
    "steel_lance",
    "javelin",
    "steel_bow",
    "thunder",
    "seraphim",
    "recover",
    "steel_shield",
    "blessed_ring",
  ],
  "celica-grieth": [
    "steel_sword",
    "steel_lance",
    "javelin",
    "ridersbane",
    "steel_bow",
    "thunder",
    "seraphim",
    "recover",
    "steel_shield",
  ],
  "celica-mila": [
    "steel_sword",
    "blessed_sword",
    "steel_lance",
    "blessed_lance",
    "steel_bow",
    "blessed_bow",
    "seraphim",
    "angel",
    "recover",
    "physic",
    "blessed_ring",
    "angel_ring",
    "blessed_shield",
  ],
  "celica-mila-statue": [
    "seraphim",
    "angel",
    "recover",
    "physic",
    "angel_ring",
    "prayer_ring",
    "blessed_shield",
  ],
  "celica-seabound": [
    "sword",
    "lance",
    "bow",
    "fire",
    "recover",
    "leather_shield",
  ],
  // Act 4–5 shared
  "merge-ready": [...SHOP_TIER_LATE],
  "duma-temple-1": [...SHOP_TIER_LATE],
  "duma-temple-3": [
    "silver_sword",
    "silver_lance",
    "silver_bow",
    "excalibur",
    "aura",
    "nosferatu",
    "physic",
    "warp",
    "expel",
    "angel_ring",
    "mage_ring",
    "speed_ring",
    "silver_shield",
    "dracoshield",
  ],
};

/** Fallback tiers when a cleared site has no explicit SHOP_BY_HUB row. */
const HUB_SHOP_TIER: Record<string, readonly string[]> = {
  "alm-start": SHOP_TIER_BASIC,
  "celica-start": SHOP_TIER_BASIC,
  "alm-forest-village": SHOP_TIER_BASIC,
  "celica-mountain-village": SHOP_TIER_BASIC,
  "alm-hub-zofia": SHOP_TIER_MID,
  "merge-ready": SHOP_TIER_LATE,
};

/** Gaiden shops: prefer explicit per-hub stock, else act-tier heuristics. */
export function shopStockForHub(hubId: string): readonly string[] {
  if (SHOP_BY_HUB[hubId]) return SHOP_BY_HUB[hubId]!;
  if (HUB_SHOP_TIER[hubId]) return HUB_SHOP_TIER[hubId]!;
  if (hubId.includes("merge") || hubId.includes("duma") || hubId.includes("rigel")) {
    return SHOP_TIER_LATE;
  }
  if (
    hubId.includes("zofia") ||
    hubId.includes("hub") ||
    hubId.includes("port") ||
    hubId.includes("castle") ||
    hubId.includes("throne") ||
    hubId.includes("keep")
  ) {
    return SHOP_TIER_MID;
  }
  return SHOP_TIER_BASIC;
}

/** Whether a class can equip a weapon kind (Gaiden: class locks, no triangle). */
export function classCanUseWeapon(
  classId: string,
  weaponId: string,
  characterId?: string,
): boolean {
  const w = WEAPONS[weaponId];
  if (!w) return false;
  if (w.exclusiveTo?.length) {
    if (!characterId || !w.exclusiveTo.includes(characterId)) return false;
  }
  const def = CLASS_DEFAULT_WEAPON[classId];
  const defW = def ? WEAPONS[def] : undefined;
  if (!defW) return true;
  // Rings / shields: any class may equip as accessory (shop UI filters combat rings separately)
  if (w.kind === "ring" && (w.passive || w.defBonus || w.resBonus || w.moveBonus != null)) {
    return true;
  }
  if (w.kind === "shield") return true;
  if (w.kind === "ring") {
    return ["cleric", "saint", "priestess", "princess", "villager", "sage"].includes(classId);
  }
  if (w.kind === "magic") {
    return (
      !!CLASSES_MAGICAL[classId] ||
      ["mage_m", "mage_f", "mage", "sage", "witch", "cantor", "priestess", "princess"].includes(
        classId,
      )
    );
  }
  if (classId === "villager") return ["sword", "lance", "axe", "bow"].includes(w.kind);
  if (classId === "hero") return w.kind === "sword" || w.kind === "bow";
  if (classId === "brigand") return w.kind === "axe";
  return w.kind === defW.kind;
}

const CLASSES_MAGICAL: Record<string, true> = {
  mage_m: true,
  mage_f: true,
  mage: true,
  sage: true,
  witch: true,
  cantor: true,
  cleric: true,
  saint: true,
  priestess: true,
  princess: true,
  mogall: true,
};

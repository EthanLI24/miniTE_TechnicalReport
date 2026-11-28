/** Gaiden-style weapons & black magic — mt added to atk, range may override class. */

export type WeaponKind = "sword" | "lance" | "axe" | "bow" | "magic" | "ring";

export interface WeaponDef {
  id: string;
  name: string;
  kind: WeaponKind;
  mt: number;
  hit: number;
  crit: number;
  range: [number, number];
  magical?: boolean;
  /** Gold cost at shops (0 = unbuyable / story). */
  cost: number;
}

export const WEAPONS: Record<string, WeaponDef> = {
  sword: { id: "sword", name: "铁剑", kind: "sword", mt: 3, hit: 90, crit: 0, range: [1, 1], cost: 100 },
  steel_sword: {
    id: "steel_sword",
    name: "钢剑",
    kind: "sword",
    mt: 5,
    hit: 80,
    crit: 0,
    range: [1, 1],
    cost: 200,
  },
  lance: { id: "lance", name: "铁枪", kind: "lance", mt: 3, hit: 85, crit: 0, range: [1, 1], cost: 100 },
  javelin: {
    id: "javelin",
    name: "投枪",
    kind: "lance",
    mt: 2,
    hit: 70,
    crit: 0,
    range: [1, 2],
    cost: 180,
  },
  axe: { id: "axe", name: "铁斧", kind: "axe", mt: 4, hit: 75, crit: 0, range: [1, 1], cost: 100 },
  bow: { id: "bow", name: "铁弓", kind: "bow", mt: 3, hit: 85, crit: 0, range: [2, 2], cost: 120 },
  steel_bow: {
    id: "steel_bow",
    name: "钢弓",
    kind: "bow",
    mt: 5,
    hit: 75,
    crit: 0,
    range: [2, 3],
    cost: 240,
  },
  fire: {
    id: "fire",
    name: "火焰",
    kind: "magic",
    mt: 3,
    hit: 90,
    crit: 0,
    range: [1, 2],
    magical: true,
    cost: 160,
  },
  thunder: {
    id: "thunder",
    name: "雷电",
    kind: "magic",
    mt: 5,
    hit: 80,
    crit: 5,
    range: [1, 2],
    magical: true,
    cost: 280,
  },
  angel: {
    id: "angel",
    name: "天使",
    kind: "magic",
    mt: 4,
    hit: 95,
    crit: 0,
    range: [1, 2],
    magical: true,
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
    cost: 200,
  },
};

/** Default equipped weapon id by class. */
export const CLASS_DEFAULT_WEAPON: Record<string, string> = {
  villager: "sword",
  fighter: "sword",
  hero: "steel_sword",
  soldier: "lance",
  knight: "lance",
  baron: "lance",
  cavalier: "lance",
  paladin: "javelin",
  gold_knight: "javelin",
  pegasus_knight: "lance",
  falcon_knight: "javelin",
  mercenary: "sword",
  myrmidon: "steel_sword",
  dread_fighter: "steel_sword",
  archer: "bow",
  sniper: "steel_bow",
  bow_knight: "steel_bow",
  mage_m: "fire",
  mage_f: "fire",
  mage: "fire",
  sage: "thunder",
  cleric: "angel",
  saint: "angel",
  priestess: "angel",
  princess: "angel",
};

export function weaponForClass(classId: string): WeaponDef {
  const id = CLASS_DEFAULT_WEAPON[classId] ?? "sword";
  return WEAPONS[id] ?? WEAPONS.sword!;
}

export const SHOP_STOCK = [
  "sword",
  "steel_sword",
  "lance",
  "javelin",
  "axe",
  "bow",
  "steel_bow",
  "fire",
  "thunder",
  "heal_ring",
] as const;

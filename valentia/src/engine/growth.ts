import { CHARACTERS } from "../data/characters";
import { CLASSES } from "../data/classes";
import { growthsFor } from "../data/growths";
import type { BattleUnit, RosterUnitState } from "../data/types";

export function rosterFromCharacter(characterId: string): RosterUnitState {
  const c = CHARACTERS[characterId];
  if (!c) throw new Error(`Unknown character ${characterId}`);
  return {
    characterId,
    classId: c.classId,
    level: c.level,
    exp: 0,
    maxHp: c.maxHp,
    atk: c.atk,
    skl: c.skl,
    spd: c.spd,
    lck: c.lck,
    def: c.def,
    res: c.res,
  };
}

export function applyRosterToBattleUnit(u: BattleUnit, state?: RosterUnitState): BattleUnit {
  if (!state) return u;
  const cls = CLASSES[state.classId] ?? CLASSES[u.classId];
  return {
    ...u,
    classId: state.classId,
    maxHp: state.maxHp,
    hp: Math.min(u.hp === u.maxHp ? state.maxHp : u.hp, state.maxHp),
    atk: state.atk,
    skl: state.skl,
    spd: state.spd,
    lck: state.lck,
    def: state.def,
    res: state.res,
    move: cls?.move ?? u.move,
    attackRange: cls?.attackRange ?? u.attackRange,
    level: state.level,
    characterId: state.characterId,
  };
}

/** Mulberry32 — deterministic per character for replayable growth. */
function rngFor(seed: string, salt: number): () => number {
  let h = salt >>> 0;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 0x9e3779b9);
  return () => {
    h |= 0;
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type StatGainKey = "maxHp" | "atk" | "skl" | "spd" | "lck" | "def" | "res";

export interface LevelUpResult {
  state: RosterUnitState;
  leveled: boolean;
  gains?: Partial<Record<StatGainKey, number>>;
}

/** Gaiden-like: EXP from kills; growth rolls on level-up. Angel Ring doubles rolls. */
export function gainExp(
  state: RosterUnitState,
  amount: number,
  opts?: { doubleGrowth?: boolean },
): LevelUpResult {
  let exp = state.exp + amount;
  let level = state.level;
  let next = { ...state };
  let leveled = false;
  const gains: Partial<Record<StatGainKey, number>> = {};
  const before = { ...state };
  const growthMult = opts?.doubleGrowth ? 2 : 1;

  const rates = growthsFor(state.characterId);
  while (exp >= 100 && level < 20) {
    exp -= 100;
    level += 1;
    leveled = true;
    const roll = rngFor(state.characterId, level * 97 + state.classId.length);
    const bump = (key: StatGainKey, chancePct: number, amount = 1) => {
      if (roll() * 100 < chancePct) {
        const cap = key === "maxHp" ? 52 : 40;
        const cur = next[key] as number;
        if (cur >= cap) return;
        const add = amount * growthMult;
        next[key] = Math.min(cap, cur + add);
        gains[key] = (gains[key] ?? 0) + ((next[key] as number) - cur);
      }
    };
    // FE2 order rolls STR/SKL/SPD/LCK/DEF/HP; HP can +1 (ROM caps HP 52 / others 40)
    bump("atk", rates.atk);
    bump("skl", rates.skl);
    bump("spd", rates.spd);
    bump("lck", rates.lck);
    bump("def", rates.def);
    bump("maxHp", rates.maxHp);
    bump("res", rates.res);
  }

  next.exp = exp;
  next.level = level;
  if (leveled) {
    for (const k of Object.keys(gains) as StatGainKey[]) {
      gains[k] = (next[k] as number) - (before[k] as number);
    }
  }
  return { state: next, leveled, gains: leveled ? gains : undefined };
}

/** Classes a unit may promote into (Gaiden shrine / villager career pick). */
export function promoteTargets(state: RosterUnitState): string[] {
  const cls = CLASSES[state.classId];
  if (!cls) return [];
  // Gaiden: villagers pick a career early at a Mila statue; other classes need Lv.7+
  const minLv = cls.promoteOptions?.length ? 3 : 7;
  if (state.level < minLv) return [];
  if (cls.promoteOptions?.length) {
    return cls.promoteOptions.filter((id) => !!CLASSES[id]);
  }
  return cls.promotesTo && CLASSES[cls.promotesTo] ? [cls.promotesTo] : [];
}

export function canPromote(state: RosterUnitState): boolean {
  return promoteTargets(state).length > 0;
}

/**
 * Gaiden shrine gates: villager careers at Mila statues/shrines;
 * Fear Shrine for Myrmidon↔Dread / Dread↔Villager; Celica priestess→princess at Mila.
 */
function shrineKind(hubId: string): {
  atFear: boolean;
  atMila: boolean;
  atGeneric: boolean;
} {
  const id = hubId.toLowerCase();
  const atFear = id.includes("fear");
  const atMila =
    id.includes("mila") ||
    id.includes("statue") ||
    id.includes("shrine") ||
    id.includes("temple") ||
    id === "celica-start" ||
    id === "alm-start" ||
    id === "merge-ready" ||
    id.includes("hub");
  const atGeneric =
    atMila ||
    id.includes("castle") ||
    id.includes("fort") ||
    id.includes("gate") ||
    id.includes("bastion") ||
    id.includes("throne");
  return { atFear, atMila, atGeneric };
}

export function promoteAllowedAt(
  hubId: string,
  classId: string,
  characterId?: string,
): boolean {
  const { atFear, atMila, atGeneric } = shrineKind(hubId);
  if (classId === "villager") return atMila || atFear;
  if (classId === "myrmidon" || classId === "dread_fighter") return atFear;
  if (classId === "priestess" || characterId === "celica") {
    const id = hubId.toLowerCase();
    return id.includes("mila") || id.includes("statue");
  }
  // Generic first-tier promotions: any cleared shrine / statue / castle hub.
  return atGeneric;
}

/** NES Gaiden shrine gate copy for the promote panel. */
export function promoteGateHint(
  hubId: string,
  classId: string,
  characterId?: string,
): string | null {
  if (promoteAllowedAt(hubId, classId, characterId)) return null;
  if (classId === "myrmidon" || classId === "dread_fighter") {
    return "需前往恐怖神殿转职";
  }
  if (classId === "priestess" || characterId === "celica") {
    return "需在米拉像／米拉神殿晋升";
  }
  if (classId === "villager") {
    return "需在米拉像／神殿选择职业";
  }
  return "需在城堡／神殿圣地转职";
}

/** Short label for the current hub's shrine role. */
export function shrineRoleLabel(hubId: string): string {
  const id = hubId.toLowerCase();
  if (id.includes("fear")) return "恐怖神殿：剑士↔怖战士／村民回转";
  if (id.includes("mila") || id.includes("statue")) {
    return "米拉圣地：村民择业 · 赛莉卡晋升";
  }
  if (
    id.includes("shrine") ||
    id.includes("temple") ||
    id.includes("hub") ||
    id.includes("castle")
  ) {
    return "圣地：一般兵种转职";
  }
  return "此地不可转职——请前往神殿／城堡";
}

export function promote(
  state: RosterUnitState,
  targetClassId?: string,
): RosterUnitState | null {
  const targets = promoteTargets(state);
  if (!targets.length) return null;
  const nextId =
    targetClassId && targets.includes(targetClassId)
      ? targetClassId
      : targets[0]!;
  const nextCls = CLASSES[nextId];
  if (!nextCls) return null;
  return {
    ...state,
    classId: nextCls.id,
    maxHp: Math.max(state.maxHp, nextCls.maxHp - 4),
    atk: Math.max(state.atk, nextCls.atk - 2),
    skl: Math.max(state.skl, nextCls.skl - 2),
    spd: Math.max(state.spd, nextCls.spd - 2),
    def: Math.max(state.def, nextCls.def - 2),
    res: Math.max(state.res, nextCls.res - 1),
  };
}

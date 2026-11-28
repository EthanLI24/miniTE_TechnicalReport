import { CHARACTERS } from "../data/characters";
import { CLASSES } from "../data/classes";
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

/** Gaiden-like: EXP from kills; growth rolls on level-up. */
export function gainExp(state: RosterUnitState, amount: number): LevelUpResult {
  let exp = state.exp + amount;
  let level = state.level;
  let next = { ...state };
  let leveled = false;
  const gains: Partial<Record<StatGainKey, number>> = {};
  const before = { ...state };

  while (exp >= 100 && level < 20) {
    exp -= 100;
    level += 1;
    leveled = true;
    const roll = rngFor(state.characterId, level * 97 + state.classId.length);
    const bump = (key: StatGainKey, chance: number, amount = 1) => {
      if (roll() < chance) {
        next[key] = (next[key] as number) + amount;
        gains[key] = (gains[key] ?? 0) + amount;
      }
    };
    bump("maxHp", 0.9, 1 + (roll() < 0.35 ? 1 : 0));
    bump("atk", 0.55);
    bump("skl", 0.45);
    bump("spd", 0.45);
    bump("lck", 0.35);
    bump("def", 0.4);
    bump("res", 0.25);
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

export function canPromote(state: RosterUnitState): boolean {
  const cls = CLASSES[state.classId];
  return !!cls?.promotesTo && state.level >= 3;
}

export function promote(state: RosterUnitState): RosterUnitState | null {
  const cls = CLASSES[state.classId];
  if (!cls?.promotesTo) return null;
  const nextCls = CLASSES[cls.promotesTo];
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

import { CHARACTERS } from "../data/characters";
import {
  CLASSES,
  CLASS_MOVE_GROUP,
  GROUP_TILE_COST,
  TILE_AVOID,
  TILE_DEF_BONUS,
  TILE_MOVE_COST,
} from "../data/classes";
import { weaponForClass, WEAPONS } from "../data/weapons";
import type {
  BattleLogEntry,
  BattleUnit,
  ChapterDef,
  MapDef,
  Phase,
  RosterUnitState,
  TileKind,
  UnitDef,
} from "../data/types";
import { applyRosterToBattleUnit } from "./growth";

export function key(x: number, y: number): string {
  return `${x},${y}`;
}

/** Update horizontal facing after a map move (defaults: enemies face left). */
export function mapFaceLeftAfterMove(
  prevFace: boolean | undefined,
  team: BattleUnit["team"],
  fromX: number,
  toX: number,
): boolean {
  const base = prevFace ?? team === "enemy";
  if (toX < fromX) return true;
  if (toX > fromX) return false;
  return base;
}

export function parseKey(k: string): { x: number; y: number } {
  const [x, y] = k.split(",").map(Number);
  return { x, y };
}

export function tileAt(map: MapDef, x: number, y: number): TileKind | null {
  if (x < 0 || y < 0 || x >= map.width || y >= map.height) return null;
  return map.tiles[y * map.width + x];
}

export function spawnUnits(chapter: ChapterDef): BattleUnit[] {
  return chapter.units.map((u) => spawnUnit(u));
}

/** Spawn reinforcement defs onto empty in-bounds tiles (Gaiden mid-battle joins). */
export function spawnReinforcementUnits(
  map: MapDef,
  units: BattleUnit[],
  defs: UnitDef[],
): BattleUnit[] {
  const occupied = new Set(units.filter((u) => u.alive).map((u) => key(u.x, u.y)));
  const spawned: BattleUnit[] = [];
  for (const def of defs) {
    let x = Math.max(0, Math.min(map.width - 1, def.x));
    let y = Math.max(0, Math.min(map.height - 1, def.y));
    if (occupied.has(key(x, y)) || !tileAt(map, x, y) || TILE_MOVE_COST[tileAt(map, x, y)!] >= 99) {
      outer: for (let yy = 0; yy < map.height; yy++) {
        for (let xx = 0; xx < map.width; xx++) {
          const t = tileAt(map, xx, yy);
          if (!t || TILE_MOVE_COST[t] >= 99) continue;
          if (occupied.has(key(xx, yy))) continue;
          x = xx;
          y = yy;
          break outer;
        }
      }
    }
    const u = spawnUnit({ ...def, x, y });
    occupied.add(key(u.x, u.y));
    spawned.push(u);
  }
  return spawned;
}

export type EquipmentMap = Record<string, string>;
export type AccessoryMap = Record<string, string>;

function spawnUnit(
  u: UnitDef,
  equipment?: Record<string, string>,
  accessories?: AccessoryMap,
): BattleUnit {
  const cls = CLASSES[u.classId];
  if (!cls) throw new Error(`Unknown class ${u.classId}`);
  const o = u.overrides ?? {};
  const maxHp = o.maxHp ?? cls.maxHp;
  const cid = u.characterId ?? (u.team === "player" ? u.id : undefined);
  // Story weapons (Falchion / Royal Sword) come only via equipment / bags — never forced.
  let weaponId = (cid && equipment?.[cid]) || weaponForClass(u.classId).id;
  // NES Gaiden: Emperor Rudolf wields Gradivus on Rigel Castle.
  if (u.name === "鲁道夫" || u.characterId === "rudolf") {
    weaponId = "gradivus";
  }
  const wpn = WEAPONS[weaponId] ?? weaponForClass(u.classId);
  const accessoryId = cid ? accessories?.[cid] : undefined;
  const acc = accessoryId ? WEAPONS[accessoryId] : undefined;
  let spd = o.spd ?? cls.spd;
  let lck = o.lck ?? cls.lck;
  let def = o.def ?? cls.def;
  let res = o.res ?? cls.res;
  let move = cls.move;
  let attackRange = wpn.range;
  if (acc) {
    if (acc.defBonus) def += acc.defBonus;
    if (acc.resBonus) res += acc.resBonus;
    if (acc.moveBonus) move += acc.moveBonus;
    if (acc.fixSpd != null) spd = acc.fixSpd;
    if (acc.fixLck != null) lck = acc.fixLck;
    if (acc.magicRange && (wpn.magical || cls.magical)) {
      attackRange = [wpn.range[0], acc.magicRange];
    }
  }
  return {
    id: u.id,
    name: u.name,
    classId: u.classId,
    team: u.team,
    x: u.x,
    y: u.y,
    hp: maxHp,
    maxHp,
    atk: o.atk ?? cls.atk,
    skl: o.skl ?? cls.skl,
    spd,
    lck,
    def,
    res,
    move,
    attackRange,
    moved: false,
    alive: true,
    characterId: u.characterId,
    level: 1,
    weaponId: wpn.id,
    accessoryId,
    boss: u.boss,
    faceLeft: u.team === "enemy",
  };
}

export function spawnChapterUnits(
  chapter: ChapterDef,
  rosterStates?: Record<string, RosterUnitState>,
  equipment?: EquipmentMap,
  /** Gaiden formation: character ids filling player slots (order → slot positions). */
  deployedIds?: string[],
  accessories?: AccessoryMap,
): BattleUnit[] {
  const playerSlots = chapter.units.filter((u) => u.team === "player");
  const enemies = chapter.units.filter((u) => u.team !== "player");

  const deployedPlayers: UnitDef[] = (() => {
    if (!deployedIds?.length) return playerSlots;
    return deployedIds.slice(0, playerSlots.length).map((cid, i) => {
      const slot = playerSlots[i] ?? playerSlots[playerSlots.length - 1]!;
      const c = CHARACTERS[cid];
      if (!c) return { ...slot, id: cid, characterId: cid };
      return {
        ...slot,
        id: cid,
        name: c.name,
        classId: rosterStates?.[cid]?.classId ?? c.classId,
        characterId: cid,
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
    });
  })();

  return [...deployedPlayers, ...enemies].map((u) => {
    const base = spawnUnit(u, equipment, accessories);
    const cid = u.characterId ?? (u.team === "player" ? u.id : undefined);
    if (cid && rosterStates?.[cid]) {
      const grown = applyRosterToBattleUnit(base, rosterStates[cid]);
      const wpn = equippedWeapon(grown);
      const withGear = {
        ...grown,
        attackRange: wpn.range,
        weaponId: wpn.id,
        accessoryId: accessories?.[cid] ?? grown.accessoryId,
      };
      return applyAccessoryBonuses(withGear);
    }
    return base;
  });
}

/** Re-apply Gaiden ring/shield bonuses after roster stats overwrite spawn defaults. */
export function applyAccessoryBonuses(unit: BattleUnit): BattleUnit {
  if (!unit.accessoryId) return unit;
  const acc = WEAPONS[unit.accessoryId];
  if (!acc) return unit;
  const wpn = equippedWeapon(unit);
  const cls = CLASSES[unit.classId];
  let { spd, lck, def, res, move, attackRange } = unit;
  if (acc.defBonus) def += acc.defBonus;
  if (acc.resBonus) res += acc.resBonus;
  if (acc.moveBonus) move += acc.moveBonus;
  if (acc.fixSpd != null) spd = acc.fixSpd;
  if (acc.fixLck != null) lck = acc.fixLck;
  if (acc.magicRange && (wpn.magical || cls?.magical)) {
    attackRange = [wpn.range[0], acc.magicRange];
  }
  return { ...unit, spd, lck, def, res, move, attackRange };
}

/** Chebyshev sight cells around living player units (fog of war). */
export function visibleCells(
  map: MapDef,
  units: BattleUnit[],
  sightRange = 3,
): Set<string> {
  const cells = new Set<string>();
  const range = map.sightRange ?? sightRange;
  for (const u of units) {
    if (!u.alive || u.team !== "player") continue;
    for (let dy = -range; dy <= range; dy++) {
      for (let dx = -range; dx <= range; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) > range) continue;
        const x = u.x + dx;
        const y = u.y + dy;
        if (x < 0 || y < 0 || x >= map.width || y >= map.height) continue;
        cells.add(key(x, y));
      }
    }
  }
  return cells;
}

/** Merge current vision into the explored memory set. */
export function revealFog(
  explored: Set<string>,
  visible: Set<string>,
): Set<string> {
  const next = new Set(explored);
  for (const k of visible) next.add(k);
  return next;
}

/** Character ids among chapter player units (for post-battle auto-recruit). */
export function chapterPlayerCharacterIds(chapter: ChapterDef): string[] {
  return chapter.units
    .filter((u) => u.team === "player")
    .map((u) => u.characterId ?? u.id)
    .filter((id) => !!CHARACTERS[id]);
}

export function unitAt(units: BattleUnit[], x: number, y: number): BattleUnit | undefined {
  return units.find((u) => u.alive && u.x === x && u.y === y);
}

const FLYING = new Set([
  "pegasus_knight",
  "falcon_knight",
  "gargoyle",
  "deathgoyle",
  "necrodragon",
  "mogall",
]);

function moveCostFor(unit: BattleUnit, tile: string): number {
  // Gaiden fliers treat all passable terrain as 1 and can cross water/peaks.
  if (FLYING.has(unit.classId)) return 1;
  const group = CLASS_MOVE_GROUP[unit.classId] ?? "infantry";
  const override = GROUP_TILE_COST[group]?.[tile as keyof typeof TILE_MOVE_COST];
  if (override != null) return override;
  return TILE_MOVE_COST[tile as keyof typeof TILE_MOVE_COST] ?? 99;
}

/** Adjacent allied living units (for Gaiden free trade). */
export function adjacentAllies(
  units: BattleUnit[],
  unit: BattleUnit,
): BattleUnit[] {
  return units.filter((u) => {
    if (!u.alive || u.id === unit.id || u.team !== unit.team) return false;
    return Math.abs(u.x - unit.x) + Math.abs(u.y - unit.y) === 1;
  });
}

/** Teleport unit standing on a warp pad if destination is free. */
export function tryWarpPad(
  map: MapDef,
  units: BattleUnit[],
  unit: BattleUnit,
  log: BattleLogEntry[],
  nextId: () => number,
): boolean {
  const warps = map.warps;
  if (!warps) return false;
  const destKey = warps[key(unit.x, unit.y)];
  if (!destKey) return false;
  const [dx, dy] = destKey.split(",").map(Number);
  if (dx == null || dy == null || Number.isNaN(dx) || Number.isNaN(dy)) return false;
  if (!tileAt(map, dx, dy)) return false;
  if (unitAt(units, dx, dy)) {
    log.push({
      id: nextId(),
      text: `${unit.name} 的传送阵出口被占据，无法传送`,
    });
    return false;
  }
  const ox = unit.x;
  const oy = unit.y;
  unit.x = dx;
  unit.y = dy;
  unit.faceLeft = mapFaceLeftAfterMove(unit.faceLeft, unit.team, ox, dx);
  log.push({
    id: nextId(),
    text: `${unit.name} 踏入传送阵：(${ox + 1},${oy + 1}) → (${dx + 1},${dy + 1})`,
  });
  return true;
}

/** BFS move range keyed as "x,y" */
export function computeMoveRange(
  map: MapDef,
  units: BattleUnit[],
  unit: BattleUnit,
): Set<string> {
  const blocked = new Set(
    units.filter((u) => u.alive && u.id !== unit.id).map((u) => key(u.x, u.y)),
  );
  const best = new Map<string, number>();
  const q: { x: number; y: number; left: number }[] = [
    { x: unit.x, y: unit.y, left: unit.move },
  ];
  best.set(key(unit.x, unit.y), unit.move);
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  const flying = FLYING.has(unit.classId);

  while (q.length) {
    const cur = q.pop()!;
    for (const [dx, dy] of dirs) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      const tile = tileAt(map, nx, ny);
      if (!tile) continue;
      const cost = moveCostFor(unit, tile);
      if (!flying && cost >= 99) continue;
      const nk = key(nx, ny);
      if (blocked.has(nk)) {
        const other = unitAt(units, nx, ny);
        if (other && other.team !== unit.team) continue;
        // allies: can pass through but not stop — handle by not adding as destination later
      }
      const left = cur.left - cost;
      if (left < 0) continue;
      const prev = best.get(nk);
      if (prev !== undefined && prev >= left) continue;
      best.set(nk, left);
      q.push({ x: nx, y: ny, left });
    }
  }

  const result = new Set<string>();
  for (const k of best.keys()) {
    const { x, y } = parseKey(k);
    const occ = unitAt(units, x, y);
    if (occ && occ.id !== unit.id) continue;
    result.add(k);
  }
  return result;
}

export function computeAttackCells(
  map: MapDef,
  units: BattleUnit[],
  unit: BattleUnit,
  fromX = unit.x,
  fromY = unit.y,
): Set<string> {
  const [minR, maxR] = unit.attackRange;
  const cells = new Set<string>();
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      const d = Math.abs(x - fromX) + Math.abs(y - fromY);
      if (d < minR || d > maxR) continue;
      const foe = unitAt(units, x, y);
      if (foe && foe.team !== unit.team && foe.alive) cells.add(key(x, y));
    }
  }
  return cells;
}

const HEAL_CLASSES = new Set(["cleric", "saint", "priestess", "princess"]);

export function canHeal(unit: BattleUnit): boolean {
  if (HEAL_CLASSES.has(unit.classId)) return true;
  const wpn = equippedWeapon(unit);
  return (
    wpn.id === "heal_ring" ||
    wpn.id === "recover" ||
    wpn.id === "physic" ||
    wpn.id === "fortify" ||
    wpn.id === "warp" ||
    wpn.id === "angel" ||
    wpn.id === "seraphim"
  );
}

/** Gaiden: casting magic spends caster HP. */
export function payMagicCost(
  caster: BattleUnit,
  log: BattleLogEntry[],
  nextId: () => number,
): boolean {
  const wpn = equippedWeapon(caster);
  const cost = wpn.hpCost ?? 0;
  if (cost <= 0) return true;
  if (caster.hp <= cost) {
    log.push({ id: nextId(), text: `${caster.name} HP 不足，无法咏唱 ${wpn.name}` });
    return false;
  }
  caster.hp -= cost;
  log.push({ id: nextId(), text: `${caster.name} 咏唱 ${wpn.name}（−${cost} HP）` });
  return true;
}

/** Adjacent / in-range wounded allies. */
export function computeHealCells(
  map: MapDef,
  units: BattleUnit[],
  unit: BattleUnit,
  fromX = unit.x,
  fromY = unit.y,
): Set<string> {
  if (!canHeal(unit)) return new Set();
  const wpn = equippedWeapon(unit);
  // Gaiden Physic / Fortify: long-range white magic; Warp: adjacent ally.
  const [minR, maxR] =
    wpn.id === "physic" || wpn.id === "fortify" || wpn.id === "warp"
      ? wpn.range
      : unit.attackRange;
  const cells = new Set<string>();
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      const d = Math.abs(x - fromX) + Math.abs(y - fromY);
      if (d < minR || d > maxR) continue;
      const ally = unitAt(units, x, y);
      if (!ally || ally.team !== unit.team || !ally.alive || ally.id === unit.id) continue;
      // Warp targets any living ally; heals need wounds
      if (wpn.id === "warp" || ally.hp < ally.maxHp) cells.add(key(x, y));
    }
  }
  return cells;
}

/** Gaiden Recover/Physic: restore (user's atk/mag) HP. */
export function healAmount(healer: BattleUnit): number {
  const wpn = equippedWeapon(healer);
  if (wpn.id === "heal_ring") return Math.max(10, Math.floor(healer.atk * 0.5) + 5);
  // Recover / Physic / Fortify: heal = caster's strength/magic
  return Math.max(1, healer.atk);
}

export function resolveHeal(
  healer: BattleUnit,
  target: BattleUnit,
  log: BattleLogEntry[],
  nextId: () => number,
): void {
  if (!payMagicCost(healer, log, nextId)) return;
  const amount = healAmount(healer);
  const before = target.hp;
  target.hp = Math.min(target.maxHp, target.hp + amount);
  log.push({
    id: nextId(),
    text: `${healer.name} 治疗 ${target.name}，恢复 ${target.hp - before}`,
  });
}

/** Gaiden Fortify: heal all wounded allies in range. */
export function resolveFortify(
  healer: BattleUnit,
  units: BattleUnit[],
  map: MapDef,
  log: BattleLogEntry[],
  nextId: () => number,
): void {
  const wpn = equippedWeapon(healer);
  if (wpn.id !== "fortify") {
    return;
  }
  if (!payMagicCost(healer, log, nextId)) return;
  const amount = healAmount(healer);
  const cells = computeHealCells(map, units, healer);
  for (const k of cells) {
    const { x, y } = parseKey(k);
    const ally = unitAt(units, x, y);
    if (!ally || !ally.alive) continue;
    const before = ally.hp;
    ally.hp = Math.min(ally.maxHp, ally.hp + amount);
    if (ally.hp > before) {
      log.push({
        id: nextId(),
        text: `${healer.name} 的群体治愈恢复了 ${ally.name} ${ally.hp - before}`,
      });
    }
  }
}

export function equippedWeapon(unit: BattleUnit): ReturnType<typeof weaponForClass> {
  if (unit.weaponId && WEAPONS[unit.weaponId]) return WEAPONS[unit.weaponId]!;
  return weaponForClass(unit.classId);
}

export function hitRate(attacker: BattleUnit, defender: BattleUnit, tile: TileKind): number {
  const wpn = equippedWeapon(attacker);
  const avoid = defender.spd * 2 + defender.lck + TILE_AVOID[tile];
  const hit = attacker.skl * 2 + attacker.lck + wpn.hit;
  return Math.max(5, Math.min(100, hit - avoid));
}

const TERROR_CLASSES = new Set([
  "necrodragon",
  "gargoyle",
  "deathgoyle",
  "mogall",
  "revenant",
  "bonewalker",
  "witch",
  "cantor",
]);

/** NES Gaiden: Jedah only takes damage on player turns 4, 8, 12, … */
export function isJedahUnit(unit: BattleUnit): boolean {
  return (
    !!unit.boss &&
    (unit.name === "杰达" || unit.characterId === "jedah")
  );
}

/** True when Jedah's barrier is active (no damage this turn). */
export function jedahBarrierUp(unit: BattleUnit, playerTurn: number): boolean {
  if (!isJedahUnit(unit)) return false;
  // playerTurn <= 0: autoplay / unspecified — do not soft-lock clears.
  if (playerTurn <= 0) return false;
  return playerTurn % 4 !== 0;
}

/** NES Gaiden final boss. */
export function isDumaUnit(unit: BattleUnit): boolean {
  return !!unit.boss && (unit.name === "杜马" || unit.characterId === "duma");
}

/** Falchion / Nosferatu pierce Duma's seal when HP < 52. */
export function piercesDumaSeal(weaponId: string): boolean {
  return weaponId === "falchion" || weaponId === "nosferatu";
}

/**
 * When Duma's HP is already below 52 at combat start, non-pierce attacks
 * are sealed (deal nothing; attacker still suffers the counter).
 */
export function dumaAttackSealed(
  defender: BattleUnit,
  weaponId: string,
): boolean {
  if (!isDumaUnit(defender)) return false;
  if (defender.hp >= 52) return false;
  return !piercesDumaSeal(weaponId);
}

export function forecastDamage(
  attacker: BattleUnit,
  defender: BattleUnit,
  map: MapDef,
  playerTurn = 0,
): { dmg: number; hit: number; crit: number; double: boolean; weaponName?: string } {
  const tile = tileAt(map, defender.x, defender.y) ?? "plains";
  const defBonus = TILE_DEF_BONUS[tile];
  const wpn = equippedWeapon(attacker);
  const magical = wpn.magical || !!CLASSES[attacker.classId]?.magical;
  const defAcc = defender.accessoryId ? WEAPONS[defender.accessoryId] : undefined;
  let defStat = defender.def + defBonus;
  if (defAcc?.terrorDefBonus && TERROR_CLASSES.has(attacker.classId)) {
    defStat += defAcc.terrorDefBonus;
  }
  const mitigation = magical ? defender.res : defStat;
  const falconSlayer =
    attacker.classId === "falcon_knight" && TERROR_CLASSES.has(defender.classId);
  const isEff =
    !!wpn.effectiveVs?.includes(defender.classId) ||
    (wpn.id === "falchion" && !!defender.boss) ||
    falconSlayer;
  // Lightning Sword: mt-only vs res. Nosferatu / Medusa handled in resolve.
  // Gaiden effective weapons deal atk + 3×mt − def (mt counted thrice).
  const atkStat = wpn.ignoreAtk ? 0 : attacker.atk;
  const effMt = isEff ? wpn.mt * 3 : wpn.mt;
  const raw = Math.max(0, atkStat + effMt - mitigation);
  const defCls = CLASSES[defender.classId];
  const taken = magical
    ? (defCls?.magTaken ?? 1)
    : (defCls?.physTaken ?? 1);
  // Effective weapons / Falcon Knight Slayer ignore monster damage reduction.
  const mult = isEff ? 1 : taken;
  let dmg = Math.max(0, Math.floor(raw * mult));
  if (wpn.setHpToOne) {
    dmg = defender.hp <= 1 ? defender.hp : Math.max(0, defender.hp - 1);
  } else if (dmg < 1 && !wpn.drain) {
    dmg = 1;
  }
  if (wpn.drain && dmg < 1) dmg = Math.max(1, attacker.atk - defender.res);
  // NES Gaiden Jedah: barrier blocks all damage except every 4th turn (cap 1).
  if (jedahBarrierUp(defender, playerTurn)) {
    dmg = 0;
  } else if (
    playerTurn > 0 &&
    isJedahUnit(defender) &&
    dmg > 0 &&
    !wpn.setHpToOne
  ) {
    dmg = 1;
  }
  // NES Gaiden Duma: when HP < 52, only Falchion / Nosferatu deal damage.
  if (dumaAttackSealed(defender, wpn.id)) {
    dmg = 0;
  }
  let hit = hitRate(attacker, defender, tile);
  // Hexlock Shield: enemy black magic hits at 10%
  if (defAcc?.passive === "hexlock" && magical) {
    hit = Math.min(hit, 10);
  }
  let crit = Math.max(0, attacker.skl - defender.lck + wpn.crit);
  // Prayer Ring: 100% crit when HP ≤ 50%
  const atkAcc = attacker.accessoryId ? WEAPONS[attacker.accessoryId] : undefined;
  if (atkAcc?.passive === "prayer" && attacker.hp * 2 <= attacker.maxHp) {
    crit = 100;
  }
  // Weapon weight lowers attack speed (Gaiden AS = spd − weight).
  const atkAs = attacker.spd - weaponWeight(wpn);
  const defWpn = equippedWeapon(defender);
  const defAs = defender.spd - weaponWeight(defWpn);
  const double = atkAs >= defAs + 4;
  return { dmg, hit, crit, double, weaponName: wpn.name };
}

/** Explicit weight, else Gaiden-ish defaults by weapon kind. */
function weaponWeight(wpn: { weight?: number; kind: string; mt: number }): number {
  if (wpn.weight != null) return wpn.weight;
  switch (wpn.kind) {
    case "axe":
      return 3 + Math.floor(wpn.mt / 6);
    case "lance":
      return 2 + Math.floor(wpn.mt / 8);
    case "bow":
      return 1 + Math.floor(wpn.mt / 8);
    case "sword":
      return Math.floor(wpn.mt / 10);
    case "magic":
      return 0;
    default:
      return 0;
  }
}

/**
 * Gaiden-ish kill EXP: base from relative level + foe bulk, boss bonus.
 * Clamped so early maps still reward ~25–40 and late maps don't soft-cap at 1.
 */
export function killExpAmount(attacker: BattleUnit, defender: BattleUnit): number {
  const aLv = attacker.level ?? 1;
  const dLv = defender.level ?? Math.max(1, Math.floor((defender.maxHp ?? 20) / 6));
  let amount = 31 + (dLv - aLv) * 2 + Math.floor((defender.maxHp ?? 20) / 5);
  if (defender.boss) amount += 20;
  if (CLASSES[defender.classId]?.physTaken != null || CLASSES[defender.classId]?.magTaken != null) {
    amount += 5; // terrors / monsters
  }
  return Math.max(8, Math.min(52, amount));
}

/**
 * Gaiden combat participation EXP when the foe survives.
 * Roughly ~⅓ of a kill, scaled by damage dealt vs foe max HP.
 */
export function combatExpAmount(
  attacker: BattleUnit,
  defender: BattleUnit,
  damageDealt: number,
): number {
  if (damageDealt <= 0) return 0;
  const kill = killExpAmount(attacker, defender);
  const portion = Math.min(1, damageDealt / Math.max(1, defender.maxHp));
  return Math.max(1, Math.min(18, Math.floor(kill * 0.28 * (0.5 + portion))));
}

const WHITEWINGS = new Set(["palla", "catria", "est"]);

/** Gaiden Triangle Attack: all three Whitewings adjacent to the same foe → guaranteed crit. */
export function triangleAttackReady(
  units: BattleUnit[],
  attacker: BattleUnit,
  defender: BattleUnit,
): boolean {
  const atkId = attacker.characterId ?? attacker.id;
  if (!WHITEWINGS.has(atkId) || attacker.team !== "player") return false;
  const sisters = units.filter((u) => {
    if (!u.alive || u.team !== "player") return false;
    const cid = u.characterId ?? u.id;
    return WHITEWINGS.has(cid);
  });
  if (sisters.length < 3) return false;
  return sisters.every((u) => {
    const dist = Math.abs(u.x - defender.x) + Math.abs(u.y - defender.y);
    return dist === 1;
  });
}

/** Outcome of the attacker's first strike (for NES damage / MISS / CRT popups). */
export type StrikeResult = {
  miss: boolean;
  crit: boolean;
  dmg: number;
  sealed?: boolean;
};

export function resolveAttack(
  attacker: BattleUnit,
  defender: BattleUnit,
  map: MapDef,
  log: BattleLogEntry[],
  nextId: () => number,
  allUnits?: BattleUnit[],
  playerTurn = 0,
): StrikeResult {
  const paid = new Set<string>();
  const roster = allUnits ?? [attacker, defender];
  const triangle = triangleAttackReady(roster, attacker, defender);
  if (triangle) {
    log.push({ id: nextId(), text: "白骑士的三角形攻击！" });
  }
  let primary: StrikeResult | null = null;
  const recordPrimary = (r: StrikeResult) => {
    if (!primary) primary = r;
  };
  const strike = (a: BattleUnit, d: BattleUnit, forceCrit = false) => {
    if (!a.alive || !d.alive) return;
    const isPrimary = a.id === attacker.id && d.id === defender.id && !primary;
    const wpn = equippedWeapon(a);
    if ((wpn.hpCost ?? 0) > 0 && !paid.has(a.id)) {
      if (!payMagicCost(a, log, nextId)) return;
      paid.add(a.id);
      if (!a.alive || a.hp <= 0) {
        a.alive = false;
        a.hp = 0;
        log.push({ id: nextId(), text: `${a.name} 因咏唱力竭倒下` });
        return;
      }
    }
    // Gaiden Expel: remove terror units from the map
    if (wpn.expelTerrors) {
      if (!TERROR_CLASSES.has(d.classId)) {
        log.push({ id: nextId(), text: `${wpn.name} 对 ${d.name} 无效` });
        if (isPrimary) recordPrimary({ miss: true, crit: false, dmg: 0 });
        return;
      }
      d.hp = 0;
      d.alive = false;
      log.push({ id: nextId(), text: `${a.name} 以${wpn.name}驱散了 ${d.name}` });
      if (isPrimary) recordPrimary({ miss: false, crit: false, dmg: 99 });
      return;
    }
    if (jedahBarrierUp(d, playerTurn)) {
      log.push({
        id: nextId(),
        text: `${d.name} 的结界挡下了攻击！（每第4回合才可伤害）`,
      });
      if (isPrimary) recordPrimary({ miss: true, crit: false, dmg: 0 });
      return;
    }
    const { dmg, hit, crit } = forecastDamage(a, d, map, playerTurn);
    const roll = Math.random() * 100;
    if (!forceCrit && roll > hit) {
      log.push({ id: nextId(), text: `${a.name} 未命中 ${d.name}` });
      if (isPrimary) recordPrimary({ miss: true, crit: false, dmg: 0 });
      return;
    }
    let final = dmg;
    let didCrit = false;
    if (!wpn.setHpToOne && (forceCrit || Math.random() * 100 < crit)) {
      final *= 2;
      didCrit = true;
      log.push({
        id: nextId(),
        text: forceCrit
          ? `${a.name} 三角形攻击暴击！对 ${d.name} 造成 ${final}`
          : `${a.name} 暴击！对 ${d.name} 造成 ${final}`,
      });
    } else if (wpn.setHpToOne) {
      log.push({
        id: nextId(),
        text:
          d.hp <= 1
            ? `${a.name} 的${wpn.name}杀死了 ${d.name}`
            : `${a.name} 的${wpn.name}将 ${d.name} 逼至濒死`,
      });
    } else {
      log.push({ id: nextId(), text: `${a.name} 攻击 ${d.name}，造成 ${final}` });
    }
    if (isPrimary) recordPrimary({ miss: false, crit: didCrit, dmg: final });
    d.hp = Math.max(0, d.hp - final);
    if (wpn.drain && final > 0 && a.alive) {
      const before = a.hp;
      a.hp = Math.min(a.maxHp, a.hp + final);
      if (a.hp > before) {
        log.push({
          id: nextId(),
          text: `${a.name} 吸取了 ${a.hp - before} HP`,
        });
      }
    }
    if (wpn.selfHurt && a.alive) {
      const chance = Math.max(0, 21 - (a.lck ?? 0));
      if (Math.random() * 100 < chance) {
        const recoil = Math.max(1, Math.floor(final / 2));
        a.hp = Math.max(0, a.hp - recoil);
        log.push({
          id: nextId(),
          text: `${a.name} 被影之剑反噬，受到 ${recoil}`,
        });
        if (a.hp <= 0) {
          a.alive = false;
          log.push({ id: nextId(), text: `${a.name} 因反噬倒下` });
        }
      }
    }
    if (d.hp <= 0) {
      d.alive = false;
      log.push({ id: nextId(), text: `${d.name} 被击败` });
    }
  };

  const atkWpn = equippedWeapon(attacker);
  const sealed = dumaAttackSealed(defender, atkWpn.id);
  if (sealed) {
    log.push({
      id: nextId(),
      text: `${attacker.name} 的攻击被封印了！（杜马 HP<52 需法尔西昂／リザイア）`,
    });
    // Sealed strikes deal nothing, but Duma still counters.
    if (defender.alive && attacker.alive) {
      const dist =
        Math.abs(attacker.x - defender.x) + Math.abs(attacker.y - defender.y);
      const [minR, maxR] = defender.attackRange;
      if (dist >= minR && dist <= maxR) strike(defender, attacker);
    }
    return { miss: true, crit: false, dmg: 0, sealed: true };
  }

  const { double } = forecastDamage(attacker, defender, map, playerTurn);
  strike(attacker, defender, triangle);
  if (defender.alive && attacker.alive) {
    const dist = Math.abs(attacker.x - defender.x) + Math.abs(attacker.y - defender.y);
    const [minR, maxR] = defender.attackRange;
    if (dist >= minR && dist <= maxR) strike(defender, attacker);
  }
  if (attacker.alive && defender.alive && double) strike(attacker, defender, triangle);
  return primary ?? { miss: false, crit: false, dmg: 0 };
}

export function checkPhaseEnd(
  units: BattleUnit[],
  phase: Phase,
  map?: MapDef,
): Phase {
  if (phase === "victory" || phase === "defeat") return phase;
  const players = units.filter((u) => u.team === "player" && u.alive);
  const enemies = units.filter((u) => u.team === "enemy" && u.alive);
  // Gaiden: lord death (Alm / Celica) ends the battle in defeat
  const lordFallen = units.some(
    (u) =>
      u.team === "player" &&
      !u.alive &&
      (u.characterId === "alm" || u.characterId === "celica"),
  );
  if (lordFallen || players.length === 0) return "defeat";

  const kind = map?.objectiveKind ?? "rout";
  if (kind === "boss") {
    const bosses = units.filter((u) => u.team === "enemy" && u.boss);
    if (bosses.length && bosses.every((b) => !b.alive)) return "victory";
    // fallback: if no boss flagged, rout
    if (!bosses.length && enemies.length === 0) return "victory";
    return phase;
  }
  if (kind === "seize" && map?.seizeKey) {
    // Gaiden: standing on the throne is not enough — the lord must Seize
    // via the 占领 command (BattleView). Routing all foes still clears.
    if (enemies.length === 0) return "victory";
    return phase;
  }
  if (enemies.length === 0) return "victory";
  return phase;
}

/** True if this living player unit is Alm or Celica. */
export function isLordUnit(unit: BattleUnit): boolean {
  return (
    unit.team === "player" &&
    unit.alive &&
    (unit.characterId === "alm" || unit.characterId === "celica")
  );
}

/** Gaiden Seize: lord standing on the seize throne tile. */
export function canLordSeize(unit: BattleUnit, map: MapDef): boolean {
  if (map.objectiveKind !== "seize" || !map.seizeKey) return false;
  if (!isLordUnit(unit)) return false;
  return `${unit.x},${unit.y}` === map.seizeKey;
}

export function resetMoved(units: BattleUnit[], team: "player" | "enemy"): void {
  for (const u of units) {
    if (u.team === team && u.alive) u.moved = false;
  }
}

/**
 * Gaiden fort/shrine heal at the start of a team's phase:
 * units standing on fort/shrine recover ~10% max HP (min 5).
 */
export function applyPhaseTerrainHeal(
  map: MapDef,
  units: BattleUnit[],
  team: "player" | "enemy",
  log: BattleLogEntry[],
  nextId: () => number,
): void {
  for (const u of units) {
    if (!u.alive || u.team !== team || u.hp >= u.maxHp) continue;
    const tile = tileAt(map, u.x, u.y);
    if (tile !== "fort" && tile !== "shrine") continue;
    const amount = Math.max(5, Math.floor(u.maxHp / 10));
    const before = u.hp;
    u.hp = Math.min(u.maxHp, u.hp + amount);
    if (u.hp > before) {
      log.push({
        id: nextId(),
        text: `${u.name} 在${tile === "fort" ? "堡垒" : "神殿"}恢复了 ${u.hp - before} HP`,
      });
    }
  }
}

/** Gaiden swamp/bog: −5 HP at phase start (cannot kill — leave at 1). */
export function applyPhaseTerrainHazard(
  map: MapDef,
  units: BattleUnit[],
  team: "player" | "enemy",
  log: BattleLogEntry[],
  nextId: () => number,
): void {
  for (const u of units) {
    if (!u.alive || u.team !== team) continue;
    const tile = tileAt(map, u.x, u.y);
    if (tile !== "swamp") continue;
    if (FLYING.has(u.classId)) continue;
    const before = u.hp;
    u.hp = Math.max(1, u.hp - 5);
    if (u.hp < before) {
      log.push({
        id: nextId(),
        text: `${u.name} 在沼泽中受到 ${before - u.hp} 点伤害`,
      });
    }
  }
}

/** All empty passable tiles (for Rewarp). */
export function emptyPassableCells(map: MapDef, units: BattleUnit[]): Set<string> {
  const occupied = new Set(units.filter((u) => u.alive).map((u) => key(u.x, u.y)));
  const cells = new Set<string>();
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      const t = tileAt(map, x, y);
      if (!t) continue;
      const cost = TILE_MOVE_COST[t] ?? 1;
      if (cost >= 99) continue;
      const k = key(x, y);
      if (occupied.has(k)) continue;
      cells.add(k);
    }
  }
  return cells;
}

const REGEN_PASSIVES = new Set(["regen", "angel", "mage", "prayer", "speed"]);

/** Rings / blessed gear / Saint aura at the start of a team's phase. */
export function applyRingPassives(
  units: BattleUnit[],
  team: "player" | "enemy",
  log: BattleLogEntry[],
  nextId: () => number,
): void {
  for (const u of units) {
    if (!u.alive || u.team !== team) continue;
    if (u.accessoryId) {
      const ring = WEAPONS[u.accessoryId];
      if (ring && (REGEN_PASSIVES.has(ring.passive ?? "") || ring.phaseRegen) && u.hp < u.maxHp) {
        const amount = ring.passiveAmount ?? ring.phaseRegen ?? 5;
        const before = u.hp;
        u.hp = Math.min(u.maxHp, u.hp + amount);
        if (u.hp > before) {
          log.push({
            id: nextId(),
            text: `${u.name} 的${ring.name}恢复了 ${u.hp - before} HP`,
          });
        }
      }
    }
    const wpn = equippedWeapon(u);
    if (wpn.phaseRegen && u.hp < u.maxHp) {
      const before = u.hp;
      u.hp = Math.min(u.maxHp, u.hp + wpn.phaseRegen);
      if (u.hp > before) {
        log.push({
          id: nextId(),
          text: `${u.name} 的${wpn.name}恢复了 ${u.hp - before} HP`,
        });
      }
    }
    // NES Gaiden Duma: recovers 5 HP at phase start (40 if critically low).
    if (isDumaUnit(u) && u.hp < u.maxHp) {
      const amount = u.hp < 20 ? 40 : 5;
      const before = u.hp;
      u.hp = Math.min(u.maxHp, u.hp + amount);
      if (u.hp > before) {
        log.push({
          id: nextId(),
          text: `${u.name} 恢复了 ${u.hp - before} HP`,
        });
      }
    }
    // Gaiden Saint: adjacent allies gain 5 HP at phase start
    if (u.classId === "saint") {
      const dirs = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ];
      for (const [dx, dy] of dirs) {
        const ally = unitAt(units, u.x + dx, u.y + dy);
        if (!ally || !ally.alive || ally.team !== team || ally.hp >= ally.maxHp) continue;
        const before = ally.hp;
        ally.hp = Math.min(ally.maxHp, ally.hp + 5);
        if (ally.hp > before) {
          log.push({
            id: nextId(),
            text: `${u.name} 的圣光治愈了 ${ally.name} ${ally.hp - before}`,
          });
        }
      }
    }
  }
}

/**
 * Gaiden witches can warp onto empty tiles adjacent to a player, then attack.
 * Returns candidate landing keys (may be empty).
 */
export function witchWarpCells(
  map: MapDef,
  units: BattleUnit[],
  witch: BattleUnit,
): Set<string> {
  const cells = new Set<string>();
  if (witch.classId !== "witch") return cells;
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  for (const p of units.filter((u) => u.team === "player" && u.alive)) {
    for (const [dx, dy] of dirs) {
      const x = p.x + dx;
      const y = p.y + dy;
      const tile = tileAt(map, x, y);
      if (!tile) continue;
      if (unitAt(units, x, y)) continue;
      // Witches can land on any non-blocked tile (including water).
      cells.add(key(x, y));
    }
  }
  return cells;
}

/**
 * Cantors may summon onto an adjacent empty tile once per turn
 * when fewer than 2 summons already exist for this cantor id prefix.
 * Gaiden Conjure progression: Revenant → Bonewalker → Gargoyle → Necrodragon.
 */
export function cantorSummonSpot(
  map: MapDef,
  units: BattleUnit[],
  cantor: BattleUnit,
): { x: number; y: number } | null {
  if (cantor.classId !== "cantor") return null;
  const existing = units.filter(
    (u) => u.alive && u.id.startsWith(`summon-${cantor.id}-`),
  ).length;
  if (existing >= 2) return null;
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  for (const [dx, dy] of dirs) {
    const x = cantor.x + dx;
    const y = cantor.y + dy;
    const tile = tileAt(map, x, y);
    if (!tile || TILE_MOVE_COST[tile] >= 99) continue;
    if (unitAt(units, x, y)) continue;
    return { x, y };
  }
  return null;
}

/** Pick Gaiden conjure class from map / cantor strength. */
export function conjureClassFor(map: MapDef, cantor: BattleUnit): string {
  const id = map.id;
  if (cantor.boss || id.includes("final") || id.includes("duma-temple-6")) {
    return CLASSES.necrodragon ? "necrodragon" : "gargoyle";
  }
  if (
    id.includes("duma-tower") ||
    id.includes("duma-temple") ||
    id.includes("dragons-maw") ||
    id.includes("nuibaba")
  ) {
    return CLASSES.gargoyle ? "gargoyle" : "bonewalker";
  }
  if (id.includes("mire") || id.includes("dolth") || id.includes("fear")) {
    return CLASSES.bonewalker ? "bonewalker" : "revenant";
  }
  return CLASSES.revenant ? "revenant" : "mogall";
}

export function makeCantorSummon(
  cantor: BattleUnit,
  x: number,
  y: number,
  serial: number,
  map?: MapDef,
): BattleUnit {
  const classId = map ? conjureClassFor(map, cantor) : "revenant";
  const cls = CLASSES[classId] ?? CLASSES.mogall ?? CLASSES.gargoyle!;
  const names: Record<string, string> = {
    revenant: "尸兵召唤",
    bonewalker: "骨兵召唤",
    gargoyle: "石像鬼召唤",
    necrodragon: "死灵龙召唤",
    mogall: "魔球召唤",
  };
  const hpScale = cantor.boss ? 0.85 : 0.7;
  return {
    id: `summon-${cantor.id}-${serial}`,
    name: names[cls.id] ?? "召唤物",
    classId: cls.id,
    team: "enemy",
    x,
    y,
    hp: Math.max(10, Math.floor(cls.maxHp * hpScale)),
    maxHp: Math.max(10, Math.floor(cls.maxHp * hpScale)),
    atk: Math.max(5, cls.atk - (cantor.boss ? 2 : 4)),
    skl: cls.skl,
    spd: cls.spd,
    lck: 0,
    def: Math.max(2, cls.def - 2),
    res: cls.res,
    move: cls.move,
    attackRange: cls.attackRange,
    moved: true,
    alive: true,
    level: 1,
    weaponId: weaponForClass(cls.id).id,
    faceLeft: true,
  };
}

/** Gaiden: summons vanish when their cantor falls. */
export function dismissCantorSummons(
  units: BattleUnit[],
  fallenCantorId: string,
  log: BattleLogEntry[],
  nextId: () => number,
): void {
  for (const u of units) {
    if (!u.alive || !u.id.startsWith(`summon-${fallenCantorId}-`)) continue;
    u.alive = false;
    u.hp = 0;
    log.push({ id: nextId(), text: `${u.name} 随召唤者消散了` });
  }
}

/** Enemy AI: witches warp, cantors may summon, others move/attack. */
export function planEnemyTurn(
  map: MapDef,
  units: BattleUnit[],
): {
  unitId: string;
  x: number;
  y: number;
  attackId?: string;
  warped?: boolean;
  summon?: BattleUnit;
}[] {
  const actions: {
    unitId: string;
    x: number;
    y: number;
    attackId?: string;
    warped?: boolean;
    summon?: BattleUnit;
  }[] = [];
  const snapshot = units.map((u) => ({ ...u }));
  let summonSerial = 0;

  for (const enemy of snapshot.filter((u) => u.team === "enemy" && u.alive)) {
    const live = snapshot.filter((u) => u.alive);

    // Cantor: try summon before moving if no immediate kill available from stay.
    if (enemy.classId === "cantor") {
      const stayAtk = computeAttackCells(map, live, enemy);
      if (!stayAtk.size) {
        const spot = cantorSummonSpot(map, live, enemy);
        if (spot) {
          summonSerial += 1;
          const summoned = makeCantorSummon(enemy, spot.x, spot.y, summonSerial, map);
          actions.push({
            unitId: enemy.id,
            x: enemy.x,
            y: enemy.y,
            summon: summoned,
          });
          snapshot.push({ ...summoned });
          enemy.moved = true;
          continue;
        }
      }
    }

    const moves = new Set(computeMoveRange(map, live, enemy));
    let warped = false;
    if (enemy.classId === "witch") {
      for (const wk of witchWarpCells(map, live, enemy)) moves.add(wk);
    }

    let best: {
      x: number;
      y: number;
      score: number;
      attackId?: string;
      warped?: boolean;
    } | null = null;

    const warpSet =
      enemy.classId === "witch" ? witchWarpCells(map, live, enemy) : new Set<string>();

    for (const mk of moves) {
      const { x, y } = parseKey(mk);
      const temp = { ...enemy, x, y };
      const attacks = computeAttackCells(map, live, temp, x, y);
      const isWarp = warpSet.has(mk);
      if (attacks.size) {
        for (const ak of attacks) {
          const { x: ax, y: ay } = parseKey(ak);
          const foe = unitAt(live, ax, ay)!;
          const { dmg, hit } = forecastDamage(temp, foe, map);
          let score =
            dmg * (hit / 100) * 10 + (20 - Math.abs(x - foe.x) - Math.abs(y - foe.y));
          if (isWarp) score += 8; // prefer Gaiden-style witch ambush
          if (!best || score > best.score) {
            best = { x, y, score, attackId: foe.id, warped: isWarp };
          }
        }
      } else {
        const players = live.filter((u) => u.team === "player");
        let nearest = 999;
        for (const p of players) {
          nearest = Math.min(nearest, Math.abs(x - p.x) + Math.abs(y - p.y));
        }
        const score = 100 - nearest + (isWarp ? 5 : 0);
        if (!best || score > best.score) best = { x, y, score, warped: isWarp };
      }
    }

    if (!best) best = { x: enemy.x, y: enemy.y, score: 0 };
    warped = !!best.warped;
    actions.push({
      unitId: enemy.id,
      x: best.x,
      y: best.y,
      attackId: best.attackId,
      warped,
    });
    const real = snapshot.find((u) => u.id === enemy.id)!;
    const fromX = real.x;
    real.x = best.x;
    real.y = best.y;
    real.moved = true;
    real.faceLeft = mapFaceLeftAfterMove(real.faceLeft, real.team, fromX, best.x);
  }
  return actions;
}

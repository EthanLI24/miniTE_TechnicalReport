import { CHARACTERS } from "../data/characters";
import { CLASSES, TILE_AVOID, TILE_DEF_BONUS, TILE_MOVE_COST } from "../data/classes";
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
  const weaponId =
    (cid && equipment?.[cid]) ||
    (cid === "alm" ? "falchion" : undefined) ||
    weaponForClass(u.classId).id;
  const wpn = WEAPONS[weaponId] ?? weaponForClass(u.classId);
  const accessoryId = cid ? accessories?.[cid] : undefined;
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
    spd: o.spd ?? cls.spd,
    lck: o.lck ?? cls.lck,
    def: o.def ?? cls.def,
    res: o.res ?? cls.res,
    move: cls.move,
    attackRange: wpn.range,
    moved: false,
    alive: true,
    characterId: u.characterId,
    level: 1,
    weaponId: wpn.id,
    accessoryId,
    boss: u.boss,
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
      return {
        ...grown,
        attackRange: wpn.range,
        weaponId: wpn.id,
        accessoryId: accessories?.[cid] ?? grown.accessoryId,
      };
    }
    return base;
  });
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
  return TILE_MOVE_COST[tile as keyof typeof TILE_MOVE_COST] ?? 99;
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
  return wpn.id === "heal_ring" || wpn.id === "recover" || wpn.id === "angel";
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
  const [minR, maxR] = unit.attackRange;
  const cells = new Set<string>();
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      const d = Math.abs(x - fromX) + Math.abs(y - fromY);
      if (d < minR || d > maxR) continue;
      const ally = unitAt(units, x, y);
      if (
        ally &&
        ally.team === unit.team &&
        ally.alive &&
        ally.id !== unit.id &&
        ally.hp < ally.maxHp
      ) {
        cells.add(key(x, y));
      }
    }
  }
  return cells;
}

export function resolveHeal(
  healer: BattleUnit,
  target: BattleUnit,
  log: BattleLogEntry[],
  nextId: () => number,
): void {
  if (!payMagicCost(healer, log, nextId)) return;
  const wpn = equippedWeapon(healer);
  const base = wpn.id === "recover" ? 18 : 10;
  const amount = Math.max(base, Math.floor(healer.atk * 0.8) + 5);
  const before = target.hp;
  target.hp = Math.min(target.maxHp, target.hp + amount);
  log.push({
    id: nextId(),
    text: `${healer.name} 治疗 ${target.name}，恢复 ${target.hp - before}`,
  });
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

export function forecastDamage(
  attacker: BattleUnit,
  defender: BattleUnit,
  map: MapDef,
): { dmg: number; hit: number; crit: number; double: boolean; weaponName?: string } {
  const tile = tileAt(map, defender.x, defender.y) ?? "plains";
  const defBonus = TILE_DEF_BONUS[tile];
  const wpn = equippedWeapon(attacker);
  const magical = wpn.magical || !!CLASSES[attacker.classId]?.magical;
  const mitigation = magical ? defender.res : defender.def + defBonus;
  const eff =
    wpn.effectiveVs?.includes(defender.classId) ||
    (wpn.id === "falchion" && defender.boss)
      ? wpn.mt
      : 0;
  const raw = Math.max(0, attacker.atk + wpn.mt + eff - mitigation);
  const defCls = CLASSES[defender.classId];
  const taken = magical
    ? (defCls?.magTaken ?? 1)
    : (defCls?.physTaken ?? 1);
  // Effective weapons (Falchion vs dragons) ignore monster damage reduction.
  const mult = eff > 0 ? 1 : taken;
  const dmg = Math.max(1, Math.floor(raw * mult));
  const hit = hitRate(attacker, defender, tile);
  const crit = Math.max(0, attacker.skl - defender.lck + wpn.crit);
  const double = attacker.spd >= defender.spd + 4;
  return { dmg, hit, crit, double, weaponName: wpn.name };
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

export function resolveAttack(
  attacker: BattleUnit,
  defender: BattleUnit,
  map: MapDef,
  log: BattleLogEntry[],
  nextId: () => number,
): void {
  const paid = new Set<string>();
  const strike = (a: BattleUnit, d: BattleUnit) => {
    if (!a.alive || !d.alive) return;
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
    const { dmg, hit, crit } = forecastDamage(a, d, map);
    const roll = Math.random() * 100;
    if (roll > hit) {
      log.push({ id: nextId(), text: `${a.name} 未命中 ${d.name}` });
      return;
    }
    let final = dmg;
    if (Math.random() * 100 < crit) {
      final *= 2;
      log.push({ id: nextId(), text: `${a.name} 暴击！对 ${d.name} 造成 ${final}` });
    } else {
      log.push({ id: nextId(), text: `${a.name} 攻击 ${d.name}，造成 ${final}` });
    }
    d.hp = Math.max(0, d.hp - final);
    if (d.hp <= 0) {
      d.alive = false;
      log.push({ id: nextId(), text: `${d.name} 被击败` });
    }
  };

  const { double } = forecastDamage(attacker, defender, map);
  strike(attacker, defender);
  if (defender.alive && attacker.alive) {
    const dist = Math.abs(attacker.x - defender.x) + Math.abs(attacker.y - defender.y);
    const [minR, maxR] = defender.attackRange;
    if (dist >= minR && dist <= maxR) strike(defender, attacker);
  }
  if (attacker.alive && defender.alive && double) strike(attacker, defender);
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
    const [sx, sy] = map.seizeKey.split(",").map(Number);
    const seizer = players.find((u) => u.x === sx && u.y === sy);
    if (seizer) return "victory";
    // Gaiden maps often allow clearing by routing remaining foes too
    if (enemies.length === 0) return "victory";
    return phase;
  }
  if (enemies.length === 0) return "victory";
  return phase;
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

/** Angel Ring and similar accessory passives at phase start. */
export function applyRingPassives(
  units: BattleUnit[],
  team: "player" | "enemy",
  log: BattleLogEntry[],
  nextId: () => number,
): void {
  for (const u of units) {
    if (!u.alive || u.team !== team || !u.accessoryId) continue;
    const ring = WEAPONS[u.accessoryId];
    if (!ring?.passive) continue;
    if (ring.passive === "regen" && u.hp < u.maxHp) {
      const amount = ring.passiveAmount ?? 5;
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
 * Cantors may summon a weak mogall onto an adjacent empty tile once per turn
 * when fewer than 2 summons already exist for this cantor id prefix.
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

export function makeCantorSummon(
  cantor: BattleUnit,
  x: number,
  y: number,
  serial: number,
): BattleUnit {
  const cls = CLASSES.mogall ?? CLASSES.gargoyle!;
  return {
    id: `summon-${cantor.id}-${serial}`,
    name: "召唤物",
    classId: cls.id,
    team: "enemy",
    x,
    y,
    hp: Math.min(18, cls.maxHp),
    maxHp: Math.min(18, cls.maxHp),
    atk: Math.max(6, cls.atk - 4),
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
  };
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
          const summoned = makeCantorSummon(enemy, spot.x, spot.y, summonSerial);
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
    real.x = best.x;
    real.y = best.y;
    real.moved = true;
  }
  return actions;
}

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

export type EquipmentMap = Record<string, string>;

function spawnUnit(u: UnitDef, equipment?: Record<string, string>): BattleUnit {
  const cls = CLASSES[u.classId];
  if (!cls) throw new Error(`Unknown class ${u.classId}`);
  const o = u.overrides ?? {};
  const maxHp = o.maxHp ?? cls.maxHp;
  const cid = u.characterId ?? (u.team === "player" ? u.id : undefined);
  const weaponId = (cid && equipment?.[cid]) || weaponForClass(u.classId).id;
  const wpn = WEAPONS[weaponId] ?? weaponForClass(u.classId);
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
  };
}

export function spawnChapterUnits(
  chapter: ChapterDef,
  rosterStates?: Record<string, RosterUnitState>,
  equipment?: EquipmentMap,
): BattleUnit[] {
  return chapter.units.map((u) => {
    const base = spawnUnit(u, equipment);
    const cid = u.characterId ?? (u.team === "player" ? u.id : undefined);
    if (cid && rosterStates?.[cid]) {
      const grown = applyRosterToBattleUnit(base, rosterStates[cid]);
      const wpn = equippedWeapon(grown);
      return { ...grown, attackRange: wpn.range, weaponId: wpn.id };
    }
    return base;
  });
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

  while (q.length) {
    const cur = q.pop()!;
    for (const [dx, dy] of dirs) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      const tile = tileAt(map, nx, ny);
      if (!tile) continue;
      const cost = TILE_MOVE_COST[tile];
      if (cost >= 99) continue;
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
  const raw = Math.max(0, attacker.atk + wpn.mt - mitigation);
  const dmg = Math.max(1, raw);
  const hit = hitRate(attacker, defender, tile);
  const crit = Math.max(0, attacker.skl - defender.lck + wpn.crit);
  const double = attacker.spd >= defender.spd + 4;
  return { dmg, hit, crit, double, weaponName: wpn.name };
}

export function resolveAttack(
  attacker: BattleUnit,
  defender: BattleUnit,
  map: MapDef,
  log: BattleLogEntry[],
  nextId: () => number,
): void {
  const strike = (a: BattleUnit, d: BattleUnit) => {
    if (!a.alive || !d.alive) return;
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
  if (defender.alive) {
    const dist = Math.abs(attacker.x - defender.x) + Math.abs(attacker.y - defender.y);
    const [minR, maxR] = defender.attackRange;
    if (dist >= minR && dist <= maxR) strike(defender, attacker);
  }
  if (attacker.alive && defender.alive && double) strike(attacker, defender);
}

export function checkPhaseEnd(units: BattleUnit[], phase: Phase): Phase {
  if (phase === "victory" || phase === "defeat") return phase;
  const players = units.filter((u) => u.team === "player" && u.alive);
  const enemies = units.filter((u) => u.team === "enemy" && u.alive);
  if (players.length === 0) return "defeat";
  if (enemies.length === 0) return "victory";
  return phase;
}

export function resetMoved(units: BattleUnit[], team: "player" | "enemy"): void {
  for (const u of units) {
    if (u.team === team && u.alive) u.moved = false;
  }
}

/** Very simple enemy AI: move toward nearest player, attack if possible */
export function planEnemyTurn(
  map: MapDef,
  units: BattleUnit[],
): { unitId: string; x: number; y: number; attackId?: string }[] {
  const actions: { unitId: string; x: number; y: number; attackId?: string }[] = [];
  const snapshot = units.map((u) => ({ ...u }));

  for (const enemy of snapshot.filter((u) => u.team === "enemy" && u.alive)) {
    const live = snapshot.filter((u) => u.alive);
    const moves = computeMoveRange(map, live, enemy);
    let best: {
      x: number;
      y: number;
      score: number;
      attackId?: string;
    } | null = null;

    for (const mk of moves) {
      const { x, y } = parseKey(mk);
      const temp = { ...enemy, x, y };
      const attacks = computeAttackCells(map, live, temp, x, y);
      if (attacks.size) {
        for (const ak of attacks) {
          const { x: ax, y: ay } = parseKey(ak);
          const foe = unitAt(live, ax, ay)!;
          const { dmg, hit } = forecastDamage(temp, foe, map);
          const score = dmg * (hit / 100) * 10 + (20 - Math.abs(x - foe.x) - Math.abs(y - foe.y));
          if (!best || score > best.score) best = { x, y, score, attackId: foe.id };
        }
      } else {
        const players = live.filter((u) => u.team === "player");
        let nearest = 999;
        for (const p of players) {
          nearest = Math.min(nearest, Math.abs(x - p.x) + Math.abs(y - p.y));
        }
        const score = 100 - nearest;
        if (!best || score > best.score) best = { x, y, score };
      }
    }

    if (!best) best = { x: enemy.x, y: enemy.y, score: 0 };
    actions.push({ unitId: enemy.id, x: best.x, y: best.y, attackId: best.attackId });
    const real = snapshot.find((u) => u.id === enemy.id)!;
    real.x = best.x;
    real.y = best.y;
    real.moved = true;
  }
  return actions;
}

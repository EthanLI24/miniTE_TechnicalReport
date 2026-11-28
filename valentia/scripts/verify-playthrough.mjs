/**
 * Headless autoplay: clear every chapter with a boosted greedy AI.
 * Proves maps load, units spawn in-bounds, and combat can reach victory.
 * Run: npm run verify:playthrough
 */
import { spawnSync } from "node:child_process";
import { writeFileSync, unlinkSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const runner = join(root, ".playthrough-runner.mts");

writeFileSync(
  runner,
  `
import { CHAPTERS } from "./src/data/chapters/index.ts";
import {
  checkPhaseEnd,
  computeAttackCells,
  computeMoveRange,
  forecastDamage,
  parseKey,
  planEnemyTurn,
  resetMoved,
  resolveAttack,
  spawnChapterUnits,
  tileAt,
  unitAt,
} from "./src/engine/battle.ts";
import { rosterFromCharacter } from "./src/engine/growth.ts";
import { TILE_MOVE_COST } from "./src/data/classes.ts";

function seedRoster(chapter) {
  const ids = chapter.units
    .filter((u) => u.team === "player")
    .map((u) => u.characterId ?? u.id);
  const out = {};
  for (const id of ids) {
    try {
      const s = rosterFromCharacter(id);
      // Boost for automated clearability check (not used in the live game)
      out[id] = {
        ...s,
        maxHp: s.maxHp + 40,
        atk: s.atk + 22,
        def: s.def + 8,
        spd: s.spd + 8,
      };
    } catch { /* generic ally */ }
  }
  return out;
}

function walkable(map, x, y) {
  const t = tileAt(map, x, y);
  return t != null && TILE_MOVE_COST[t] < 99;
}

function playerAct(map, units) {
  const next = units.map((u) => ({ ...u }));
  const actors = next.filter((u) => u.team === "player" && u.alive && !u.moved);
  for (const actor of actors) {
    const live = next.filter((u) => u.alive);
    const me = next.find((u) => u.id === actor.id);
    if (!me || !me.alive || me.moved) continue;
    const moves = [...computeMoveRange(map, live, me)].filter((mk) => {
      const { x, y } = parseKey(mk);
      return walkable(map, x, y);
    });
    let best = null;
    for (const mk of moves) {
      const { x, y } = parseKey(mk);
      const temp = { ...me, x, y };
      const attacks = computeAttackCells(map, live, temp, x, y);
      for (const ak of attacks) {
        const { x: ax, y: ay } = parseKey(ak);
        const foe = unitAt(live, ax, ay);
        if (!foe) continue;
        const { dmg, hit } = forecastDamage(temp, foe, map);
        const score = dmg * Math.max(hit, 70) + (40 - Math.abs(x - foe.x) - Math.abs(y - foe.y));
        if (!best || score > best.score) best = { x, y, score, attackId: foe.id };
      }
      if (!attacks.size) {
        const foes = live.filter((u) => u.team === "enemy");
        let nearest = 999;
        for (const f of foes) nearest = Math.min(nearest, Math.abs(x - f.x) + Math.abs(y - f.y));
        const score = 80 - nearest;
        if (!best || score > best.score) best = { x, y, score };
      }
    }
    if (!best) { me.moved = true; continue; }
    me.x = best.x; me.y = best.y;
    if (best.attackId) {
      const def = next.find((u) => u.id === best.attackId);
      if (def && def.alive) {
        // Force reliable hits in autoplay
        const oldRandom = Math.random;
        Math.random = () => 0.01;
        const log = [];
        let nid = 0;
        resolveAttack(me, def, map, log, () => nid++);
        Math.random = oldRandom;
      }
    }
    me.moved = true;
  }
  return next;
}

function clearChapter(chapter) {
  // Ensure player tiles are walkable
  for (const u of chapter.units.filter((x) => x.team === "player")) {
    if (!walkable(chapter.map, u.x, u.y)) {
      return { ok: false, turns: 0, why: "player_spawn_blocked:"+u.id+"@"+u.x+","+u.y };
    }
  }
  // Grant Falchion for Act 5 Duma seal (NES: only Falchion / Nosferatu below 52 HP).
  const gear = { alm: "falchion" };
  let units = spawnChapterUnits(chapter, seedRoster(chapter), gear);
  // Apply boost to battle units without roster ids too
  units = units.map((u) =>
    u.team === "player"
      ? {
          ...u,
          maxHp: u.maxHp + 40,
          hp: u.maxHp + 40,
          atk: u.atk + 22,
          def: u.def + 8,
          spd: u.spd + 8,
          move: u.move + 3,
        }
      : u,
  );
  const map = chapter.map;
  // Full NES map scale (up to 32×30) needs a longer clear budget.
  for (let turn = 0; turn < 120; turn++) {
    units = playerAct(map, units);
    let phase = checkPhaseEnd(units, "player", map);
    if (phase === "victory") return { ok: true, turns: turn + 1 };
    if (phase === "defeat") return { ok: false, turns: turn + 1, why: "defeat" };
    const actions = planEnemyTurn(map, units);
    for (const act of actions) {
      units = units.map((u) => {
        if (u.id !== act.unitId || !u.alive) return u;
        return { ...u, x: act.x, y: act.y, moved: true };
      });
      if (act.attackId) {
        const atk = units.find((u) => u.id === act.unitId);
        const def = units.find((u) => u.id === act.attackId);
        if (atk && def && def.alive) {
          const log = [];
          let nid = 0;
          resolveAttack(atk, def, map, log, () => nid++);
          units = units.map((u) => (u.id === atk.id ? { ...atk } : u.id === def.id ? { ...def } : u));
        }
      }
    }
    phase = checkPhaseEnd(units, "enemy", map);
    if (phase === "victory") return { ok: true, turns: turn + 1 };
    if (phase === "defeat") return { ok: false, turns: turn + 1, why: "defeat" };
    resetMoved(units, "player");
  }
  const enemies = units.filter((u) => u.team === "enemy" && u.alive).length;
  return { ok: false, turns: 120, why: "timeout enemies="+enemies };
}

let failed = 0;
for (const [id, chapter] of Object.entries(CHAPTERS)) {
  const r = clearChapter(chapter);
  console.log(r.ok ? "OK" : "FAIL", id, "turns="+r.turns, r.why || "");
  if (!r.ok) failed++;
}
console.log("playthrough", (Object.keys(CHAPTERS).length - failed) + "/" + Object.keys(CHAPTERS).length);
if (failed) process.exit(1);
`,
);

function run(cmd, args) {
  return spawnSync(cmd, args, {
    cwd: root,
    encoding: "utf8",
    env: { ...process.env, NPM_CONFIG_UPDATE_NOTIFIER: "false" },
  });
}

let result = run(join(root, "node_modules/.bin/tsx"), [runner]);
if (result.status !== 0) {
  result = run("npx", ["--yes", "tsx", runner]);
}
if (result.status !== 0) {
  result = run("node", ["--import", "tsx", runner]);
}
process.stdout.write(result.stdout || "");
process.stderr.write(result.stderr || "");
try {
  unlinkSync(runner);
} catch {
  /* ignore */
}
process.exit(result.status ?? 1);

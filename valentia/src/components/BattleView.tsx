import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CHARACTERS } from "../data/characters";
import { CLASSES } from "../data/classes";
import type {
  BattleLogEntry,
  BattleUnit,
  ChapterDef,
  Phase,
  RosterUnitState,
  UiMode,
} from "../data/types";
import {
  checkPhaseEnd,
  computeAttackCells,
  computeHealCells,
  computeMoveRange,
  equippedWeapon,
  applyPhaseTerrainHeal,
  applyRingPassives,
  forecastDamage,
  key,
  killExpAmount,
  planEnemyTurn,
  resetMoved,
  resolveAttack,
  resolveHeal,
  emptyPassableCells,
  revealFog,
  spawnChapterUnits,
  spawnReinforcementUnits,
  tileAt,
  unitAt,
  visibleCells,
} from "../engine/battle";
import { WEAPONS } from "../data/weapons";
import { deathQuoteFor, openingForChapter } from "../data/dialogue";
import { joinLine } from "../data/joins";
import { wavesForChapter } from "../data/reinforcements";
import { matchTalkRule } from "../data/talkRecruit";
import { eventsForChapter, type VillageEvent } from "../data/villages";
import { gainExp, rosterFromCharacter, type StatGainKey } from "../engine/growth";
import { DeployView } from "./DeployView";
import { Portrait } from "./Portrait";
import { UnitSprite } from "./UnitSprite";
import "./BattleView.css";

const TILE_LABEL: Record<string, string> = {
  plains: "平原",
  forest: "森林",
  mountain: "山地",
  fort: "堡垒",
  village: "村庄",
  water: "水域",
  sand: "沙漠",
  castle: "城内",
  shrine: "神殿",
};

interface VillageReward {
  gold?: number;
  recruit?: string;
}

interface Props {
  chapter: ChapterDef;
  roster: Record<string, RosterUnitState>;
  /** Character ids in the campaign army (for formation). */
  army?: string[];
  equipment?: Record<string, string>;
  accessories?: Record<string, string>;
  onTitle: () => void;
  onVictory: (
    updatedRoster: Record<string, RosterUnitState>,
    fallenIds: string[],
  ) => void;
  onRetreat: () => void;
  onVillageReward?: (reward: VillageReward) => void;
  onAccessoryConsumed?: (characterId: string) => void;
}

export function BattleView({
  chapter,
  roster,
  army,
  equipment,
  accessories,
  onTitle,
  onVictory,
  onRetreat,
  onVillageReward,
  onAccessoryConsumed,
}: Props) {
  const map = chapter.map;
  const [deployed, setDeployed] = useState<string[] | null>(null);
  const [units, setUnits] = useState<BattleUnit[]>([]);
  const enemyTurnRef = useRef(0);
  const firedWaves = useRef<Set<number>>(new Set());
  const [rosterDelta, setRosterDelta] = useState<Record<string, RosterUnitState>>({});
  const [visitedVillages, setVisitedVillages] = useState<Set<string>>(() => new Set());
  const [firedEvents, setFiredEvents] = useState<Set<string>>(() => new Set());
  const [talk, setTalk] = useState<{
    title: string;
    lines: string[];
    line: number;
    portraitId?: string;
    classId?: string;
  } | null>(null);
  const [briefingQueue, setBriefingQueue] = useState<
    ReturnType<typeof openingForChapter>
  >([]);
  const [levelFlash, setLevelFlash] = useState<{
    name: string;
    level: number;
    gains: Partial<Record<StatGainKey, number>>;
  } | null>(null);
  const [phase, setPhase] = useState<Phase>("player");
  const [mode, setMode] = useState<UiMode>({ kind: "idle" });
  const [hover, setHover] = useState<{ x: number; y: number } | null>(null);
  const [explored, setExplored] = useState<Set<string>>(() => new Set());
  const [combatFx, setCombatFx] = useState<{
    atkId: string;
    defId: string;
    atkName: string;
    defName: string;
    atkClass: string;
    defClass: string;
    atkTeam: "player" | "enemy";
    defTeam: "player" | "enemy";
  } | null>(null);
  const [log, setLog] = useState<BattleLogEntry[]>([
    { id: 0, text: `${chapter.title} · ${chapter.subtitle}——${map.objective}` },
  ]);
  const logId = useRef(1);
  const enemyBusy = useRef(false);
  const playerBusy = useRef(false);
  const unitsRef = useRef(units);
  useEffect(() => {
    unitsRef.current = units;
  }, [units]);

  const pushLog = useCallback((text: string) => {
    const id = logId.current++;
    setLog((prev) => [...prev.slice(-40), { id, text }]);
  }, []);

  const creditKill = useCallback(
    (atk: BattleUnit, def: BattleUnit, logFn: (t: string) => void) => {
      const cid = atk.characterId ?? atk.id;
      if (atk.team !== "player" || !CHARACTERS[cid]) return;
      const prev = rosterDelta[cid] ?? roster[cid] ?? rosterFromCharacter(cid);
      const amount = killExpAmount(atk, def);
      const { state, leveled, gains } = gainExp(prev, amount);
      setRosterDelta((d) => ({ ...d, [cid]: state }));
      logFn(`${atk.name} 获得经验 ${amount}${leveled ? ` · 升至 Lv.${state.level}` : ""}`);
      if (leveled && gains) {
        setLevelFlash({ name: atk.name, level: state.level, gains });
        setUnits((prevU) =>
          prevU.map((u) =>
            u.id !== atk.id
              ? u
              : {
                  ...u,
                  maxHp: state.maxHp,
                  hp: Math.min(u.hp + (gains.maxHp ?? 0), state.maxHp),
                  atk: state.atk,
                  skl: state.skl,
                  spd: state.spd,
                  lck: state.lck,
                  def: state.def,
                  res: state.res,
                  level: state.level,
                },
          ),
        );
      }
    },
    [roster, rosterDelta],
  );

  function beginBattle(ids: string[]) {
    setDeployed(ids);
    const spawned = spawnChapterUnits(chapter, roster, equipment, ids, accessories);
    setUnits(spawned);
    if (map.fog) {
      setExplored(revealFog(new Set(), visibleCells(map, spawned)));
    } else {
      setExplored(new Set());
    }
    phaseHealDone.current = null;
    for (const cid of ids) {
      const line = joinLine(cid);
      if (line) pushLog(line);
    }
    const opening = openingForChapter(chapter.id);
    if (opening.length) {
      const first = opening[0]!;
      setTalk({
        title: first.speaker,
        lines: first.lines,
        line: 0,
        portraitId: first.portraitId,
        classId: first.classId,
      });
      setBriefingQueue(opening.slice(1));
    } else {
      setTalk(null);
      setBriefingQueue([]);
    }
  }

  function appendDeathQuotes(
    before: BattleUnit[],
    after: BattleUnit[],
    logFn: (t: string) => void,
  ) {
    for (const prev of before) {
      const now = after.find((u) => u.id === prev.id);
      if (prev.alive && now && !now.alive) {
        const q = deathQuoteFor(prev);
        if (q) logFn(`「${prev.name}」${q}`);
      }
    }
  }

  function pickVillageEvent(vk: string): VillageEvent | undefined {
    const list = eventsForChapter(chapter.id);
    return list.find((e) => !firedEvents.has(e.id) && (!e.at || e.at === vk));
  }

  function applyVillageHeal(unit: BattleUnit): BattleUnit {
    const tile = tileAt(map, unit.x, unit.y);
    if (tile !== "village" && tile !== "fort" && tile !== "shrine") return unit;
    const vk = key(unit.x, unit.y);
    if (visitedVillages.has(vk)) {
      pushLog("这里已经拜访过了。");
      return unit;
    }
    setVisitedVillages((s) => new Set(s).add(vk));
    const ev = pickVillageEvent(vk);
    let nextUnit = unit;
    if (ev) {
      setFiredEvents((s) => new Set(s).add(ev.id));
      setTalk({ title: ev.title, lines: ev.lines, line: 0 });
      pushLog(`${unit.name} 与「${ev.title}」交谈。`);
      if (ev.fullHeal) nextUnit = { ...unit, hp: unit.maxHp };
      else nextUnit = { ...unit, hp: Math.min(unit.maxHp, unit.hp + 10) };
      if (ev.gold || ev.recruit) {
        onVillageReward?.({ gold: ev.gold, recruit: ev.recruit });
      }
      return nextUnit;
    }
    const heal = Math.min(unit.maxHp, unit.hp + 10);
    if (tile === "village") pushLog(`${unit.name} 访问村庄，恢复体力。`);
    else if (tile === "shrine") pushLog(`${unit.name} 在神殿祈祷，伤口愈合。`);
    else pushLog(`${unit.name} 占据堡垒，恢复体力。`);
    return { ...unit, hp: heal };
  }

  const selectedUnit = useMemo(() => {
    if (mode.kind === "selected" || mode.kind === "moved") {
      return units.find((u) => u.id === mode.unitId);
    }
    return undefined;
  }, [mode, units]);

  const hoverUnit = hover ? unitAt(units, hover.x, hover.y) : undefined;
  const hoverTile = hover ? tileAt(map, hover.x, hover.y) : null;

  const forecast = useMemo(() => {
    if (!selectedUnit || !hoverUnit) return null;
    if (selectedUnit.team === hoverUnit.team) return null;
    if (mode.kind !== "moved" && mode.kind !== "selected") return null;
    if (!mode.attackCells.includes(key(hoverUnit.x, hoverUnit.y))) return null;
    return forecastDamage(selectedUnit, hoverUnit, map);
  }, [selectedUnit, hoverUnit, mode, map]);

  const endPlayerTurn = useCallback(() => {
    setMode({ kind: "idle" });
    setPhase("enemy");
    pushLog("—— 敌方回合 ——");
  }, [pushLog]);

  // Fort/shrine + Angel Ring regen when a phase begins.
  const phaseHealDone = useRef<Phase | null>(null);
  useEffect(() => {
    if (!deployed) return;
    if (phase !== "player" && phase !== "enemy") return;
    if (phaseHealDone.current === phase) return;
    phaseHealDone.current = phase;
    setUnits((prev) => {
      const next = prev.map((u) => ({ ...u }));
      const entries: BattleLogEntry[] = [];
      let nid = logId.current;
      const team = phase === "player" ? "player" : "enemy";
      applyPhaseTerrainHeal(map, next, team, entries, () => nid++);
      applyRingPassives(next, team, entries, () => nid++);
      logId.current = nid;
      for (const e of entries) pushLog(e.text);
      return next;
    });
  }, [phase, map, pushLog, deployed]);

  // Fog: remember tiles that enter player vision.
  useEffect(() => {
    if (!map.fog || !deployed || !units.length) return;
    setExplored((prev) => revealFog(prev, visibleCells(map, units)));
  }, [map, units, deployed]);

  const vision = useMemo(() => {
    if (!map.fog) return null;
    return visibleCells(map, units);
  }, [map, units]);

  useEffect(() => {
    if (!deployed) return;
    if (phase !== "enemy" || enemyBusy.current) return;
    enemyBusy.current = true;
    let cancelled = false;

    const run = async () => {
      enemyTurnRef.current += 1;
      const turn = enemyTurnRef.current;
      let next = unitsRef.current.map((u) => ({ ...u }));

      // Gaiden reinforcements at the start of matching enemy phases
      for (const wave of wavesForChapter(chapter.id)) {
        if (wave.turn !== turn || firedWaves.current.has(wave.turn)) continue;
        firedWaves.current.add(wave.turn);
        const spawned = spawnReinforcementUnits(map, next, wave.units);
        if (spawned.length) {
          next = [...next, ...spawned];
          setUnits(next.map((u) => ({ ...u })));
          pushLog(`敌方援军出现！（${spawned.map((s) => s.name).join("、")}）`);
          await wait(400);
          if (cancelled) return;
        }
      }

      const actions = planEnemyTurn(map, next);

      for (const act of actions) {
        await wait(280);
        if (cancelled) return;

        if (act.summon) {
          next = [...next.map((u) => (u.id === act.unitId ? { ...u, moved: true } : u)), act.summon];
          setUnits(next.map((u) => ({ ...u })));
          const actor = next.find((u) => u.id === act.unitId);
          if (actor) {
            pushLog(
              `${actor.name} 召唤了 ${act.summon.name}（${act.summon.x + 1},${act.summon.y + 1}）`,
            );
          }
          continue;
        }

        next = next.map((u) => {
          if (u.id !== act.unitId || !u.alive) return u;
          return { ...u, x: act.x, y: act.y, moved: true };
        });
        setUnits(next.map((u) => ({ ...u })));
        const actor = next.find((u) => u.id === act.unitId);
        if (actor) {
          pushLog(
            act.warped
              ? `${actor.name} 瞬移至 (${act.x + 1},${act.y + 1})`
              : `${actor.name} 移动至 (${act.x + 1},${act.y + 1})`,
          );
        }

        if (act.attackId) {
          await wait(220);
          if (cancelled) return;
          const atk = next.find((u) => u.id === act.unitId)!;
          const def = next.find((u) => u.id === act.attackId);
          if (!def || !def.alive) continue;
          setCombatFx({
            atkId: atk.id,
            defId: def.id,
            atkName: atk.name,
            defName: def.name,
            atkClass: atk.classId,
            defClass: def.classId,
            atkTeam: atk.team,
            defTeam: def.team,
          });
          await wait(520);
          if (cancelled) {
            setCombatFx(null);
            return;
          }
          const before = [atk, def].map((u) => ({ ...u }));
          const entries: BattleLogEntry[] = [];
          let nid = logId.current;
          resolveAttack(atk, def, map, entries, () => nid++);
          logId.current = nid;
          for (const e of entries) pushLog(e.text);
          appendDeathQuotes(before, [atk, def], pushLog);
          next = next.map((u) => {
            if (u.id === atk.id) return { ...atk };
            if (u.id === def.id) return { ...def };
            return u;
          });
          setUnits(next.map((u) => ({ ...u })));
          setCombatFx(null);
        }
      }

      await wait(350);
      if (cancelled) return;
      const ended = checkPhaseEnd(next, "enemy", map);
      if (ended === "victory" || ended === "defeat") {
        setPhase(ended);
        pushLog(ended === "victory" ? "胜利！" : "败北……");
      } else {
        resetMoved(next, "player");
        setUnits(next.map((u) => ({ ...u })));
        setPhase("player");
        pushLog("—— 我方回合 ——");
      }
      enemyBusy.current = false;
    };

    void run();
    return () => {
      cancelled = true;
      enemyBusy.current = false;
    };
  }, [phase, map, pushLog, deployed, chapter.id]);

  function computeTalkCells(unit: BattleUnit, fromX: number, fromY: number): string[] {
    const cells: string[] = [];
    for (const foe of units.filter((u) => u.team === "enemy" && u.alive)) {
      const d = Math.abs(foe.x - fromX) + Math.abs(foe.y - fromY);
      if (d !== 1) continue;
      if (matchTalkRule(chapter.id, unit, foe)) cells.push(key(foe.x, foe.y));
    }
    return cells;
  }

  function selectPlayerUnit(unit: BattleUnit) {
    if (phase !== "player" || unit.team !== "player" || unit.moved || !unit.alive) return;
    const moveCells = [...computeMoveRange(map, units, unit)];
    const attackCells = [...computeAttackCells(map, units, unit)];
    const healCells = [...computeHealCells(map, units, unit)];
    const talkCells = computeTalkCells(unit, unit.x, unit.y);
    const canRewarp =
      !!unit.accessoryId && WEAPONS[unit.accessoryId]?.passive === "rewarp";
    const warpCells = canRewarp ? [...emptyPassableCells(map, units)] : [];
    setMode({
      kind: "selected",
      unitId: unit.id,
      moveCells,
      attackCells,
      healCells,
      talkCells,
      warpCells,
    });
  }

  function finishUnitAction(next: BattleUnit[]) {
    setUnits(next);
    setMode({ kind: "idle" });
    const ended = checkPhaseEnd(next, "player", map);
    if (ended === "victory" || ended === "defeat") {
      setPhase(ended);
      pushLog(ended === "victory" ? "胜利！" : "败北……");
      return;
    }
    if (next.filter((u) => u.team === "player" && u.alive && !u.moved).length === 0) {
      endPlayerTurn();
    }
  }

  function onCellClick(x: number, y: number) {
    if (talk || levelFlash) return;
    if (phase !== "player" || mode.kind === "animating") return;
    const clicked = unitAt(units, x, y);

    if (mode.kind === "idle") {
      if (clicked && clicked.team === "player") selectPlayerUnit(clicked);
      return;
    }

    if (mode.kind === "selected") {
      const unit = units.find((u) => u.id === mode.unitId)!;
      if (clicked && clicked.id === unit.id) {
        const attackCells = [...computeAttackCells(map, units, unit)];
        const healCells = [...computeHealCells(map, units, unit)];
        const talkCells = computeTalkCells(unit, unit.x, unit.y);
        setMode({
          kind: "moved",
          unitId: unit.id,
          attackCells,
          healCells,
          talkCells,
          fromX: unit.x,
          fromY: unit.y,
        });
        return;
      }
      if (mode.warpCells?.includes(key(x, y))) {
        const cid = unit.characterId ?? unit.id;
        const next = units.map((u) =>
          u.id === unit.id
            ? { ...u, x, y, moved: true, accessoryId: undefined }
            : u,
        );
        pushLog(`${unit.name} 使用再移动之环，传送至 (${x + 1},${y + 1})`);
        onAccessoryConsumed?.(cid);
        finishUnitAction(next);
        return;
      }
      if (mode.moveCells.includes(key(x, y))) {
        const next = units.map((u) =>
          u.id === unit.id ? { ...u, x, y } : u,
        );
        setUnits(next);
        const moved = next.find((u) => u.id === unit.id)!;
        const attackCells = [...computeAttackCells(map, next, moved)];
        const healCells = [...computeHealCells(map, next, moved)];
        const talkCells = computeTalkCells(moved, moved.x, moved.y);
        setMode({
          kind: "moved",
          unitId: unit.id,
          attackCells,
          healCells,
          talkCells,
          fromX: unit.x,
          fromY: unit.y,
        });
        pushLog(`${unit.name} 移动至 (${x + 1},${y + 1})`);
        return;
      }
      setMode({ kind: "idle" });
      return;
    }

    if (mode.kind === "moved") {
      const unit = units.find((u) => u.id === mode.unitId)!;
      if (mode.talkCells.includes(key(x, y)) && clicked && clicked.team === "enemy") {
        const rule = matchTalkRule(chapter.id, unit, clicked);
        if (rule) {
          const next = units.map((u) => {
            if (u.id === clicked.id) {
              return { ...u, team: "player" as const, moved: true, characterId: rule.recruitId };
            }
            if (u.id === unit.id) return { ...u, moved: true };
            return u;
          });
          setTalk({
            title: clicked.name,
            lines: rule.lines,
            line: 0,
            portraitId: rule.recruitId,
          });
          pushLog(`${unit.name} 与 ${clicked.name} 交谈——${clicked.name} 加入了队伍！`);
          onVillageReward?.({ recruit: rule.recruitId });
          const line = joinLine(rule.recruitId);
          if (line) pushLog(line);
          finishUnitAction(next);
          return;
        }
      }
      if (mode.healCells.includes(key(x, y)) && clicked && clicked.team === "player") {
        const next = units.map((u) => ({ ...u }));
        const healer = next.find((u) => u.id === unit.id)!;
        const target = next.find((u) => u.id === clicked.id)!;
        const entries: BattleLogEntry[] = [];
        let nid = logId.current;
        resolveHeal(healer, target, entries, () => nid++);
        logId.current = nid;
        for (const e of entries) pushLog(e.text);
        healer.moved = true;
        finishUnitAction(next);
        return;
      }
      if (mode.attackCells.includes(key(x, y)) && clicked) {
        if (playerBusy.current) return;
        playerBusy.current = true;
        const atkId = unit.id;
        const defId = clicked.id;
        void (async () => {
          const previewAtk = unitsRef.current.find((u) => u.id === atkId);
          const previewDef = unitsRef.current.find((u) => u.id === defId);
          if (previewAtk && previewDef) {
            setCombatFx({
              atkId,
              defId,
              atkName: previewAtk.name,
              defName: previewDef.name,
              atkClass: previewAtk.classId,
              defClass: previewDef.classId,
              atkTeam: previewAtk.team,
              defTeam: previewDef.team,
            });
          }
          await wait(520);
          const next = unitsRef.current.map((u) => ({ ...u }));
          const atk = next.find((u) => u.id === atkId);
          const def = next.find((u) => u.id === defId);
          if (!atk || !def) {
            setCombatFx(null);
            playerBusy.current = false;
            return;
          }
          const before = [atk, def].map((u) => ({ ...u }));
          const entries: BattleLogEntry[] = [];
          let nid = logId.current;
          const wasAlive = def.alive;
          resolveAttack(atk, def, map, entries, () => nid++);
          logId.current = nid;
          for (const e of entries) pushLog(e.text);
          appendDeathQuotes(before, [atk, def], pushLog);
          if (wasAlive && !def.alive && atk.team === "player") {
            creditKill(atk, def, pushLog);
          }
          atk.moved = true;
          setCombatFx(null);
          playerBusy.current = false;
          finishUnitAction(next);
        })();
        return;
      }
      const healed = applyVillageHeal(unit);
      const next = units.map((u) =>
        u.id === unit.id ? { ...healed, moved: true } : u,
      );
      pushLog(`${unit.name} 待命`);
      finishUnitAction(next);
    }
  }

  function cancel() {
    if (mode.kind === "moved") {
      setUnits((prev) =>
        prev.map((u) =>
          u.id === mode.unitId ? { ...u, x: mode.fromX, y: mode.fromY } : u,
        ),
      );
    }
    setMode({ kind: "idle" });
  }

  const moveSet = new Set(
    mode.kind === "selected" ? mode.moveCells : [],
  );
  const warpSet = new Set(
    mode.kind === "selected" ? (mode.warpCells ?? []) : [],
  );
  const attackSet = new Set(
    mode.kind === "selected" || mode.kind === "moved" ? mode.attackCells : [],
  );
  const healSet = new Set(
    mode.kind === "selected" || mode.kind === "moved" ? mode.healCells : [],
  );
  const talkSet = new Set(
    mode.kind === "selected" || mode.kind === "moved" ? mode.talkCells : [],
  );

  if (!deployed) {
    return (
      <DeployView
        chapter={chapter}
        roster={army ?? Object.keys(roster)}
        units={roster}
        onCancel={onRetreat}
        onConfirm={beginBattle}
      />
    );
  }

  return (
    <div className="battle">
      <header className="battle__top">
        <div>
          <p className="battle__brand">VALENTIA</p>
          <h1 className="battle__title">
            {chapter.title}
            <span>{chapter.subtitle}</span>
          </h1>
        </div>
        <div className="battle__phase">
          <span className={`battle__phase-pill battle__phase-pill--${phase}`}>
            {phase === "player" && "我方回合"}
            {phase === "enemy" && "敌方回合"}
            {phase === "victory" && "胜利"}
            {phase === "defeat" && "败北"}
          </span>
          <p className="battle__objective">
            <span
              className={`battle__obj-kind battle__obj-kind--${map.objectiveKind ?? "rout"}`}
            >
              {map.objectiveKind === "boss"
                ? "击败首领"
                : map.objectiveKind === "seize"
                  ? "占领"
                  : "歼灭"}
            </span>
            {map.objective}
          </p>
        </div>
        <div className="battle__top-actions">
          {phase === "player" && (
            <button type="button" className="battle__btn" onClick={endPlayerTurn}>
              结束回合
            </button>
          )}
          {(mode.kind === "selected" || mode.kind === "moved") && (
            <button type="button" className="battle__btn battle__btn--ghost" onClick={cancel}>
              取消
            </button>
          )}
          <button type="button" className="battle__btn battle__btn--ghost" onClick={onRetreat}>
            撤退
          </button>
          <button type="button" className="battle__btn battle__btn--ghost" onClick={onTitle}>
            标题
          </button>
        </div>
      </header>

      <div className="battle__main">
        <div
          className="battle__grid"
          style={{
            gridTemplateColumns: `repeat(${map.width}, var(--cell))`,
            gridTemplateRows: `repeat(${map.height}, var(--cell))`,
          }}
        >
          {map.tiles.map((tile, i) => {
            const x = i % map.width;
            const y = Math.floor(i / map.width);
            const k = key(x, y);
            const fogHidden = map.fog && !explored.has(k);
            const fogDim = map.fog && explored.has(k) && vision && !vision.has(k);
            const u = fogHidden ? undefined : unitAt(units, x, y);
            // Enemies outside current vision stay hidden even on explored tiles
            const showUnit =
              u &&
              (!map.fog ||
                u.team === "player" ||
                (vision?.has(k) ?? true));
            const isMove = !fogHidden && moveSet.has(k);
            const isWarp = !fogHidden && warpSet.has(k) && !moveSet.has(k);
            const isAtk = !fogHidden && attackSet.has(k);
            const isHeal = !fogHidden && healSet.has(k);
            const isTalk = !fogHidden && talkSet.has(k);
            const isHover = hover?.x === x && hover?.y === y;
            const isSeize = !fogHidden && map.seizeKey === k;
            return (
              <button
                key={k}
                type="button"
                className={[
                  "cell",
                  fogHidden ? "cell--fog" : `cell--${tile}`,
                  fogDim ? "cell--fog-dim" : "",
                  isMove ? "cell--move" : "",
                  isWarp ? "cell--warp" : "",
                  isAtk ? "cell--attack" : "",
                  isHeal ? "cell--heal" : "",
                  isTalk ? "cell--talk" : "",
                  isHover ? "cell--hover" : "",
                  isSeize ? "cell--seize" : "",
                ].join(" ")}
                onMouseEnter={() => setHover({ x, y })}
                onMouseLeave={() => setHover(null)}
                onClick={() => {
                  if (fogHidden) return;
                  onCellClick(x, y);
                }}
              >
                {showUnit && u && (
                  <UnitSprite
                    name={`${u.name} (${CLASSES[u.classId]?.name ?? u.classId})`}
                    classId={u.classId}
                    team={u.team}
                    moved={u.moved}
                    selected={selectedUnit?.id === u.id}
                    boss={u.boss}
                    striking={combatFx?.atkId === u.id}
                    hitFlash={combatFx?.defId === u.id}
                    hp={u.hp}
                    maxHp={u.maxHp}
                  />
                )}
              </button>
            );
          })}
        </div>

        <aside className="battle__side">
          <section className="panel">
            <h2>检视</h2>
            {hoverUnit ? (
              <UnitCard unit={hoverUnit} />
            ) : hoverTile ? (
              <p className="panel__muted">
                地形：{TILE_LABEL[hoverTile] ?? hoverTile}
                {hover && (
                  <span>
                    {" "}
                    · ({hover.x + 1},{hover.y + 1})
                  </span>
                )}
              </p>
            ) : (
              <p className="panel__muted">选择我方单位移动；移动后点击敌方攻击，或点空白待命。</p>
            )}
            {forecast && (
              <div className="forecast">
                <p>
                  预估伤害 <strong>{forecast.dmg}</strong>
                  {forecast.double ? " ×2" : ""}
                </p>
                <p>
                  命中 {forecast.hit}% · 必杀 {forecast.crit}%
                </p>
              </div>
            )}
          </section>

          <section className="panel panel--log">
            <h2>战报</h2>
            <ul>
              {[...log].reverse().map((e) => (
                <li key={e.id}>{e.text}</li>
              ))}
            </ul>
          </section>

          <section className="panel">
            <h2>编制 {units.filter((u) => u.team === "player" && u.alive).length}</h2>
            <ul className="roster">
              {units
                .filter((u) => u.team === "player")
                .map((u) => (
                  <li key={u.id} className={u.alive ? "" : "is-dead"}>
                    <button
                      type="button"
                      disabled={!u.alive || phase !== "player" || u.moved}
                      onClick={() => selectPlayerUnit(u)}
                    >
                      {u.name}
                      <span>
                        {u.hp}/{u.maxHp}
                      </span>
                    </button>
                  </li>
                ))}
            </ul>
          </section>
        </aside>
      </div>

      {talk && (
        <div className="battle__overlay battle__overlay--talk">
          <div className="battle__modal battle__modal--talk">
            <p className="battle__brand">VALENTIA</p>
            <div className="talk__head">
              <Portrait
                characterId={talk.portraitId}
                classId={talk.classId}
                name={talk.title}
                size={72}
              />
              <h2>{talk.title}</h2>
            </div>
            <p className="talk__line">{talk.lines[talk.line]}</p>
            <button
              type="button"
              className="title__cta"
              onClick={() => {
                if (talk.line + 1 < talk.lines.length) {
                  setTalk({ ...talk, line: talk.line + 1 });
                  return;
                }
                if (briefingQueue.length) {
                  const [nextBeat, ...rest] = briefingQueue;
                  setBriefingQueue(rest);
                  setTalk({
                    title: nextBeat!.speaker,
                    lines: nextBeat!.lines,
                    line: 0,
                    portraitId: nextBeat!.portraitId,
                    classId: nextBeat!.classId,
                  });
                  return;
                }
                setTalk(null);
              }}
            >
              {talk.line + 1 < talk.lines.length || briefingQueue.length
                ? "下一句"
                : "关闭"}
            </button>
          </div>
        </div>
      )}

      {combatFx && !talk && (
        <div className="combat-scene" aria-hidden>
          <div className="combat-scene__strip">
            <div className={`combat-scene__side combat-scene__side--${combatFx.atkTeam}`}>
              <Portrait
                characterId={combatFx.atkId}
                classId={combatFx.atkClass}
                name={combatFx.atkName}
                size={64}
              />
              <div>
                <strong>{combatFx.atkName}</strong>
                <span>{CLASSES[combatFx.atkClass]?.name ?? combatFx.atkClass}</span>
              </div>
            </div>
            <p className="combat-scene__vs">VS</p>
            <div className={`combat-scene__side combat-scene__side--${combatFx.defTeam}`}>
              <div>
                <strong>{combatFx.defName}</strong>
                <span>{CLASSES[combatFx.defClass]?.name ?? combatFx.defClass}</span>
              </div>
              <Portrait
                characterId={combatFx.defId}
                classId={combatFx.defClass}
                name={combatFx.defName}
                size={64}
              />
            </div>
          </div>
        </div>
      )}

      {levelFlash && !talk && (
        <div className="battle__overlay battle__overlay--level">
          <div className="battle__modal battle__modal--level">
            <p className="battle__brand">LEVEL UP</p>
            <h2>
              {levelFlash.name} → Lv.{levelFlash.level}
            </h2>
            <ul className="level-gains">
              {(Object.entries(levelFlash.gains) as [StatGainKey, number][]).map(
                ([k, v]) =>
                  v ? (
                    <li key={k}>
                      {STAT_LABEL[k]} <strong>+{v}</strong>
                    </li>
                  ) : null,
              )}
            </ul>
            <button
              type="button"
              className="title__cta"
              onClick={() => setLevelFlash(null)}
            >
              继续
            </button>
          </div>
        </div>
      )}

      {(phase === "victory" || phase === "defeat") && !levelFlash && (
        <div className="battle__overlay">
          <div className="battle__modal">
            <p className="battle__brand">VALENTIA</p>
            <h2>{phase === "victory" ? "胜利" : "败北"}</h2>
            {phase === "victory" &&
              units.some(
                (u) =>
                  u.team === "player" &&
                  !u.alive &&
                  u.characterId &&
                  u.characterId !== "alm" &&
                  u.characterId !== "celica",
              ) && (
                <p className="battle__fallen">
                  阵亡离队：
                  {units
                    .filter(
                      (u) =>
                        u.team === "player" &&
                        !u.alive &&
                        u.characterId &&
                        u.characterId !== "alm" &&
                        u.characterId !== "celica",
                    )
                    .map((u) => u.name)
                    .filter((n, i, a) => a.indexOf(n) === i)
                    .join("、")}
                </p>
              )}
            {phase === "defeat" && (
              <p className="battle__fallen">领主倒下，或全军覆没。</p>
            )}
            {phase === "victory" ? (
              <button
                type="button"
                className="title__cta"
                onClick={() => {
                  const fallenIds = units
                    .filter(
                      (u) =>
                        u.team === "player" &&
                        !u.alive &&
                        u.characterId &&
                        u.characterId !== "alm" &&
                        u.characterId !== "celica",
                    )
                    .map((u) => u.characterId!)
                    .filter((id, i, arr) => arr.indexOf(id) === i);
                  onVictory(rosterDelta, fallenIds);
                }}
              >
                继续旅程
              </button>
            ) : (
              <button type="button" className="title__cta" onClick={onRetreat}>
                撤回地图
              </button>
            )}
            <button type="button" className="battle__btn" onClick={onTitle}>
              返回标题
            </button>
            <button
              type="button"
              className="battle__btn"
              onClick={() => {
                setDeployed(null);
                setUnits([]);
                setRosterDelta({});
                setVisitedVillages(new Set());
                enemyTurnRef.current = 0;
                firedWaves.current = new Set();
                setPhase("player");
                setMode({ kind: "idle" });
                setTalk(null);
                setBriefingQueue([]);
                setLog([{ id: logId.current++, text: "重新开战" }]);
                enemyBusy.current = false;
              }}
            >
              再战一局
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const STAT_LABEL: Record<StatGainKey, string> = {
  maxHp: "HP",
  atk: "力",
  skl: "技",
  spd: "速",
  lck: "幸",
  def: "守",
  res: "魔防",
};

function UnitCard({ unit }: { unit: BattleUnit }) {
  const cls = CLASSES[unit.classId];
  return (
    <div className={`unit-card unit-card--${unit.team}`}>
      <div className="unit-card__top">
        <Portrait
          characterId={unit.characterId}
          classId={unit.classId}
          name={unit.name}
          team={unit.team}
          size={56}
        />
        <div>
          <p className="unit-card__name">
            {unit.name}
            <span>
              {cls?.name}
              {unit.level != null ? ` · Lv.${unit.level}` : ""}
              {unit.boss ? " · 首领" : ""}
            </span>
          </p>
          <p className="unit-card__hp">
            HP {unit.hp}/{unit.maxHp}
            <span className="unit-card__wpn"> · {equippedWeapon(unit).name}</span>
          </p>
        </div>
      </div>
      <dl>
        <div>
          <dt>力</dt>
          <dd>{unit.atk}</dd>
        </div>
        <div>
          <dt>技</dt>
          <dd>{unit.skl}</dd>
        </div>
        <div>
          <dt>速</dt>
          <dd>{unit.spd}</dd>
        </div>
        <div>
          <dt>守</dt>
          <dd>{unit.def}</dd>
        </div>
        <div>
          <dt>魔防</dt>
          <dd>{unit.res}</dd>
        </div>
        <div>
          <dt>移</dt>
          <dd>{unit.move}</dd>
        </div>
      </dl>
    </div>
  );
}

function wait(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CHARACTERS } from "../data/characters";
import { CLASSES, TILE_AVOID, TILE_DEF_BONUS } from "../data/classes";
import type {
  BattleLogEntry,
  BattleUnit,
  ChapterDef,
  Phase,
  RosterUnitState,
  TileKind,
  UiMode,
} from "../data/types";
import {
  canLordSeize,
  checkPhaseEnd,
  computeAttackCells,
  computeHealCells,
  computeMoveRange,
  equippedWeapon,
  adjacentAllies,
  applyPhaseTerrainHazard,
  applyPhaseTerrainHeal,
  combatExpAmount,
  applyRingPassives,
  forecastDamage,
  triangleAttackReady,
  key,
  killExpAmount,
  mapFaceLeftAfterMove,
  planEnemyTurn,
  resetMoved,
  dismissCantorSummons,
  payMagicCost,
  resolveAttack,
  resolveFortify,
  resolveHeal,
  emptyPassableCells,
  revealFog,
  spawnChapterUnits,
  spawnReinforcementUnits,
  tileAt,
  tryWarpPad,
  unitAt,
  visibleCells,
} from "../engine/battle";
import { classCanUseWeapon, WEAPONS } from "../data/weapons";
import {
  bossBattleQuoteFor,
  deathQuoteFor,
  openingForChapter,
} from "../data/dialogue";
import { joinLine } from "../data/joins";
import { wavesForChapter } from "../data/reinforcements";
import {
  exclusiveRivalOf,
  matchTalkRule,
} from "../data/talkRecruit";
import { bossDropForChapter } from "../data/bossDrops";
import { eventsForChapter, type VillageEvent } from "../data/villages";
import { gainExp, rosterFromCharacter, type StatGainKey } from "../engine/growth";
import { playSfx, startBgm, stopBgm, unlockAudio } from "../engine/sfx";
import { DeployView } from "./DeployView";
import { BattlerSprite } from "./BattlerSprite";
import {
  CombatHudSide,
  ExpGainToast,
  ForecastStrip,
  LevelUpPanel,
} from "./CombatHud";
import {
  NesCaret,
  NesDigits,
  NesExpBar,
  NesHeart,
  NesLabel,
  NesStatKanji,
} from "./NesHudGlyphs";
import { SlashFx } from "./SlashFx";
import { Portrait } from "./Portrait";
import { SpellFx } from "./SpellFx";
import { UnitSprite } from "./UnitSprite";
import { WeaponIcon } from "./WeaponIcon";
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
  swamp: "沼泽",
  warp: "传送阵",
};

interface VillageReward {
  gold?: number;
  recruit?: string;
  item?: string;
}

interface Props {
  chapter: ChapterDef;
  roster: Record<string, RosterUnitState>;
  /** Character ids in the campaign army (for formation). */
  army?: string[];
  equipment?: Record<string, string>;
  accessories?: Record<string, string>;
  /** Owned weapon ids per character — mid-battle equip swap. */
  bags?: Record<string, string[]>;
  onTitle: () => void;
  onVictory: (
    updatedRoster: Record<string, RosterUnitState>,
    fallenIds: string[],
  ) => void;
  onRetreat: () => void;
  onVillageReward?: (reward: VillageReward) => void;
  onAccessoryConsumed?: (characterId: string) => void;
  /** Persist mid-battle weapon change to campaign equipment. */
  onEquipChange?: (characterId: string, weaponId: string) => void;
  /** Persist mid-battle bag / accessory changes after free trade. */
  onInventoryChange?: (patch: {
    bags: Record<string, string[]>;
    equipment: Record<string, string>;
    accessories: Record<string, string>;
  }) => void;
  /** Boss loot into a character bag. */
  onBossDrop?: (characterId: string, weaponId: string) => void;
  /** Gold shown on the victory modal (campaign purse is applied in App). */
  victoryGold?: number;
}

export function BattleView({
  chapter,
  roster,
  army,
  equipment,
  accessories,
  bags,
  onTitle,
  onVictory,
  onRetreat,
  onVillageReward,
  onAccessoryConsumed,
  onEquipChange,
  onInventoryChange,
  onBossDrop,
  victoryGold,
}: Props) {
  useEffect(() => {
    startBgm("battle");
    return () => stopBgm();
  }, []);
  const map = chapter.map;
  const [deployed, setDeployed] = useState<string[] | null>(null);
  const [sideOpen, setSideOpen] = useState(false);
  const [units, setUnits] = useState<BattleUnit[]>([]);
  const enemyTurnRef = useRef(0);
  /** NES Gaiden player-turn counter (Jedah barrier uses turns 4/8/12…). */
  const [playerTurn, setPlayerTurn] = useState(1);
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
  const [expToast, setExpToast] = useState<number | null>(null);
  const expToastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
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
    atkHp: number;
    atkMaxHp: number;
    defHp: number;
    defMaxHp: number;
    /** Visual strike style from equipped weapon. */
    style: CombatFxStyle;
    /** Spell id for magic projectile palette (fire / thunder / holy / dark…). */
    spellId?: string;
    /** Defender tile — NES Gaiden combat floor uses the fight hex. */
    terrain: string;
    /** Forecast for NES HIT/ATC/DEF strip (bank000 HUD). */
    hit: number;
    atc: number;
    def: number;
    /** Resolved first-strike popup (set after resolveAttack). */
    popup?: { miss: boolean; crit: boolean; dmg: number };
    /** Gaiden double attack — second swing when AS gap ≥ 4. */
    double?: boolean;
    /** 1 or 2 — remounts strike FX for a second swing. */
    swing?: number;
    /** Whitewing triangle attack — triple spark + △ badge. */
    triangle?: boolean;
  } | null>(null);
  type PhaseBannerKind = "player" | "enemy" | "reinforce" | "victory" | "defeat";
  const [phaseBanner, setPhaseBanner] = useState<PhaseBannerKind | null>(null);
  const [phaseBannerTick, setPhaseBannerTick] = useState(0);
  const prevBannerPhase = useRef<Phase | null>(null);
  const showPhaseBanner = useCallback((kind: PhaseBannerKind, ms = 1200) => {
    setPhaseBannerTick((n) => n + 1);
    setPhaseBanner(kind);
    const t = window.setTimeout(() => setPhaseBanner(null), ms);
    return () => window.clearTimeout(t);
  }, []);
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

  const creditExp = useCallback(
    (atk: BattleUnit, amount: number, logFn: (t: string) => void) => {
      const cid = atk.characterId ?? atk.id;
      if (atk.team !== "player" || !CHARACTERS[cid] || amount <= 0) return;
      const prev = rosterDelta[cid] ?? roster[cid] ?? rosterFromCharacter(cid);
      const acc = atk.accessoryId ? WEAPONS[atk.accessoryId] : undefined;
      const { state, leveled, gains } = gainExp(prev, amount, {
        doubleGrowth: !!acc?.doubleGrowth,
      });
      setRosterDelta((d) => ({ ...d, [cid]: state }));
      logFn(`${atk.name} 获得经验 ${amount}${leveled ? ` · 升至 Lv.${state.level}` : ""}`);
      if (!leveled && amount > 0) {
        if (expToastTimer.current) window.clearTimeout(expToastTimer.current);
        setExpToast(amount);
        expToastTimer.current = window.setTimeout(() => {
          setExpToast(null);
          expToastTimer.current = null;
        }, 1100);
      }
      if (leveled && gains) {
        playSfx("levelup");
        setLevelFlash({ name: atk.name, level: state.level, gains });
        setUnits((prevU) =>
          prevU.map((u) => {
            if (u.id !== atk.id) return u;
            const next = {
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
            };
            // Keep Angel/Speed Ring fixed stats after level-up
            if (acc?.fixLck != null) next.lck = acc.fixLck;
            if (acc?.fixSpd != null) next.spd = acc.fixSpd;
            if (acc?.defBonus) next.def = state.def + acc.defBonus;
            if (acc?.resBonus) next.res = state.res + acc.resBonus;
            return next;
          }),
        );
      }
    },
    [roster, rosterDelta],
  );

  const creditKill = useCallback(
    (atk: BattleUnit, def: BattleUnit, logFn: (t: string) => void) => {
      creditExp(atk, killExpAmount(atk, def), logFn);
    },
    [creditExp],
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

  function canVisitHere(unit: BattleUnit): boolean {
    const tile = tileAt(map, unit.x, unit.y);
    if (tile !== "village" && tile !== "fort" && tile !== "shrine") return false;
    return !visitedVillages.has(key(unit.x, unit.y));
  }

  /** NES Gaiden Visit: talk at village/fort/shrine (not auto on Wait). */
  function applyVillageVisit(unit: BattleUnit): BattleUnit {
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
      pushLog(`${unit.name} 拜访「${ev.title}」。`);
      if (ev.fullHeal) nextUnit = { ...unit, hp: unit.maxHp };
      else nextUnit = { ...unit, hp: Math.min(unit.maxHp, unit.hp + 10) };
      if (ev.gold || ev.recruit || ev.item) {
        onVillageReward?.({ gold: ev.gold, recruit: ev.recruit, item: ev.item });
        if (ev.item) {
          const w = WEAPONS[ev.item];
          pushLog(`获得了 ${w?.name ?? ev.item}`);
        }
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
    const base = forecastDamage(selectedUnit, hoverUnit, map, playerTurn);
    const triangle = triangleAttackReady(units, selectedUnit, hoverUnit);
    return {
      ...base,
      // Gaiden Whitewing Triangle Attack: guaranteed crit.
      crit: triangle ? 100 : base.crit,
      triangle,
    };
  }, [selectedUnit, hoverUnit, mode, map, playerTurn, units]);

  const endPlayerTurn = useCallback(() => {
    setMode({ kind: "idle" });
    setPhase("enemy");
    pushLog("—— 敌方回合 ——");
  }, [pushLog]);

  // Advance player-turn counter when returning to the player phase.
  const prevPhase = useRef(phase);
  useEffect(() => {
    if (prevPhase.current === "enemy" && phase === "player") {
      setPlayerTurn((t) => t + 1);
    }
    prevPhase.current = phase;
  }, [phase]);

  /** NES Gaiden PLAYER/ENEMY PHASE wipe when battle begins. */
  useEffect(() => {
    if (!deployed) return;
    prevBannerPhase.current = "player";
    setPhaseBannerTick((n) => n + 1);
    setPhaseBanner("player");
    const t = window.setTimeout(() => setPhaseBanner(null), 1200);
    return () => window.clearTimeout(t);
  }, [deployed]);

  /** NES phase flip banner on player ↔ enemy and VICTORY / DEFEAT wipes. */
  useEffect(() => {
    if (!deployed) return;
    if (phase !== "player" && phase !== "enemy" && phase !== "victory" && phase !== "defeat") {
      return;
    }
    const prev = prevBannerPhase.current;
    prevBannerPhase.current = phase;
    if (prev === null || prev === phase) return;
    const kind: PhaseBannerKind =
      phase === "victory" ? "victory" : phase === "defeat" ? "defeat" : phase;
    return showPhaseBanner(kind, phase === "victory" || phase === "defeat" ? 1600 : 1200);
  }, [phase, deployed, showPhaseBanner]);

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
      applyPhaseTerrainHazard(map, next, team, entries, () => nid++);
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
          showPhaseBanner("reinforce");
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
          return {
            ...u,
            x: act.x,
            y: act.y,
            moved: true,
            faceLeft: mapFaceLeftAfterMove(u.faceLeft, u.team, u.x, act.x),
          };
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
          playSfx("combat");
          const enemyBossQuote = bossBattleQuoteFor(atk);
          if (enemyBossQuote) pushLog(`「${atk.name}」${enemyBossQuote}`);
          const hud = combatHudStats(atk, def, map, playerTurn);
          const willDouble = forecastDamage(atk, def, map, playerTurn).double;
          const tri = triangleAttackReady(next, atk, def);
          setCombatFx({
            atkId: atk.id,
            defId: def.id,
            atkName: atk.name,
            defName: def.name,
            atkClass: atk.classId,
            defClass: def.classId,
            atkTeam: atk.team,
            defTeam: def.team,
            style: combatStyleFor(atk),
            spellId: equippedWeapon(atk).id,
            atkHp: atk.hp,
            atkMaxHp: atk.maxHp,
            defHp: def.hp,
            defMaxHp: def.maxHp,
            terrain: tileAt(map, def.x, def.y) ?? "plains",
            double: willDouble,
            swing: 1,
            triangle: tri,
            ...hud,
          });
          await wait(180);
          if (cancelled) {
            setCombatFx(null);
            return;
          }
          playSfx("hit");
          await wait(combatStyleFor(atk) === "melee" ? 420 : 480);
          if (willDouble) {
            setCombatFx((fx) => (fx ? { ...fx, swing: 2, popup: undefined } : fx));
            await wait(60);
            playSfx("hit");
            await wait(combatStyleFor(atk) === "melee" ? 420 : 480);
          }
          if (cancelled) {
            setCombatFx(null);
            return;
          }
          const before = [atk, def].map((u) => ({ ...u }));
          const entries: BattleLogEntry[] = [];
          let nid = logId.current;
          const defWasAlive = def.alive;
          const atkWasAlive = atk.alive;
          const strike = resolveAttack(
            atk,
            def,
            map,
            entries,
            () => nid++,
            next,
            playerTurn,
          );
          playSfx(strike.miss ? "miss" : strike.crit ? "crit" : "ok");
          setCombatFx((fx) =>
            fx
              ? {
                  ...fx,
                  defHp: def.hp,
                  atkHp: atk.hp,
                  popup: {
                    miss: strike.miss,
                    crit: strike.crit,
                    dmg: strike.dmg,
                  },
                }
              : fx,
          );
          await wait(480);
          if (defWasAlive && !def.alive && def.classId === "cantor") {
            dismissCantorSummons(next, def.id, entries, () => nid++);
          }
          if (atkWasAlive && !atk.alive && atk.classId === "cantor") {
            dismissCantorSummons(next, atk.id, entries, () => nid++);
          }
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
        if (ended === "victory") playSfx("fanfare");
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
  }, [phase, map, pushLog, deployed, chapter.id, playerTurn]);

  function armyIds(): string[] {
    return army ?? Object.keys(roster);
  }

  function computeTalkCells(unit: BattleUnit, fromX: number, fromY: number): string[] {
    const cells: string[] = [];
    const ids = armyIds();
    for (const foe of units.filter((u) => u.team === "enemy" && u.alive)) {
      const d = Math.abs(foe.x - fromX) + Math.abs(foe.y - fromY);
      if (d !== 1) continue;
      if (matchTalkRule(chapter.id, unit, foe, ids)) cells.push(key(foe.x, foe.y));
    }
    return cells;
  }

  function selectPlayerUnit(unit: BattleUnit) {
    if (phase !== "player" || unit.team !== "player" || unit.moved || !unit.alive) return;
    unlockAudio();
    playSfx("select");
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

  function finishUnitAction(next: BattleUnit[], actorId?: string) {
    // Gaiden warp pads: waiting on a pad teleports if the exit is free.
    const actor = actorId
      ? next.find((u) => u.id === actorId)
      : next.find((u) => u.moved && u.alive && u.team === "player");
    if (actor?.alive && map.warps?.[key(actor.x, actor.y)]) {
      const entries: BattleLogEntry[] = [];
      let nid = logId.current;
      tryWarpPad(map, next, actor, entries, () => nid++);
      logId.current = nid;
      for (const e of entries) pushLog(e.text);
    }
    setUnits(next);
    setMode({ kind: "idle" });
    const ended = checkPhaseEnd(next, "player", map);
    if (ended === "victory" || ended === "defeat") {
      setPhase(ended);
      if (ended === "victory") playSfx("fanfare");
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

    if (mode.kind === "allyWarp") {
      if (!mode.landCells.includes(key(x, y)) || clicked) return;
      const next = units.map((u) => ({ ...u }));
      const caster = next.find((u) => u.id === mode.unitId);
      const ally = next.find((u) => u.id === mode.allyId);
      if (!caster || !ally) {
        setMode({ kind: "idle" });
        return;
      }
      const entries: BattleLogEntry[] = [];
      let nid = logId.current;
      if (!payMagicCost(caster, entries, () => nid++)) {
        logId.current = nid;
        for (const e of entries) pushLog(e.text);
        setMode({ kind: "idle" });
        return;
      }
      const allyFromX = ally.x;
      ally.x = x;
      ally.y = y;
      ally.faceLeft = mapFaceLeftAfterMove(ally.faceLeft, ally.team, allyFromX, x);
      entries.push({
        id: nid++,
        text: `${caster.name} 将 ${ally.name} 传送至 (${x + 1},${y + 1})`,
      });
      logId.current = nid;
      for (const e of entries) pushLog(e.text);
      caster.moved = true;
      finishUnitAction(next, caster.id);
      return;
    }

    if (mode.kind === "selected") {
      const unit = units.find((u) => u.id === mode.unitId)!;
      if (clicked && clicked.id === unit.id) {
        const attackCells = [...computeAttackCells(map, units, unit)];
        const healCells = [...computeHealCells(map, units, unit)];
        const talkCells = computeTalkCells(unit, unit.x, unit.y);
        const tradeCells = adjacentAllies(units, unit).map((u) => key(u.x, u.y));
        setMode({
          kind: "moved",
          unitId: unit.id,
          attackCells,
          healCells,
          talkCells,
          tradeCells,
          fromX: unit.x,
          fromY: unit.y,
        });
        return;
      }
      if (mode.warpCells?.includes(key(x, y))) {
        const cid = unit.characterId ?? unit.id;
        const next = units.map((u) =>
          u.id === unit.id
            ? {
                ...u,
                x,
                y,
                moved: true,
                accessoryId: undefined,
                faceLeft: mapFaceLeftAfterMove(u.faceLeft, u.team, u.x, x),
              }
            : u,
        );
        pushLog(`${unit.name} 使用再移动之环，传送至 (${x + 1},${y + 1})`);
        onAccessoryConsumed?.(cid);
        finishUnitAction(next, unit.id);
        return;
      }
      if (mode.moveCells.includes(key(x, y))) {
        playSfx("move");
        const next = units.map((u) =>
          u.id === unit.id
            ? { ...u, x, y, faceLeft: mapFaceLeftAfterMove(u.faceLeft, u.team, u.x, x) }
            : u,
        );
        setUnits(next);
        const moved = next.find((u) => u.id === unit.id)!;
        const attackCells = [...computeAttackCells(map, next, moved)];
        const healCells = [...computeHealCells(map, next, moved)];
        const talkCells = computeTalkCells(moved, moved.x, moved.y);
        const tradeCells = adjacentAllies(next, moved).map((u) => key(u.x, u.y));
        setMode({
          kind: "moved",
          unitId: unit.id,
          attackCells,
          healCells,
          talkCells,
          tradeCells,
          fromX: unit.x,
          fromY: unit.y,
        });
        const onWarp = tileAt(map, x, y) === "warp";
        pushLog(
          `${unit.name} 移动至 (${x + 1},${y + 1})` +
            (onWarp ? " · 传送阵（待命即可传送）" : ""),
        );
        return;
      }
      setMode({ kind: "idle" });
      return;
    }

    if (mode.kind === "trade") {
      // Click elsewhere to return to moved action menu
      if (clicked && clicked.id === mode.partnerId) return;
      setMode({
        kind: "moved",
        unitId: mode.unitId,
        attackCells: mode.attackCells,
        healCells: mode.healCells,
        talkCells: mode.talkCells,
        tradeCells: mode.tradeCells,
        fromX: mode.fromX,
        fromY: mode.fromY,
      });
      return;
    }

    if (mode.kind === "moved") {
      const unit = units.find((u) => u.id === mode.unitId)!;
      if (
        mode.tradeCells.includes(key(x, y)) &&
        clicked &&
        clicked.team === "player" &&
        clicked.id !== unit.id
      ) {
        setMode({
          kind: "trade",
          unitId: unit.id,
          partnerId: clicked.id,
          attackCells: mode.attackCells,
          healCells: mode.healCells,
          talkCells: mode.talkCells,
          tradeCells: mode.tradeCells,
          fromX: mode.fromX,
          fromY: mode.fromY,
        });
        pushLog(`${unit.name} 与 ${clicked.name} 交换物品`);
        return;
      }
      if (mode.talkCells.includes(key(x, y)) && clicked && clicked.team === "enemy") {
        const rule = matchTalkRule(chapter.id, unit, clicked, armyIds());
        if (rule) {
          const rival = exclusiveRivalOf(rule.recruitId);
          let fledName: string | undefined;
          const next = units.map((u) => {
            if (u.id === clicked.id) {
              return { ...u, team: "player" as const, moved: true, characterId: rule.recruitId };
            }
            if (u.id === unit.id) return { ...u, moved: true };
            // Gaiden exclusive pair: the other leaves the field when one joins.
            if (
              rival &&
              u.team === "enemy" &&
              u.alive &&
              (u.characterId === rival || u.id === rival)
            ) {
              fledName = u.name;
              return { ...u, alive: false, hp: 0 };
            }
            return u;
          });
          setTalk({
            title: clicked.name,
            lines: rule.lines,
            line: 0,
            portraitId: rule.recruitId,
          });
          pushLog(`${unit.name} 与 ${clicked.name} 交谈——${clicked.name} 加入了队伍！`);
          if (fledName) {
            pushLog(`${fledName} 不愿与之为伍，离开了战场……`);
          }
          onVillageReward?.({ recruit: rule.recruitId });
          const line = joinLine(rule.recruitId);
          if (line) pushLog(line);
          finishUnitAction(next, unit.id);
          return;
        }
      }
      if (mode.healCells.includes(key(x, y)) && clicked && clicked.team === "player") {
        const next = units.map((u) => ({ ...u }));
        const healer = next.find((u) => u.id === unit.id)!;
        const target = next.find((u) => u.id === clicked.id)!;
        const wpn = equippedWeapon(healer);
        // Gaiden Warp: choose landing tile for the ally
        if (wpn.id === "warp" || wpn.passive === "warp") {
          const landCells = [...emptyPassableCells(map, next)].filter(
            (k) => k !== key(target.x, target.y),
          );
          setMode({
            kind: "allyWarp",
            unitId: healer.id,
            allyId: target.id,
            landCells,
          });
          pushLog(`${healer.name} 准备传送 ${target.name}……选择落点`);
          return;
        }
        const entries: BattleLogEntry[] = [];
        let nid = logId.current;
        const beforeHp = target.hp;
        if (wpn.id === "fortify") {
          resolveFortify(healer, next, map, entries, () => nid++);
        } else {
          resolveHeal(healer, target, entries, () => nid++);
        }
        logId.current = nid;
        for (const e of entries) pushLog(e.text);
        const healed = next.find((u) => u.id === target.id)!;
        playSfx("ok");
        setCombatFx({
          atkId: healer.id,
          defId: healed.id,
          atkName: healer.name,
          defName: healed.name,
          atkClass: healer.classId,
          defClass: healed.classId,
          atkTeam: "player",
          defTeam: "player",
          atkHp: healer.hp,
          atkMaxHp: healer.maxHp,
          defHp: healed.hp,
          defMaxHp: healed.maxHp,
          style: "magic",
          spellId: wpn.id === "fortify" ? "fortify" : wpn.id || "heal",
          terrain: map.tiles[healed.y * map.width + healed.x] ?? "plains",
          hit: 100,
          atc: Math.max(0, healed.hp - beforeHp),
          def: 0,
          popup: { miss: false, crit: false, dmg: Math.max(0, healed.hp - beforeHp) },
          swing: 1,
        });
        window.setTimeout(() => setCombatFx(null), 700);
        healer.moved = true;
        finishUnitAction(next, healer.id);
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
          const willDouble =
            previewAtk && previewDef
              ? forecastDamage(previewAtk, previewDef, map, playerTurn).double
              : false;
          if (previewAtk && previewDef) {
            const bq = bossBattleQuoteFor(previewDef);
            if (bq) pushLog(`「${previewDef.name}」${bq}`);
            playSfx("combat");
            const tri = triangleAttackReady(
              unitsRef.current,
              previewAtk,
              previewDef,
            );
            setCombatFx({
              atkId,
              defId,
              atkName: previewAtk.name,
              defName: previewDef.name,
              atkClass: previewAtk.classId,
              defClass: previewDef.classId,
              atkTeam: previewAtk.team,
              defTeam: previewDef.team,
              style: combatStyleFor(previewAtk),
              spellId: equippedWeapon(previewAtk).id,
              atkHp: previewAtk.hp,
              atkMaxHp: previewAtk.maxHp,
              defHp: previewDef.hp,
              defMaxHp: previewDef.maxHp,
              terrain: tileAt(map, previewDef.x, previewDef.y) ?? "plains",
              double: willDouble,
              swing: 1,
              triangle: tri,
              ...combatHudStats(previewAtk, previewDef, map, playerTurn),
            });
          }
          await wait(180);
          playSfx("hit");
          await wait(
            previewAtk && combatStyleFor(previewAtk) !== "melee" ? 480 : 420,
          );
          if (willDouble) {
            setCombatFx((fx) =>
              fx ? { ...fx, swing: 2, popup: undefined } : fx,
            );
            await wait(60);
            playSfx("hit");
            await wait(
              previewAtk && combatStyleFor(previewAtk) !== "melee" ? 480 : 420,
            );
          }
          const next = unitsRef.current.map((u) => ({ ...u }));
          const atk = next.find((u) => u.id === atkId);
          const def = next.find((u) => u.id === defId);
          if (!atk || !def) {
            setCombatFx(null);
            playerBusy.current = false;
            return;
          }
          const before = [atk, def].map((u) => ({ ...u }));
          const atkHpBefore = atk.hp;
          const defHpBefore = def.hp;
          const entries: BattleLogEntry[] = [];
          let nid = logId.current;
          const wasAlive = def.alive;
          const strike = resolveAttack(
            atk,
            def,
            map,
            entries,
            () => nid++,
            next,
            playerTurn,
          );
          playSfx(strike.miss ? "miss" : strike.crit ? "crit" : "ok");
          setCombatFx((fx) =>
            fx
              ? {
                  ...fx,
                  defHp: def.hp,
                  atkHp: atk.hp,
                  popup: {
                    miss: strike.miss,
                    crit: strike.crit,
                    dmg: strike.dmg,
                  },
                }
              : fx,
          );
          await wait(480);
          if (wasAlive && !def.alive && def.classId === "cantor") {
            dismissCantorSummons(next, def.id, entries, () => nid++);
          }
          if (atk.classId === "cantor" && !atk.alive) {
            dismissCantorSummons(next, atk.id, entries, () => nid++);
          }
          logId.current = nid;
          for (const e of entries) pushLog(e.text);
          appendDeathQuotes(before, [atk, def], pushLog);
          // Brief counterstrike FX when the defender struck back
          if (def.alive && atk.hp < atkHpBefore) {
            playSfx("combat");
            const counterDmg = Math.max(0, atkHpBefore - atk.hp);
            setCombatFx({
              atkId: def.id,
              defId: atk.id,
              atkName: def.name,
              defName: atk.name,
              atkClass: def.classId,
              defClass: atk.classId,
              atkTeam: def.team,
              defTeam: atk.team,
              style: combatStyleFor(def),
              spellId: equippedWeapon(def).id,
              atkHp: def.hp,
              atkMaxHp: def.maxHp,
              defHp: atk.hp,
              defMaxHp: atk.maxHp,
              terrain: tileAt(map, atk.x, atk.y) ?? "plains",
              ...combatHudStats(def, atk, map, playerTurn),
              popup: { miss: false, crit: false, dmg: counterDmg },
            });
            await wait(160);
            playSfx("hit");
            await wait(420);
          }
          if (atk.team === "player") {
            if (wasAlive && !def.alive) {
              creditKill(atk, def, pushLog);
              if (def.boss) {
                const drop = bossDropForChapter(chapter.id);
                if (drop) {
                  const cid = atk.characterId ?? atk.id;
                  onBossDrop?.(cid, drop);
                  pushLog(`${atk.name} 缴获了 ${WEAPONS[drop]?.name ?? drop}`);
                }
              }
            } else {
              const dealt = Math.max(0, defHpBefore - def.hp);
              const amt = combatExpAmount(atk, def, dealt);
              if (amt > 0) creditExp(atk, amt, pushLog);
            }
          }
          atk.moved = true;
          setCombatFx(null);
          playerBusy.current = false;
          finishUnitAction(next, atk.id);
        })();
        return;
      }
      // Wait on empty tile — fort regen happens at phase start (Gaiden).
      const next = units.map((u) =>
        u.id === unit.id ? { ...unit, moved: true } : u,
      );
      pushLog(`${unit.name} 待命`);
      finishUnitAction(next, unit.id);
    }
  }

  function cancel() {
    if (mode.kind === "moved" || mode.kind === "trade") {
      setUnits((prev) =>
        prev.map((u) =>
          u.id === mode.unitId ? { ...u, x: mode.fromX, y: mode.fromY } : u,
        ),
      );
    }
    setMode({ kind: "idle" });
  }

  /** Gaiden Visit command — village / fort / shrine talk. */
  function commandVisit() {
    if (mode.kind !== "moved") return;
    const unit = units.find((u) => u.id === mode.unitId);
    if (!unit || !canVisitHere(unit)) return;
    const visited = applyVillageVisit(unit);
    const next = units.map((u) =>
      u.id === unit.id ? { ...visited, moved: true } : u,
    );
    finishUnitAction(next, unit.id);
  }

  /** Gaiden Seize — lord claims the throne tile. */
  function commandSeize() {
    if (mode.kind !== "moved") return;
    const unit = units.find((u) => u.id === mode.unitId);
    if (!unit || !canLordSeize(unit, map)) return;
    const next = units.map((u) =>
      u.id === unit.id ? { ...unit, moved: true } : u,
    );
    pushLog(`${unit.name} 占领了据点！`);
    playSfx("ok");
    setMode({ kind: "idle" });
    setUnits(next);
    setPhase("victory");
  }

  /** Gaiden post-move command: Wait / Rest (no auto-visit). */
  function commandWait() {
    if (mode.kind !== "moved") return;
    const unit = units.find((u) => u.id === mode.unitId);
    if (!unit) return;
    const next = units.map((u) =>
      u.id === unit.id ? { ...unit, moved: true } : u,
    );
    pushLog(`${unit.name} 待命`);
    finishUnitAction(next, unit.id);
  }

  const moveSet = new Set(
    mode.kind === "selected" ? mode.moveCells : [],
  );
  const warpSet = new Set(
    mode.kind === "selected"
      ? (mode.warpCells ?? [])
      : mode.kind === "allyWarp"
        ? mode.landCells
        : [],
  );
  const attackSet = new Set(
    mode.kind === "selected" || mode.kind === "moved" || mode.kind === "trade"
      ? mode.attackCells
      : [],
  );
  const healSet = new Set(
    mode.kind === "selected" || mode.kind === "moved" || mode.kind === "trade"
      ? mode.healCells
      : [],
  );
  const talkSet = new Set(
    mode.kind === "selected" || mode.kind === "moved" || mode.kind === "trade"
      ? mode.talkCells
      : [],
  );
  const tradeSet = new Set(
    mode.kind === "moved" || mode.kind === "trade" ? mode.tradeCells : [],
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

  // Fit the NES CRT: cell size from map dims so the grid fills the stage.
  const cellCss = `min(calc((100cqw - 8px) / ${map.width}), calc((100cqh - 8px) / ${map.height}))`;

  return (
    <div className="battle">
      <div className="battle__shell">
      <header className="battle__top">
        <div>
          <h1 className="battle__title">
            {chapter.title}
            <span>{chapter.subtitle}</span>
          </h1>
        </div>
        <div className="battle__phase">
          <span className={`battle__phase-pill battle__phase-pill--${phase}`}>
            {phase === "player" && "我方"}
            {phase === "enemy" && "敌方"}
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
                  ? "君主占领"
                  : "歼灭"}
            </span>
            {map.objectiveKind === "seize"
              ? "让阿尔姆／赛莉卡登上王座并选择「占领」"
              : map.objective}
          </p>
        </div>
        <div className="battle__top-actions">
          {phase === "player" && (
            <button type="button" className="battle__btn" onClick={endPlayerTurn}>
              结束
            </button>
          )}
          {(mode.kind === "selected" ||
            mode.kind === "moved" ||
            mode.kind === "allyWarp") && (
            <button type="button" className="battle__btn battle__btn--ghost" onClick={cancel}>
              取消
            </button>
          )}
          <button
            type="button"
            className={
              sideOpen ? "battle__btn" : "battle__btn battle__btn--ghost"
            }
            onClick={() => setSideOpen((v) => !v)}
          >
            状况
          </button>
          <button type="button" className="battle__btn battle__btn--ghost" onClick={onRetreat}>
            撤退
          </button>
          <button type="button" className="battle__btn battle__btn--ghost" onClick={onTitle}>
            标题
          </button>
        </div>
      </header>

      <div className="battle__main" style={{ containerType: "size" }}>
        <div
          className="battle__grid"
          style={{
            ["--cell" as string]: cellCss,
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
                  isWarp ? "cell--rewarp" : "",
                  isAtk ? "cell--attack" : "",
                  isHeal ? "cell--heal" : "",
                  isTalk ? "cell--talk" : "",
                  tradeSet.has(k) ? "cell--trade" : "",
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
                    faceLeft={u.faceLeft}
                  />
                )}
              </button>
            );
          })}
        </div>

        {mode.kind === "moved" && (
          <div className="battle__cmd-strip" role="menu" aria-label="指令">
            <p className="battle__cmd-title">指令</p>
            <button
              type="button"
              className="battle__btn"
              disabled={mode.attackCells.length === 0}
              onClick={() => pushLog("选择敌方目标攻击")}
            >
              攻击
            </button>
            <button
              type="button"
              className="battle__btn"
              disabled={mode.healCells.length === 0}
              onClick={() => {
                const u = units.find((x) => x.id === mode.unitId);
                const w = u ? equippedWeapon(u) : null;
                pushLog(
                  w?.id === "warp" || w?.passive === "warp"
                    ? "选择友军传送"
                    : "选择友军回复",
                );
              }}
            >
              {(() => {
                const u = units.find((x) => x.id === mode.unitId);
                const w = u ? equippedWeapon(u) : null;
                return w?.id === "warp" || w?.passive === "warp"
                  ? "传送"
                  : "魔法";
              })()}
            </button>
            <button
              type="button"
              className="battle__btn"
              disabled={mode.talkCells.length === 0}
              onClick={() => pushLog("选择相邻敌军交谈")}
            >
              对话
            </button>
            <button
              type="button"
              className="battle__btn"
              disabled={mode.tradeCells.length === 0}
              onClick={() => pushLog("选择相邻友军交换")}
            >
              交换
            </button>
            <button
              type="button"
              className="battle__btn"
              disabled={
                !units.find((u) => u.id === mode.unitId) ||
                !canVisitHere(units.find((u) => u.id === mode.unitId)!)
              }
              onClick={commandVisit}
            >
              拜访
            </button>
            <button
              type="button"
              className="battle__btn"
              disabled={
                !units.find((u) => u.id === mode.unitId) ||
                !canLordSeize(units.find((u) => u.id === mode.unitId)!, map)
              }
              onClick={commandSeize}
            >
              占领
            </button>
            <button type="button" className="battle__btn" onClick={commandWait}>
              待命
            </button>
            <button
              type="button"
              className="battle__btn battle__btn--ghost"
              onClick={cancel}
            >
              取消
            </button>
          </div>
        )}

        <footer className="battle__hud">
          <div className="battle__hud-row">
            <strong className="battle__hud-title">
              {hoverUnit?.name ?? selectedUnit?.name ?? chapter.subtitle}
            </strong>
            <span className="battle__hud-meta">
              第{playerTurn}回合 ·{" "}
              {phase === "player"
                ? "我方"
                : phase === "enemy"
                  ? "敌方"
                  : phase === "victory"
                    ? "胜利"
                    : phase === "defeat"
                      ? "败北"
                      : phase}
              {" · "}
              {map.objective}
            </span>
          </div>
          {(hoverUnit || selectedUnit) && (
            <div className="battle__hud-stats">
              {(() => {
                const u = hoverUnit ?? selectedUnit!;
                const exp: number = u.characterId
                  ? ((rosterDelta[u.characterId] ?? roster[u.characterId])?.exp ??
                    0)
                  : 0;
                return (
                  <>
                    <span className="battle__hud-stat">
                      <NesHeart scale={1} />
                      <NesDigits value={u.hp} scale={1} pad={2} />
                      <span className="unit-card__slash">/</span>
                      <NesDigits value={u.maxHp} scale={1} pad={2} />
                    </span>
                    <span className="battle__hud-stat">
                      <NesLabel kind="atc" scale={1} />
                      <NesDigits value={u.atk} scale={1} pad={2} />
                    </span>
                    <span className="battle__hud-stat">
                      <NesStatKanji kind="skl" scale={1} />
                      <NesDigits value={u.skl} scale={1} pad={2} />
                    </span>
                    <span className="battle__hud-stat">
                      <NesStatKanji kind="spd" scale={1} />
                      <NesDigits value={u.spd} scale={1} pad={2} />
                    </span>
                    <span className="battle__hud-stat">
                      <NesStatKanji kind="def" scale={1} />
                      <NesDigits value={u.def} scale={1} pad={2} />
                    </span>
                    {u.team === "player" && u.characterId ? (
                      <NesExpBar exp={exp} scale={1} maxPips={8} />
                    ) : null}
                  </>
                );
              })()}
            </div>
          )}
          {forecast && (
            <div className="battle__hud-forecast">
              <ForecastStrip
                compact
                hit={forecast.hit}
                atc={
                  forecast.dmg === 0 &&
                  hoverUnit?.boss &&
                  hoverUnit.name === "杰达"
                    ? 0
                    : forecast.dmg === 0 &&
                        hoverUnit?.boss &&
                        hoverUnit.name === "杜马" &&
                        hoverUnit.hp < 52
                      ? 0
                      : forecast.dmg
                }
                def={hoverUnit?.def ?? 0}
                double={forecast.double}
                triangle={forecast.triangle}
              />
              <span className="battle__hud-crit">
                CRT <strong>{forecast.crit}</strong>
              </span>
            </div>
          )}
        </footer>

        {sideOpen && (
        <aside className="battle__side">
          <section className="panel">
            <h2>检视</h2>
            {hoverUnit ? (
              <UnitCard
                unit={hoverUnit}
                exp={
                  hoverUnit.characterId
                    ? (rosterDelta[hoverUnit.characterId] ??
                        roster[hoverUnit.characterId])?.exp
                    : undefined
                }
              />
            ) : hoverTile ? (
              <p className="panel__muted">
                地形：{TILE_LABEL[hoverTile] ?? hoverTile}
                {hover && (
                  <span>
                    {" "}
                    · ({hover.x + 1},{hover.y + 1})
                  </span>
                )}
                {(() => {
                  const tk = hoverTile as TileKind;
                  const defB = TILE_DEF_BONUS[tk] ?? 0;
                  const avo = TILE_AVOID[tk] ?? 0;
                  if (!defB && !avo) return null;
                  return (
                    <span>
                      {defB > 0 ? ` · 防御+${defB}` : ""}
                      {avo > 0 ? ` · 回避+${avo}` : ""}
                    </span>
                  );
                })()}
              </p>
            ) : (
              <p className="panel__muted">
                选择我方单位移动；移动后使用下方指令（攻击／魔法／对话／拜访／待命）。
              </p>
            )}
            {forecast && (
              <div className="forecast">
                <ForecastStrip
                  hit={forecast.hit}
                  atc={forecast.dmg}
                  def={hoverUnit?.def ?? 0}
                  double={forecast.double}
                  triangle={forecast.triangle}
                />
                <p className="forecast__crit">
                  CRT {forecast.crit}%
                  {forecast.triangle ? " · 三角形攻击！" : ""}
                </p>
              </div>
            )}
            {mode.kind === "trade" && (
              <BattleTradePanel
                units={units}
                bags={bags ?? {}}
                equipment={equipment ?? {}}
                accessories={accessories ?? {}}
                unitId={mode.unitId}
                partnerId={mode.partnerId}
                onDone={() =>
                  setMode({
                    kind: "moved",
                    unitId: mode.unitId,
                    attackCells: mode.attackCells,
                    healCells: mode.healCells,
                    talkCells: mode.talkCells,
                    tradeCells: mode.tradeCells,
                    fromX: mode.fromX,
                    fromY: mode.fromY,
                  })
                }
                onTrade={(patch, text) => {
                  onInventoryChange?.(patch);
                  // Unequip battle units if their weapon was traded away
                  setUnits((prev) =>
                    prev.map((u) => {
                      const cid = u.characterId ?? u.id;
                      const eq = patch.equipment[cid];
                      if (!eq || eq === u.weaponId) {
                        if (u.weaponId && !(patch.bags[cid] ?? []).includes(u.weaponId)) {
                          return { ...u, weaponId: undefined };
                        }
                        return u;
                      }
                      const w = WEAPONS[eq];
                      return {
                        ...u,
                        weaponId: eq,
                        attackRange: w?.range ?? u.attackRange,
                      };
                    }),
                  );
                  pushLog(text);
                }}
              />
            )}
            {selectedUnit &&
              selectedUnit.team === "player" &&
              selectedUnit.alive &&
              phase === "player" &&
              (mode.kind === "selected" || mode.kind === "moved") && (
                <div className="battle__equip">
                  <h3>换装</h3>
                  <p className="panel__muted">
                    当前：
                    {WEAPONS[selectedUnit.weaponId ?? ""]?.name ??
                      equippedWeapon(selectedUnit).name}
                  </p>
                  <ul className="battle__equip-list">
                    {(bags?.[selectedUnit.characterId ?? selectedUnit.id] ?? [])
                      .filter((wid) =>
                        classCanUseWeapon(
                          selectedUnit.classId,
                          wid,
                          selectedUnit.characterId ?? selectedUnit.id,
                        ),
                      )
                      .filter((wid) => {
                        const w = WEAPONS[wid];
                        return w && w.kind !== "shield" && !w.passive;
                      })
                      .map((wid) => {
                        const w = WEAPONS[wid]!;
                        const active = selectedUnit.weaponId === wid;
                        return (
                          <li key={wid}>
                            <button
                              type="button"
                              className="battle__btn battle__btn--ghost"
                              disabled={active}
                              onClick={() => {
                                const cid =
                                  selectedUnit.characterId ?? selectedUnit.id;
                                setUnits((prev) =>
                                  prev.map((u) =>
                                    u.id !== selectedUnit.id
                                      ? u
                                      : {
                                          ...u,
                                          weaponId: wid,
                                          attackRange: w.range,
                                        },
                                  ),
                                );
                                onEquipChange?.(cid, wid);
                                pushLog(`${selectedUnit.name} 装备了 ${w.name}`);
                              }}
                            >
                              {w.name}
                              {active ? " · 装备中" : ""}
                            </button>
                          </li>
                        );
                      })}
                  </ul>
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
        )}
      </div>
      </div>

      {talk && (
        <div className="battle__overlay battle__overlay--talk">
          <div
            className="talk-box"
            role="dialog"
            aria-label={talk.title}
            onClick={() => {
              playSfx("select");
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
            <Portrait
              characterId={talk.portraitId}
              classId={talk.classId}
              name={talk.title}
              size={64}
            />
            <div className="talk-box__body">
              <p className="talk-box__name">{talk.title}</p>
              <p className="talk-box__line">{talk.lines[talk.line]}</p>
              <span className="talk-box__caret" aria-hidden>
                <NesCaret scale={2} />
              </span>
            </div>
          </div>
        </div>
      )}

      {combatFx && !talk && (
        <div
          className={[
            "combat-scene",
            "combat-scene--shake",
            `combat-scene--${combatFx.style}`,
            `combat-scene--spell-${spellPalette(combatFx.spellId)}`,
            `combat-scene--terrain-${combatFx.terrain}`,
            combatFx.popup?.crit && !combatFx.popup.miss
              ? "combat-scene--crt-flash"
              : "",
            combatFx.popup && !combatFx.popup.miss && combatFx.defHp <= 0
              ? "combat-scene--ko-flash"
              : "",
            combatFx.triangle ? "combat-scene--triangle" : "",
          ]
            .filter(Boolean)
            .join(" ")}
          aria-hidden
        >
          <div className={`combat-scene__arena combat-scene__arena--${combatFx.terrain}`}>
            {(combatFx.popup?.crit && !combatFx.popup.miss) ||
            (combatFx.popup && !combatFx.popup.miss && combatFx.defHp <= 0) ? (
              <span className="combat-scene__crt-flash" aria-hidden />
            ) : null}
            <span className="combat-scene__sky" aria-hidden />
            <span
              className={`combat-scene__floor combat-scene__floor--${combatFx.terrain}`}
              aria-hidden
            />
            <div className="combat-scene__battler-wrap combat-scene__battler-wrap--atk">
              <BattlerSprite
                key={`atk-${combatFx.swing ?? 1}`}
                classId={combatFx.atkClass}
                team={combatFx.atkTeam}
                striking={combatFx.style === "melee" || combatFx.style === "bow"}
                size={96}
              />
              <span className="combat-scene__battler-hp" aria-hidden>
                <NesHeart scale={1} />
                <NesDigits value={combatFx.atkHp} scale={1} pad={2} />
              </span>
            </div>
            {combatFx.style === "magic" ? (
              <SpellFx
                key={`spell-${combatFx.swing ?? 1}`}
                palette={spellPalette(combatFx.spellId)}
                size={56}
                className="combat-scene__spell-fx"
              />
            ) : (
              <>
                <SlashFx
                  key={`slash-${combatFx.swing ?? 1}`}
                  kind={combatFx.style === "bow" ? "bow" : "melee"}
                  size={56}
                  className="combat-scene__slash-fx"
                />
                {combatFx.style === "bow" ? (
                  <span className="combat-scene__arrow" aria-hidden />
                ) : null}
              </>
            )}
            {combatFx.triangle && combatFx.popup && !combatFx.popup.miss ? (
              <>
                <SlashFx
                  key={`spark-a-${combatFx.swing ?? 1}`}
                  kind="spark"
                  size={48}
                  className="combat-scene__hit-spark combat-scene__hit-spark--tri-1"
                />
                <SlashFx
                  key={`spark-b-${combatFx.swing ?? 1}`}
                  kind="spark"
                  size={48}
                  className="combat-scene__hit-spark combat-scene__hit-spark--tri-2"
                />
                <SlashFx
                  key={`spark-c-${combatFx.swing ?? 1}`}
                  kind="spark"
                  size={48}
                  className="combat-scene__hit-spark combat-scene__hit-spark--tri-3"
                />
                <span className="combat-triangle" aria-hidden>
                  △
                </span>
              </>
            ) : combatFx.popup && !combatFx.popup.miss ? (
              <SlashFx
                key={`spark-${combatFx.swing ?? 1}`}
                kind="spark"
                size={48}
                className="combat-scene__hit-spark"
              />
            ) : null}
            <div className="combat-scene__battler-wrap combat-scene__battler-wrap--def">
              <BattlerSprite
                key={`def-${combatFx.swing ?? 1}`}
                classId={combatFx.defClass}
                team={combatFx.defTeam}
                faceLeft
                hitFlash
                size={96}
              />
              <span className="combat-scene__battler-hp" aria-hidden>
                <NesHeart scale={1} />
                <NesDigits value={combatFx.defHp} scale={1} pad={2} />
              </span>
            </div>
            {combatFx.double ? (
              <span className="combat-double" aria-hidden>
                ×{combatFx.swing ?? 1}
              </span>
            ) : null}
            {combatFx.popup &&
            !combatFx.popup.miss &&
            combatFx.defHp <= 0 ? (
              <span className="combat-ko" aria-hidden>
                KO
              </span>
            ) : null}
            <span
              className={`combat-dmg${
                combatFx.popup?.miss
                  ? " combat-dmg--miss"
                  : combatFx.popup?.crit
                    ? " combat-dmg--crit"
                    : ""
              }`}
              aria-hidden
            >
              {combatFx.popup?.miss ? (
                <span className="combat-dmg__miss">MISS</span>
              ) : (
                <>
                  {combatFx.popup?.crit ? (
                    <span className="combat-dmg__crt">CRT</span>
                  ) : null}
                  <NesDigits
                    value={combatFx.popup?.dmg ?? combatFx.atc}
                    scale={3}
                    pad={2}
                  />
                </>
              )}
            </span>
          </div>
          <div className="combat-scene__strip">
            <div className={`combat-scene__side combat-scene__side--${combatFx.atkTeam}`}>
              <Portrait
                characterId={combatFx.atkId}
                classId={combatFx.atkClass}
                name={combatFx.atkName}
                size={48}
              />
              <CombatHudSide
                name={combatFx.atkName}
                className={CLASSES[combatFx.atkClass]?.name ?? combatFx.atkClass}
                hp={combatFx.atkHp}
                maxHp={combatFx.atkMaxHp}
                hit={combatFx.hit}
                atc={combatFx.atc}
                def={combatFx.def}
                align="left"
              />
            </div>
            <p className="combat-scene__vs">VS</p>
            <div className={`combat-scene__side combat-scene__side--${combatFx.defTeam}`}>
              <CombatHudSide
                name={combatFx.defName}
                className={CLASSES[combatFx.defClass]?.name ?? combatFx.defClass}
                hp={combatFx.defHp}
                maxHp={combatFx.defMaxHp}
                hit={combatFx.hit}
                atc={combatFx.atc}
                def={combatFx.def}
                align="right"
              />
              <Portrait
                characterId={combatFx.defId}
                classId={combatFx.defClass}
                name={combatFx.defName}
                size={48}
              />
            </div>
          </div>
        </div>
      )}

      {phaseBanner && !talk && (
        <div
          key={phaseBannerTick}
          className={[
            "phase-banner",
            "phase-banner--wipe",
            `phase-banner--${phaseBanner}`,
          ].join(" ")}
          aria-live="polite"
        >
          <span className="phase-banner__text">
            {phaseBanner === "player"
              ? "PLAYER PHASE"
              : phaseBanner === "enemy"
                ? "ENEMY PHASE"
                : phaseBanner === "reinforce"
                  ? "REINFORCEMENTS"
                  : phaseBanner === "victory"
                    ? "VICTORY"
                    : "DEFEAT"}
          </span>
          <span className="phase-banner__sub">
            {phaseBanner === "player"
              ? "我方行动"
              : phaseBanner === "enemy"
                ? "敌方行动"
                : phaseBanner === "reinforce"
                  ? "敌方援军"
                  : phaseBanner === "victory"
                    ? "战斗胜利"
                    : "战斗败北"}
          </span>
        </div>
      )}

      {expToast != null && !levelFlash && !talk ? (
        <ExpGainToast amount={expToast} />
      ) : null}

      {levelFlash && !talk && (
        <LevelUpPanel
          name={levelFlash.name}
          level={levelFlash.level}
          gains={levelFlash.gains}
          onDismiss={() => setLevelFlash(null)}
        />
      )}

      {(phase === "victory" || phase === "defeat") && !levelFlash && (
        <div className="battle__overlay">
          <div className="battle__modal">
            <p className="battle__brand">外伝</p>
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
            {phase === "victory" && victoryGold != null && victoryGold > 0 && (
              <p className="battle__loot" aria-label={`获得 ${victoryGold} 金`}>
                <span className="battle__loot-label">战利品</span>
                <NesDigits value={victoryGold} scale={2} pad={3} />
                <span className="battle__loot-label">G</span>
              </p>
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
                setPlayerTurn(1);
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

function UnitCard({
  unit,
  exp,
}: {
  unit: BattleUnit;
  exp?: number;
}) {
  const cls = CLASSES[unit.classId];
  const showExp = unit.team === "player" && exp != null;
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
              {unit.level != null ? (
                <>
                  {" · Lv."}
                  <NesDigits value={unit.level} scale={2} />
                </>
              ) : (
                ""
              )}
              {unit.boss ? " · 首领" : ""}
            </span>
          </p>
          <p className="unit-card__hp">
            <NesHeart scale={2} />
            <NesDigits value={unit.hp} scale={2} />
            <span className="unit-card__slash">/</span>
            <NesDigits value={unit.maxHp} scale={2} />
            <span className="unit-card__wpn">
              <WeaponIcon kind={equippedWeapon(unit).kind} scale={1} />
              {equippedWeapon(unit).name}
            </span>
          </p>
          {showExp ? (
            <p className="unit-card__exp">
              <NesExpBar exp={exp} scale={2} />
            </p>
          ) : null}
        </div>
      </div>
      <div className="unit-card__stats" role="list">
        <div className="unit-card__stat" role="listitem">
          <NesLabel kind="atc" scale={2} />
          <NesDigits value={unit.atk} scale={2} pad={2} />
        </div>
        <div className="unit-card__stat" role="listitem">
          <NesStatKanji kind="skl" scale={2} />
          <NesDigits value={unit.skl} scale={2} pad={2} />
        </div>
        <div className="unit-card__stat" role="listitem">
          <NesStatKanji kind="spd" scale={2} />
          <NesDigits value={unit.spd} scale={2} pad={2} />
        </div>
        <div className="unit-card__stat" role="listitem">
          <NesStatKanji kind="def" scale={2} />
          <NesDigits value={unit.def} scale={2} pad={2} />
        </div>
        <div className="unit-card__stat" role="listitem">
          <span className="unit-card__stat-txt">魔</span>
          <NesDigits value={unit.res} scale={2} pad={2} />
        </div>
        <div className="unit-card__stat" role="listitem">
          <NesStatKanji kind="troop" scale={2} />
          <NesDigits value={unit.move} scale={2} pad={2} />
        </div>
      </div>
    </div>
  );
}

/** Mid-battle adjacent free trade (Gaiden). */
function BattleTradePanel({
  units,
  bags,
  equipment,
  accessories,
  unitId,
  partnerId,
  onDone,
  onTrade,
}: {
  units: BattleUnit[];
  bags: Record<string, string[]>;
  equipment: Record<string, string>;
  accessories: Record<string, string>;
  unitId: string;
  partnerId: string;
  onDone: () => void;
  onTrade: (
    patch: {
      bags: Record<string, string[]>;
      equipment: Record<string, string>;
      accessories: Record<string, string>;
    },
    text: string,
  ) => void;
}) {
  const a = units.find((u) => u.id === unitId);
  const b = units.find((u) => u.id === partnerId);
  if (!a || !b) return null;
  const aCid = a.characterId ?? a.id;
  const bCid = b.characterId ?? b.id;
  const aBag = bags[aCid] ?? [];
  const bBag = bags[bCid] ?? [];

  const give = (fromCid: string, toCid: string, fromName: string, toName: string, wid: string) => {
    const fromBag = (bags[fromCid] ?? []).filter((id) => id !== wid);
    const toBag = [...(bags[toCid] ?? [])];
    if (!toBag.includes(wid)) toBag.push(wid);
    const nextEq = { ...equipment };
    const nextAcc = { ...accessories };
    if (nextEq[fromCid] === wid) delete nextEq[fromCid];
    if (nextAcc[fromCid] === wid) delete nextAcc[fromCid];
    onTrade(
      {
        bags: { ...bags, [fromCid]: fromBag, [toCid]: toBag },
        equipment: nextEq,
        accessories: nextAcc,
      },
      `${fromName} 将 ${WEAPONS[wid]?.name ?? wid} 交给了 ${toName}`,
    );
  };

  return (
    <div className="battle__equip battle__trade">
      <h3>交换 · {a.name} ↔ {b.name}</h3>
      <p className="panel__muted">外传式自由交易——交换后可继续攻击或待命。</p>
      <div className="battle__trade-cols">
        <div>
          <h4>{a.name}</h4>
          <ul className="battle__equip-list">
            {aBag.map((wid) => (
              <li key={`a-${wid}`}>
                <button
                  type="button"
                  className="battle__btn battle__btn--ghost"
                  onClick={() => give(aCid, bCid, a.name, b.name, wid)}
                >
                  {WEAPONS[wid]?.name ?? wid} →
                </button>
              </li>
            ))}
            {aBag.length === 0 && <li className="panel__muted">空</li>}
          </ul>
        </div>
        <div>
          <h4>{b.name}</h4>
          <ul className="battle__equip-list">
            {bBag.map((wid) => (
              <li key={`b-${wid}`}>
                <button
                  type="button"
                  className="battle__btn battle__btn--ghost"
                  onClick={() => give(bCid, aCid, b.name, a.name, wid)}
                >
                  ← {WEAPONS[wid]?.name ?? wid}
                </button>
              </li>
            ))}
            {bBag.length === 0 && <li className="panel__muted">空</li>}
          </ul>
        </div>
      </div>
      <button type="button" className="battle__btn" onClick={onDone}>
        完成交换
      </button>
    </div>
  );
}

type CombatFxStyle = "melee" | "bow" | "magic";

function combatStyleFor(unit: BattleUnit): CombatFxStyle {
  const w = equippedWeapon(unit);
  if (w.magical || w.kind === "magic") return "magic";
  if (w.kind === "bow") return "bow";
  return "melee";
}

/** HIT / displayed ATC (forecast dmg) / DEF for the bank000 combat strip. */
function combatHudStats(
  atk: BattleUnit,
  def: BattleUnit,
  map: Parameters<typeof forecastDamage>[2],
  playerTurn: number,
): { hit: number; atc: number; def: number } {
  const fc = forecastDamage(atk, def, map, playerTurn);
  return { hit: fc.hit, atc: fc.dmg, def: def.def };
}

/** NES Gaiden spell projectile palette keyed by weapon id. */
function spellPalette(spellId?: string): string {
  switch (spellId) {
    case "fire":
    case "ragnarok":
      return "fire";
    case "thunder":
    case "excalibur":
      return "thunder";
    case "seraphim":
    case "angel":
    case "aura":
      return "holy";
    case "nosferatu":
    case "miasma":
    case "death":
    case "medusa":
    case "oculus":
    case "ocular_beam":
      return "dark";
    case "recover":
    case "physic":
    case "fortify":
    case "heal":
    case "heal_ring":
      return "heal";
    default:
      return "arcane";
  }
}

function wait(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

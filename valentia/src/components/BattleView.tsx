import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CHAPTER_1 } from "../data/chapter1";
import { CLASSES } from "../data/classes";
import type { BattleLogEntry, BattleUnit, Phase, UiMode } from "../data/types";
import {
  checkPhaseEnd,
  computeAttackCells,
  computeMoveRange,
  forecastDamage,
  key,
  planEnemyTurn,
  resetMoved,
  resolveAttack,
  spawnUnits,
  tileAt,
  unitAt,
} from "../engine/battle";
import "./BattleView.css";

const TILE_LABEL: Record<string, string> = {
  plains: "平原",
  forest: "森林",
  mountain: "山地",
  fort: "堡垒",
  village: "村庄",
  water: "水域",
};

export function BattleView({ onTitle }: { onTitle: () => void }) {
  const chapter = CHAPTER_1;
  const map = chapter.map;
  const [units, setUnits] = useState<BattleUnit[]>(() => spawnUnits(chapter));
  const [phase, setPhase] = useState<Phase>("player");
  const [mode, setMode] = useState<UiMode>({ kind: "idle" });
  const [hover, setHover] = useState<{ x: number; y: number } | null>(null);
  const [log, setLog] = useState<BattleLogEntry[]>([
    { id: 0, text: `${chapter.title} · ${chapter.subtitle}——${map.objective}` },
  ]);
  const logId = useRef(1);
  const enemyBusy = useRef(false);
  const unitsRef = useRef(units);
  unitsRef.current = units;

  const pushLog = useCallback((text: string) => {
    const id = logId.current++;
    setLog((prev) => [...prev.slice(-40), { id, text }]);
  }, []);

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

  useEffect(() => {
    if (phase !== "enemy" || enemyBusy.current) return;
    enemyBusy.current = true;
    let cancelled = false;

    const run = async () => {
      const start = unitsRef.current.map((u) => ({ ...u }));
      const actions = planEnemyTurn(map, start);
      let next = start;

      for (const act of actions) {
        await wait(280);
        if (cancelled) return;
        next = next.map((u) => {
          if (u.id !== act.unitId || !u.alive) return u;
          return { ...u, x: act.x, y: act.y, moved: true };
        });
        setUnits(next.map((u) => ({ ...u })));
        const actor = next.find((u) => u.id === act.unitId);
        if (actor) pushLog(`${actor.name} 移动至 (${act.x + 1},${act.y + 1})`);

        if (act.attackId) {
          await wait(220);
          if (cancelled) return;
          const atk = next.find((u) => u.id === act.unitId)!;
          const def = next.find((u) => u.id === act.attackId);
          if (!def || !def.alive) continue;
          const entries: BattleLogEntry[] = [];
          let nid = logId.current;
          resolveAttack(atk, def, map, entries, () => nid++);
          logId.current = nid;
          for (const e of entries) pushLog(e.text);
          next = next.map((u) => {
            if (u.id === atk.id) return { ...atk };
            if (u.id === def.id) return { ...def };
            return u;
          });
          setUnits(next.map((u) => ({ ...u })));
        }
      }

      await wait(350);
      if (cancelled) return;
      const ended = checkPhaseEnd(next, "enemy");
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
  }, [phase, map, pushLog]);

  function selectPlayerUnit(unit: BattleUnit) {
    if (phase !== "player" || unit.team !== "player" || unit.moved || !unit.alive) return;
    const moveCells = [...computeMoveRange(map, units, unit)];
    const attackCells = [...computeAttackCells(map, units, unit)];
    setMode({ kind: "selected", unitId: unit.id, moveCells, attackCells });
  }

  function onCellClick(x: number, y: number) {
    if (phase !== "player" || mode.kind === "animating") return;
    const clicked = unitAt(units, x, y);

    if (mode.kind === "idle") {
      if (clicked && clicked.team === "player") selectPlayerUnit(clicked);
      return;
    }

    if (mode.kind === "selected") {
      const unit = units.find((u) => u.id === mode.unitId)!;
      if (clicked && clicked.id === unit.id) {
        // wait in place
        const attackCells = [...computeAttackCells(map, units, unit)];
        setMode({
          kind: "moved",
          unitId: unit.id,
          attackCells,
          fromX: unit.x,
          fromY: unit.y,
        });
        return;
      }
      if (mode.moveCells.includes(key(x, y))) {
        const next = units.map((u) =>
          u.id === unit.id ? { ...u, x, y } : u,
        );
        setUnits(next);
        const moved = next.find((u) => u.id === unit.id)!;
        const attackCells = [...computeAttackCells(map, next, moved)];
        setMode({
          kind: "moved",
          unitId: unit.id,
          attackCells,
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
      if (mode.attackCells.includes(key(x, y)) && clicked) {
        const next = units.map((u) => ({ ...u }));
        const atk = next.find((u) => u.id === unit.id)!;
        const def = next.find((u) => u.id === clicked.id)!;
        const entries: BattleLogEntry[] = [];
        let nid = logId.current;
        resolveAttack(atk, def, map, entries, () => nid++);
        logId.current = nid;
        for (const e of entries) pushLog(e.text);
        atk.moved = true;
        setUnits(next);
        setMode({ kind: "idle" });
        const ended = checkPhaseEnd(next, "player");
        if (ended === "victory" || ended === "defeat") {
          setPhase(ended);
          pushLog(ended === "victory" ? "胜利！" : "败北……");
          return;
        }
        if (next.filter((u) => u.team === "player" && u.alive && !u.moved).length === 0) {
          endPlayerTurn();
        }
        return;
      }
      // wait without attacking
      const next = units.map((u) =>
        u.id === unit.id ? { ...u, moved: true } : u,
      );
      setUnits(next);
      setMode({ kind: "idle" });
      pushLog(`${unit.name} 待命`);
      if (next.filter((u) => u.team === "player" && u.alive && !u.moved).length === 0) {
        endPlayerTurn();
      }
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
  const attackSet = new Set(
    mode.kind === "selected" || mode.kind === "moved" ? mode.attackCells : [],
  );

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
          <p className="battle__objective">{map.objective}</p>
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
            const u = unitAt(units, x, y);
            const isMove = moveSet.has(k);
            const isAtk = attackSet.has(k);
            const isHover = hover?.x === x && hover?.y === y;
            return (
              <button
                key={k}
                type="button"
                className={[
                  "cell",
                  `cell--${tile}`,
                  isMove ? "cell--move" : "",
                  isAtk ? "cell--attack" : "",
                  isHover ? "cell--hover" : "",
                ].join(" ")}
                onMouseEnter={() => setHover({ x, y })}
                onMouseLeave={() => setHover(null)}
                onClick={() => onCellClick(x, y)}
              >
                {u && (
                  <span
                    className={[
                      "unit",
                      `unit--${u.team}`,
                      u.moved ? "unit--moved" : "",
                      selectedUnit?.id === u.id ? "unit--selected" : "",
                    ].join(" ")}
                    title={`${u.name} (${CLASSES[u.classId]?.name})`}
                  >
                    <span className="unit__glyph">{u.name.slice(0, 1)}</span>
                    <span className="unit__hp">
                      <i style={{ width: `${(u.hp / u.maxHp) * 100}%` }} />
                    </span>
                  </span>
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

      {(phase === "victory" || phase === "defeat") && (
        <div className="battle__overlay">
          <div className="battle__modal">
            <p className="battle__brand">VALENTIA</p>
            <h2>{phase === "victory" ? "胜利" : "败北"}</h2>
            <button type="button" className="title__cta" onClick={onTitle}>
              返回标题
            </button>
            <button
              type="button"
              className="battle__btn"
              onClick={() => {
                setUnits(spawnUnits(chapter));
                setPhase("player");
                setMode({ kind: "idle" });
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

function UnitCard({ unit }: { unit: BattleUnit }) {
  const cls = CLASSES[unit.classId];
  return (
    <div className={`unit-card unit-card--${unit.team}`}>
      <p className="unit-card__name">
        {unit.name}
        <span>{cls?.name}</span>
      </p>
      <p className="unit-card__hp">
        HP {unit.hp}/{unit.maxHp}
      </p>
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

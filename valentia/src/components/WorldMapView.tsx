import { useEffect, useMemo, useRef, useState } from "react";
import { CAMPAIGN_NODES } from "../data/campaign";
import { CHARACTERS } from "../data/characters";
import { CLASSES } from "../data/classes";
import { isDungeonNode } from "../data/dungeons";
import { HUB_HIRE_COST, recruitsForHub } from "../data/recruits";
import {
  classCanUseWeapon,
  shopStockForHub,
  WEAPONS,
  weaponForClass,
} from "../data/weapons";
import type { CampaignProgress } from "../data/types";
import {
  canPromote,
  gainExp,
  promote,
  promoteAllowedAt,
  promoteGateHint,
  promoteTargets,
  shrineRoleLabel,
} from "../engine/growth";
import { playSfx, startBgm, stopBgm, unlockAudio } from "../engine/sfx";
import { NesDigits, NesHeart, PromoteCeremony } from "./CombatHud";
import { Portrait } from "./Portrait";
import { UnitSprite } from "./UnitSprite";
import { WeaponIcon } from "./WeaponIcon";
import {
  addGold,
  advanceWorldTurn,
  armiesMerged,
  armyForFocus,
  availableNodes,
  goldFor,
  mapPosFor,
  recruitCharacter,
  restOnWorldMap,
  switchFocusRoute,
  locationOffersServices,
  visitHub,
  withMapPos,
} from "../engine/progress";
import "./BattleView.css";
import "./WorldMapView.css";

/** NES Gaiden overworld backdrop (public/art/world-map-fe2.png). */
const NES_OVERWORLD_ART = "/art/world-map-fe2.png";

const STEP = 1.6;
const ENTER_RADIUS = 4.2;
const BOUNDS = { minX: 20, maxX: 60, minY: 2, maxY: 94 };

function clamp(n: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, n));
}

function dist(ax: number, ay: number, bx: number, by: number) {
  const dx = ax - bx;
  const dy = ay - by;
  return Math.hypot(dx, dy);
}

/** Cleared battle landmarks map to village / shrine / tower / fort glyph slots. */
function landmarkGlyphClass(
  nodeId: string,
  kind: string,
  cleared: boolean,
): string {
  if (kind === "hub") return "hub";
  if (kind === "ending") return "ending";
  if (isDungeonNode(nodeId)) return "dungeon";
  if (cleared && kind === "battle") {
    if (/shrine|temple|mila/i.test(nodeId)) return "shrine";
    if (/tower/i.test(nodeId)) return "tower";
    if (/fort|citadel|grieth/i.test(nodeId)) return "fort";
    return "village";
  }
  if (kind === "battle") return "battle";
  return kind;
}

interface Props {
  progress: CampaignProgress;
  onProgress: (p: CampaignProgress) => void;
  onEnterBattle: (chapterId: string, nodeId: string) => void;
  onEnterDungeon?: (nodeId: string) => void;
  onEnding: () => void;
  onTitle: () => void;
}

export function WorldMapView({
  progress,
  onProgress,
  onEnterBattle,
  onEnterDungeon,
  onEnding,
  onTitle,
}: Props) {
  useEffect(() => {
    startBgm("map");
    return () => stopBgm();
  }, []);
  const cleared = new Set(progress.cleared);
  const available = new Set(availableNodes(progress));
  const stageRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState(() => mapPosFor(progress));
  const [facing, setFacing] = useState<"left" | "right">("right");
  const [menuOpen, setMenuOpen] = useState(false);
  const [hubOpen, setHubOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [promoteFx, setPromoteFx] = useState<{
    characterId: string;
    name: string;
    fromClass: string;
    toClass: string;
    fromClassId: string;
    toClassId: string;
  } | null>(null);
  const progressRef = useRef(progress);
  progressRef.current = progress;
  const onProgressRef = useRef(onProgress);
  onProgressRef.current = onProgress;
  const persistTimer = useRef<number | null>(null);

  // When focus route changes (tab), snap the avatar to that army's parked spot.
  useEffect(() => {
    setPos(mapPosFor(progress));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on army switch
  }, [progress.focusRoute]);

  const lordId = progress.focusRoute === "alm" ? "alm" : "celica";
  const lordClass =
    progress.units[lordId]?.classId ?? CHARACTERS[lordId]?.classId ?? "fighter";
  const otherRoute = progress.focusRoute === "alm" ? "celica" : "alm";
  const otherLordId = otherRoute === "alm" ? "alm" : "celica";
  const otherLordClass =
    progress.units[otherLordId]?.classId ??
    CHARACTERS[otherLordId]?.classId ??
    "priestess";
  const otherPos = mapPosFor(progress, otherRoute);
  const showParkedOther = !armiesMerged(progress);

  const nearestOpen = useMemo(() => {
    let best: { id: string; d: number } | null = null;
    for (const node of Object.values(CAMPAIGN_NODES)) {
      const open = available.has(node.id) || node.id === progress.locationId;
      if (!open) continue;
      const d = dist(pos.x, pos.y, node.x, node.y);
      if (!best || d < best.d) best = { id: node.id, d };
    }
    return best && best.d <= ENTER_RADIUS ? best : null;
  }, [pos.x, pos.y, available, progress.locationId]);

  const nearestMarauder = useMemo(() => {
    let best: { id: string; d: number; label: string; chapterId: string } | null =
      null;
    for (const m of progress.marauders ?? []) {
      const d = dist(pos.x, pos.y, m.x, m.y);
      if (!best || d < best.d) {
        best = { id: m.id, d, label: m.label, chapterId: m.chapterId };
      }
    }
    return best && best.d <= ENTER_RADIUS ? best : null;
  }, [pos.x, pos.y, progress.marauders]);

  const select = (nodeId: string, fromRoam = false) => {
    const node = CAMPAIGN_NODES[nodeId];
    if (!node) return;
    if (!available.has(nodeId) && nodeId !== progressRef.current.locationId) return;
    unlockAudio();
    playSfx(fromRoam ? "ok" : "select");
    setPos({ x: node.x, y: node.y });
    // Entering a landmark advances the Gaiden overworld turn clock.
    const parked = advanceWorldTurn(
      withMapPos(progressRef.current, node.x, node.y, nodeId),
      1,
    );

    if (node.kind === "ending") {
      playSfx("ok");
      onProgress(parked);
      onEnding();
      return;
    }

    if (node.kind === "hub") {
      playSfx("ok");
      onProgress(visitHub(parked, nodeId));
      setHubOpen(true);
      return;
    }

    if (node.kind === "battle" && node.chapterId) {
      // Gaiden freeroam: cleared landmarks reopen as village/fort services.
      // Dungeons may still be entered from the facilities sheet / second Enter.
      if (cleared.has(nodeId)) {
        playSfx("ok");
        onProgress(visitHub(parked, nodeId));
        setHubOpen(true);
        return;
      }
      playSfx("ok");
      onProgress(parked);
      if (isDungeonNode(nodeId) && onEnterDungeon) {
        onEnterDungeon(nodeId);
        return;
      }
      onEnterBattle(node.chapterId, nodeId);
    }
  };

  const engageMarauder = (band: {
    id: string;
    chapterId: string;
  }) => {
    unlockAudio();
    playSfx("ok");
    const parked = withMapPos(
      progressRef.current,
      pos.x,
      pos.y,
      progressRef.current.locationId,
    );
    onProgress(parked);
    onEnterBattle(band.chapterId, `marauder:${band.id}`);
  };

  const tryEnterNearest = () => {
    // Prefer engaging a marauding band when standing on one.
    if (nearestMarauder) {
      engageMarauder(nearestMarauder);
      return;
    }
    if (!nearestOpen) return;
    select(nearestOpen.id, true);
  };

  const doRest = () => {
    unlockAudio();
    playSfx("ok");
    const parked = withMapPos(
      progressRef.current,
      pos.x,
      pos.y,
      progressRef.current.locationId,
    );
    onProgress(restOnWorldMap(parked));
    setMenuOpen(false);
  };

  useEffect(() => {
    stageRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if (e.key === "Escape") {
        e.preventDefault();
        if (statusOpen) {
          setStatusOpen(false);
          return;
        }
        if (hubOpen) {
          setHubOpen(false);
          return;
        }
        setMenuOpen((v) => !v);
        return;
      }

      if (menuOpen || hubOpen || statusOpen) return;

      if (e.key === "Enter" || e.key === " " || e.key === "e" || e.key === "E") {
        if (nearestMarauder) {
          e.preventDefault();
          unlockAudio();
          playSfx("ok");
          const parked = withMapPos(
            progressRef.current,
            pos.x,
            pos.y,
            progressRef.current.locationId,
          );
          onProgressRef.current(parked);
          onEnterBattle(nearestMarauder.chapterId, `marauder:${nearestMarauder.id}`);
          return;
        }
        if (nearestOpen) {
          e.preventDefault();
          select(nearestOpen.id, true);
        }
        return;
      }

      let dx = 0;
      let dy = 0;
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") dx = -STEP;
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") dx = STEP;
      if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") dy = -STEP;
      if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") dy = STEP;
      if (!dx && !dy) return;
      e.preventDefault();
      unlockAudio();
      playSfx("move");
      if (dx) setFacing(dx < 0 ? "left" : "right");
      setPos((p) => {
        const next = {
          x: clamp(p.x + dx, BOUNDS.minX, BOUNDS.maxX),
          y: clamp(p.y + dy, BOUNDS.minY, BOUNDS.maxY),
        };
        const merged = withMapPos(
          progressRef.current,
          next.x,
          next.y,
          progressRef.current.locationId,
        );
        progressRef.current = merged;
        if (persistTimer.current != null) window.clearTimeout(persistTimer.current);
        persistTimer.current = window.setTimeout(() => {
          onProgressRef.current(merged);
        }, 120);
        return next;
      });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [nearestOpen, nearestMarauder, menuOpen, hubOpen, statusOpen]);

  // Persist roam coords when leaving the map screen / unmount
  useEffect(() => {
    return () => {
      const p = progressRef.current;
      onProgress(withMapPos(p, pos.x, pos.y, p.locationId));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const here = CAMPAIGN_NODES[progress.locationId];
  const nearNode = nearestOpen ? CAMPAIGN_NODES[nearestOpen.id] : null;
  const locId = progress.locationId;
  const atHubServices = locationOffersServices(progress, locId);
  const atMilaStatue =
    locId.includes("mila") || locId.includes("statue");
  const canReenterDungeon =
    atHubServices && isDungeonNode(locId) && !!onEnterDungeon;

  return (
    <section className="wmap">
      <div className="wmap__shell">
        <div
          className="wmap__stage"
          ref={stageRef}
          tabIndex={0}
          role="application"
          aria-label="外传大地图：方向键移动，Enter 进入，Esc 指令"
          data-overworld={NES_OVERWORLD_ART}
        >
          {Object.values(CAMPAIGN_NODES).map((node) => {
            const isCleared = cleared.has(node.id);
            const isHere = progress.locationId === node.id;
            const isOpen = available.has(node.id) || isHere;
            const near = nearestOpen?.id === node.id;
            const dimRoute =
              node.route !== "shared" &&
              node.route !== progress.focusRoute &&
              !isHere;
            const glyphClass = landmarkGlyphClass(
              node.id,
              node.kind,
              isCleared,
            );
            return (
              <button
                key={node.id}
                type="button"
                className={[
                  "wmap__node",
                  `wmap__node--${glyphClass}`,
                  `wmap__node--${node.route}`,
                  isDungeonNode(node.id) ? "wmap__node--dungeon" : "",
                  isCleared ? "wmap__node--cleared" : "",
                  isHere ? "wmap__node--here" : "",
                  isOpen ? "wmap__node--open" : "wmap__node--locked",
                  near ? "wmap__node--near" : "",
                  dimRoute ? "wmap__node--dim" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                style={{ left: `${node.x}%`, top: `${node.y}%` }}
                disabled={!isOpen}
                onClick={() => select(node.id)}
                title={node.title}
              >
                <span className="wmap__node-glyph" aria-hidden />
                <span className="wmap__node-label">{node.title}</span>
              </button>
            );
          })}
          {(progress.marauders ?? []).map((m) => (
            <button
              key={m.id}
              type="button"
              className={[
                "wmap__party",
                "wmap__party--marauder",
                nearestMarauder?.id === m.id ? "wmap__party--marauder-near" : "",
              ]
                .filter(Boolean)
                .join(" ")}
              style={{ left: `${m.x}%`, top: `${m.y}%` }}
              title={`${m.label} · Enter 交战`}
              onClick={() => engageMarauder(m)}
            >
              <UnitSprite
                name={m.label}
                classId="brigand"
                team="enemy"
                hp={20}
                maxHp={20}
              />
              <span className="wmap__party-tag wmap__party-tag--enemy">
                {m.label}
              </span>
            </button>
          ))}
          {showParkedOther && (
            <div
              className={`wmap__party wmap__party--parked wmap__party--${otherRoute}`}
              style={{ left: `${otherPos.x}%`, top: `${otherPos.y}%` }}
              title={`${CHARACTERS[otherLordId]?.name ?? otherLordId}军（停驻）`}
              aria-hidden
            >
              <UnitSprite
                name={CHARACTERS[otherLordId]?.name ?? otherLordId}
                classId={otherLordClass}
                team="player"
                hp={progress.units[otherLordId]?.maxHp ?? 20}
                maxHp={progress.units[otherLordId]?.maxHp ?? 20}
              />
              <span className="wmap__party-tag">
                {otherRoute === "alm" ? "阿尔姆" : "赛莉卡"}
              </span>
            </div>
          )}
          <div
            className={`wmap__party wmap__party--active wmap__party--${progress.focusRoute} wmap__party--${facing}`}
            style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
            aria-hidden
          >
            <UnitSprite
              name={CHARACTERS[lordId]?.name ?? lordId}
              classId={lordClass}
              team="player"
              hp={progress.units[lordId]?.maxHp ?? 20}
              maxHp={progress.units[lordId]?.maxHp ?? 20}
            />
            <span className="wmap__party-tag wmap__party-tag--active">
              {progress.focusRoute === "alm" ? "阿尔姆" : "赛莉卡"}
            </span>
          </div>

          {menuOpen && (
            <div className="wmap__menu" role="menu">
              <button type="button" onClick={doRest}>
                ▶ 休息（推进回合）
              </button>
              <button
                type="button"
                onClick={() => {
                  playSfx("select");
                  setStatusOpen(true);
                  setMenuOpen(false);
                }}
              >
                ▶ 状态
              </button>
              <button
                type="button"
                onClick={() => {
                  playSfx("ok");
                  onProgress(switchFocusRoute(progress, "alm", pos));
                  setMenuOpen(false);
                }}
              >
                ▶ 阿尔姆军
              </button>
              <button
                type="button"
                onClick={() => {
                  playSfx("ok");
                  onProgress(switchFocusRoute(progress, "celica", pos));
                  setMenuOpen(false);
                }}
              >
                ▶ 赛莉卡军
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onTitle();
                }}
              >
                ▶ 标题画面
              </button>
              <button type="button" onClick={() => setMenuOpen(false)}>
                ▶ 关闭
              </button>
            </div>
          )}

          {statusOpen && (
            <div className="wmap__sheet" role="dialog" aria-label="状态">
              <button
                type="button"
                className="wmap__sheet-close"
                onClick={() => setStatusOpen(false)}
              >
                关闭
              </button>
              <h2>状态</h2>
              <p className="wmap__status-gold">
                {progress.focusRoute === "alm" ? "阿尔姆军" : "赛莉卡军"} ·{" "}
                <span className="wmap__gold-row">
                  G
                  <NesDigits value={goldFor(progress)} scale={2} pad={4} />
                </span>
                · 第{progress.worldTurn ?? 0}回合
              </p>
              <ul className="wmap__status-list">
                {armyForFocus(progress).map((id) => {
                  const st = progress.units[id];
                  const c = CHARACTERS[id];
                  if (!st || !c) return null;
                  const eq =
                    progress.equipment?.[id] ??
                    weaponForClass(st.classId).id;
                  const acc = progress.accessories?.[id];
                  return (
                    <li key={id} className="wmap__status-row">
                      <div className="wmap__status-sprites">
                        <UnitSprite
                          name={c.name}
                          classId={st.classId}
                          team="player"
                          hp={st.hp}
                          maxHp={st.maxHp}
                        />
                        <Portrait
                          characterId={id}
                          classId={st.classId}
                          name={c.name}
                          size={40}
                        />
                      </div>
                      <div>
                        <strong>
                          {c.name} · {CLASSES[st.classId]?.name} Lv.
                          <NesDigits value={st.level} scale={2} pad={2} />
                        </strong>
                        <p className="wmap__status-hp">
                          <NesHeart scale={2} />
                          <NesDigits value={st.maxHp} scale={2} pad={2} />
                          <span className="wmap__hint">
                            {" "}
                            力{st.atk} 技{st.skl} 速{st.spd} 幸{st.lck} 防
                            {st.def} 魔{st.res}
                          </span>
                        </p>
                        <p className="wmap__hint">
                          武器：{WEAPONS[eq]?.name ?? eq}
                          {acc ? ` · 饰品：${WEAPONS[acc]?.name ?? acc}` : ""}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {hubOpen && atHubServices && (
            <div className="wmap__sheet" role="dialog" aria-label="据点">
              <button
                type="button"
                className="wmap__sheet-close"
                onClick={() => setHubOpen(false)}
              >
                关闭
              </button>
              <h2>{here?.title ?? "据点"}</h2>
              <p>{here?.blurb}</p>

              {canReenterDungeon && (
                <div className="wmap__promote">
                  <h3>再入地城</h3>
                  <p className="wmap__hint">外传神殿／塔可再次探索未清房间。</p>
                  <button
                    type="button"
                    className="battle__btn"
                    onClick={() => {
                      setHubOpen(false);
                      onEnterDungeon?.(locId);
                    }}
                  >
                    进入地城
                  </button>
                </div>
              )}

              {recruitsForHub(progress.locationId).length > 0 && (
                <div className="wmap__promote">
                  <h3>村庄招募</h3>
                  <ul>
                    {recruitsForHub(progress.locationId)
                      .filter((id) => !progress.roster.includes(id))
                      .filter((id) => {
                        const c = CHARACTERS[id];
                        if (!c) return false;
                        const focus = progress.focusRoute;
                        return c.route === focus || c.route === "both";
                      })
                      .map((id) => {
                        const c = CHARACTERS[id];
                        if (!c) return null;
                        const fee = HUB_HIRE_COST[id] ?? 0;
                        const gold = goldFor(progress);
                        return (
                          <li key={id}>
                            <span className="wmap__recruit-row">
                              <Portrait
                                characterId={id}
                                classId={c.classId}
                                name={c.name}
                                size={40}
                              />
                              <span>
                                {c.name} · {CLASSES[c.classId]?.name} Lv.
                                <NesDigits value={c.level} scale={2} pad={2} />
                                {fee > 0 ? (
                                  <span className="wmap__gold-row">
                                    {" "}
                                    ·
                                    <NesDigits value={fee} scale={2} pad={3} />G
                                  </span>
                                ) : null}
                              </span>
                            </span>
                            <button
                              type="button"
                              className="battle__btn"
                              disabled={fee > 0 && gold < fee}
                              onClick={() => {
                                if (fee > 0 && goldFor(progress) < fee) return;
                                playSfx("ok");
                                let next =
                                  fee > 0 ? addGold(progress, -fee) : progress;
                                next = recruitCharacter(next, id);
                                onProgress(next);
                              }}
                            >
                              {fee > 0 ? "雇佣" : "入队"}
                            </button>
                          </li>
                        );
                      })}
                  </ul>
                  {recruitsForHub(progress.locationId).every((id) =>
                    progress.roster.includes(id),
                  ) && <p className="wmap__hint">此地暂无新同伴。</p>}
                </div>
              )}

              <ShopPanel
                progress={progress}
                hubId={progress.locationId}
                onProgress={onProgress}
              />

              <TradePanel progress={progress} onProgress={onProgress} />

              <div className="wmap__promote">
                <h3>圣泉</h3>
                <p className="wmap__hint">
                  外传圣泉：涤净伤势，全员获得少许经验（每地可祈愿一次）。
                </p>
                <button
                  type="button"
                  className="battle__btn"
                  disabled={progress.cleared.includes(
                    `spring:${progress.locationId}`,
                  )}
                  onClick={() => {
                    const mark = `spring:${progress.locationId}`;
                    if (progress.cleared.includes(mark)) return;
                    const units = { ...progress.units };
                    for (const id of armyForFocus(progress)) {
                      const st = units[id];
                      if (!st) continue;
                      units[id] = gainExp(st, 8).state;
                    }
                    onProgress({
                      ...progress,
                      units,
                      cleared: [...progress.cleared, mark],
                    });
                  }}
                >
                  {progress.cleared.includes(`spring:${progress.locationId}`)
                    ? "已祈愿"
                    : "圣泉祈愿"}
                </button>
              </div>

              {atMilaStatue && (
                <div className="wmap__promote">
                  <h3>米拉像祈祷</h3>
                  <p className="wmap__hint">
                    外传米拉像：向女神祈祷可获金币祝福（每座一次）。
                  </p>
                  <button
                    type="button"
                    className="battle__btn"
                    disabled={progress.cleared.includes(
                      `mila:${progress.locationId}`,
                    )}
                    onClick={() => {
                      const mark = `mila:${progress.locationId}`;
                      if (progress.cleared.includes(mark)) return;
                      onProgress(
                        addGold(
                          {
                            ...progress,
                            cleared: [...progress.cleared, mark],
                          },
                          80,
                        ),
                      );
                    }}
                  >
                    {progress.cleared.includes(`mila:${progress.locationId}`)
                      ? "已祈祷"
                      : "祈祷（+80G）"}
                  </button>
                </div>
              )}

              {(progress.focusRoute === "celica" ||
                progress.locationId.startsWith("celica") ||
                progress.locationId === "merge-ready") && (
                <div className="wmap__promote">
                  <h3>竞技场</h3>
                  <p className="wmap__hint">
                    外传式试炼战：赢得金币，败则撤回地图（不影响主线）。
                  </p>
                  <button
                    type="button"
                    className="battle__btn"
                    onClick={() =>
                      onEnterBattle("celica-arena", "celica-arena")
                    }
                  >
                    挑战竞技场
                  </button>
                </div>
              )}

              {(progress.fallen?.length ?? 0) > 0 && (
                <div className="wmap__promote wmap__fallen">
                  <h3>英灵录</h3>
                  <p className="wmap__hint">
                    {progress.fallen
                      .map((id) => CHARACTERS[id]?.name ?? id)
                      .join("、")}
                    — 已永久离队（外传规则）。
                  </p>
                </div>
              )}

              <div className="wmap__promote">
                <h3>神殿转职</h3>
                <p className="wmap__hint">{shrineRoleLabel(progress.locationId)}</p>
                <ul>
                  {armyForFocus(progress).flatMap((id) => {
                    const st = progress.units[id];
                    if (!st || !canPromote(st)) return [];
                    const allowed = promoteAllowedAt(
                      progress.locationId,
                      st.classId,
                      id,
                    );
                    const gate = promoteGateHint(
                      progress.locationId,
                      st.classId,
                      id,
                    );
                    if (!allowed) {
                      return [
                        <li key={id} className="wmap__promote-blocked">
                          <span>
                            {CHARACTERS[id]?.name ?? id} ·{" "}
                            {CLASSES[st.classId]?.name} Lv.{st.level}
                          </span>
                          <span className="wmap__hint">{gate}</span>
                        </li>,
                      ];
                    }
                    const targets = promoteTargets(st);
                    const multi = targets.length > 1;
                    return [
                      <li key={id}>
                        <span>
                          {CHARACTERS[id]?.name ?? id} ·{" "}
                          {CLASSES[st.classId]?.name} Lv.{st.level}
                          {!multi && targets[0]
                            ? ` → ${CLASSES[targets[0]]?.name ?? targets[0]}`
                            : multi
                              ? " · 选择职业"
                              : ""}
                        </span>
                        {multi ? (
                          <span className="wmap__promote-picks">
                            {targets.map((tid) => (
                              <button
                                key={tid}
                                type="button"
                                className="battle__btn"
                                onClick={() => {
                                  const fromClassId = st.classId;
                                  const p = promote(st, tid);
                                  if (!p) return;
                                  playSfx("promote");
                                  setPromoteFx({
                                    characterId: id,
                                    name: CHARACTERS[id]?.name ?? id,
                                    fromClass:
                                      CLASSES[fromClassId]?.name ?? fromClassId,
                                    toClass: CLASSES[tid]?.name ?? tid,
                                    fromClassId,
                                    toClassId: tid,
                                  });
                                  onProgress({
                                    ...progress,
                                    units: { ...progress.units, [id]: p },
                                  });
                                }}
                              >
                                {CLASSES[tid]?.name ?? tid}
                              </button>
                            ))}
                          </span>
                        ) : (
                          <button
                            type="button"
                            className="battle__btn"
                            onClick={() => {
                              const fromClassId = st.classId;
                              const p = promote(st);
                              if (!p) return;
                              const toClassId = p.classId;
                              playSfx("promote");
                              setPromoteFx({
                                characterId: id,
                                name: CHARACTERS[id]?.name ?? id,
                                fromClass:
                                  CLASSES[fromClassId]?.name ?? fromClassId,
                                toClass:
                                  CLASSES[toClassId]?.name ?? toClassId,
                                fromClassId,
                                toClassId,
                              });
                              onProgress({
                                ...progress,
                                units: { ...progress.units, [id]: p },
                              });
                            }}
                          >
                            转职
                          </button>
                        )}
                      </li>,
                    ];
                  })}
                </ul>
              </div>
            </div>
          )}
        </div>

        {promoteFx && (
          <PromoteCeremony
            {...promoteFx}
            onDone={() => {
              setPromoteFx(null);
              playSfx("ok");
            }}
          />
        )}

        <footer className="wmap__hud">
          <div className="wmap__hud-row">
            <h2 className="wmap__hud-title">
              {nearestMarauder?.label ??
                nearNode?.title ??
                here?.title ??
                "——"}
            </h2>
            <p className="wmap__hud-meta">
              第{progress.worldTurn ?? 0}回合 ·{" "}
              {progress.focusRoute === "alm" ? "阿尔姆军" : "赛莉卡军"} ·{" "}
              {armyForFocus(progress).length}人 · {goldFor(progress)}G
              {(progress.marauders?.length ?? 0) > 0
                ? ` · 游荡${progress.marauders!.length}`
                : ""}
            </p>
          </div>
          <div className="wmap__hud-cmds">
            <button
              type="button"
              className="wmap__cmd wmap__cmd--go"
              disabled={!nearestOpen && !nearestMarauder}
              onClick={tryEnterNearest}
            >
              {nearestMarauder ? "交战" : "进入"}
            </button>
            <button type="button" className="wmap__cmd" onClick={doRest}>
              休息
            </button>
            <button
              type="button"
              className={statusOpen ? "wmap__cmd wmap__cmd--on" : "wmap__cmd"}
              onClick={() => {
                setStatusOpen(true);
                playSfx("select");
              }}
            >
              状态
            </button>
            <button
              type="button"
              className="wmap__cmd"
              disabled={!atHubServices}
              onClick={() => {
                if (!atHubServices) return;
                setHubOpen(true);
                playSfx("select");
              }}
            >
              设施
            </button>
            <button
              type="button"
              className={menuOpen ? "wmap__cmd wmap__cmd--on" : "wmap__cmd"}
              onClick={() => setMenuOpen((v) => !v)}
            >
              指令
            </button>
            <button type="button" className="wmap__cmd" onClick={onTitle}>
              标题
            </button>
          </div>
          <p className="wmap__hint">
            ↑↓←→／WASD · Enter 进入／交战 · 休息推进回合 · Esc 指令／状态
          </p>
        </footer>
      </div>
    </section>
  );
}


/** Gaiden hub weapon house: buy stock, equip/sell from personal bag. */
function ShopPanel({
  progress,
  hubId,
  onProgress,
}: {
  progress: CampaignProgress;
  hubId: string;
  onProgress: (p: CampaignProgress) => void;
}) {
  const army = armyForFocus(progress);
  const [buyer, setBuyer] = useState(army[0] ?? "alm");
  const classId = progress.units[buyer]?.classId ?? CHARACTERS[buyer]?.classId ?? "fighter";
  const equipped =
    progress.equipment?.[buyer] ?? weaponForClass(classId).id;
  const accessory = progress.accessories?.[buyer];
  const gold = goldFor(progress);
  const bag = progress.bags?.[buyer] ?? [];
  const stock = shopStockForHub(hubId);

  function weaponIsAccessory(wid: string) {
    const w = WEAPONS[wid];
    if (!w) return false;
    return (
      w.kind === "shield" ||
      !!(w.passive && w.passive !== "expel" && w.passive !== "warp") ||
      !!w.defBonus ||
      !!w.doubleGrowth
    );
  }

  function buyWeapon(wid: string) {
    const w = WEAPONS[wid];
    if (!w || gold < w.cost) return;
    if (!classCanUseWeapon(classId, wid, buyer)) return;
    playSfx("ok");
    const paid = addGold(progress, -w.cost);
    const nextBag = [...(paid.bags?.[buyer] ?? []), wid];
    const isAccessory = weaponIsAccessory(wid);
    if (isAccessory) {
      onProgress({
        ...paid,
        bags: { ...(paid.bags ?? {}), [buyer]: nextBag },
        accessories: { ...(paid.accessories ?? {}), [buyer]: wid },
      });
    } else {
      onProgress({
        ...paid,
        bags: { ...(paid.bags ?? {}), [buyer]: nextBag },
        equipment: { ...(paid.equipment ?? {}), [buyer]: wid },
      });
    }
  }

  return (
    <div className="wmap__shop">
      <h3 className="wmap__shop-title">
        武器屋 ·{" "}
        <span className="wmap__gold-row">
          G
          <NesDigits value={gold} scale={2} pad={4} />
        </span>
      </h3>
      <p className="wmap__hint wmap__shop-sub">
        外传各据点设有武器屋，可花金币购入兵器；背包内亦可换装或折价卖出。
      </p>
      <label className="wmap__shop-buyer">
        整备对象
        <select value={buyer} onChange={(e) => setBuyer(e.target.value)}>
          {army.map((id) => (
            <option key={id} value={id}>
              {CHARACTERS[id]?.name ?? id}
            </option>
          ))}
        </select>
      </label>
      <p className="wmap__hint">
        武器：{WEAPONS[equipped]?.name ?? equipped}
        {accessory ? ` · 饰品：${WEAPONS[accessory]?.name ?? accessory}` : ""} ·{" "}
        {CLASSES[classId]?.name ?? classId}
      </p>
      <h4 className="wmap__shop-sub">店内库存</h4>
      <ul className="wmap__shop-stock">
        {stock.map((wid) => {
          const w = WEAPONS[wid];
          if (!w) return null;
          const canUse = classCanUseWeapon(classId, wid, buyer);
          return (
            <li key={wid}>
              <span className="wmap__shop-item">
                <WeaponIcon kind={w.kind} scale={1} />
                {w.name}
                <span className="wmap__shop-price">
                  {" "}
                  · <NesDigits value={w.cost} scale={2} pad={0} />G
                </span>
              </span>
              <button
                type="button"
                className="battle__btn"
                disabled={!canUse || gold < w.cost}
                onClick={() => buyWeapon(wid)}
              >
                购买
              </button>
            </li>
          );
        })}
      </ul>
      {bag.length === 0 ? (
        <p className="wmap__hint">背包空空——购入或击败首领、探访村庄可获得武器。</p>
      ) : (
        <ul>
          {bag.map((wid) => {
            const w = WEAPONS[wid];
            if (!w) return null;
            const isAccessory = weaponIsAccessory(wid);
            const on = isAccessory ? accessory === wid : equipped === wid;
            const sell = Math.floor(w.cost / 2);
            return (
              <li key={wid}>
                <span className="wmap__shop-item">
                  <WeaponIcon kind={w.kind} scale={1} />
                  {w.name}
                  {on ? "（装备中）" : ""}
                  {sell > 0 ? (
                    <>
                      {" "}
                      · 售价 <NesDigits value={sell} scale={2} pad={0} />G
                    </>
                  ) : (
                    ""
                  )}
                </span>
                <button
                  type="button"
                  className="battle__btn"
                  disabled={on || !classCanUseWeapon(classId, wid, buyer)}
                  onClick={() =>
                    isAccessory
                      ? onProgress({
                          ...progress,
                          accessories: {
                            ...(progress.accessories ?? {}),
                            [buyer]: wid,
                          },
                        })
                      : onProgress({
                          ...progress,
                          equipment: {
                            ...(progress.equipment ?? {}),
                            [buyer]: wid,
                          },
                        })
                  }
                >
                  装备
                </button>
                <button
                  type="button"
                  className="battle__btn battle__btn--ghost"
                  disabled={on || sell <= 0}
                  onClick={() => {
                    const nextBag = bag.filter((id) => id !== wid);
                    const nextAcc = { ...(progress.accessories ?? {}) };
                    if (isAccessory && nextAcc[buyer] === wid) {
                      delete nextAcc[buyer];
                    }
                    const sold = addGold(progress, sell);
                    onProgress({
                      ...sold,
                      bags: { ...(sold.bags ?? {}), [buyer]: nextBag },
                      accessories: nextAcc,
                    });
                  }}
                >
                  出售
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** Gaiden-style hub item trade between roster members. */
function TradePanel({
  progress,
  onProgress,
}: {
  progress: CampaignProgress;
  onProgress: (p: CampaignProgress) => void;
}) {
  const living = armyForFocus(progress);
  const [from, setFrom] = useState(living[0] ?? "");
  const [to, setTo] = useState(living[1] ?? living[0] ?? "");
  if (living.length < 2) return null;
  const bag = progress.bags?.[from] ?? [];
  const fromName = CHARACTERS[from]?.name ?? from;
  const toName = CHARACTERS[to]?.name ?? to;

  const give = (wid: string) => {
    if (!from || !to || from === to) return;
    const fromBag = (progress.bags?.[from] ?? []).filter((id) => id !== wid);
    const toBag = [...(progress.bags?.[to] ?? [])];
    if (!toBag.includes(wid)) toBag.push(wid);
    const equipment = { ...(progress.equipment ?? {}) };
    const accessories = { ...(progress.accessories ?? {}) };
    if (equipment[from] === wid) delete equipment[from];
    if (accessories[from] === wid) delete accessories[from];
    onProgress({
      ...progress,
      bags: {
        ...(progress.bags ?? {}),
        [from]: fromBag,
        [to]: toBag,
      },
      equipment,
      accessories,
    });
  };

  return (
    <div className="wmap__promote">
      <h3>物品交换</h3>
      <p className="wmap__hint">在整备点于同伴之间移交武器与饰品。</p>
      <div className="wmap__trade-pick">
        <label>
          交出
          <select value={from} onChange={(e) => setFrom(e.target.value)}>
            {living.map((id) => (
              <option key={id} value={id}>
                {CHARACTERS[id]?.name ?? id}
              </option>
            ))}
          </select>
        </label>
        <label>
          接收
          <select value={to} onChange={(e) => setTo(e.target.value)}>
            {living.map((id) => (
              <option key={id} value={id}>
                {CHARACTERS[id]?.name ?? id}
              </option>
            ))}
          </select>
        </label>
      </div>
      {bag.length === 0 ? (
        <p className="wmap__hint">{fromName} 的行囊是空的。</p>
      ) : (
        <ul>
          {bag.map((wid) => {
            const w = WEAPONS[wid];
            if (!w) return null;
            return (
              <li key={wid}>
                <span>
                  {w.name}
                  {progress.equipment?.[from] === wid ? " · 已装备" : ""}
                  {progress.accessories?.[from] === wid ? " · 饰品" : ""}
                </span>
                <button
                  type="button"
                  className="battle__btn"
                  disabled={from === to}
                  onClick={() => give(wid)}
                >
                  交给{toName}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

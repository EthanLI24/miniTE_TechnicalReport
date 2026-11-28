import { useState } from "react";
import { CAMPAIGN_NODES } from "../data/campaign";
import { CHARACTERS } from "../data/characters";
import { CLASSES } from "../data/classes";
import { recruitsForHub } from "../data/recruits";
import {
  classCanUseWeapon,
  shopStockForHub,
  WEAPONS,
  weaponForClass,
} from "../data/weapons";
import type { CampaignProgress } from "../data/types";
import { canPromote, promote, promoteTargets } from "../engine/growth";
import { Portrait } from "./Portrait";
import { availableNodes, recruitCharacter, visitHub } from "../engine/progress";
import "./BattleView.css";
import "./WorldMapView.css";

interface Props {
  progress: CampaignProgress;
  onProgress: (p: CampaignProgress) => void;
  onEnterBattle: (chapterId: string, nodeId: string) => void;
  onEnding: () => void;
  onTitle: () => void;
}

export function WorldMapView({
  progress,
  onProgress,
  onEnterBattle,
  onEnding,
  onTitle,
}: Props) {
  const cleared = new Set(progress.cleared);
  const available = new Set(availableNodes(progress));

  const select = (nodeId: string) => {
    const node = CAMPAIGN_NODES[nodeId];
    if (!node) return;
    if (!available.has(nodeId) && nodeId !== progress.locationId) return;

    if (node.kind === "ending") {
      onProgress({ ...progress, locationId: nodeId });
      onEnding();
      return;
    }

    if (node.kind === "hub") {
      onProgress(visitHub(progress, nodeId));
      return;
    }

    if (node.kind === "battle" && node.chapterId) {
      onProgress({ ...progress, locationId: nodeId });
      onEnterBattle(node.chapterId, nodeId);
    }
  };

  return (
    <section className="wmap">
      <header className="wmap__top">
        <div>
          <p className="wmap__brand">VALENTIA</p>
          <h1 className="wmap__title">瓦伦西亚大陆</h1>
          <p className="wmap__lede">
            双线推进：阿尔姆与赛莉卡各自攻略后，在杜马神殿汇合。
          </p>
        </div>
        <div className="wmap__actions">
          <button
            type="button"
            className={
              progress.focusRoute === "alm" ? "wmap__tab wmap__tab--on" : "wmap__tab"
            }
            onClick={() => onProgress({ ...progress, focusRoute: "alm" })}
          >
            阿尔姆线
          </button>
          <button
            type="button"
            className={
              progress.focusRoute === "celica"
                ? "wmap__tab wmap__tab--on"
                : "wmap__tab"
            }
            onClick={() => onProgress({ ...progress, focusRoute: "celica" })}
          >
            赛莉卡线
          </button>
          <button type="button" className="battle__btn" onClick={onTitle}>
            标题
          </button>
        </div>
      </header>

      <div className="wmap__stage">
        <div className="wmap__sea" aria-hidden />
        <div className="wmap__land" aria-hidden />
        <svg className="wmap__routes" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          {Object.values(CAMPAIGN_NODES).flatMap((node) =>
            node.next.map((nid) => {
              const dest = CAMPAIGN_NODES[nid];
              if (!dest) return null;
              const lit = cleared.has(node.id) || available.has(nid) || nid === progress.locationId;
              return (
                <line
                  key={`${node.id}->${nid}`}
                  x1={node.x}
                  y1={node.y}
                  x2={dest.x}
                  y2={dest.y}
                  className={lit ? "wmap__route wmap__route--lit" : "wmap__route"}
                />
              );
            }),
          )}
        </svg>
        {Object.values(CAMPAIGN_NODES).map((node) => {
          const isCleared = cleared.has(node.id);
          const isHere = progress.locationId === node.id;
          const isOpen = available.has(node.id) || isHere;
          const dimRoute =
            node.route !== "shared" &&
            node.route !== progress.focusRoute &&
            !isHere;
          return (
            <button
              key={node.id}
              type="button"
              className={[
                "wmap__node",
                `wmap__node--${node.kind}`,
                `wmap__node--${node.route}`,
                isCleared ? "wmap__node--cleared" : "",
                isHere ? "wmap__node--here" : "",
                isOpen ? "wmap__node--open" : "wmap__node--locked",
                dimRoute ? "wmap__node--dim" : "",
              ]
                .filter(Boolean)
                .join(" ")}
              style={{ left: `${node.x}%`, top: `${node.y}%` }}
              disabled={!isOpen}
              onClick={() => select(node.id)}
              title={node.blurb}
            >
              <span className="wmap__node-label">{node.title}</span>
            </button>
          );
        })}
      </div>

      <aside className="wmap__panel">
        <h2>{CAMPAIGN_NODES[progress.locationId]?.title ?? "——"}</h2>
        <p>{CAMPAIGN_NODES[progress.locationId]?.blurb}</p>
        <p className="wmap__meta">
          已通关节点 {progress.cleared.length} · 队伍 {progress.roster.length} 人 · 金币{" "}
          {progress.gold ?? 0}
        </p>
        <p className="wmap__hint">点击高亮地点进入战斗或整备。先打通两条线再汇合终战。</p>

        {CAMPAIGN_NODES[progress.locationId]?.kind === "hub" && (
          <>
            <div className="wmap__promote">
              <h3>村庄招募</h3>
              <ul>
                {recruitsForHub(progress.locationId)
                  .filter((id) => !progress.roster.includes(id))
                  .map((id) => {
                    const c = CHARACTERS[id];
                    if (!c) return null;
                    return (
                      <li key={id}>
                        <span className="wmap__recruit-row">
                          <Portrait
                            characterId={id}
                            classId={c.classId}
                            name={c.name}
                            size={36}
                          />
                          {c.name} · {CLASSES[c.classId]?.name} Lv.{c.level}
                        </span>
                        <button
                          type="button"
                          className="battle__btn"
                          onClick={() => onProgress(recruitCharacter(progress, id))}
                        >
                          入队
                        </button>
                      </li>
                    );
                  })}
              </ul>
              {recruitsForHub(progress.locationId).every((id) =>
                progress.roster.includes(id),
              ) && <p className="wmap__hint">此地暂无新同伴。</p>}
            </div>

            <ShopPanel
              progress={progress}
              hubId={progress.locationId}
              onProgress={onProgress}
            />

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
                  onClick={() => onEnterBattle("celica-arena", "celica-arena")}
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
              <h3>神殿转职（Lv.3+）</h3>
              <ul>
                {progress.roster.map((id) => {
                  const st = progress.units[id];
                  if (!st || !canPromote(st)) return null;
                  const targets = promoteTargets(st);
                  const multi = targets.length > 1;
                  return (
                    <li key={id}>
                      <span>
                        {CHARACTERS[id]?.name ?? id} · {CLASSES[st.classId]?.name}{" "}
                        Lv.{st.level}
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
                                const p = promote(st, tid);
                                if (!p) return;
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
                            const p = promote(st);
                            if (!p) return;
                            onProgress({
                              ...progress,
                              units: { ...progress.units, [id]: p },
                            });
                          }}
                        >
                          转职
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          </>
        )}
      </aside>
    </section>
  );
}

function ShopPanel({
  progress,
  hubId,
  onProgress,
}: {
  progress: CampaignProgress;
  hubId: string;
  onProgress: (p: CampaignProgress) => void;
}) {
  const [buyer, setBuyer] = useState(progress.roster[0] ?? "alm");
  const classId = progress.units[buyer]?.classId ?? CHARACTERS[buyer]?.classId ?? "fighter";
  const equipped =
    progress.equipment?.[buyer] ?? weaponForClass(classId).id;
  const accessory = progress.accessories?.[buyer];
  const stock = shopStockForHub(hubId);
  const gold = progress.gold ?? 0;

  return (
    <div className="wmap__promote">
      <h3>武器店 · {gold}G</h3>
      <label className="wmap__shop-buyer">
        装备对象
        <select value={buyer} onChange={(e) => setBuyer(e.target.value)}>
          {progress.roster.map((id) => (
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
      <ul>
        {stock.map((wid) => {
          const w = WEAPONS[wid];
          if (!w || w.cost <= 0) return null;
          const usable = classCanUseWeapon(classId, wid);
          if (!usable) return null;
          const isAccessory = !!w.passive;
          return (
            <li key={wid}>
              <span>
                {w.name}
                {isAccessory
                  ? ` · 每回合回${w.passiveAmount ?? 5}HP`
                  : ` · Mt${w.mt} Hit${w.hit}`}
                {w.hpCost ? ` · HP${w.hpCost}` : ""} · {w.cost}G
              </span>
              <button
                type="button"
                className="battle__btn"
                disabled={gold < w.cost}
                onClick={() => {
                  if ((progress.gold ?? 0) < w.cost) return;
                  const bag = progress.bags?.[buyer] ?? [];
                  const nextBag = bag.includes(w.id) ? bag : [...bag, w.id];
                  if (isAccessory) {
                    onProgress({
                      ...progress,
                      gold: (progress.gold ?? 0) - w.cost,
                      accessories: {
                        ...(progress.accessories ?? {}),
                        [buyer]: w.id,
                      },
                      bags: { ...(progress.bags ?? {}), [buyer]: nextBag },
                    });
                  } else {
                    onProgress({
                      ...progress,
                      gold: (progress.gold ?? 0) - w.cost,
                      equipment: { ...(progress.equipment ?? {}), [buyer]: w.id },
                      bags: { ...(progress.bags ?? {}), [buyer]: nextBag },
                    });
                  }
                }}
              >
                购入并装备
              </button>
            </li>
          );
        })}
      </ul>
      {(progress.bags?.[buyer]?.length ?? 0) > 0 && (
        <>
          <h3>背包 · 装备 / 出售</h3>
          <ul>
            {(progress.bags?.[buyer] ?? []).map((wid) => {
              const w = WEAPONS[wid];
              if (!w) return null;
              const isAccessory = !!w.passive;
              const on = isAccessory ? accessory === wid : equipped === wid;
              const sell = Math.floor(w.cost / 2);
              return (
                <li key={wid}>
                  <span>
                    {w.name}
                    {on ? "（装备中）" : ""}
                    {sell > 0 ? ` · 售价 ${sell}G` : ""}
                  </span>
                  <button
                    type="button"
                    className="battle__btn"
                    disabled={on || !classCanUseWeapon(classId, wid)}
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
                      const bag = (progress.bags?.[buyer] ?? []).filter(
                        (id) => id !== wid,
                      );
                      const nextAcc = { ...(progress.accessories ?? {}) };
                      if (isAccessory && nextAcc[buyer] === wid) {
                        delete nextAcc[buyer];
                      }
                      onProgress({
                        ...progress,
                        gold: (progress.gold ?? 0) + sell,
                        bags: { ...(progress.bags ?? {}), [buyer]: bag },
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
        </>
      )}
    </div>
  );
}

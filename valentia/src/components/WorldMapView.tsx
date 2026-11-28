import { useState } from "react";
import { CAMPAIGN_NODES } from "../data/campaign";
import { CHARACTERS } from "../data/characters";
import { CLASSES } from "../data/classes";
import { recruitsForHub } from "../data/recruits";
import { SHOP_STOCK, WEAPONS, weaponForClass } from "../data/weapons";
import type { CampaignProgress } from "../data/types";
import { canPromote, promote } from "../engine/growth";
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
                        <span>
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

            <ShopPanel progress={progress} onProgress={onProgress} />

            <div className="wmap__promote">
              <h3>神殿转职（Lv.3+）</h3>
              <ul>
                {progress.roster.map((id) => {
                  const st = progress.units[id];
                  if (!st || !canPromote(st)) return null;
                  const next = CLASSES[CLASSES[st.classId]?.promotesTo ?? ""];
                  return (
                    <li key={id}>
                      <span>
                        {CHARACTERS[id]?.name ?? id} · {CLASSES[st.classId]?.name}{" "}
                        Lv.{st.level}
                        {next ? ` → ${next.name}` : ""}
                      </span>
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
  onProgress,
}: {
  progress: CampaignProgress;
  onProgress: (p: CampaignProgress) => void;
}) {
  const [buyer, setBuyer] = useState(progress.roster[0] ?? "alm");
  const equipped =
    progress.equipment?.[buyer] ??
    weaponForClass(progress.units[buyer]?.classId ?? "fighter").id;

  return (
    <div className="wmap__promote">
      <h3>武器店</h3>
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
        当前：{WEAPONS[equipped]?.name ?? equipped}
      </p>
      <ul>
        {SHOP_STOCK.map((wid) => {
          const w = WEAPONS[wid];
          if (!w || w.cost <= 0) return null;
          return (
            <li key={wid}>
              <span>
                {w.name} · Mt{w.mt} Hit{w.hit} · {w.cost}G
              </span>
              <button
                type="button"
                className="battle__btn"
                disabled={(progress.gold ?? 0) < w.cost}
                onClick={() => {
                  if ((progress.gold ?? 0) < w.cost) return;
                  onProgress({
                    ...progress,
                    gold: (progress.gold ?? 0) - w.cost,
                    equipment: { ...(progress.equipment ?? {}), [buyer]: w.id },
                  });
                }}
              >
                购入
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

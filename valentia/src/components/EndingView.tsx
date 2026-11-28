import { useEffect, useMemo, useState } from "react";
import { CHARACTERS } from "../data/characters";
import { CLASSES } from "../data/classes";
import { endingFor } from "../data/endings";
import { loadProgress } from "../engine/progress";
import { playSfx, startBgm, stopBgm, unlockAudio } from "../engine/sfx";
import { Portrait } from "./Portrait";
import "./EndingView.css";

interface Props {
  onTitle: () => void;
  onMap: () => void;
}

export function EndingView({ onTitle, onMap }: Props) {
  const progress = loadProgress();
  const fallen = useMemo(
    () => new Set(progress?.fallen ?? []),
    [progress?.fallen],
  );
  const roster = useMemo(() => {
    const ids = progress?.roster ?? Object.keys(CHARACTERS);
    return ids.filter((id) => CHARACTERS[id] && !fallen.has(id));
  }, [progress?.roster, fallen]);
  const [crawlDone, setCrawlDone] = useState(false);

  useEffect(() => {
    unlockAudio();
    startBgm("ending");
    playSfx("fanfare");
    return () => stopBgm();
  }, []);

  useEffect(() => {
    // Auto-mark crawl finished after scroll animation budget.
    const ms = Math.min(28000, 4200 + roster.length * 900);
    const t = window.setTimeout(() => setCrawlDone(true), ms);
    return () => clearTimeout(t);
  }, [roster.length]);

  return (
    <section className="ending">
      <div className="ending__crt" aria-hidden />
      <div className="ending__letterbox" aria-hidden />
      <div className="ending__stage">
        <header className="ending__head">
          <p className="ending__brand">FIRE EMBLEM · 外　伝</p>
          <h1 className="ending__title">终焉与黎明</h1>
          <p className="ending__body">
            邪神杜马倒下。阿尔姆与赛莉卡站在神殿废墟上，瓦伦西亚的战争落下帷幕。
          </p>
          <p className="ending__meta">
            通关节点 {progress?.cleared?.length ?? 0}
            {progress?.roster?.includes("alm") &&
            progress?.roster?.includes("celica")
              ? " · 双军已汇合"
              : ""}
            {progress?.equipment?.alm === "falchion" ? " · 法尔西昂在握" : ""}
            {fallen.size > 0 ? ` · 永别 ${fallen.size}` : ""}
          </p>
        </header>

        <div className="ending__crawl-wrap" aria-label="出征名册结局">
          <h2 className="ending__cast-title">出征名册</h2>
          <ul
            className={`ending__crawl${crawlDone ? " ending__crawl--done" : ""}`}
            style={{
              ["--ending-crawl-ms" as string]: `${Math.min(28000, 4200 + roster.length * 900)}ms`,
            }}
          >
            {roster.map((id, i) => {
              const c = CHARACTERS[id]!;
              const st = progress?.units?.[id];
              const cls = CLASSES[st?.classId ?? c.classId];
              return (
                <li key={id} style={{ animationDelay: `${0.08 * i}s` }}>
                  <Portrait
                    characterId={id}
                    classId={st?.classId ?? c.classId}
                    name={c.name}
                    size={40}
                  />
                  <div className="ending__crawl-meta">
                    <strong>
                      {c.name}
                      <span>
                        {cls?.name ?? "——"}
                        {st ? ` · Lv.${st.level}` : ""}
                      </span>
                    </strong>
                    <p>{endingFor(id)}</p>
                  </div>
                </li>
              );
            })}
            {fallen.size > 0 && (
              <li className="ending__crawl-fallen">
                <div className="ending__crawl-meta">
                  <strong>永别的战友</strong>
                  <p>
                    {[...fallen]
                      .map((id) => CHARACTERS[id]?.name ?? id)
                      .join("、")}
                    ——他们的名字刻在瓦伦西亚的和平里。
                  </p>
                </div>
              </li>
            )}
          </ul>
        </div>

        <div className="ending__actions">
          <button type="button" className="title__cta" onClick={onTitle}>
            返回标题
          </button>
          <button type="button" className="battle__btn" onClick={onMap}>
            回到地图
          </button>
          {!crawlDone && (
            <button
              type="button"
              className="battle__btn battle__btn--ghost"
              onClick={() => setCrawlDone(true)}
            >
              跳过滚动
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

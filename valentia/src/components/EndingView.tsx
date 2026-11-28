import { useEffect } from "react";
import { CHARACTERS } from "../data/characters";
import { CLASSES } from "../data/classes";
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
  const roster = progress?.roster ?? Object.keys(CHARACTERS).slice(0, 12);

  useEffect(() => {
    unlockAudio();
    startBgm("ending");
    playSfx("fanfare");
    return () => stopBgm();
  }, []);

  return (
    <section className="ending">
      <div className="ending__glow" aria-hidden />
      <div className="ending__content">
        <p className="ending__brand">外　伝</p>
        <h1 className="ending__title">终焉与黎明</h1>
        <p className="ending__body">
          邪神杜马倒下。阿尔姆与赛莉卡站在神殿废墟上，瓦伦西亚的战争落下帷幕。
          索菲亚与利格尔的双线远征汇合于此——解放军的旗帜与圣女的祈祷，共同迎来黎明。
        </p>
        <p className="ending__meta">
          通关节点 {progress?.cleared?.length ?? 0}
          {progress?.roster?.includes("alm") && progress?.roster?.includes("celica")
            ? " · 双军已汇合"
            : ""}
          {progress?.equipment?.alm === "falchion" ? " · 法尔西昂在握" : ""}
        </p>

        <h2 className="ending__cast-title">出征名册</h2>
        <ul className="ending__cast">
          {roster.map((id, i) => {
            const c = CHARACTERS[id];
            const st = progress?.units?.[id];
            const cls = CLASSES[st?.classId ?? c?.classId ?? ""];
            return (
              <li key={id} style={{ animationDelay: `${0.05 * i}s` }}>
                <Portrait
                  characterId={id}
                  classId={st?.classId ?? c?.classId}
                  name={c?.name ?? id}
                  size={40}
                />
                <strong>{c?.name ?? id}</strong>
                <span>
                  {cls?.name ?? "——"}
                  {st ? ` · Lv.${st.level}` : ""}
                </span>
              </li>
            );
          })}
        </ul>

        <div className="ending__actions">
          <button type="button" className="title__cta" onClick={onTitle}>
            返回标题
          </button>
          <button type="button" className="battle__btn" onClick={onMap}>
            回到地图
          </button>
        </div>
      </div>
    </section>
  );
}

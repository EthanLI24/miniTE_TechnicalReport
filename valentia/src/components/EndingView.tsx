import { useEffect, useMemo, useState } from "react";
import { CHARACTERS } from "../data/characters";
import { endingFor } from "../data/endings";
import { loadProgress } from "../engine/progress";
import { playSfx, startBgm, stopBgm, unlockAudio } from "../engine/sfx";
import { Portrait } from "./Portrait";
import "./EndingView.css";

interface Props {
  onTitle: () => void;
  onMap: () => void;
}

/** Scroll order: lords first, then roster ids, then any remaining cast with endings. */
function castCrawlIds(roster: string[], fallen: string[]): string[] {
  const dead = new Set(fallen);
  const ids = new Set<string>();
  const order: string[] = [];
  const push = (id: string) => {
    if (!CHARACTERS[id] || dead.has(id) || !endingFor(id) || ids.has(id)) return;
    ids.add(id);
    order.push(id);
  };
  push("alm");
  push("celica");
  for (const id of roster) push(id);
  for (const id of Object.keys(CHARACTERS)) push(id);
  return order;
}

export function EndingView({ onTitle, onMap }: Props) {
  const progress = loadProgress();
  const roster = progress?.roster ?? Object.keys(CHARACTERS);
  const fallen = progress?.fallen ?? [];
  const cast = useMemo(() => castCrawlIds(roster, fallen), [roster, fallen]);
  const [index, setIndex] = useState(0);
  const [done, setDone] = useState(false);

  const currentId = cast[index];
  const character = currentId ? CHARACTERS[currentId] : undefined;
  const beat = currentId ? endingFor(currentId) : undefined;
  const st = currentId ? progress?.units?.[currentId] : undefined;

  useEffect(() => {
    unlockAudio();
    startBgm("ending");
    playSfx("fanfare");
    return () => stopBgm();
  }, []);

  useEffect(() => {
    setIndex(0);
    setDone(false);
  }, [cast.length]);

  useEffect(() => {
    if (!cast.length) setDone(true);
  }, [cast.length]);

  useEffect(() => {
    if (done || !cast.length) return;
    const t = window.setTimeout(() => {
      if (index >= cast.length - 1) setDone(true);
      else setIndex((i) => i + 1);
    }, 4200);
    return () => window.clearTimeout(t);
  }, [index, done, cast.length]);

  const advance = () => {
    playSfx("select");
    if (index >= cast.length - 1) {
      playSfx("ok");
      setDone(true);
    } else setIndex((i) => i + 1);
  };

  const skipCrawl = () => {
    playSfx("select");
    setDone(true);
    setIndex(Math.max(0, cast.length - 1));
  };

  return (
    <section className="ending">
      <div className="ending__letterbox ending__letterbox--top" aria-hidden />
      <div className="ending__letterbox ending__letterbox--bot" aria-hidden />
      <div className="ending__glow" aria-hidden />
      <div className="ending__crt" aria-hidden />

      {!done && beat && character && (
        <div
          className="ending__crawl"
          role="dialog"
          aria-label={`结局记叙 · ${character.name}`}
          key={currentId}
        >
          <Portrait
            characterId={currentId!}
            classId={st?.classId ?? character.classId}
            name={character.name}
            size={56}
          />
          <p className="ending__crawl-name">{character.name}</p>
          {beat.lines.map((line) => (
            <p key={line} className="ending__crawl-line">
              {line}
            </p>
          ))}
          <p className="ending__crawl-progress">
            {index + 1} / {cast.length}
            {fallen.length > 0 ? ` · 殉职 ${fallen.length} 人未刊` : ""}
          </p>
          <button type="button" className="title__cta ending__crawl-next" onClick={advance}>
            {index < cast.length - 1 ? "▼ 下一位" : "▶ 尾声"}
          </button>
          <button type="button" className="battle__btn ending__crawl-skip" onClick={skipCrawl}>
            跳过卷轴
          </button>
        </div>
      )}

      {done && (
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
            {fallen.length > 0 ? ` · 殉职 ${fallen.length}` : ""}
          </p>
          <div className="ending__actions">
            <button type="button" className="title__cta" onClick={onTitle}>
              返回标题
            </button>
            <button type="button" className="battle__btn" onClick={onMap}>
              回到地图
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
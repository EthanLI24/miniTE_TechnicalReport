import { useEffect, useState } from "react";
import { playSfx, startBgm, stopBgm, unlockAudio } from "../engine/sfx";
import "./TitleScreen.css";

interface Props {
  onStartAlm: () => void;
  onStartCelica: () => void;
  onContinue: () => void;
  /** Jump to post-clear ending (dual-route verification). */
  onViewEnding?: () => void;
  hasSave: boolean;
  onWipe: () => void;
}

/** NES Gaiden opening demo (Shimizu Hitomi / pegasusknight script). */
const PROLOGUE_PAGES: string[][] = [
  [
    "昔日，这片大地上存在着「神」。",
    "偏远的瓦伦西亚岛上，",
    "住着兄妹二神——杜马与米拉。",
  ],
  [
    "相信力量即一切的杜马，",
    "无法原谅人类的堕落。",
    "他与梦想众生自由乐园的",
    "妹妹米拉发生了激烈冲突。",
  ],
  [
    "漫长的黑暗过去后，",
    "他们终于缔结了契约——",
    "瓦伦西亚一分为二：",
    "北归杜马，南归米拉。",
  ],
  [
    "千年流逝，两片神域催生了两国：",
    "因繁荣而腐败的南方索菲亚王国，",
    "与因强权而遗忘慈爱的",
    "北方利格尔帝国。",
  ],
  [
    "充满矛盾的时代继续流淌……",
    "直到命运之子现身。",
  ],
];

export function TitleScreen({
  onStartAlm,
  onStartCelica,
  onContinue,
  onViewEnding,
  hasSave,
  onWipe,
}: Props) {
  const [ready, setReady] = useState(false);
  const [phase, setPhase] = useState<"prologue" | "menu">("prologue");
  const [page, setPage] = useState(0);

  useEffect(() => {
    const t = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(t);
  }, []);

  useEffect(() => {
    unlockAudio();
    startBgm("title");
    return () => stopBgm();
  }, []);

  const advancePrologue = () => {
    playSfx("select");
    if (page < PROLOGUE_PAGES.length - 1) setPage((p) => p + 1);
    else {
      playSfx("ok");
      setPhase("menu");
    }
  };

  if (phase === "prologue") {
    const lines = PROLOGUE_PAGES[page] ?? [];
    return (
      <section className={`title title--prologue ${ready ? "title--in" : ""}`}>
        <div className="title__crawl" role="dialog" aria-label="开场叙事">
          {lines.map((line) => (
            <p key={line} className="title__crawl-line">
              {line}
            </p>
          ))}
          <button
            type="button"
            className="title__cta title__crawl-next"
            onClick={advancePrologue}
          >
            {page < PROLOGUE_PAGES.length - 1 ? "▼ 下一页" : "▶ PRESS START"}
          </button>
          <button
            type="button"
            className="battle__btn title__crawl-skip"
            onClick={() => setPhase("menu")}
          >
            跳过
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className={`title ${ready ? "title--in" : ""}`}>
      <div className="title__atmosphere" aria-hidden>
        <div className="title__sun" />
        <div className="title__ridge title__ridge--back" />
        <div className="title__ridge title__ridge--mid" />
        <div className="title__ridge title__ridge--fore" />
        <div className="title__grain" />
      </div>

      <div className="title__content">
        <p className="title__brand">FIRE EMBLEM</p>
        <h1 className="title__headline">外　伝</h1>
        <p className="title__lede">
          北为利格尔，南为索菲亚。两名命运之子将改写瓦伦西亚的历史。
        </p>
        <div className="title__actions">
          <button
            type="button"
            className="title__cta"
            onClick={() => {
              playSfx("ok");
              onStartAlm();
            }}
          >
            ▶ 开始（阿尔姆）
          </button>
          <button
            type="button"
            className="title__cta title__cta--ghost"
            onClick={() => {
              playSfx("ok");
              onStartCelica();
            }}
          >
            ▶ 赛莉卡篇
          </button>
          {hasSave && (
            <button type="button" className="battle__btn" onClick={onContinue}>
              继续旅程
            </button>
          )}
          {onViewEnding && (
            <button type="button" className="battle__btn" onClick={onViewEnding}>
              终章观摩（双线通关）
            </button>
          )}
          {hasSave && (
            <button type="button" className="battle__btn" onClick={onWipe}>
              清除存档
            </button>
          )}
          <button
            type="button"
            className="battle__btn"
            onClick={() => {
              setPage(0);
              setPhase("prologue");
            }}
          >
            再看开场
          </button>
        </div>
      </div>
    </section>
  );
}

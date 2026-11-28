import { useEffect, useState } from "react";
import "./TitleScreen.css";

interface Props {
  onStartAlm: () => void;
  onStartCelica: () => void;
  onContinue: () => void;
  hasSave: boolean;
  onWipe: () => void;
}

export function TitleScreen({
  onStartAlm,
  onStartCelica,
  onContinue,
  hasSave,
  onWipe,
}: Props) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const t = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(t);
  }, []);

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
        <p className="title__brand">VALENTIA</p>
        <h1 className="title__headline">外传重制</h1>
        <p className="title__lede">
          完整双线流程骨架：从拉姆村 / 诺维斯到杜马终战。职业与人物表已对齐原作编成。
        </p>
        <div className="title__actions">
          <button type="button" className="title__cta" onClick={onStartAlm}>
            阿尔姆线开局
          </button>
          <button type="button" className="title__cta title__cta--ghost" onClick={onStartCelica}>
            赛莉卡线开局
          </button>
          {hasSave && (
            <button type="button" className="battle__btn" onClick={onContinue}>
              继续旅程
            </button>
          )}
          {hasSave && (
            <button type="button" className="battle__btn" onClick={onWipe}>
              清除存档
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

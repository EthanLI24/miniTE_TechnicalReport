import { useEffect, useState } from "react";
import "./TitleScreen.css";

interface Props {
  onStart: () => void;
}

export function TitleScreen({ onStart }: Props) {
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
          数据驱动的网页战术 RPG——改地图、改兵种、立刻开打。
        </p>
        <div className="title__actions">
          <button type="button" className="title__cta" onClick={onStart}>
            开始第一章
          </button>
        </div>
      </div>
    </section>
  );
}

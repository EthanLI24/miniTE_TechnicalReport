import "./EndingView.css";

interface Props {
  onTitle: () => void;
  onMap: () => void;
}

export function EndingView({ onTitle, onMap }: Props) {
  return (
    <section className="ending">
      <div className="ending__glow" aria-hidden />
      <div className="ending__content">
        <p className="ending__brand">VALENTIA</p>
        <h1 className="ending__title">终焉与黎明</h1>
        <p className="ending__body">
          邪神杜马倒下。阿尔姆与赛莉卡站在神殿废墟上，瓦伦西亚的战争落下帷幕。
          完整贴图、据点养成与逐图精修仍在继续补完——但通关的道路已经连通。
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
    </section>
  );
}

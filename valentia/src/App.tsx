import { useState } from "react";
import { BattleView } from "./components/BattleView";
import { TitleScreen } from "./components/TitleScreen";

type Screen = "title" | "battle";

export default function App() {
  const [screen, setScreen] = useState<Screen>("title");

  return (
    <div className="app-shell">
      {screen === "title" ? (
        <TitleScreen onStart={() => setScreen("battle")} />
      ) : (
        <BattleView onTitle={() => setScreen("title")} />
      )}
    </div>
  );
}

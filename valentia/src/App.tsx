import { useCallback, useState } from "react";
import { BattleView } from "./components/BattleView";
import { EndingView } from "./components/EndingView";
import { TitleScreen } from "./components/TitleScreen";
import { WorldMapView } from "./components/WorldMapView";
import { getChapter } from "./data/chapters";
import type { CampaignProgress, ChapterDef } from "./data/types";
import { chapterPlayerCharacterIds } from "./engine/battle";
import {
  applyCasualties,
  clearProgress,
  isEndingReached,
  loadProgress,
  markCleared,
  mergeChapterRecruits,
  newGame,
  recruitCharacter,
  saveProgress,
} from "./engine/progress";

type Screen = "title" | "map" | "battle" | "ending";

export default function App() {
  const [screen, setScreen] = useState<Screen>("title");
  const [progress, setProgress] = useState<CampaignProgress>(() => loadProgress() ?? newGame("alm"));
  const [battle, setBattle] = useState<{ chapter: ChapterDef; nodeId: string } | null>(null);

  const persist = useCallback((p: CampaignProgress) => {
    setProgress(p);
    saveProgress(p);
  }, []);

  const startNew = (route: "alm" | "celica") => {
    const p = newGame(route);
    persist(p);
    setScreen("map");
  };

  const continueGame = () => {
    const p = loadProgress() ?? newGame("alm");
    persist(p);
    if (isEndingReached(p)) setScreen("ending");
    else setScreen("map");
  };

  return (
    <div className="app-shell">
      {screen === "title" && (
        <TitleScreen
          onStartAlm={() => startNew("alm")}
          onStartCelica={() => startNew("celica")}
          onContinue={continueGame}
          hasSave={!!loadProgress()}
          onWipe={() => {
            clearProgress();
            setProgress(newGame("alm"));
          }}
        />
      )}

      {screen === "map" && (
        <WorldMapView
          progress={progress}
          onProgress={persist}
          onEnterBattle={(chapterId, nodeId) => {
            setBattle({ chapter: getChapter(chapterId), nodeId });
            setScreen("battle");
          }}
          onEnding={() => setScreen("ending")}
          onTitle={() => setScreen("title")}
        />
      )}

      {screen === "battle" && battle && (
        <BattleView
          key={battle.nodeId}
          chapter={battle.chapter}
          onTitle={() => setScreen("title")}
          roster={progress.units}
          army={progress.roster}
          equipment={progress.equipment}
          accessories={progress.accessories}
          onVictory={(updatedRoster, fallenIds) => {
            const joins = chapterPlayerCharacterIds(battle.chapter);
            let withRoster = mergeChapterRecruits(
              { ...progress, units: { ...progress.units, ...updatedRoster } },
              joins,
            );
            withRoster = applyCasualties(withRoster, fallenIds);
            // Arena is a side skirmish: gold reward only, no campaign advance
            if (battle.nodeId === "celica-arena") {
              persist({
                ...withRoster,
                gold: (withRoster.gold ?? 0) + 120,
              });
              setBattle(null);
              setScreen("map");
              return;
            }
            const next = markCleared(
              { ...withRoster, gold: (withRoster.gold ?? 0) + 80 },
              battle.nodeId,
            );
            persist(next);
            setBattle(null);
            if (next.locationId === "ending" || next.cleared.includes("final-battle")) {
              setScreen("ending");
            } else {
              setScreen("map");
            }
          }}
          onRetreat={() => {
            setBattle(null);
            setScreen("map");
          }}
          onVillageReward={({ gold, recruit }) => {
            setProgress((p) => {
              let next = p;
              if (gold) next = { ...next, gold: (next.gold ?? 0) + gold };
              if (recruit) next = recruitCharacter(next, recruit);
              saveProgress(next);
              return next;
            });
          }}
        />
      )}

      {screen === "ending" && (
        <EndingView onTitle={() => setScreen("title")} onMap={() => setScreen("map")} />
      )}
    </div>
  );
}

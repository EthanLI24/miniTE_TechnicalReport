import { useCallback, useState } from "react";
import { BattleView } from "./components/BattleView";
import { DungeonView } from "./components/DungeonView";
import { EndingView } from "./components/EndingView";
import { TitleScreen } from "./components/TitleScreen";
import { WorldMapView } from "./components/WorldMapView";
import { getChapter } from "./data/chapters";
import { dungeonForNode } from "./data/dungeons";
import type { CampaignProgress, ChapterDef } from "./data/types";
import { chapterPlayerCharacterIds } from "./engine/battle";
import {
  applyCasualties,
  clearedGame,
  clearProgress,
  isEndingReached,
  loadProgress,
  addGold,
  armyForRoute,
  markCleared,
  markDungeonRoom,
  mergeChapterRecruits,
  newGame,
  poolGoldOnMerge,
  recruitCharacter,
  saveProgress,
} from "./engine/progress";

type Screen = "title" | "map" | "battle" | "dungeon" | "ending";

type BattleCtx = {
  chapter: ChapterDef;
  nodeId: string;
  /** When set, victory returns to dungeon unless this is the clear room */
  dungeonId?: string;
  dungeonRoomId?: string;
};

export default function App() {
  const [screen, setScreen] = useState<Screen>("title");
  const [progress, setProgress] = useState<CampaignProgress>(() => loadProgress() ?? newGame("alm"));
  const [battle, setBattle] = useState<BattleCtx | null>(null);
  const [dungeonId, setDungeonId] = useState<string | null>(null);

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

  const dungeon = dungeonId ? dungeonForNode(dungeonId) : undefined;

  return (
    <div className="app-shell">
      {screen === "title" && (
        <TitleScreen
          onStartAlm={() => startNew("alm")}
          onStartCelica={() => startNew("celica")}
          onContinue={continueGame}
          onViewEnding={() => {
            const p = clearedGame();
            persist(p);
            setScreen("ending");
          }}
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
          onEnterDungeon={(nodeId) => {
            setDungeonId(nodeId);
            setScreen("dungeon");
          }}
          onEnding={() => setScreen("ending")}
          onTitle={() => setScreen("title")}
        />
      )}

      {screen === "dungeon" && dungeon && (
        <DungeonView
          key={dungeon.id}
          dungeon={dungeon}
          progress={progress}
          onProgress={persist}
          onEnterBoss={(chapterId, nodeId, roomId) => {
            setBattle({
              chapter: getChapter(chapterId),
              nodeId,
              dungeonId: dungeon.id,
              dungeonRoomId: roomId,
            });
            setScreen("battle");
          }}
          onLeave={() => {
            setDungeonId(null);
            setScreen("map");
          }}
        />
      )}

      {screen === "battle" && battle && (
        <BattleView
          key={`${battle.nodeId}:${battle.dungeonRoomId ?? "field"}`}
          chapter={battle.chapter}
          onTitle={() => setScreen("title")}
          roster={progress.units}
          army={armyForRoute(
            progress,
            battle.chapter.route === "shared" ? "shared" : battle.chapter.route,
          )}
          victoryGold={
            battle.nodeId === "celica-arena"
              ? 120
              : battle.nodeId.startsWith("marauder:")
                ? 60
                : 80
          }
          equipment={progress.equipment}
          accessories={progress.accessories}
          bags={progress.bags}
          onEquipChange={(characterId, weaponId) => {
            setProgress((p) => {
              const next = {
                ...p,
                equipment: { ...(p.equipment ?? {}), [characterId]: weaponId },
              };
              saveProgress(next);
              return next;
            });
          }}
          onInventoryChange={(patch) => {
            setProgress((p) => {
              const next = {
                ...p,
                bags: patch.bags,
                equipment: patch.equipment,
                accessories: patch.accessories,
              };
              saveProgress(next);
              return next;
            });
          }}
          onVictory={(updatedRoster, fallenIds) => {
            const joins = chapterPlayerCharacterIds(battle.chapter);
            let withRoster = mergeChapterRecruits(
              { ...progress, units: { ...progress.units, ...updatedRoster } },
              joins,
            );
            withRoster = applyCasualties(withRoster, fallenIds);
            const routePurse =
              battle.chapter.route === "shared"
                ? "shared"
                : battle.chapter.route;
            // Arena is a side skirmish: gold reward only, no campaign advance
            if (battle.nodeId === "celica-arena") {
              persist(addGold(withRoster, 120, "celica"));
              setBattle(null);
              setScreen("map");
              return;
            }

            // Overworld marauding band: clear the band, gold only, no campaign advance
            if (battle.nodeId.startsWith("marauder:")) {
              const marauderId = battle.nodeId.slice("marauder:".length);
              const marauders = (withRoster.marauders ?? []).filter(
                (m) => m.id !== marauderId,
              );
              persist(addGold({ ...withRoster, marauders }, 60, routePurse));
              setBattle(null);
              setScreen("map");
              return;
            }

            // Dungeon room battle: mid rooms return to roam; clearRoom advances campaign
            if (battle.dungeonId && battle.dungeonRoomId) {
              const dung = dungeonForNode(battle.dungeonId);
              let next = markDungeonRoom(
                addGold(withRoster, 80, routePurse),
                battle.dungeonId,
                battle.dungeonRoomId,
              );
              const isClearRoom = dung?.clearRoom === battle.dungeonRoomId;
              if (isClearRoom) {
                next = poolGoldOnMerge(markCleared(next, battle.nodeId));
                persist(next);
                setBattle(null);
                setDungeonId(null);
                if (next.locationId === "ending" || next.cleared.includes("final-battle")) {
                  setScreen("ending");
                } else {
                  setScreen("map");
                }
                return;
              }
              // Mid-dungeon skirmish: stay inside, unlock further rooms
              persist(next);
              setBattle(null);
              setDungeonId(battle.dungeonId);
              setScreen("dungeon");
              return;
            }

            const next = poolGoldOnMerge(
              markCleared(addGold(withRoster, 80, routePurse), battle.nodeId),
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
            if (battle.dungeonId) {
              setDungeonId(battle.dungeonId);
              setScreen("dungeon");
            } else {
              setScreen("map");
            }
          }}
          onAccessoryConsumed={(characterId) => {
            setProgress((p) => {
              const accessories = { ...(p.accessories ?? {}) };
              delete accessories[characterId];
              const bags = { ...(p.bags ?? {}) };
              bags[characterId] = (bags[characterId] ?? []).filter(
                (id) => id !== "rewarp",
              );
              const next = { ...p, accessories, bags };
              saveProgress(next);
              return next;
            });
          }}
          onVillageReward={({ gold, recruit, item }) => {
            setProgress((p) => {
              const routePurse =
                battle.chapter.route === "shared"
                  ? "shared"
                  : battle.chapter.route;
              let next = p;
              if (gold) next = addGold(next, gold, routePurse);
              if (recruit) next = recruitCharacter(next, recruit);
              if (item) {
                const lord =
                  battle.chapter.route === "celica" ? "celica" : "alm";
                const bags = { ...(next.bags ?? {}) };
                const bag = [...(bags[lord] ?? [])];
                if (!bag.includes(item)) bag.push(item);
                bags[lord] = bag;
                const accessories = { ...(next.accessories ?? {}) };
                // Auto-equip rings/shields as accessories when empty
                const w = item;
                if (
                  !accessories[lord] &&
                  (w.includes("ring") || w.includes("shield"))
                ) {
                  accessories[lord] = item;
                }
                next = { ...next, bags, accessories };
              }
              saveProgress(next);
              return next;
            });
          }}
          onBossDrop={(characterId, weaponId) => {
            setProgress((p) => {
              const bags = { ...(p.bags ?? {}) };
              const bag = [...(bags[characterId] ?? [])];
              if (!bag.includes(weaponId)) bag.push(weaponId);
              bags[characterId] = bag;
              const accessories = { ...(p.accessories ?? {}) };
              const equipment = { ...(p.equipment ?? {}) };
              if (
                (weaponId.includes("ring") || weaponId.includes("shield")) &&
                !accessories[characterId]
              ) {
                accessories[characterId] = weaponId;
              } else if (!equipment[characterId]) {
                equipment[characterId] = weaponId;
              }
              const next = { ...p, bags, accessories, equipment };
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

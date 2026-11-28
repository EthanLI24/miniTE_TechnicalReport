# VALENTIA

Fire Emblem *Gaiden* web remake (JS/TS). Goal: NES-complete flow, maps, classes, characters, features, and art — without NES banking limits.

## Run

```bash
cd valentia
npm install
npm run dev
```

## Play (campaign skeleton)

1. Title → **阿尔姆线开局** or **赛莉卡线开局**
2. World map → clear battles along each route
3. After **杜马之门** + **杜马之塔**, unlock **双军汇合** → **邪神杜马** → ending

Save data uses `localStorage` key `valentia.campaign.v1`.

## Content layout

| Path | Purpose |
| --- | --- |
| `src/data/campaign.ts` | World-map nodes & route graph |
| `src/data/chapters/` | All battle definitions |
| `src/data/characters.ts` | Playable cast (from fe2 ROM stats) |
| `src/data/classes.ts` | Full Gaiden class set + promotions |
| `src/data/mapFactory.ts` | Map row DSL & chapter helpers |
| `src/engine/progress.ts` | Save / unlock rules |
| `src/components/WorldMapView.tsx` | Dual-route map UI |

Map tiles: `.` plains · `f` forest · `m` mountain · `F` fort · `v` village · `w` water · `s` sand · `c` castle · `S` shrine

## Status

- **Done:** clearable dual-route skeleton, full class/character catalogs, chapter placeholders through final boss, magical damage, local save
- **Next:** byte-accurate maps, sprite sheets, villages/promotion shrines, recruit events, balance pass

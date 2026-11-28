# VALENTIA

Web remake of *Fire Emblem Gaiden* (NES) — dual-route campaign, classes, cast, combat.

**Work repository:** https://github.com/fy1214/Valentia

Target: **NES Gaiden parity** (not Echoes: Shadows of Valentia). Remake-only cast (Faye, Conrad), DLC overclasses (Skogul), and armories are out of scope.

## Run

```bash
git clone https://github.com/fy1214/Valentia.git
cd Valentia
git checkout cursor/battle-terrain-tiles-5367
npm install
npm run dev
```

Open the printed local URL (usually `http://localhost:5173`).

## How to play

1. **Title** — pick **阿尔姆** or **赛莉卡** (or **继续旅程** if you have a save).
2. **World map** — WASD/arrows to walk; Enter to battle or open a cleared landmark’s facilities. Esc for Rest / Status / switch army.
3. **Battle** — select unit → move → use the command strip (攻击／魔法／对话／待命). **结束** ends your phase.
4. **Hubs** — NES Gaiden has **no armories**: equip/sell loot from boss drops & finds; hire Saber with gold; springs / promote / trade.
5. **Dual route** — park one army, switch lines, clear both, merge for Act 5 / Duma.
6. Progress auto-saves in the browser; **清除存档** on the title wipes it.

## Verify

```bash
node scripts/verify-campaign.mjs
node scripts/verify-systems.mjs
node scripts/verify-playthrough.mjs
npm run build
```

## Features (Gaiden systems)

- Dual-route campaign graph → merge → final Duma
- Dual armies on one overworld (park / switch / separate gold purses)
- Free-roam world map; shrine / tower / temple **dungeon room graphs** (treasure, springs, mid-skirmish, boss)
- Objectives: rout / boss / seize
- Villages / forts / shrines with talk scripts, gold, recruits
- Chapter openings + death / boss quotes
- Magic HP cost, heal rings, flying move, Falchion effective×3 vs dragons
- Class terrain move groups; swamp −5 HP; forest avoid 40
- Mid-battle adjacent free trade; Duma warp pads
- Bow/magic combat projectiles; weapon weight → attack speed
- Witch warp AI, cantor summons (NES Gaiden has no battle fog — FOW hook disabled)
- No armories (NES Gaiden): equip/sell loot from boss drops & finds; hire gold; bags; villager multi-path promote; Alm story weapons
- NES CHR unit + portrait + battler + terrain atlases
- Procedural map / battle / dungeon BGM + UI SFX

## NES vs Echoes (remake)

| | NES Gaiden (this project) | Echoes SoV |
| --- | --- | --- |
| Playable cast | 32 (no Faye / Conrad) | +Faye, Conrad, … |
| Shops | None — loot & hires | Still no classic armory; examine/forging |
| Overclasses | Not used (Skogul catalog-only) | DLC Skogul / Harrier / … |
| Fog of war | Off | Dungeon exploration FOW |
| Dungeons | Room-graph roam | 3D dungeon maps |

## Goal

NES-parity: full flow, maps, art, features, characters, and classes — clearable start to ending.

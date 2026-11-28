# VALENTIA

Fire Emblem *Gaiden*-inspired **web remake** (JS/TS). Not a NES ROM — content is plain data files you can edit freely.

## Run

```bash
cd valentia
npm install
npm run dev
```

## Edit content

| File | Purpose |
| --- | --- |
| `src/data/chapter1.ts` | Chapter 1 map tiles + unit placement |
| `src/data/classes.ts` | Class stats, move costs, terrain bonuses |
| `src/data/types.ts` | Shared types |

Map tiles use a string row notation: `.` plains, `f` forest, `m` mountain, `F` fort, `v` village, `w` water.

## Play

1. Title → **开始第一章**
2. Click a blue unit → blue cells = move, orange = attack
3. Move, then click an enemy to fight, or empty cell / cancel to wait
4. **结束回合** for enemy phase

## Stack

Vite + React + TypeScript. No NES assembler, no mapper banking.

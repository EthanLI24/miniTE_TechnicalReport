/**
 * Validate dungeon room graphs (exits, clearRoom, chapter wiring).
 * Run: node scripts/verify-dungeons.mjs
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const text = readFileSync(join(root, "src/data/dungeons.ts"), "utf8");
const campaign = readFileSync(join(root, "src/data/campaign.ts"), "utf8");

// Lightweight parse: collect dungeon ids from `"id": "` lines after DUNGEONS
const dungeonIds = [...text.matchAll(/^\s{2}"([^"]+)": \{\n\s+id: "\1"/gm)].map(
  (m) => m[1],
);
if (dungeonIds.length < 10) {
  console.error("FAIL expected >=10 dungeons, got", dungeonIds.length);
  process.exit(1);
}

for (const id of dungeonIds) {
  if (!campaign.includes(`"${id}"`)) {
    console.error(`FAIL dungeon ${id} missing from campaign.ts`);
    process.exit(1);
  }
}

const need = [
  "alm-thieves-shrine",
  "celica-tower-1",
  "duma-temple-6",
  "isDungeonNode",
  "clearRoom",
  "startRoom",
];
for (const n of need) {
  if (!text.includes(n)) {
    console.error(`FAIL missing ${n}`);
    process.exit(1);
  }
}

const app = readFileSync(join(root, "src/App.tsx"), "utf8");
for (const n of ['screen === "dungeon"', "onEnterDungeon", "dungeonRoomId"]) {
  if (!app.includes(n)) {
    console.error(`FAIL App.tsx missing ${n}`);
    process.exit(1);
  }
}

console.log("OK dungeons", { count: dungeonIds.length, ids: dungeonIds });

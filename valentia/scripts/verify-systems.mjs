/**
 * Headless checks for growth / promote / recruit / chapter catalog.
 * Run: node scripts/verify-systems.mjs
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function mustInclude(file, needles, label) {
  const text = readFileSync(join(root, file), "utf8");
  for (const n of needles) {
    if (!text.includes(n)) {
      console.error(`FAIL ${label}: missing ${n} in ${file}`);
      process.exit(1);
    }
  }
}

mustInclude(
  "src/engine/growth.ts",
  ["gainExp", "canPromote", "promote", "rosterFromCharacter"],
  "growth",
);
mustInclude(
  "src/engine/progress.ts",
  ["recruitCharacter", "mergeChapterRecruits", "newGame", "markCleared"],
  "progress",
);
mustInclude(
  "src/data/recruits.ts",
  ["HUB_RECRUITS", "alm-hub-zofia", "merge-ready"],
  "recruits",
);
mustInclude(
  "src/data/sprites.ts",
  ["ARCHETYPE_PATHS", "classArchetype", "CLASS_HUE"],
  "sprites",
);
mustInclude(
  "src/components/UnitSprite.tsx",
  ["UnitSprite", "unit__svg"],
  "UnitSprite",
);
mustInclude(
  "src/components/BattleView.tsx",
  ["creditKill", "applyVillageHeal", "levelFlash", "onVictory(rosterDelta)"],
  "BattleView",
);
mustInclude(
  "src/components/WorldMapView.tsx",
  ["recruitsForHub", "canPromote", "转职", "入队", "武器店", "SHOP_STOCK"],
  "WorldMap",
);
mustInclude(
  "src/data/weapons.ts",
  ["WEAPONS", "CLASS_DEFAULT_WEAPON", "weaponForClass", "SHOP_STOCK"],
  "weapons",
);

const chapters = readFileSync(join(root, "src/data/chapters/index.ts"), "utf8");
const chapterIds = [
  "ch1",
  "alm-south-zofia-1",
  "alm-south-zofia-2",
  "alm-desaix",
  "alm-rigel-forest",
  "alm-fear-mountain",
  "alm-rigel-castle",
  "alm-duma-gate",
  "celica-novis",
  "celica-pirate",
  "celica-desert",
  "celica-grieth",
  "celica-mila",
  "celica-duma-tower",
  "final-duma",
];
for (const id of chapterIds) {
  if (!chapters.includes(`"${id}"`) && !chapters.includes(`'${id}'`) && !chapters.includes(`ch1:`)) {
    // ch1 is special
  }
  if (id === "ch1") {
    if (!chapters.includes("ch1:")) {
      console.error("FAIL missing ch1");
      process.exit(1);
    }
  } else if (!chapters.includes(`"${id}"`)) {
    console.error("FAIL missing chapter", id);
    process.exit(1);
  }
}

const classes = readFileSync(join(root, "src/data/classes.ts"), "utf8");
for (const id of [
  "villager",
  "fighter",
  "hero",
  "soldier",
  "knight",
  "baron",
  "cavalier",
  "paladin",
  "gold_knight",
  "pegasus_knight",
  "falcon_knight",
  "mercenary",
  "myrmidon",
  "dread_fighter",
  "archer",
  "sniper",
  "mage_m",
  "mage_f",
  "sage",
  "cleric",
  "saint",
  "priestess",
  "princess",
]) {
  if (!classes.includes(`${id}:`)) {
    console.error("FAIL missing class", id);
    process.exit(1);
  }
}

const chars = readFileSync(join(root, "src/data/characters.ts"), "utf8");
for (const id of [
  "alm",
  "celica",
  "lukas",
  "clair",
  "silque",
  "saber",
  "mae",
  "nomah",
  "catria",
  "palla",
  "est",
]) {
  if (!chars.includes(`${id}:`)) {
    console.error("FAIL missing character", id);
    process.exit(1);
  }
}

console.log("OK systems", {
  chapters: chapterIds.length,
  classes: 23,
  sampleCast: 11,
});

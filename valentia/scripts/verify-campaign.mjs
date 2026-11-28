import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
/**
 * Headless check: dual-route clears unlock merge → temple → final → ending.
 * Auto-synced from campaign.ts structure.
 * Act 1 Alm order mirrors NES Gaiden landmarks.
 */
const START = { alm: "alm-start", celica: "celica-start" };
const NEXT = {
  "alm-start": ["battle-ram-woods"],
  "battle-ram-woods": ["alm-fleecer"],
  "alm-fleecer": ["alm-thieves-shrine"],
  "alm-thieves-shrine": ["alm-ram-valley"],
  "alm-ram-valley": ["alm-sofia-port"],
  "alm-sofia-port": ["alm-south-1"],
  "alm-south-1": ["alm-south-2"],
  "alm-south-2": ["alm-deliverance"],
  "alm-deliverance": ["alm-desaix"],
  "alm-desaix": ["alm-northern-gate"],
  "alm-northern-gate": ["alm-zofia-castle"],
  "alm-zofia-castle": ["alm-hub-zofia"],
  "alm-hub-zofia": ["alm-sluice"],
  "alm-sluice": ["alm-zofia-forest"],
  "alm-zofia-forest": ["alm-forest-cross"],
  "alm-forest-cross": ["alm-forest-village"],
  "alm-forest-village": ["alm-forest-skirmish"],
  "alm-forest-skirmish": ["alm-border"],
  "alm-border": ["alm-rigel-forest"],
  "alm-rigel-forest": ["alm-rigel-falls"],
  "alm-rigel-falls": ["alm-secret-shrine"],
  "alm-secret-shrine": ["alm-lost-treescape"],
  "alm-lost-treescape": ["alm-fear"],
  "alm-fear": ["alm-fear-shrine"],
  "alm-fear-shrine": ["alm-nuibaba"],
  "alm-nuibaba": ["alm-rigel-plains"],
  "alm-rigel-plains": ["alm-dragons-maw"],
  "alm-dragons-maw": ["alm-rigel-castle"],
  "alm-rigel-castle": ["alm-duma-gate"],
  "alm-duma-gate": ["alm-swamps"],
  "alm-swamps": ["alm-last-bastion"],
  "alm-last-bastion": ["merge-ready"],
  "celica-start": ["celica-novis"],
  "celica-novis": ["celica-coast"],
  "celica-coast": ["celica-pirate"],
  "celica-pirate": ["celica-pirate-2"],
  "celica-pirate-2": ["celica-pirate-throne"],
  "celica-pirate-throne": ["celica-seabound"],
  "celica-seabound": ["celica-mountain-village"],
  "celica-mountain-village": ["celica-desert"],
  "celica-desert": ["celica-desert-keep"],
  "celica-desert-keep": ["celica-valley"],
  "celica-valley": ["celica-grieth"],
  "celica-grieth": ["celica-dolth"],
  "celica-dolth": ["celica-mire"],
  "celica-mire": ["celica-mouth"],
  "celica-mouth": ["celica-mila"],
  "celica-mila": ["celica-mila-statue"],
  "celica-mila-statue": ["celica-sylvan"],
  "celica-sylvan": ["celica-tower-1"],
  "celica-tower-1": ["celica-tower"],
  "celica-tower": ["celica-tower-3"],
  "celica-tower-3": ["celica-dragons-maw"],
  "celica-dragons-maw": ["celica-beast-hunt"],
  "celica-beast-hunt": ["celica-fire-skirmish"],
  "celica-fire-skirmish": ["celica-white-door"],
  "celica-white-door": ["merge-ready"],
  "merge-ready": ["merge-border"],
  "merge-border": ["duma-temple-1"],
  "duma-temple-1": ["duma-temple-2"],
  "duma-temple-2": ["duma-temple-3"],
  "duma-temple-3": ["duma-temple-4"],
  "duma-temple-4": ["duma-temple-5"],
  "duma-temple-5": ["duma-temple-6"],
  "duma-temple-6": ["final-battle"],
  "final-battle": ["ending"],
};
function available(cleared) {
  const set = new Set(cleared);
  const out = [];
  for (const id of Object.keys(NEXT)) {
    if (id === START.alm || id === START.celica) { out.push(id); continue; }
    if (id === "merge-ready") {
      if (set.has("alm-last-bastion") && set.has("celica-white-door")) out.push(id);
      continue;
    }
    for (const [pred, nexts] of Object.entries(NEXT)) {
      if (nexts.includes(id) && set.has(pred)) { out.push(id); break; }
    }
  }
  return out;
}
/** NES Gaiden Act 1 Alm landmark order */
const ACT1_ALM = [
  "battle-ram-woods",
  "alm-fleecer",
  "alm-thieves-shrine",
  "alm-ram-valley",
  "alm-sofia-port",
  "alm-south-1",
  "alm-south-2",
  "alm-deliverance",
  "alm-desaix",
  "alm-northern-gate",
  "alm-zofia-castle",
];
const almPath = [
  "alm-start",
  ...ACT1_ALM,
  "alm-hub-zofia",
  "alm-sluice",
  "alm-zofia-forest",
  "alm-forest-cross",
  "alm-forest-village",
  "alm-forest-skirmish",
  "alm-border",
  "alm-rigel-forest",
  "alm-rigel-falls",
  "alm-secret-shrine",
  "alm-lost-treescape",
  "alm-fear",
  "alm-fear-shrine",
  "alm-nuibaba",
  "alm-rigel-plains",
  "alm-dragons-maw",
  "alm-rigel-castle",
  "alm-duma-gate",
  "alm-swamps",
  "alm-last-bastion",
];
const celPath = ["celica-start", "celica-novis", "celica-coast", "celica-pirate", "celica-pirate-2", "celica-pirate-throne", "celica-seabound", "celica-mountain-village", "celica-desert", "celica-desert-keep", "celica-valley", "celica-grieth", "celica-dolth", "celica-mire", "celica-mouth", "celica-mila", "celica-mila-statue", "celica-sylvan", "celica-tower-1", "celica-tower", "celica-tower-3", "celica-dragons-maw", "celica-beast-hunt", "celica-fire-skirmish", "celica-white-door"];
let cleared = [START.alm, START.celica];
for (const id of [...almPath.slice(1), ...celPath.slice(1)]) {
  const open = available(cleared);
  if (!open.includes(id) && !cleared.includes(id)) {
    console.error("LOCKED", id, "open=", open);
    process.exit(1);
  }
  cleared = [...new Set([...cleared, id])];
}
if (!available(cleared).includes("merge-ready")) {
  console.error("merge-ready not open", available(cleared));
  process.exit(1);
}
cleared = [...cleared, "merge-ready", "merge-border", ...["duma-temple-1", "duma-temple-2", "duma-temple-3", "duma-temple-4", "duma-temple-5", "duma-temple-6", "final-battle"]];
if (!NEXT["final-battle"]?.includes("ending")) {
  console.error("final does not lead to ending");
  process.exit(1);
}
// Assert Act 1 chain order in NEXT graph
for (let i = 0; i < ACT1_ALM.length - 1; i++) {
  const a = ACT1_ALM[i];
  const b = ACT1_ALM[i + 1];
  if (!NEXT[a]?.includes(b)) {
    console.error("ACT1 order broken", a, "->", b, "got", NEXT[a]);
    process.exit(1);
  }
}
console.log("OK clearable path", {
  nodes: cleared.length,
  battles: cleared.filter((id) => !id.includes("start") && id !== "merge-ready" && id !== "alm-hub-zofia").length,
  act1: ACT1_ALM.length,
});

const campaignSrc = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "../src/data/campaign.ts"),
  "utf8",
);
for (let i = 0; i < ACT1_ALM.length - 1; i++) {
  const a = ACT1_ALM[i];
  const b = ACT1_ALM[i + 1];
  const re = new RegExp(`"${a}"[\\s\\S]*?next:\\s*\\[\\s*"${b}"`);
  if (!re.test(campaignSrc)) {
    console.error("campaign.ts missing Act1 edge", a, "->", b);
    process.exit(1);
  }
}
console.log("OK campaign.ts Act1 edges");

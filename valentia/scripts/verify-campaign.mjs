/**
 * Headless check: dual-route clears unlock merge → final → ending.
 * Run: node scripts/verify-campaign.mjs
 */
// Inline minimal mirror of unlock rules (keep in sync with progress/campaign).
const START = { alm: "alm-start", celica: "celica-start" };

const NEXT = {
  "alm-start": ["battle-ram-woods"],
  "battle-ram-woods": ["alm-south-1"],
  "alm-south-1": ["alm-south-2"],
  "alm-south-2": ["alm-desaix"],
  "alm-desaix": ["alm-hub-zofia"],
  "alm-hub-zofia": ["alm-rigel-forest"],
  "alm-rigel-forest": ["alm-fear"],
  "alm-fear": ["alm-rigel-castle"],
  "alm-rigel-castle": ["alm-duma-gate"],
  "alm-duma-gate": ["merge-ready"],
  "celica-start": ["celica-novis"],
  "celica-novis": ["celica-pirate"],
  "celica-pirate": ["celica-desert"],
  "celica-desert": ["celica-grieth"],
  "celica-grieth": ["celica-mila"],
  "celica-mila": ["celica-tower"],
  "celica-tower": ["merge-ready"],
  "merge-ready": ["final-battle"],
  "final-battle": ["ending"],
  ending: [],
};

function available(cleared) {
  const set = new Set(cleared);
  const out = [];
  for (const id of Object.keys(NEXT)) {
    if (id === START.alm || id === START.celica) {
      out.push(id);
      continue;
    }
    if (id === "merge-ready") {
      if (set.has("alm-duma-gate") && set.has("celica-tower")) out.push(id);
      continue;
    }
    for (const [pred, nexts] of Object.entries(NEXT)) {
      if (nexts.includes(id) && set.has(pred)) {
        out.push(id);
        break;
      }
    }
  }
  return out;
}

const almPath = [
  "alm-start",
  "battle-ram-woods",
  "alm-south-1",
  "alm-south-2",
  "alm-desaix",
  "alm-hub-zofia",
  "alm-rigel-forest",
  "alm-fear",
  "alm-rigel-castle",
  "alm-duma-gate",
];
const celPath = [
  "celica-start",
  "celica-novis",
  "celica-pirate",
  "celica-desert",
  "celica-grieth",
  "celica-mila",
  "celica-tower",
];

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
cleared = [...cleared, "merge-ready", "final-battle"];
if (!NEXT["final-battle"].includes("ending")) {
  console.error("final does not lead to ending");
  process.exit(1);
}

console.log("OK clearable path", {
  nodes: cleared.length,
  battles: cleared.filter((id) => !id.includes("start") && id !== "merge-ready" && id !== "alm-hub-zofia").length,
});

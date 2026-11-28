/**
 * Gaiden dual-army gate: Alm/Celica cannot share deployable units until merge.
 * Run: npx tsx scripts/verify-dual-army.mjs  (via package script)
 */
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { writeFileSync, unlinkSync } from "node:fs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const runner = join(root, ".tmp-verify-dual-army.ts");
writeFileSync(
  runner,
  `
import {
  armiesMerged,
  armyForFocus,
  armyForRoute,
  ensureRouteArmy,
  addGold,
  goldFor,
  mapPosFor,
  newGame,
  switchFocusRoute,
} from "./src/engine/progress.ts";

let p = newGame("alm");
const alm = armyForFocus(p);
if (alm.includes("celica") || alm.includes("mae")) {
  console.error("FAIL alm army leaked celica", alm);
  process.exit(1);
}
if (!alm.includes("alm") || alm.length < 4) {
  console.error("FAIL alm starters", alm);
  process.exit(1);
}
p = ensureRouteArmy({ ...p, focusRoute: "celica" }, "celica");
const cel = armyForRoute(p, "celica");
if (cel.includes("alm") || cel.includes("lukas")) {
  console.error("FAIL celica army leaked alm", cel);
  process.exit(1);
}
if (!cel.includes("celica")) {
  console.error("FAIL celica starters", cel);
  process.exit(1);
}
p = {
  ...p,
  cleared: [...p.cleared, "alm-last-bastion", "celica-white-door", "merge-ready"],
};
if (!armiesMerged(p)) {
  console.error("FAIL armiesMerged after merge-ready");
  process.exit(1);
}
const both = armyForRoute(p, "shared");
if (!both.includes("alm") || !both.includes("celica")) {
  console.error("FAIL merged army", both);
  process.exit(1);
}
// Gaiden start purses: Alm 0G, Celica 100G — debit/credit must stay route-isolated.
p = addGold(newGame("alm"), -100, "alm");
p = addGold(p, 50, "celica");
if (goldFor(p, "alm") !== 0) { console.error("FAIL alm gold", goldFor(p,"alm")); process.exit(1); }
if (goldFor({...p, focusRoute:"celica"}, "celica") !== 150) { console.error("FAIL cel gold", goldFor({...p, focusRoute:"celica"},"celica")); process.exit(1); }

let parked = newGame("alm");
parked = { ...parked, mapX: 30, mapY: 40, mapXAlm: 30, mapYAlm: 40, locationId: "alm-start" };
const swapped = switchFocusRoute(parked, "celica", { x: 30, y: 40 });
if (swapped.focusRoute !== "celica") { console.error("FAIL switch focus"); process.exit(1); }
const celPos = mapPosFor(swapped, "celica");
const almPark = mapPosFor(swapped, "alm");
if (Math.abs(almPark.x - 30) > 0.1 || Math.abs(almPark.y - 40) > 0.1) {
  console.error("FAIL alm park", almPark);
  process.exit(1);
}
if (celPos.x === 30 && celPos.y === 40) {
  console.error("FAIL celica should resume at own start, not alm park", celPos);
  process.exit(1);
}

console.log("OK dual-army", {
  alm: alm.length,
  celica: cel.length,
  merged: both.length,
});
`,
);

function run(cmd, args) {
  return spawnSync(cmd, args, {
    cwd: root,
    encoding: "utf8",
    env: { ...process.env, NPM_CONFIG_UPDATE_NOTIFIER: "false" },
  });
}

let result = run(join(root, "node_modules/.bin/tsx"), [runner]);
if (result.status !== 0) result = run("npx", ["--yes", "tsx", runner]);
if (result.status !== 0) result = run("node", ["--import", "tsx", runner]);
try {
  unlinkSync(runner);
} catch {}
process.stdout.write(result.stdout || "");
process.stderr.write(result.stderr || "");
process.exit(result.status ?? 1);

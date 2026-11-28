/**
 * Headless dual-route campaign clear: Alm path → switch → Celica path →
 * merge gates → finale → ending. Proves start-to-clear flow without UI.
 * Run: node scripts/verify-dual-clear.mjs
 */
import { spawnSync } from "node:child_process";
import { writeFileSync, unlinkSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const runner = join(root, ".tmp-verify-dual-clear.ts");

writeFileSync(
  runner,
  `
import { CAMPAIGN_NODES, START_NODES } from "./src/data/campaign.ts";
import {
  isEndingReached,
  markCleared,
  newGame,
  switchFocusRoute,
  visitHub,
} from "./src/engine/progress.ts";

function walkRoute(
  p0: ReturnType<typeof newGame>,
  startId: string,
  route: "alm" | "celica",
) {
  let p = p0;
  const walked = new Set<string>();
  const queue = [startId];
  let battles = 0;

  while (queue.length) {
    const id = queue.shift()!;
    if (walked.has(id)) continue;
    walked.add(id);
    const node = CAMPAIGN_NODES[id];
    if (!node) continue;
    if (node.route === "alm" && route === "celica") continue;
    if (node.route === "celica" && route === "alm") continue;
    if (node.route === "shared") continue;

    if (node.kind === "battle") {
      if (!p.cleared.includes(id)) {
        p = markCleared(p, id);
        battles++;
      }
    } else if (!p.cleared.includes(id)) {
      p = visitHub(p, id);
    }

    for (const n of node.next) {
      const next = CAMPAIGN_NODES[n];
      if (!next) continue;
      if (next.route === "shared") continue;
      if (next.route === "alm" && route === "celica") continue;
      if (next.route === "celica" && route === "alm") continue;
      queue.push(n);
    }
  }
  return { p, battles, walked };
}

let { p, battles: almBattles, walked: almWalked } = walkRoute(
  newGame("alm"),
  START_NODES.alm,
  "alm",
);
if (almBattles < 10) {
  console.error("FAIL alm battles", almBattles, [...almWalked].filter((x) => x.startsWith("alm-")));
  process.exit(1);
}
if (!p.cleared.includes("alm-last-bastion")) {
  console.error("FAIL missing alm-last-bastion", p.cleared.filter((c) => c.startsWith("alm-")).slice(-8));
  process.exit(1);
}

p = switchFocusRoute(p, "celica");
if (p.focusRoute !== "celica") {
  console.error("FAIL switch focus", p.focusRoute);
  process.exit(1);
}

({ p, battles: almBattles, walked: almWalked } = (() => {
  const r = walkRoute(p, START_NODES.celica, "celica");
  return { p: r.p, battles: r.battles, walked: r.walked };
})());
const celBattles = almBattles;
const celWalked = almWalked;
if (celBattles < 8) {
  console.error("FAIL celica battles", celBattles, [...celWalked].filter((x) => x.startsWith("celica-")));
  process.exit(1);
}
if (!p.cleared.includes("celica-white-door")) {
  console.error("FAIL missing celica-white-door");
  process.exit(1);
}

// Merge + shared finale
p = visitHub(p, "merge-ready");
const sharedOrder = [
  "duma-temple-1",
  "duma-temple-2",
  "duma-temple-3",
  "duma-temple-4",
  "duma-temple-5",
  "duma-temple-6",
  "final-duma",
  "final-battle",
];
for (const id of sharedOrder) {
  if (!CAMPAIGN_NODES[id]) continue;
  const node = CAMPAIGN_NODES[id]!;
  p = node.kind === "battle" ? markCleared(p, id) : visitHub(p, id);
}
p = visitHub(p, "ending");

if (!isEndingReached(p)) {
  console.error("FAIL ending", { loc: p.locationId, tail: p.cleared.slice(-10) });
  process.exit(1);
}

console.log("OK dual-clear", {
  cleared: p.cleared.length,
  almBattles: p.cleared.filter((c) => c.startsWith("alm-") && CAMPAIGN_NODES[c]?.kind === "battle").length,
  celBattles: p.cleared.filter((c) => c.startsWith("celica-") && CAMPAIGN_NODES[c]?.kind === "battle").length,
  ending: p.locationId,
});
`,
);

const r = spawnSync("npx", ["tsx", runner], {
  cwd: root,
  encoding: "utf8",
  stdio: "inherit",
});
try {
  unlinkSync(runner);
} catch {
  /* ignore */
}
process.exit(r.status ?? 1);

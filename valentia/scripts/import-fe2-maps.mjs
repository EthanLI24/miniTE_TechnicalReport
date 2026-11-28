/**
 * Import minirop/fe2 Tiled maps → Valentia ASCII layouts.
 * Usage: FE2_MAPS=/path/to/fe2/maps node scripts/import-fe2-maps.mjs
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const fe2Maps = process.env.FE2_MAPS || "/home/ubuntu/projects/fe2/maps";
const GID_TABLE = JSON.parse(
  readFileSync(join(root, "scripts/gid-terrain.json"), "utf8"),
);

const LINKS = {
  ch1: "ram-woods",
  "alm-south-zofia-1": "first-battle-of-southern-zofia",
  "alm-south-zofia-2": "second-battle-of-southern-zofia",
  "alm-desaix": "desaixs-fortress",
  "alm-sofia-port": "southern-outpost",
  "alm-zofia-forest": "zofia-forest",
  "alm-fleecer": "fleecers-forest",
  "alm-forest-cross": "forest-crossroads",
  "alm-forest-skirmish": "forest-skirmish",
  "alm-rigel-forest": "rigel-forest",
  "alm-rigel-falls": "rigel-falls-battle",
  "alm-fear-mountain": "fear-mountain-battle",
  "alm-nuibaba": "nuibabas-abode",
  "alm-rigel-castle": "rigel-castle",
  "alm-duma-gate": "duma-gate",
  "alm-northern-gate": "northern-gate-of-castle-sofia",
  "alm-sluice": "sluice-gate",
  "alm-fear-shrine": "fear-mountain-shrine",
  "alm-last-bastion": "attack-on-the-last-bastion",
  "celica-coast": "zofian-coast",
  // celica-novis: hand Novis cemetery/island layout (no dedicated TMX)
  "celica-pirate": "pirate-raid",
  "celica-pirate-2": "pirate-raid-2",
  "celica-pirate-throne": "pirate-throne",
  "celica-desert": "desert-battle",
  "celica-desert-keep": "desert-stronghold",
  "celica-valley": "storming-of-the-valley-approach",
  "celica-grieth": "grieths-citadel",
  "celica-dolth": "dolth-keep",
  "celica-mire": "dead-mans-mire",
  // mouth-of-truth / white-door / statue-of-mila are tiny prop TMX — keep hand layouts
  "alm-thieves-shrine": "cave-room",
  "celica-mila": "temple-of-mila",
  "celica-duma-tower-1": "duma-tower-1",
  "celica-duma-tower": "duma-tower-2",
  "celica-duma-tower-3": "duma-tower-3",
  "celica-dragons-maw": "dragons-maw",
  "alm-dragons-maw": "dragons-maw",
  "alm-border": "forest-skirmish", // closest FE2 stand-in until border TMX exists
  "celica-beast-hunt": "beast-hunt",
  "celica-fire-skirmish": "fire-skirmish",
  /** Gaiden overworld marauding bands — reuse forest skirmish layout. */
  "overworld-skirmish": "forest-skirmish",
  "alm-zofia-castle": "zofia-castle",
  "alm-lost-treescape": "lost-treescape-battleground",
  "duma-temple-1": "duma-temple-1",
  "duma-temple-2": "duma-temple-2",
  "duma-temple-3": "duma-temple-3",
  "duma-temple-4": "duma-temple-4",
  "duma-temple-5": "duma-temple-5",
  "duma-temple-6": "duma-temple-6",
  "final-duma": "final-battle",
};

function terrainForGid(gid) {
  if (!gid) return ".";
  return GID_TABLE[String(gid)] ?? ".";
}

function decodeTmx(path) {
  const xml = readFileSync(path, "utf8");
  const attrs = xml.match(/<map[^>]*>/)?.[0] ?? "";
  const w = Number(attrs.match(/\bwidth="(\d+)"/)?.[1]);
  const h = Number(attrs.match(/\bheight="(\d+)"/)?.[1]);
  const dataTag = xml.match(/<data\b([^>]*)>([\s\S]*?)<\/data>/);
  if (!dataTag) throw new Error(`no layer data: ${path}`);
  const meta = dataTag[1];
  const body = dataTag[2].trim();
  const gids = [];
  if (/encoding="csv"/.test(meta)) {
    for (const n of body.split(/[,\s]+/).filter(Boolean)) {
      gids.push(Number(n) & 0x1fffffff);
    }
  } else if (/encoding="base64"/.test(meta)) {
    let raw = Buffer.from(body.replace(/\s+/g, ""), "base64");
    if (/compression="zlib"|compression="gzip"/.test(meta)) raw = inflateSync(raw);
    for (let i = 0; i + 4 <= raw.length; i += 4) {
      gids.push(raw.readUInt32LE(i) & 0x1fffffff);
    }
  } else {
    throw new Error(`unsupported encoding in ${path}: ${meta}`);
  }
  return { w, h, gids };
}

/** Prefer passable/feature terrain when downsampling a block of GIDs. */
const TERRAIN_PRIORITY = {
  F: 6,
  v: 5,
  S: 5,
  c: 4,
  m: 3,
  f: 3,
  w: 2,
  s: 1,
  ".": 0,
};

function pickTerrain(blockGids) {
  let best = ".";
  let bestPri = -1;
  for (const gid of blockGids) {
    const t = terrainForGid(gid);
    const pri = TERRAIN_PRIORITY[t] ?? 0;
    if (pri > bestPri) {
      best = t;
      bestPri = pri;
    }
  }
  return best;
}

/**
 * Keep NES Gaiden map scale. FE2 TMX boards are typically ≤32×30;
 * only downsample when a source exceeds that (rare).
 */
function toAscii({ w, h, gids }, maxW = 32, maxH = 30) {
  const stepX = Math.max(1, Math.ceil(w / maxW));
  const stepY = Math.max(1, Math.ceil(h / maxH));
  const rows = [];
  for (let y = 0; y < h; y += stepY) {
    let line = "";
    for (let x = 0; x < w; x += stepX) {
      const block = [];
      for (let dy = 0; dy < stepY && y + dy < h; dy++) {
        for (let dx = 0; dx < stepX && x + dx < w; dx++) {
          block.push(gids[(y + dy) * w + (x + dx)] ?? 0);
        }
      }
      line += pickTerrain(block);
    }
    rows.push(line);
  }
  return rows;
}

const mapsPath = join(root, "src/data/maps.ts");
/** Keep hand-authored / template maps that have no TMX link. */
const preserved = {};
if (existsSync(mapsPath)) {
  const prev = readFileSync(mapsPath, "utf8");
  for (const m of prev.matchAll(/"([^"]+)":\s*\[([\s\S]*?)\]/g)) {
    const id = m[1];
    if (id in LINKS) continue;
    const rows = [...m[2].matchAll(/"([^"]+)"/g)].map((x) => x[1]);
    if (rows.length) preserved[id] = rows;
  }
}

const out = { ...preserved };
for (const [id, base] of Object.entries(LINKS)) {
  const path = join(fe2Maps, `${base}.tmx`);
  if (!existsSync(path)) {
    console.warn("skip missing", path);
    continue;
  }
  try {
    const decoded = decodeTmx(path);
    out[id] = toAscii(decoded);
    console.log(
      id,
      "←",
      base,
      `${decoded.w}x${decoded.h}`,
      "→",
      `${out[id][0].length}x${out[id].length}`,
    );
  } catch (e) {
    console.warn("fail", id, e.message);
  }
}

const body = `/** Auto-generated from fe2 TMX — run scripts/import-fe2-maps.mjs */\nexport const MAPS = ${JSON.stringify(out, null, 2)} as const;\nexport type MapId = keyof typeof MAPS;\n`;
writeFileSync(mapsPath, body);
console.log(
  "wrote src/data/maps.ts",
  Object.keys(out).length,
  "maps",
  `(${Object.keys(preserved).length} preserved)`,
);

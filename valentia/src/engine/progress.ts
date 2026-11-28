import { CHARACTERS, STARTING_ROSTER_ALM, STARTING_ROSTER_CELICA } from "../data/characters";
import { CAMPAIGN_NODES, START_NODES, isNodeAvailable } from "../data/campaign";
import { MARAUDER_CAP, MARAUDER_SOURCES } from "../data/marauders";
import { isRecruitBlockedByExclusive } from "../data/talkRecruit";
import type { CampaignProgress, RosterUnitState } from "../data/types";
import { CLASS_DEFAULT_WEAPON, weaponForClass } from "../data/weapons";
import { rosterFromCharacter } from "./growth";

const STORAGE_KEY = "valentia.campaign.v1";

/** Seed a character bag with their class default (+ iron backup when different). */
export function seedBagFor(characterId: string): string[] {
  const c = CHARACTERS[characterId];
  if (!c) return [];
  const primary = CLASS_DEFAULT_WEAPON[c.classId] ?? weaponForClass(c.classId).id;
  const bag = [primary];
  // Falchion / Royal Sword are story unlocks — not seeded at new game.
  const backup = weaponForClass(c.classId).kind === "magic" ? "fire" : undefined;
  if (backup && !bag.includes(backup)) bag.push(backup);
  return bag;
}

/** Grant a story weapon into a character's bag and optionally equip it. */
export function grantStoryWeapon(
  p: CampaignProgress,
  characterId: string,
  weaponId: string,
  equip = true,
): CampaignProgress {
  const bags = { ...(p.bags ?? {}) };
  const bag = [...(bags[characterId] ?? seedBagFor(characterId))];
  if (!bag.includes(weaponId)) bag.push(weaponId);
  bags[characterId] = bag;
  const equipment = { ...(p.equipment ?? {}) };
  if (equip) equipment[characterId] = weaponId;
  return { ...p, bags, equipment };
}

/** Alm story weapons after clearing key nodes (Gaiden progression). */
export function applyStoryWeaponUnlocks(
  p: CampaignProgress,
  clearedNodeId: string,
): CampaignProgress {
  let next = p;
  // Royal Sword after reclaiming Zofia Castle
  if (clearedNodeId === "alm-zofia-castle") {
    next = grantStoryWeapon(next, "alm", "royal_sword", true);
  }
  // Falchion before the final assault on Duma
  if (
    clearedNodeId === "alm-last-bastion" ||
    clearedNodeId === "duma-temple-1" ||
    clearedNodeId === "merge-ready"
  ) {
    next = grantStoryWeapon(next, "alm", "falchion", true);
  }
  return next;
}

/** True once Alm/Celica armies reunite for the shared finale (Gaiden Act 5). */
export function armiesMerged(p: CampaignProgress): boolean {
  const cleared = new Set(p.cleared);
  return (
    cleared.has("merge-ready") ||
    cleared.has("merge-border") ||
    cleared.has("final-battle") ||
    [...cleared].some((id) => id.startsWith("duma-temple"))
  );
}

/**
 * Gaiden dual armies: only same-route (or "both") units deploy until merge.
 * Shared finale chapters unlock the combined living roster.
 */
export function armyForRoute(
  p: CampaignProgress,
  route: "alm" | "celica" | "shared",
): string[] {
  const living = p.roster.filter((id) => !p.fallen?.includes(id) && !!CHARACTERS[id]);
  if (armiesMerged(p) || route === "shared") return living;
  return living.filter((id) => {
    const r = CHARACTERS[id]?.route;
    return r === route || r === "both";
  });
}

export function armyForFocus(p: CampaignProgress): string[] {
  return armyForRoute(p, p.focusRoute);
}

/** Ensure the inactive route's starters exist when the player switches armies. */
export function ensureRouteArmy(
  p: CampaignProgress,
  route: "alm" | "celica",
): CampaignProgress {
  const starters =
    route === "alm" ? STARTING_ROSTER_ALM : STARTING_ROSTER_CELICA;
  let next = p;
  for (const id of starters) {
    next = recruitCharacter(next, id);
  }
  return next;
}

/** Overworld percent coords for a Gaiden army. */
export function mapPosFor(
  p: CampaignProgress,
  route: "alm" | "celica" = p.focusRoute,
): { x: number; y: number } {
  if (route === "celica") {
    const node =
      CAMPAIGN_NODES[p.locationIdCelica ?? START_NODES.celica] ??
      CAMPAIGN_NODES[START_NODES.celica];
    return {
      x: p.mapXCelica ?? p.mapX ?? node?.x ?? 50,
      y: p.mapYCelica ?? p.mapY ?? node?.y ?? 50,
    };
  }
  const node =
    CAMPAIGN_NODES[p.locationIdAlm ?? START_NODES.alm] ??
    CAMPAIGN_NODES[START_NODES.alm];
  return {
    x: p.mapXAlm ?? p.mapX ?? node?.x ?? 50,
    y: p.mapYAlm ?? p.mapY ?? node?.y ?? 50,
  };
}

/** Write active + per-route map coords / location mirrors. */
export function withMapPos(
  p: CampaignProgress,
  x: number,
  y: number,
  locationId: string = p.locationId,
  route: "alm" | "celica" = p.focusRoute,
): CampaignProgress {
  if (route === "celica") {
    return {
      ...p,
      locationId,
      locationIdCelica: locationId,
      mapX: x,
      mapY: y,
      mapXCelica: x,
      mapYCelica: y,
    };
  }
  return {
    ...p,
    locationId,
    locationIdAlm: locationId,
    mapX: x,
    mapY: y,
    mapXAlm: x,
    mapYAlm: y,
  };
}

/**
 * Gaiden army switch: park the current army, then resume the other army at
 * its own overworld location/position.
 */
export function switchFocusRoute(
  p: CampaignProgress,
  route: "alm" | "celica",
  currentPos?: { x: number; y: number },
): CampaignProgress {
  const parked = withMapPos(
    p,
    currentPos?.x ?? mapPosFor(p).x,
    currentPos?.y ?? mapPosFor(p).y,
    p.locationId,
    p.focusRoute,
  );
  let next = ensureRouteArmy(parked, route);
  const resumeLoc =
    route === "alm"
      ? (next.locationIdAlm ?? START_NODES.alm)
      : (next.locationIdCelica ?? START_NODES.celica);
  const resumePos = mapPosFor({ ...next, focusRoute: route }, route);
  next = {
    ...withMapPos(next, resumePos.x, resumePos.y, resumeLoc, route),
    focusRoute: route,
  };
  return next;
}

export function newGame(focusRoute: "alm" | "celica" = "alm"): CampaignProgress {
  // Seed both hubs so either route's first battle is reachable, but only the
  // active Gaiden army starts in the living roster (other army joins on switch).
  const starters =
    focusRoute === "alm" ? [...STARTING_ROSTER_ALM] : [...STARTING_ROSTER_CELICA];
  const reserve =
    focusRoute === "alm" ? [...STARTING_ROSTER_CELICA] : [...STARTING_ROSTER_ALM];
  const all = [...new Set([...starters, ...reserve])];
  const units = Object.fromEntries(all.map((id) => [id, rosterFromCharacter(id)]));
  const bags = Object.fromEntries(all.map((id) => [id, seedBagFor(id)]));
  const equipment = Object.fromEntries(
    all.map((id) => [id, bags[id]?.[0] ?? weaponForClass(CHARACTERS[id]?.classId ?? "villager").id]),
  );
  const almNode = CAMPAIGN_NODES[START_NODES.alm]!;
  const celNode = CAMPAIGN_NODES[START_NODES.celica]!;
  const active = focusRoute === "alm" ? almNode : celNode;
  return {
    version: 1,
    cleared: [START_NODES.alm, START_NODES.celica],
    locationId: START_NODES[focusRoute],
    locationIdAlm: START_NODES.alm,
    locationIdCelica: START_NODES.celica,
    focusRoute,
    roster: starters,
    units,
    // Gaiden: Alm often begins with empty purse; Celica keeps a little for Novis hire.
    goldAlm: 0,
    goldCelica: 100,
    mapX: active.x,
    mapY: active.y,
    mapXAlm: almNode.x,
    mapYAlm: almNode.y,
    mapXCelica: celNode.x,
    mapYCelica: celNode.y,
    equipment,
    bags,
    fallen: [],
    accessories: {},
    dungeonRooms: {},
    dungeonRoomAt: {},
    worldTurn: 0,
    marauders: [],
  };
}

/**
 * Post-clear dual-route save for ending / merge verification.
 * Full cast roster, both purses pooled, final-battle cleared, at ending node.
 */
export function clearedGame(): CampaignProgress {
  const allIds = Object.keys(CHARACTERS);
  const units = Object.fromEntries(allIds.map((id) => [id, rosterFromCharacter(id)]));
  // Bump lords a bit so ending cast looks post-campaign
  if (units.alm) units.alm = { ...units.alm, level: 18, classId: "hero", maxHp: 40, atk: 22 };
  if (units.celica) {
    units.celica = { ...units.celica, level: 18, classId: "princess", maxHp: 32, atk: 18 };
  }
  const bags = Object.fromEntries(allIds.map((id) => [id, seedBagFor(id)]));
  bags.alm = [...new Set([...(bags.alm ?? []), "royal_sword", "falchion"])];
  const equipment = Object.fromEntries(
    allIds.map((id) => [id, bags[id]?.[0] ?? weaponForClass(CHARACTERS[id]?.classId ?? "villager").id]),
  );
  equipment.alm = "falchion";
  const cleared = Object.keys(CAMPAIGN_NODES).filter((id) => {
    const n = CAMPAIGN_NODES[id];
    return n && n.kind !== "ending";
  });
  if (!cleared.includes("final-battle")) cleared.push("final-battle");
  const end = CAMPAIGN_NODES.ending ?? CAMPAIGN_NODES["final-battle"]!;
  const merge = CAMPAIGN_NODES["merge-ready"];
  return {
    version: 1,
    cleared,
    locationId: "ending",
    locationIdAlm: merge?.id ?? "merge-ready",
    locationIdCelica: merge?.id ?? "merge-ready",
    focusRoute: "alm",
    roster: allIds,
    units,
    goldAlm: 2400,
    goldCelica: 0,
    mapX: end.x,
    mapY: end.y,
    mapXAlm: merge?.x ?? end.x,
    mapYAlm: merge?.y ?? end.y,
    mapXCelica: (merge?.x ?? end.x) + 2,
    mapYCelica: merge?.y ?? end.y,
    equipment,
    bags,
    fallen: [],
    accessories: {},
    dungeonRooms: {},
    dungeonRoomAt: {},
    worldTurn: 99,
    marauders: [],
  };
}

/** Rooms already claimed/cleared inside a dungeon. */
export function dungeonClearedRooms(
  p: CampaignProgress,
  dungeonId: string,
): string[] {
  return p.dungeonRooms?.[dungeonId] ?? [];
}

export function markDungeonRoom(
  p: CampaignProgress,
  dungeonId: string,
  roomId: string,
): CampaignProgress {
  const prev = p.dungeonRooms?.[dungeonId] ?? [];
  if (prev.includes(roomId)) {
    return {
      ...p,
      dungeonRoomAt: { ...(p.dungeonRoomAt ?? {}), [dungeonId]: roomId },
    };
  }
  return {
    ...p,
    dungeonRooms: {
      ...(p.dungeonRooms ?? {}),
      [dungeonId]: [...prev, roomId],
    },
    dungeonRoomAt: { ...(p.dungeonRoomAt ?? {}), [dungeonId]: roomId },
  };
}

export function setDungeonRoomAt(
  p: CampaignProgress,
  dungeonId: string,
  roomId: string,
): CampaignProgress {
  return {
    ...p,
    dungeonRoomAt: { ...(p.dungeonRoomAt ?? {}), [dungeonId]: roomId },
  };
}

/** Active Gaiden purse for the current (or given) route. After merge, purses are pooled. */
export function goldFor(
  p: CampaignProgress,
  route: "alm" | "celica" | "shared" = p.focusRoute,
): number {
  if (armiesMerged(p) || route === "shared") {
    return (p.goldAlm ?? 0) + (p.goldCelica ?? 0);
  }
  return route === "celica" ? (p.goldCelica ?? 0) : (p.goldAlm ?? 0);
}

/** Credit/debit gold on the route purse (pooled after merge). */
export function addGold(
  p: CampaignProgress,
  delta: number,
  route: "alm" | "celica" | "shared" = p.focusRoute,
): CampaignProgress {
  if (!delta) return p;
  if (armiesMerged(p) || route === "shared") {
    // Prefer topping up Alm purse first when pooled; keep totals stable.
    const nextAlm = Math.max(0, (p.goldAlm ?? 0) + delta);
    return { ...p, goldAlm: nextAlm, goldCelica: p.goldCelica ?? 0 };
  }
  if (route === "celica") {
    return { ...p, goldCelica: Math.max(0, (p.goldCelica ?? 0) + delta) };
  }
  return { ...p, goldAlm: Math.max(0, (p.goldAlm ?? 0) + delta) };
}

/** On merge, collapse dual purses into a single combined Alm purse for simplicity. */
export function poolGoldOnMerge(p: CampaignProgress): CampaignProgress {
  if (!armiesMerged(p)) return p;
  const total = (p.goldAlm ?? 0) + (p.goldCelica ?? 0);
  if ((p.goldCelica ?? 0) === 0) return p;
  return { ...p, goldAlm: total, goldCelica: 0 };
}

export function loadProgress(): CampaignProgress | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as CampaignProgress;
    if (data.version !== 1) return null;
    if (!data.units) {
      data.units = Object.fromEntries(
        data.roster.map((id) => [id, rosterFromCharacter(id)]),
      );
    }
    const legacy = data.gold ?? 500;
    if (data.goldAlm == null) data.goldAlm = legacy;
    if (data.goldCelica == null) data.goldCelica = legacy;
    if (!data.locationIdAlm) data.locationIdAlm = START_NODES.alm;
    if (!data.locationIdCelica) data.locationIdCelica = START_NODES.celica;
    const almN = CAMPAIGN_NODES[data.locationIdAlm];
    const celN = CAMPAIGN_NODES[data.locationIdCelica];
    if (data.mapXAlm == null) data.mapXAlm = data.mapX ?? almN?.x ?? 26;
    if (data.mapYAlm == null) data.mapYAlm = data.mapY ?? almN?.y ?? 88;
    if (data.mapXCelica == null) data.mapXCelica = data.mapX ?? celN?.x ?? 50;
    if (data.mapYCelica == null) data.mapYCelica = data.mapY ?? celN?.y ?? 90;
    if (!data.equipment) data.equipment = {};
    if (!data.bags) data.bags = {};
    if (!data.fallen) data.fallen = [];
    if (!data.accessories) data.accessories = {};
    if (!data.dungeonRooms) data.dungeonRooms = {};
    if (!data.dungeonRoomAt) data.dungeonRoomAt = {};
    if (data.worldTurn == null) data.worldTurn = 0;
    if (!data.marauders) data.marauders = [];
    return data;
  } catch {
    return null;
  }
}

export function saveProgress(p: CampaignProgress): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
}

export function clearProgress(): void {
  localStorage.removeItem(STORAGE_KEY);
}

export function markCleared(p: CampaignProgress, nodeId: string): CampaignProgress {
  const cleared = p.cleared.includes(nodeId) ? p.cleared : [...p.cleared, nodeId];
  const node = CAMPAIGN_NODES[nodeId];
  let locationId = p.locationId;
  if (node?.next[0]) locationId = node.next[0];
  const at = CAMPAIGN_NODES[locationId];
  const route: "alm" | "celica" =
    node?.route === "celica"
      ? "celica"
      : node?.route === "alm"
        ? "alm"
        : p.focusRoute;
  const withWeapons = applyStoryWeaponUnlocks({ ...p, cleared }, nodeId);
  return withMapPos(
    withWeapons,
    at?.x ?? p.mapX ?? 50,
    at?.y ?? p.mapY ?? 50,
    locationId,
    route,
  );
}

export function availableNodes(p: CampaignProgress): string[] {
  const cleared = new Set(p.cleared);
  // Visiting a hub counts as clearing it for progression
  const ids = Object.keys(CAMPAIGN_NODES);
  return ids.filter((id) => {
    if (cleared.has(id) && CAMPAIGN_NODES[id]?.kind === "battle") {
      // battles stay listed as cleared history but still travelable
      return true;
    }
    if (id === START_NODES.alm || id === START_NODES.celica) return true;
    if (isNodeAvailable(id, cleared)) return true;
    // allow travel to current location
    if (id === p.locationId) return true;
    // hubs auto-unlock when reached via location
    return false;
  });
}

export function visitHub(p: CampaignProgress, hubId: string): CampaignProgress {
  const hub = CAMPAIGN_NODES[hubId];
  if (!hub || hub.kind === "battle") {
    return withMapPos(p, hub?.x ?? p.mapX ?? 50, hub?.y ?? p.mapY ?? 50, hubId);
  }
  const cleared = p.cleared.includes(hubId) ? p.cleared : [...p.cleared, hubId];
  return withMapPos({ ...p, cleared }, hub.x, hub.y, hubId);
}

/**
 * Gaiden freeroam: hubs always offer services; any cleared landmark
 * (battle / shrine / fort) reopens as shop / spring / promote on revisit.
 * Ending nodes never do.
 */
export function locationOffersServices(
  p: CampaignProgress,
  locationId: string = p.locationId,
): boolean {
  const node = CAMPAIGN_NODES[locationId];
  if (!node || node.kind === "ending") return false;
  if (node.kind === "hub") return true;
  return p.cleared.includes(locationId);
}

export function isEndingReached(p: CampaignProgress): boolean {
  return p.cleared.includes("final-battle") || p.locationId === "ending";
}

export function recruitCharacter(
  p: CampaignProgress,
  characterId: string,
): CampaignProgress {
  if (p.roster.includes(characterId)) return p;
  if (p.fallen?.includes(characterId)) return p;
  // Gaiden: Sonya XOR Deen (and any future exclusive pairs).
  if (isRecruitBlockedByExclusive(characterId, p.roster)) return p;
  const units: Record<string, RosterUnitState> = {
    ...p.units,
    [characterId]: p.units[characterId] ?? rosterFromCharacter(characterId),
  };
  const bags = { ...(p.bags ?? {}) };
  if (!bags[characterId]?.length) bags[characterId] = seedBagFor(characterId);
  const equipment = { ...(p.equipment ?? {}) };
  if (!equipment[characterId]) equipment[characterId] = bags[characterId]![0]!;
  return { ...p, roster: [...p.roster, characterId], units, bags, equipment };
}

/** Gaiden permadeath: remove fallen characters from the living army. */
export function applyCasualties(
  p: CampaignProgress,
  fallenIds: string[],
): CampaignProgress {
  const fresh = fallenIds.filter(
    (id) => id && !p.fallen.includes(id) && p.roster.includes(id),
  );
  if (!fresh.length) return p;
  const fallen = [...p.fallen, ...fresh];
  const dead = new Set(fallen);
  const roster = p.roster.filter((id) => !dead.has(id));
  const equipment = { ...p.equipment };
  const bags = { ...p.bags };
  const accessories = { ...p.accessories };
  for (const id of fresh) {
    delete equipment[id];
    delete bags[id];
    delete accessories[id];
  }
  return { ...p, roster, fallen, equipment, bags, accessories };
}

/** Pull player characterIds from a cleared chapter into the persistent roster. */
export function mergeChapterRecruits(
  p: CampaignProgress,
  characterIds: string[],
): CampaignProgress {
  let next = p;
  for (const id of characterIds) {
    next = recruitCharacter(next, id);
  }
  return next;
}

/**
 * Advance the Gaiden overworld turn clock and spawn marauding bands from
 * uncleared forts. Cleared sources stop emitting.
 */
export function advanceWorldTurn(p: CampaignProgress, steps = 1): CampaignProgress {
  const turn = (p.worldTurn ?? 0) + Math.max(1, steps);
  const cleared = new Set(p.cleared);
  let marauders = [...(p.marauders ?? [])];
  for (const src of MARAUDER_SOURCES) {
    if (cleared.has(src.sourceId)) continue;
    if (turn % src.every !== 0) continue;
    if (marauders.some((m) => m.sourceId === src.sourceId)) continue;
    if (marauders.length >= MARAUDER_CAP) break;
    const node = CAMPAIGN_NODES[src.sourceId];
    const x = Math.max(20, Math.min(60, (node?.x ?? 40) + src.dx));
    const y = Math.max(2, Math.min(94, (node?.y ?? 50) + src.dy));
    marauders.push({
      id: `marauder-${src.sourceId}-t${turn}`,
      x,
      y,
      chapterId: src.chapterId,
      sourceId: src.sourceId,
      label: src.label,
    });
  }
  return { ...p, worldTurn: turn, marauders };
}

/** Gaiden Rest command: advance one world turn without moving. */
export function restOnWorldMap(p: CampaignProgress): CampaignProgress {
  return advanceWorldTurn(p, 1);
}

/** Remove a defeated marauding band from the overworld. */
export function clearMarauder(p: CampaignProgress, marauderId: string): CampaignProgress {
  const marauders = (p.marauders ?? []).filter((m) => m.id !== marauderId);
  return { ...p, marauders };
}

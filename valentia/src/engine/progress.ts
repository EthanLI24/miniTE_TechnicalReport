import { STARTING_ROSTER_ALM, STARTING_ROSTER_CELICA } from "../data/characters";
import { CAMPAIGN_NODES, START_NODES, isNodeAvailable } from "../data/campaign";
import type { CampaignProgress, RosterUnitState } from "../data/types";
import { rosterFromCharacter } from "./growth";

const STORAGE_KEY = "valentia.campaign.v1";

export function newGame(focusRoute: "alm" | "celica" = "alm"): CampaignProgress {
  // Seed both starting hubs as visited so either route's first battle is reachable.
  const all = [...new Set([...STARTING_ROSTER_ALM, ...STARTING_ROSTER_CELICA])];
  const units = Object.fromEntries(all.map((id) => [id, rosterFromCharacter(id)]));
  return {
    version: 1,
    cleared: [START_NODES.alm, START_NODES.celica],
    locationId: START_NODES[focusRoute],
    focusRoute,
    roster: all,
    units,
    gold: 500,
    equipment: {},
  };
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
    if (data.gold == null) data.gold = 500;
    if (!data.equipment) data.equipment = {};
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
  return { ...p, cleared, locationId };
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
  if (!hub || hub.kind === "battle") return { ...p, locationId: hubId };
  const cleared = p.cleared.includes(hubId) ? p.cleared : [...p.cleared, hubId];
  return { ...p, cleared, locationId: hubId };
}

export function isEndingReached(p: CampaignProgress): boolean {
  return p.cleared.includes("final-battle") || p.locationId === "ending";
}

export function recruitCharacter(
  p: CampaignProgress,
  characterId: string,
): CampaignProgress {
  if (p.roster.includes(characterId)) return p;
  const units: Record<string, RosterUnitState> = {
    ...p.units,
    [characterId]: p.units[characterId] ?? rosterFromCharacter(characterId),
  };
  return { ...p, roster: [...p.roster, characterId], units };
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

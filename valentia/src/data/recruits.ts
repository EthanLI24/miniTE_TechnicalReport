/**
 * Hub / story recruit offers (Gaiden-style join at villages & fortresses).
 * Keys are campaign node ids; values are character ids not yet in roster.
 *
 * Story Talk recruits live in talkRecruit.ts — do NOT re-list them here
 * as free hub joins (that skips Gaiden recruit timing).
 */
export const HUB_RECRUITS: Record<string, string[]> = {
  // Ram Village starters are already in newGame roster; hub offers none.
  "alm-start": [],
  // Silque joins via Talk mid-battle at Thieves' Shrine (not a free hub list).
  "alm-thieves-shrine": [],
  // Zofia Castle hub: shops / spring only — Deliverance joins via Talk.
  "alm-hub-zofia": [],
  /** Gaiden Forest Village — Luthier. */
  "alm-forest-village": ["luthier"],
  /**
   * Novis Port: hire Saber for gold (Gaiden tavern hire).
   * Mae/Boey/Genny start in Celica's roster; Valbar/Kamui join via Talk on pirate maps.
   */
  "celica-start": ["saber"],
  /** Gaiden Mountain Village — Atlas (also Talk-recruitable at Seabound). */
  "celica-mountain-village": ["atlas"],
  // Act 5 merge hub: shops / spring only — cast already joined on-route.
  "merge-ready": [],
};

/** Gold cost to hire a character at a hub (Gaiden Saber tavern fee). */
export const HUB_HIRE_COST: Record<string, number> = {
  saber: 50,
};

/** Chapter clear also auto-recruits characters who appear as player units. */
export function recruitsForHub(hubId: string): string[] {
  return HUB_RECRUITS[hubId] ?? [];
}

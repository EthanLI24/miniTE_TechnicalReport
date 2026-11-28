/**
 * Hub / story recruit offers (Gaiden-style join at villages & fortresses).
 * Keys are campaign node ids; values are character ids not yet in roster.
 */
export const HUB_RECRUITS: Record<string, string[]> = {
  "alm-start": ["silque"],
  "alm-hub-zofia": ["mycen", "python", "clair", "clive", "forsyth"],
  "celica-start": ["saber", "valbar", "kamui"],
  "merge-ready": ["catria", "palla", "est", "nomah"],
};

/** Chapter clear also auto-recruits characters who appear as player units. */
export function recruitsForHub(hubId: string): string[] {
  return HUB_RECRUITS[hubId] ?? [];
}

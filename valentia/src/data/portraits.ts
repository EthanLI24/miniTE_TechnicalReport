/** Portrait atlas indices into /art/portrait-atlas.png (32×32 cells). */

export const PORTRAIT_CELL = 32;
export const PORTRAIT_COUNT = 32;

/**
 * Character → atlas index. Celica/Alm use bank003 talk faces (assemble_face);
 * Saber/Lukas stay on bank010 — see scripts/build-portraits.py.
 */
export const PORTRAIT_INDEX: Record<string, number> = {
  celica: 0,
  saber: 1,
  alm: 2,
  lukas: 3,
  nomah: 4,
  gray: 5,
  tobin: 6,
  kliff: 7,
  silque: 8,
  clair: 9,
  clive: 10,
  forsyth: 11,
  python: 12,
  mathilda: 13,
  mae: 14,
  boey: 15,
  genny: 16,
  kamui: 17,
  valbar: 18,
  leo: 19,
  atlas: 20,
  jesse: 21,
  sonya: 22,
  deen: 23,
  catria: 24,
  palla: 25,
  est: 26,
  luthier: 27,
  delthea: 28,
  tatiana: 29,
  zeke: 30,
  mycen: 31,
};

/** Generic enemy / boss faces by class archetype (atlas slots 0–31). */
export const CLASS_PORTRAIT: Record<string, number> = {
  villager: 5,
  soldier: 3,
  knight: 3,
  baron: 31,
  mercenary: 1,
  myrmidon: 1,
  fighter: 5,
  brigand: 5,
  archer: 6,
  sniper: 12,
  bow_knight: 12,
  cavalier: 10,
  paladin: 10,
  gold_knight: 13,
  mage_m: 27,
  mage_f: 22,
  mage: 27,
  sage: 4,
  witch: 22,
  cantor: 4,
  arcanist: 4,
  gargoyle: 23,
  deathgoyle: 23,
  necrodragon: 30,
  mogall: 28,
  revenant: 23,
  bonewalker: 23,
  skogul: 23,
  cleric: 8,
  saint: 29,
  priestess: 0,
  princess: 0,
  hero: 2,
  dread_fighter: 23,
  pegasus_knight: 9,
  falcon_knight: 24,
};

export function portraitIndexFor(
  characterId?: string,
  classId?: string,
): number {
  if (characterId && characterId in PORTRAIT_INDEX) {
    return PORTRAIT_INDEX[characterId]!;
  }
  if (classId && classId in CLASS_PORTRAIT) {
    return CLASS_PORTRAIT[classId]!;
  }
  return 3;
}

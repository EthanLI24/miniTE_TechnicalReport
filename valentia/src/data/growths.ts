/**
 * Per-character growth rates from FE2 bank009 L_GROWTH_RATES.
 * Values are percent chances (0–100) per level-up for:
 * atk, skl, spd, lck, def, maxHp. RES is not in the ROM table —
 * we derive a small chance from magical classes.
 */
export interface GrowthRates {
  atk: number;
  skl: number;
  spd: number;
  lck: number;
  def: number;
  maxHp: number;
  res: number;
}

/** ROM order: STR SKL SPD LCK DEF HP (hex percentages). */
function g(
  atk: number,
  skl: number,
  spd: number,
  lck: number,
  def: number,
  maxHp: number,
  res = 5,
): GrowthRates {
  return { atk, skl, spd, lck, def, maxHp, res };
}

export const GROWTHS: Record<string, GrowthRates> = {
  alm: g(35, 40, 30, 20, 30, 50, 5),
  celica: g(25, 40, 30, 40, 20, 30, 15),
  mycen: g(5, 5, 5, 0, 5, 20, 5),
  nomah: g(10, 15, 15, 10, 10, 10, 20),
  lukas: g(15, 35, 15, 20, 20, 40, 5),
  kliff: g(20, 40, 50, 20, 40, 50, 10),
  tobin: g(10, 40, 15, 30, 10, 30, 5),
  gray: g(30, 20, 10, 10, 20, 40, 5),
  clair: g(30, 50, 40, 50, 10, 20, 10),
  clive: g(20, 20, 20, 20, 20, 40, 5),
  forsyth: g(40, 10, 20, 20, 10, 30, 5),
  mae: g(40, 20, 10, 10, 20, 20, 20),
  silque: g(30, 30, 30, 30, 10, 20, 20),
  genny: g(40, 40, 15, 20, 20, 20, 20),
  boey: g(30, 15, 10, 20, 40, 40, 15),
  kamui: g(25, 20, 40, 20, 20, 30, 5),
  valbar: g(20, 35, 25, 10, 20, 40, 5),
  mathilda: g(30, 20, 40, 10, 30, 40, 5),
  python: g(40, 15, 20, 10, 15, 40, 5),
  leo: g(20, 20, 10, 10, 30, 50, 5),
  atlas: g(30, 20, 10, 15, 20, 30, 5),
  jesse: g(25, 40, 40, 20, 25, 40, 5),
  sonya: g(30, 30, 30, 30, 30, 30, 20),
  deen: g(20, 15, 15, 10, 10, 40, 5),
  saber: g(20, 15, 15, 10, 40, 50, 5),
  luthier: g(20, 20, 15, 50, 15, 40, 15),
  delthea: g(50, 30, 20, 30, 10, 30, 20),
  tatiana: g(10, 15, 15, 20, 40, 40, 25),
  catria: g(30, 30, 40, 20, 20, 30, 10),
  palla: g(40, 15, 10, 10, 30, 40, 10),
  est: g(40, 50, 30, 50, 50, 30, 10),
  zeke: g(20, 35, 55, 30, 30, 40, 5),
};

const DEFAULT_GROWTH: GrowthRates = g(25, 25, 25, 20, 20, 40, 8);

export function growthsFor(characterId: string): GrowthRates {
  return GROWTHS[characterId] ?? DEFAULT_GROWTH;
}

/**
 * Gaiden overworld marauding bands: forts spawn enemy groups that wander
 * the map until fought. World turns advance on Rest / entering a location.
 */

export interface MarauderBand {
  id: string;
  /** Percent coords on the FE2 overworld. */
  x: number;
  y: number;
  /** Chapter id to load when engaged. */
  chapterId: string;
  /** Fort / node that spawned this band. */
  sourceId: string;
  label: string;
}

/** Uncleared forts keep emitting bands on a world-turn cadence. */
export const MARAUDER_SOURCES: {
  sourceId: string;
  /** Spawn every N world turns while source uncleared. */
  every: number;
  chapterId: string;
  label: string;
  /** Offset from source node coords. */
  dx: number;
  dy: number;
}[] = [
  {
    sourceId: "alm-desaix",
    every: 4,
    chapterId: "overworld-skirmish",
    label: "德塞残兵",
    dx: 2,
    dy: -2,
  },
  {
    sourceId: "alm-nuibaba",
    every: 5,
    chapterId: "overworld-skirmish",
    label: "魔女眷属",
    dx: -2,
    dy: 2,
  },
  {
    sourceId: "alm-last-bastion",
    every: 5,
    chapterId: "overworld-skirmish",
    label: "帝国巡逻",
    dx: 2,
    dy: 1,
  },
  {
    sourceId: "celica-pirate-throne",
    every: 4,
    chapterId: "overworld-skirmish",
    label: "海盗游荡",
    dx: -2,
    dy: -2,
  },
  {
    sourceId: "celica-grieth",
    every: 5,
    chapterId: "overworld-skirmish",
    label: "山贼巡逻",
    dx: 2,
    dy: 2,
  },
];

export const MARAUDER_CAP = 6;

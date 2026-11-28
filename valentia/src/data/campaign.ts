import type { CampaignNode } from "./types";

/**
 * Clearable campaign graph inspired by Gaiden dual routes.
 * Nodes are battles/hubs; clearing unlocks `next`.
 */
export const CAMPAIGN_NODES: Record<string, CampaignNode> = {
  "alm-start": {
    id: "alm-start",
    kind: "hub",
    title: "拉姆村",
    blurb: "阿尔姆一行从拉姆村出发。",
    route: "alm",
    next: ["battle-ram-woods"],
    x: 18,
    y: 72,
  },
  "battle-ram-woods": {
    id: "battle-ram-woods",
    kind: "battle",
    title: "拉姆之森",
    blurb: "击退山贼，踏出解放索菲亚的第一步。",
    route: "alm",
    chapterId: "ch1",
    next: ["alm-south-1"],
    x: 28,
    y: 68,
  },
  "alm-south-1": {
    id: "alm-south-1",
    kind: "battle",
    title: "南索菲亚",
    blurb: "索菲亚南方的遭遇战。",
    route: "alm",
    chapterId: "alm-south-zofia-1",
    next: ["alm-south-2"],
    x: 38,
    y: 62,
  },
  "alm-south-2": {
    id: "alm-south-2",
    kind: "battle",
    title: "索菲亚再战",
    blurb: "克莱尔加入战线。",
    route: "alm",
    chapterId: "alm-south-zofia-2",
    next: ["alm-desaix"],
    x: 48,
    y: 58,
  },
  "alm-desaix": {
    id: "alm-desaix",
    kind: "battle",
    title: "德塞要塞",
    blurb: "夺回索菲亚城的关键一战。",
    route: "alm",
    chapterId: "alm-desaix",
    next: ["alm-hub-zofia"],
    x: 58,
    y: 52,
  },
  "alm-hub-zofia": {
    id: "alm-hub-zofia",
    kind: "hub",
    title: "索菲亚城",
    blurb: "整备之后，北上利格尔。",
    route: "alm",
    next: ["alm-rigel-forest"],
    x: 62,
    y: 46,
  },
  "alm-rigel-forest": {
    id: "alm-rigel-forest",
    kind: "battle",
    title: "利格尔森林",
    blurb: "帝国边境的密林。",
    route: "alm",
    chapterId: "alm-rigel-forest",
    next: ["alm-fear"],
    x: 68,
    y: 38,
  },
  "alm-fear": {
    id: "alm-fear",
    kind: "battle",
    title: "恐惧山地",
    blurb: "女巫奴伊芭芭盘踞于此。",
    route: "alm",
    chapterId: "alm-fear-mountain",
    next: ["alm-rigel-castle"],
    x: 74,
    y: 30,
  },
  "alm-rigel-castle": {
    id: "alm-rigel-castle",
    kind: "battle",
    title: "利格尔城",
    blurb: "帝国心脏。",
    route: "alm",
    chapterId: "alm-rigel-castle",
    next: ["alm-duma-gate"],
    x: 78,
    y: 22,
  },
  "alm-duma-gate": {
    id: "alm-duma-gate",
    kind: "battle",
    title: "杜马之门",
    blurb: "通往邪神神殿的大门。",
    route: "alm",
    chapterId: "alm-duma-gate",
    next: ["merge-ready"],
    x: 82,
    y: 14,
  },

  "celica-start": {
    id: "celica-start",
    kind: "hub",
    title: "诺维斯修道院",
    blurb: "赛莉卡为寻找米拉女神启程。",
    route: "celica",
    next: ["celica-novis"],
    x: 22,
    y: 28,
  },
  "celica-novis": {
    id: "celica-novis",
    kind: "battle",
    title: "诺维斯之岛",
    blurb: "海岸上的第一次交锋。",
    route: "celica",
    chapterId: "celica-novis",
    next: ["celica-pirate"],
    x: 32,
    y: 32,
  },
  "celica-pirate": {
    id: "celica-pirate",
    kind: "battle",
    title: "海盗袭来",
    blurb: "赛巴等人加入。",
    route: "celica",
    chapterId: "celica-pirate",
    next: ["celica-desert"],
    x: 42,
    y: 36,
  },
  "celica-desert": {
    id: "celica-desert",
    kind: "battle",
    title: "沙漠之战",
    blurb: "穿越灼热沙海。",
    route: "celica",
    chapterId: "celica-desert",
    next: ["celica-grieth"],
    x: 52,
    y: 40,
  },
  "celica-grieth": {
    id: "celica-grieth",
    kind: "battle",
    title: "格里斯要塞",
    blurb: "打倒奴隶商人格里斯。",
    route: "celica",
    chapterId: "celica-grieth",
    next: ["celica-mila"],
    x: 60,
    y: 34,
  },
  "celica-mila": {
    id: "celica-mila",
    kind: "battle",
    title: "米拉神殿",
    blurb: "神殿已然荒芜。",
    route: "celica",
    chapterId: "celica-mila",
    next: ["celica-tower"],
    x: 68,
    y: 26,
  },
  "celica-tower": {
    id: "celica-tower",
    kind: "battle",
    title: "杜马之塔",
    blurb: "教团的据点，杰达等待着。",
    route: "celica",
    chapterId: "celica-duma-tower",
    next: ["merge-ready"],
    x: 76,
    y: 16,
  },

  "merge-ready": {
    id: "merge-ready",
    kind: "hub",
    title: "双军汇合",
    blurb: "阿尔姆与赛莉卡再会，决战杜马。",
    route: "shared",
    next: ["final-battle"],
    x: 88,
    y: 10,
  },
  "final-battle": {
    id: "final-battle",
    kind: "battle",
    title: "邪神杜马",
    blurb: "外传的最终决战。",
    route: "shared",
    chapterId: "final-duma",
    next: ["ending"],
    x: 92,
    y: 6,
  },
  ending: {
    id: "ending",
    kind: "ending",
    title: "终焉与黎明",
    blurb: "瓦伦西亚迎来和平。",
    route: "shared",
    next: [],
    x: 96,
    y: 4,
  },
};

export const START_NODES = {
  alm: "alm-start",
  celica: "celica-start",
} as const;

/** Merge hub unlocks only when both route bosses before it are cleared. */
export function isNodeAvailable(
  nodeId: string,
  cleared: Set<string>,
): boolean {
  const node = CAMPAIGN_NODES[nodeId];
  if (!node) return false;
  if (nodeId === START_NODES.alm || nodeId === START_NODES.celica) return true;

  if (nodeId === "merge-ready") {
    return cleared.has("alm-duma-gate") && cleared.has("celica-tower");
  }

  // reachable if any predecessor lists this id in next and that predecessor is cleared
  // hubs/start that lead here: also allow if it's the next of a cleared node
  for (const n of Object.values(CAMPAIGN_NODES)) {
    if (n.next.includes(nodeId) && cleared.has(n.id)) return true;
    // starting hubs are "cleared" when visited — treat start hubs as auto-available via visit
  }

  // Also: if location is this node
  return false;
}

export function predecessorsOf(nodeId: string): string[] {
  return Object.values(CAMPAIGN_NODES)
    .filter((n) => n.next.includes(nodeId))
    .map((n) => n.id);
}

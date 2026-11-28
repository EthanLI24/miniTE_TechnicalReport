import type { UnitDef } from "./types";

/** Gaiden-style mid-battle enemy reinforcements keyed by chapter id. */
export interface ReinforcementWave {
  /** Enemy phase turn number when this wave appears (1 = first enemy phase). */
  turn: number;
  units: UnitDef[];
}

function foe(
  id: string,
  name: string,
  classId: string,
  x: number,
  y: number,
): UnitDef {
  return { id, name, classId, team: "enemy", x, y };
}

function wave(
  turn: number,
  units: [string, string, string, number, number][],
): ReinforcementWave {
  return {
    turn,
    units: units.map(([id, name, classId, x, y]) => foe(id, name, classId, x, y)),
  };
}

export const REINFORCEMENTS: Record<string, ReinforcementWave[]> = {
  ch1: [
    wave(3, [
      ["r1", "山贼援军", "mercenary", 1, 1],
      ["r2", "山贼援军", "fighter", 2, 1],
    ]),
  ],
  "alm-south-zofia-1": [
    wave(2, [
      ["r1", "索菲亚兵", "soldier", 1, 1],
      ["r2", "索菲亚兵", "archer", 2, 1],
    ]),
  ],
  "alm-south-zofia-2": [
    wave(2, [
      ["r1", "索菲亚骑兵", "cavalier", 1, 2],
      ["r2", "索菲亚兵", "soldier", 12, 2],
    ]),
  ],
  "alm-desaix": [
    wave(2, [
      ["r1", "德塞援军", "knight", 1, 2],
      ["r2", "德塞援军", "soldier", 2, 2],
    ]),
    wave(4, [
      ["r3", "德塞弓兵", "archer", 12, 1],
      ["r4", "德塞骑士", "cavalier", 11, 1],
    ]),
  ],
  "alm-northern-gate": [
    wave(2, [
      ["r1", "北门卫兵", "soldier", 1, 1],
      ["r2", "北门卫兵", "archer", 12, 1],
    ]),
  ],
  "alm-zofia-castle": [
    wave(2, [
      ["r1", "城内卫兵", "knight", 1, 2],
      ["r2", "城内卫兵", "mercenary", 12, 2],
    ]),
  ],
  "alm-sofia-port": [
    wave(2, [
      ["r1", "港口水贼", "mercenary", 1, 1],
      ["r2", "港口水贼", "fighter", 2, 1],
    ]),
  ],
  "alm-sluice": [
    wave(2, [
      ["r1", "水闸守军", "soldier", 1, 2],
      ["r2", "水闸弓手", "archer", 12, 2],
    ]),
  ],
  "alm-zofia-forest": [
    wave(2, [
      ["r1", "林中山贼", "mercenary", 1, 1],
      ["r2", "林中山贼", "archer", 2, 1],
    ]),
  ],
  "alm-fleecer": [
    wave(2, [
      ["r1", "劫匪", "fighter", 12, 1],
      ["r2", "劫匪", "mercenary", 11, 1],
    ]),
  ],
  "alm-forest-cross": [
    wave(2, [
      ["r1", "密林伏兵", "archer", 1, 1],
      ["r2", "密林伏兵", "mercenary", 12, 1],
    ]),
  ],
  "alm-forest-skirmish": [
    wave(2, [
      ["r1", "林战援军", "soldier", 1, 2],
      ["r2", "林战援军", "cavalier", 12, 2],
    ]),
  ],
  "alm-rigel-forest": [
    wave(2, [
      ["r1", "利格尔斥候", "archer", 1, 1],
      ["r2", "利格尔斥候", "soldier", 2, 1],
    ]),
  ],
  "alm-rigel-falls": [
    wave(2, [
      ["r1", "瀑布守军", "knight", 1, 2],
      ["r2", "瀑布守军", "mage_m", 12, 2],
    ]),
  ],
  "alm-lost-treescape": [
    wave(2, [
      ["r1", "迷林魔物", "mogall", 1, 1],
      ["r2", "迷林魔物", "gargoyle", 12, 1],
    ]),
  ],
  "alm-fear-mountain": [
    wave(2, [
      ["r1", "恐惧山贼", "mercenary", 1, 1],
      ["r2", "恐惧巫师", "mage_m", 12, 1],
    ]),
  ],
  "alm-fear-shrine": [
    wave(2, [
      ["r1", "神殿守卫", "knight", 1, 2],
      ["r2", "神殿巫师", "witch", 12, 2],
    ]),
  ],
  "alm-nuibaba": [
    wave(2, [
      ["r1", "努伊巴巴眷属", "witch", 1, 1],
      ["r2", "努伊巴巴眷属", "gargoyle", 2, 1],
    ]),
    wave(3, [
      ["r3", "死灵龙", "necrodragon", 12, 1],
    ]),
  ],
  "alm-rigel-plains": [
    wave(2, [
      ["r1", "平原骑兵", "cavalier", 1, 1],
      ["r2", "平原弓兵", "archer", 12, 1],
    ]),
  ],
  "alm-dragons-maw": [
    wave(2, [
      ["r1", "龙穴石像鬼", "gargoyle", 1, 1],
      ["r2", "龙穴魔女", "witch", 12, 1],
    ]),
  ],
  "alm-border": [
    wave(2, [
      ["r1", "国境援军", "soldier", 1, 1],
      ["r2", "国境援军", "archer", 12, 1],
    ]),
  ],
  "alm-secret-shrine": [
    wave(2, [
      ["r1", "神殿魔物", "bonewalker", 1, 2],
      ["r2", "神殿魔女", "witch", 12, 2],
    ]),
  ],
  "alm-rigel-castle": [
    wave(2, [
      ["r1", "禁卫援军", "paladin", 1, 1],
      ["r2", "禁卫援军", "sniper", 2, 1],
    ]),
    wave(4, [
      ["r3", "禁卫法师", "sage", 12, 2],
      ["r4", "禁卫骑士", "gold_knight", 11, 2],
    ]),
  ],
  "alm-duma-gate": [
    wave(2, [
      ["r1", "杜马门卫", "baron", 1, 2],
      ["r2", "杜马门卫", "cantor", 12, 2],
    ]),
  ],
  "alm-last-bastion": [
    wave(2, [
      ["r1", "最后防线", "paladin", 1, 1],
      ["r2", "最后防线", "sniper", 12, 1],
    ]),
  ],
  "celica-novis": [
    wave(2, [
      ["r1", "墓地亡灵", "revenant", 1, 1],
      ["r2", "墓地亡灵", "bonewalker", 2, 1],
    ]),
  ],
  "celica-coast": [
    wave(2, [
      ["r1", "海岸海盗", "brigand", 1, 1],
      ["r2", "海岸海盗", "archer", 12, 1],
    ]),
  ],
  "celica-pirate": [
    wave(2, [
      ["r1", "海盗援军", "mercenary", 12, 1],
      ["r2", "海盗援军", "archer", 11, 1],
    ]),
  ],
  "celica-pirate-2": [
    wave(2, [
      ["r1", "海盗弓手", "archer", 1, 2],
      ["r2", "海盗剑士", "mercenary", 12, 2],
    ]),
  ],
  "celica-pirate-throne": [
    wave(2, [
      ["r1", "王座卫队", "fighter", 1, 1],
      ["r2", "王座卫队", "mercenary", 12, 1],
    ]),
  ],
  "celica-desert": [
    wave(2, [
      ["r1", "沙漠匪徒", "mercenary", 1, 1],
      ["r2", "沙漠弓手", "archer", 12, 1],
    ]),
  ],
  "celica-desert-keep": [
    wave(2, [
      ["r1", "要塞守军", "knight", 1, 2],
      ["r2", "要塞守军", "soldier", 12, 2],
    ]),
  ],
  "celica-valley": [
    wave(2, [
      ["r1", "山谷伏兵", "archer", 1, 1],
      ["r2", "山谷伏兵", "cavalier", 12, 1],
    ]),
  ],
  "celica-grieth": [
    wave(2, [
      ["r1", "格里斯援军", "mercenary", 12, 1],
      ["r2", "格里斯援军", "archer", 11, 1],
    ]),
    wave(3, [
      ["r3", "格里斯骑兵", "cavalier", 1, 2],
      ["r4", "格里斯斧兵", "fighter", 2, 2],
    ]),
  ],
  "celica-dolth": [
    wave(2, [
      ["r1", "多尔斯魔物", "mogall", 1, 1],
      ["r2", "多尔斯魔物", "gargoyle", 12, 1],
    ]),
  ],
  "celica-mire": [
    wave(2, [
      ["r1", "泥沼魔物", "mogall", 1, 2],
      ["r2", "泥沼死灵", "deathgoyle", 12, 2],
    ]),
  ],
  "celica-mouth": [
    wave(2, [
      ["r1", "真理之口卫", "witch", 1, 1],
      ["r2", "真理之口卫", "cantor", 12, 1],
    ]),
  ],
  "celica-mila": [
    wave(2, [
      ["r1", "米拉神殿卫", "soldier", 1, 2],
      ["r2", "米拉神殿卫", "cleric", 12, 2],
    ]),
  ],
  "celica-mila-statue": [
    wave(2, [
      ["r1", "雕像守护者", "knight", 1, 1],
      ["r2", "雕像守护者", "mage_f", 12, 1],
    ]),
  ],
  "celica-duma-tower-1": [
    wave(2, [
      ["r1", "塔内魔物", "gargoyle", 1, 1],
      ["r2", "塔内魔物", "mogall", 12, 1],
    ]),
  ],
  "celica-duma-tower": [
    wave(2, [
      ["r1", "教团援军", "witch", 1, 1],
      ["r2", "教团援军", "gargoyle", 2, 1],
    ]),
    wave(3, [
      ["r3", "教团咏唱者", "cantor", 12, 2],
    ]),
  ],
  "celica-duma-tower-3": [
    wave(2, [
      ["r1", "塔顶卫队", "deathgoyle", 1, 1],
      ["r2", "塔顶卫队", "witch", 12, 1],
    ]),
  ],
  "celica-dragons-maw": [
    wave(2, [
      ["r1", "龙口魔物", "necrodragon", 1, 2],
      ["r2", "龙口魔物", "gargoyle", 12, 2],
    ]),
  ],
  "celica-beast-hunt": [
    wave(2, [
      ["r1", "野兽", "gargoyle", 1, 1],
      ["r2", "野兽", "mogall", 12, 1],
    ]),
  ],
  "celica-fire-skirmish": [
    wave(2, [
      ["r1", "火焰法师", "mage_m", 1, 2],
      ["r2", "火焰法师", "witch", 12, 2],
    ]),
  ],
  "celica-white-door": [
    wave(2, [
      ["r1", "白之门卫", "baron", 1, 1],
      ["r2", "白之门卫", "sage", 12, 1],
    ]),
  ],
  "celica-arena": [
    wave(2, [
      ["r1", "竞技场挑战者", "mercenary", 12, 1],
      ["r2", "竞技场挑战者", "archer", 11, 1],
    ]),
  ],
  "duma-temple-1": [
    wave(2, [
      ["r1", "神殿魔物", "mogall", 1, 1],
      ["r2", "神殿魔物", "gargoyle", 12, 1],
    ]),
  ],
  "duma-temple-2": [
    wave(2, [
      ["r1", "神殿死灵", "deathgoyle", 1, 2],
      ["r2", "神殿女巫", "witch", 12, 2],
    ]),
  ],
  "duma-temple-3": [
    wave(2, [
      ["r1", "杜马使徒", "mogall", 1, 2],
      ["r2", "杜马使徒", "deathgoyle", 2, 2],
    ]),
  ],
  "duma-temple-4": [
    wave(2, [
      ["r1", "深层魔物", "cantor", 1, 1],
      ["r2", "深层魔物", "necrodragon", 12, 1],
    ]),
  ],
  "duma-temple-5": [
    wave(2, [
      ["r1", "核心守卫", "baron", 1, 2],
      ["r2", "核心守卫", "sage", 12, 2],
    ]),
  ],
  "duma-temple-6": [
    wave(2, [
      ["r1", "最终使徒", "cantor", 1, 1],
      ["r2", "最终使徒", "necrodragon", 12, 1],
    ]),
  ],
  "final-duma": [
    wave(2, [
      ["r1", "杜马使徒", "cantor", 1, 3],
      ["r2", "死灵龙", "necrodragon", 12, 3],
    ]),
    wave(3, [
      ["r3", "杜马魔女", "witch", 1, 1],
      ["r4", "杜马死灵", "deathgoyle", 12, 1],
    ]),
  ],
};

export function wavesForChapter(chapterId: string): ReinforcementWave[] {
  return REINFORCEMENTS[chapterId] ?? [];
}

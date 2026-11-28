/**
 * Gaiden-style "Talk" recruitment: a player unit adjacent to a flagged
 * enemy can convert them mid-battle (character joins, enemy removed).
 */

export interface TalkRecruitRule {
  /** Match enemy by characterId (preferred) or unit id */
  enemyId: string;
  /** Who may initiate the talk (character ids). Empty = any player. */
  speakers: string[];
  lines: string[];
  /** Character id added to roster on success */
  recruitId: string;
}

/** Per-chapter talk recruit opportunities. */
export const TALK_RECRUITS: Record<string, TalkRecruitRule[]> = {
  "alm-thieves-shrine": [
    {
      enemyId: "silque",
      speakers: ["alm"],
      lines: [
        "丝尔珂：「我是侍奉米拉女神的僧侣丝尔珂。」",
        "「被山贼抓进这座神殿……请带我离开这里。」",
      ],
      recruitId: "silque",
    },
  ],
  "celica-coast": [
    {
      enemyId: "saber",
      speakers: ["celica"],
      lines: [
        "赛巴：「别吵！别打断我喝酒！」",
        "「……雇我？呵，有点意思。行，我跟你们走。」",
      ],
      recruitId: "saber",
    },
  ],
  "celica-seabound": [
    {
      enemyId: "atlas",
      speakers: ["celica", "saber"],
      lines: [
        "阿特拉斯：「你们要去收拾格里斯？那算我一个！」",
        "「弟妹都被抓走了……那家伙，我亲手了结！」",
      ],
      recruitId: "atlas",
    },
  ],
  "celica-desert": [
    {
      enemyId: "leo",
      speakers: ["celica", "saber", "valbar"],
      lines: [
        "雷欧：「大哥巴尔博要走的话，我也去。」",
        "「弓的话——我还是有点自信的。」",
      ],
      recruitId: "leo",
    },
  ],
  "celica-pirate": [
    {
      enemyId: "valbar",
      speakers: ["celica", "saber"],
      lines: [
        "巴尔博：「抱歉……多亏你们帮忙。」",
        "「这人情我记下了。你们去哪，我就去哪。」",
      ],
      recruitId: "valbar",
    },
    {
      enemyId: "kamui",
      speakers: ["celica", "saber", "valbar"],
      lines: [
        "卡缪：「我只是巴尔博雇的——跟你们混也行。」",
        "「不过死灵龙就算了……没有天使之力别想赢。」",
      ],
      recruitId: "kamui",
    },
  ],
  /** Gaiden: Jesse is rescued at the Desert Stronghold. */
  "celica-desert-keep": [
    {
      enemyId: "jesse",
      speakers: ["celica", "saber"],
      lines: [
        "杰西：「谢了。我叫杰西，廉价佣兵一个。」",
        "「格里斯手下索尼娅和迪恩互相牵制——杀一个，另一个或许会倒戈。」",
      ],
      recruitId: "jesse",
    },
  ],
  /**
   * Gaiden: after Grieth falls, recruit either Sonya or Deen — not both.
   * See EXCLUSIVE_RECRUIT_PAIRS.
   */
  "celica-grieth": [
    {
      enemyId: "sonya",
      speakers: ["celica"],
      lines: [
        "索尼娅：「格里斯完蛋了？恶人迟早有报。」",
        "「……人情我记下了。好，借你们一臂之力。」",
      ],
      recruitId: "sonya",
    },
    {
      enemyId: "deen",
      speakers: ["celica", "saber"],
      lines: [
        "迪恩：「格里斯完蛋了？那种货色，迟早遭报应。」",
        "「……欠你们一次。好，我借你们力量。」",
      ],
      recruitId: "deen",
    },
  ],
  "celica-mila": [
    {
      enemyId: "nomah",
      speakers: ["celica"],
      lines: [
        "诺玛：「赛莉卡！你没事吧？」",
        "「终究还是放心不下……让我与你们同行。」",
      ],
      recruitId: "nomah",
    },
  ],
  "celica-dolth": [
    {
      enemyId: "catria",
      speakers: ["celica"],
      lines: [
        "卡秋娅：「要是能早日找到艾丝特就好了……」",
        "「秘密告诉你——我们三个摆好阵型，有很厉害的招式哦。」",
      ],
      recruitId: "catria",
    },
  ],
  "celica-mila-statue": [
    {
      enemyId: "palla",
      speakers: ["celica", "catria"],
      lines: [
        "帕奥拉：「太好了！我正找你们。」",
        "「你们的旅途也会很艰辛——即使只有我们，也想助一臂之力。」",
      ],
      recruitId: "palla",
    },
  ],
  "celica-duma-tower-1": [
    {
      enemyId: "est",
      speakers: ["celica", "palla", "catria"],
      lines: [
        "艾丝特：「啊……你们是……」",
        "「姐姐们来了！太好了——那我也跟你们走！」",
      ],
      recruitId: "est",
    },
  ],
  "alm-south-zofia-2": [
    {
      enemyId: "clair",
      speakers: ["alm"],
      lines: [
        "克莱尔：「谢谢——你们救了我。我是索菲亚骑士克莱尔。」",
        "「哥哥克莱夫是解放军的首领。我也要回据点，一起走吧。」",
      ],
      recruitId: "clair",
    },
  ],
  "alm-deliverance": [
    {
      enemyId: "clive",
      speakers: ["alm"],
      lines: [
        "克莱夫：「你就是阿尔姆？谢谢你照顾我妹妹。」",
        "「索菲亚王室已灭……请你指挥解放军，拯救索菲亚。」",
      ],
      recruitId: "clive",
    },
    {
      enemyId: "forsyth",
      speakers: ["alm", "clive"],
      lines: [
        "福赛斯：「德塞向北方利格尔求援了。」",
        "「若利格尔骑士出动，我们毫无胜算……但米拉大人不会允许开战——对吗？」",
      ],
      recruitId: "forsyth",
    },
  ],
  "alm-desaix": [
    {
      enemyId: "mathilda",
      speakers: ["alm", "clive"],
      lines: [
        "玛希尔达：「克莱夫……？谢谢你们来救我。」",
        "「能和你并肩作战……我别无所求。」",
      ],
      recruitId: "mathilda",
    },
  ],
  "alm-sluice": [
    {
      enemyId: "python",
      speakers: ["alm", "clive", "forsyth"],
      lines: [
        "派森：「咦，大家要去哪？攻打索菲亚城？那我也去。」",
        "「不过德塞军不好惹——尤其要小心卫队长斯雷德。」",
      ],
      recruitId: "python",
    },
  ],
  "alm-rigel-forest": [
    {
      enemyId: "luthier",
      speakers: ["alm"],
      lines: [
        "琉希尔：「……我在找被掳走的妹妹戴尔西娅。」",
        "「魔法我已尽力。这一路，就麻烦你们了。」",
      ],
      recruitId: "luthier",
    },
  ],
  "alm-last-bastion": [
    {
      enemyId: "mycen",
      speakers: ["alm"],
      lines: [
        "迈森：「阿尔姆……命运残酷。无论怎样挣扎，都逃不过。」",
        "「既然如此，就走你自己的路吧。这把剑，借你一用。」",
      ],
      recruitId: "mycen",
    },
  ],
  "alm-nuibaba": [
    {
      enemyId: "tatiana",
      speakers: ["alm"],
      lines: [
        "塔齐亚娜：「谢谢……奴伊芭芭控制不了我了。」",
        "「杰刚……他一定还在等我。」",
      ],
      recruitId: "tatiana",
    },
    {
      enemyId: "delthea",
      speakers: ["luthier", "alm"],
      lines: [
        "戴尔西娅：「哥哥……？我、我回来了！」",
        "「哼——看好了，我可不会再被抓走！」",
      ],
      recruitId: "delthea",
    },
    {
      enemyId: "zeke",
      // Gaiden: Zeke only joins after Tatiana is freed into the army.
      speakers: ["tatiana"],
      lines: [
        "杰刚：「阿尔姆……你右臂上的印记……」",
        "「为了塔齐亚娜，我的枪会为你们挥。」",
      ],
      recruitId: "zeke",
    },
  ],
};

export function talkRulesForChapter(chapterId: string): TalkRecruitRule[] {
  return TALK_RECRUITS[chapterId] ?? [];
}

/**
 * Gaiden mutually exclusive recruits: picking one permanently blocks the other.
 * (Echoes / Gaiden: Sonya XOR Deen after Grieth's Citadel.)
 */
export const EXCLUSIVE_RECRUIT_PAIRS: [string, string][] = [["sonya", "deen"]];

/** Rival id blocked once `recruitId` is already in the army, else undefined. */
export function exclusiveRivalOf(recruitId: string): string | undefined {
  for (const [a, b] of EXCLUSIVE_RECRUIT_PAIRS) {
    if (a === recruitId) return b;
    if (b === recruitId) return a;
  }
  return undefined;
}

/** True if recruiting `recruitId` is blocked because a rival is already in army. */
export function isRecruitBlockedByExclusive(
  recruitId: string,
  armyIds: readonly string[],
): boolean {
  const rival = exclusiveRivalOf(recruitId);
  return !!rival && armyIds.includes(rival);
}

export function matchTalkRule(
  chapterId: string,
  speaker: { characterId?: string; id: string },
  enemy: { characterId?: string; id: string; team: string },
  armyIds: readonly string[] = [],
): TalkRecruitRule | undefined {
  if (enemy.team !== "enemy") return undefined;
  const speakerId = speaker.characterId ?? speaker.id;
  return talkRulesForChapter(chapterId).find((r) => {
    const eid = enemy.characterId ?? enemy.id;
    if (eid !== r.enemyId && enemy.id !== r.enemyId) return false;
    if (r.speakers.length && !r.speakers.includes(speakerId)) return false;
    if (armyIds.includes(r.recruitId)) return false;
    if (isRecruitBlockedByExclusive(r.recruitId, armyIds)) return false;
    // Zeke: Tatiana must already be in the living army (Gaiden gate).
    if (r.recruitId === "zeke" && !armyIds.includes("tatiana")) return false;
    return true;
  });
}

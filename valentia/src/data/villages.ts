/** Gaiden-style village / fort / shrine talk scripts keyed by chapter. */

export interface VillageEvent {
  id: string;
  /** Match first visit at this map tile key "x,y" (optional). */
  at?: string;
  title: string;
  lines: string[];
  gold?: number;
  recruit?: string;
  fullHeal?: boolean;
  /** Weapon / accessory id granted into the active army lord bag. */
  item?: string;
}

/** Per-chapter village events. First unused matching event fires. */
export const VILLAGE_EVENTS: Record<string, VillageEvent[]> = {
  ch1: [
    {
      id: "ram-elder",
      title: "拉姆村民",
      lines: [
        "阿尔姆，来得正好——听听这位解放军士兵怎么说。",
        "德塞发动政变，索菲亚城陷落，国王也被杀了……",
      ],
      gold: 50,
      fullHeal: true,
    },
    {
      id: "ram-neighbor",
      title: "拉姆少年",
      lines: [
        "嗨，阿尔姆。咱们国家的人有难，去帮帮大家吧？",
        "我们在这儿等着——你先去问问爷爷迈森。",
      ],
    },
  ],
  "alm-thieves-shrine": [
    {
      id: "shrine-survivor",
      title: "逃难村民",
      lines: [
        "山贼把米拉的神殿当成了据点……",
        "里面还有被抢走的补给——还有被抓的僧侣。",
      ],
      gold: 40,
      fullHeal: true,
    },
    {
      id: "silque-rescue",
      title: "被困的僧侣",
      lines: [
        "丝尔珂：「我是侍奉米拉的僧侣……被山贼抓来这里。」",
        "「请靠近我说话——带我离开这里。」",
      ],
      fullHeal: true,
    },
  ],
  "alm-ram-valley": [
    {
      id: "valley-scout",
      title: "谷口斥候",
      lines: [
        "德塞的人封锁了谷口。",
        "绕不过去——只能硬闯，打开南下之路。",
      ],
      gold: 35,
    },
  ],
  "alm-deliverance": [
    {
      id: "hideout-quartermaster",
      title: "解放军军需官",
      lines: [
        "这里是解放军的秘密据点。可疑人物不准通行。",
        "新兵？那就进里面的房间——洞窟里有魔物，小心。",
      ],
      gold: 60,
      fullHeal: true,
    },
  ],
  "celica-seabound": [
    {
      id: "sea-priest",
      title: "港镇妇人",
      lines: [
        "别靠近海上神殿——岛上住着可怕的死灵龙。",
        "靠近的东西都会被一口吞掉……",
      ],
      gold: 50,
      fullHeal: true,
    },
  ],
  "celica-sylvan": [
    {
      id: "sylvan-monk",
      title: "森之僧侣",
      lines: ["米拉的祝福仍庇护着这里。", "愿你们平安抵达杜马之塔。"],
      gold: 55,
      fullHeal: true,
    },
  ],
  "alm-swamps": [
    {
      id: "swamp-guide",
      title: "沼泽向导",
      lines: ["别停太久——毒气会侵蚀体力。", "往北就是杜马神殿。"],
      gold: 40,
    },
  ],
  "merge-border": [
    {
      id: "border-courier",
      title: "传令兵",
      lines: ["两军已经汇合！", "国境防线后，就是邪神神殿。"],
      gold: 80,
      fullHeal: true,
    },
  ],
  "alm-south-zofia-1": [
    {
      id: "south-tip",
      title: "旅人",
      lines: ["往北就是索菲亚城。德塞的人到处设卡。", "路上小心。"],
      gold: 30,
    },
  ],
  "alm-south-zofia-2": [
    {
      id: "clair-rumor",
      title: "索菲亚骑士",
      lines: ["克莱尔大人也在附近战斗。", "解放军需要每一个人。"],
      gold: 40,
    },
  ],
  "alm-sofia-port": [
    {
      id: "outpost-villager",
      title: "前哨村民",
      lines: [
        "德塞的人占了前哨……村子都抬不起头。",
        "拜托你们夺回来。",
      ],
      gold: 45,
      fullHeal: true,
    },
  ],
  "alm-fleecer": [
    {
      id: "fleecer-merchant",
      title: "被抢商人",
      lines: ["山贼把货全抢走了！", "林子深处就是他们的营地。"],
      gold: 35,
    },
  ],
  "alm-rigel-falls": [
    {
      id: "falls-scout",
      title: "斥候",
      lines: ["瀑布后面有帝国巡逻队。", "小心脚下湿滑的岩石。"],
      gold: 40,
    },
  ],
  "alm-nuibaba": [
    {
      id: "caged-mage",
      title: "被囚的法师",
      lines: [
        "戴尔西娅……她被奴伊芭芭控制过。",
        "（对话招募：琉希尔／阿尔姆与戴尔西娅交谈）",
      ],
      gold: 80,
      fullHeal: true,
    },
  ],
  "celica-desert-keep": [
    {
      id: "keep-slave",
      title: "奴隶",
      lines: ["沙漠要塞里关着很多人……", "拜托了。"],
      gold: 50,
      fullHeal: true,
    },
  ],
  "celica-valley": [
    {
      id: "valley-hunter",
      title: "峡谷猎人",
      lines: [
        "前面的山道埋伏着山贼。",
        "有佣兵和魔女同行会安全些。",
      ],
      gold: 35,
    },
  ],
  "celica-dolth": [
    {
      id: "dolth-survivor",
      title: "逃难者",
      lines: ["多尔斯砦的魔物……别靠近那些门。", "神殿就在前方。"],
      gold: 60,
      fullHeal: true,
    },
  ],
  "alm-desaix": [
    {
      id: "desaix-prisoner",
      title: "玛希尔达的牢友",
      lines: [
        "德塞下令处刑牢里的小姐……快救她！",
        "谢谢你们……这点钱请收下。",
      ],
      gold: 100,
      fullHeal: true,
    },
  ],
  "alm-rigel-forest": [
    {
      id: "rigel-hunter",
      title: "森林神殿少女",
      lines: [
        "哇……吓死我了～",
        "（她跑开了——森林村里或许能找到圣枪。）",
      ],
      gold: 45,
    },
  ],
  "alm-fear-mountain": [
    {
      id: "fear-hermit",
      title: "山中隐士",
      lines: [
        "奴伊芭芭的巫术污染了整座山。",
        "水门那边的塔塔拉控制着戴尔西娅……打倒他，咒缚才会解。",
      ],
      gold: 55,
      fullHeal: true,
    },
  ],
  "alm-rigel-castle": [
    {
      id: "rigel-maid",
      title: "城内侍女",
      lines: [
        "皇帝鲁道夫……并非人人都认同这场战争。",
        "请活着回来。",
      ],
      gold: 70,
    },
  ],
  "alm-duma-gate": [
    {
      id: "gate-survivor",
      title: "幸存者",
      lines: [
        "杜马之门后是无法回头的路。",
        "杰达不会让你们轻易靠近……带上勇气，也带上同伴。",
      ],
      fullHeal: true,
      gold: 90,
    },
  ],
  "celica-novis": [
    {
      id: "novis-monk",
      title: "桥边男子",
      lines: [
        "要去瓦伦西亚本土，就乘那边的船。",
        "航路上海盗很多——首领叫达哈，心狠手辣。",
      ],
      fullHeal: true,
    },
    {
      id: "novis-bar",
      title: "酒馆妇人",
      lines: [
        "别去海上神殿。小岛上有死灵龙，一口就能吞掉靠近的人。",
      ],
    },
  ],
  "celica-pirate": [
    {
      id: "port-girl",
      title: "巴尔博的战友",
      lines: [
        "卡缪、雷欧，别大意！打倒达哈，他的手下就会逃散。",
        "上——拿下达哈！！",
      ],
      gold: 20,
    },
  ],
  "celica-desert": [
    {
      id: "desert-sage",
      title: "沙漠隐士",
      lines: ["沙子会吞没粗心的旅人。", "带着水，也带着勇气。"],
      gold: 60,
    },
  ],
  "celica-grieth": [
    {
      id: "slave-free",
      title: "获救的奴隶",
      lines: [
        "山贼王格里斯统治着东边的沙漠……",
        "村里的年轻人都被抓去当奴隶——我们终于自由了。",
      ],
      gold: 80,
      fullHeal: true,
    },
  ],
  "celica-mila": [
    {
      id: "mila-echo",
      title: "神殿回声",
      lines: ["米拉的雕像已经破碎……", "但信仰不会就此熄灭。"],
      fullHeal: true,
    },
  ],
  "celica-duma-tower": [
    {
      id: "tower-prisoner",
      title: "被囚的神官",
      lines: [
        "杰达把忠实的米拉信徒关在塔里。",
        "拜托……阻止教团。",
      ],
      gold: 75,
      fullHeal: true,
    },
  ],
  "alm-northern-gate": [
    {
      id: "gate-captain",
      title: "城门卫兵",
      lines: ["北门一开，索菲亚就自由了。", "请务必夺回城门。"],
      gold: 55,
    },
  ],
  "alm-sluice": [
    {
      id: "sluice-worker",
      title: "水门工匠",
      lines: ["切断水门，帝国补给就会断绝。", "小心脚下的湿滑石阶。"],
      gold: 40,
      fullHeal: true,
    },
  ],
  "alm-fear-shrine": [
    {
      id: "fear-shrine-monk",
      title: "逃亡神官",
      lines: ["奴伊芭芭污染了这座神殿……", "雕像已经听不见米拉的声音。"],
      fullHeal: true,
    },
    {
      id: "fear-cache",
      title: "神殿遗物",
      lines: ["恐惧山的邪气逼退了朝圣者。", "箱中仍有一枚祝福戒指。"],
      item: "blessed_ring",
      gold: 50,
    },
  ],
  "celica-pirate-throne": [
    {
      id: "throne-captive",
      title: "被囚商船水手",
      lines: ["海盗王把战利品堆在王座后面。", "救救我们！"],
      gold: 70,
      fullHeal: true,
    },
  ],
  "celica-mila-statue": [
    {
      id: "mila-statue-prayer",
      title: "朝圣者",
      lines: ["米拉女神的雕像仍在发光。", "请带上她的祝福继续前进。"],
      fullHeal: true,
      gold: 80,
      item: "angel_ring",
    },
  ],
  "celica-duma-tower-1": [
    {
      id: "tower1-prisoner",
      title: "塔下囚徒",
      lines: ["杰达在更高的层……", "小心石像鬼。"],
      gold: 45,
    },
  ],
  "celica-duma-tower-3": [
    {
      id: "tower3-echo",
      title: "塔顶回声",
      lines: ["赛莉卡大人……双军即将汇合。", "杜马神殿在北方。"],
      fullHeal: true,
      gold: 90,
    },
  ],
  "duma-temple-1": [
    {
      id: "temple-1-echo",
      title: "回声",
      lines: [
        "……米拉……杜马……兄妹之神曾立下契约。",
        "神殿的石壁在低语——力量与慈爱，本不该对立。",
      ],
      fullHeal: true,
    },
  ],
  "duma-temple-2": [
    {
      id: "temple-2-altar",
      title: "破损祭坛",
      lines: [
        "祭品的痕迹还在……杰达的教团在此献祭。",
        "再往下，气息更重了。",
      ],
      gold: 100,
    },
  ],
  "duma-temple-3": [
    {
      id: "temple-3-gate",
      title: "血色回廊",
      lines: [
        "石像鬼的翅膀拍打着空气。",
        "杰达说：不知杜马之力的人，终将后悔。",
      ],
      fullHeal: true,
      gold: 110,
    },
  ],
  "duma-temple-4": [
    {
      id: "temple-4-gargoyle",
      title: "碎裂石像",
      lines: ["石像鬼会从天花板落下——抬头看。", "走廊尽头还有更深的门。"],
      gold: 120,
    },
  ],
  "duma-temple-5": [
    {
      id: "temple-5-dragon",
      title: "龙骨",
      lines: [
        "死灵龙的气息……没有天使之力很难取胜。",
        "准备好龙杀之剑——法尔西昂。",
      ],
      fullHeal: true,
      gold: 130,
    },
  ],
  "duma-temple-6": [
    {
      id: "temple-6-ante",
      title: "门扉守卫的残影",
      lines: [
        "邪神就在门后。力量……才是真理——杜马如是低语。",
        "阿尔姆、赛莉卡……一起上。",
      ],
      fullHeal: true,
      gold: 150,
    },
  ],
  "final-duma": [
    {
      id: "last-prayer",
      title: "残存的神官",
      lines: [
        "杜马的气息污染了一切。",
        "唯有和解——米拉与杜马——才能终结瓦伦西亚的苦难。",
      ],
      fullHeal: true,
    },
  ],
  "alm-forest-cross": [
    {
      id: "cross-guide",
      title: "伐木工",
      lines: ["岔路口往北是索菲亚，往东更危险。", "小心埋伏。"],
      gold: 25,
    },
  ],
  "alm-forest-skirmish": [
    {
      id: "skirmish-scout",
      title: "解放军斥候",
      lines: ["帝国巡逻队刚过。", "抓紧时间穿过森林。"],
      gold: 30,
      fullHeal: true,
    },
  ],
  "alm-last-bastion": [
    {
      id: "bastion-captain",
      title: "残存卫队长",
      lines: ["这座堡垒是最后一道防线。", "请守住！"],
      gold: 60,
      fullHeal: true,
    },
  ],
  "alm-lost-treescape": [
    {
      id: "tree-hermit",
      title: "迷路的旅人",
      lines: ["这片树林会让人迷失方向……", "跟着阳光走。"],
      gold: 35,
    },
  ],
  "alm-zofia-castle": [
    {
      id: "zofia-noble",
      title: "城内贵族",
      lines: ["索菲亚城终于能重见天日了。", "解放军万岁！"],
      gold: 80,
      fullHeal: true,
    },
  ],
  "alm-zofia-forest": [
    {
      id: "zofia-woodcutter",
      title: "伐木工",
      lines: ["城外森林里藏着帝国的前哨。", "别放松警惕。"],
      gold: 35,
    },
  ],
  "celica-beast-hunt": [
    {
      id: "beast-hunter",
      title: "猎手",
      lines: ["魔物从神殿方向涌来。", "带着弓会轻松些。"],
      gold: 45,
    },
  ],
  "celica-dragons-maw": [
    {
      id: "maw-survivor",
      title: "逃亡者",
      lines: ["龙之口……别靠近那些洞穴。", "死灵龙在苏醒。"],
      gold: 70,
      fullHeal: true,
    },
  ],
  "celica-fire-skirmish": [
    {
      id: "fire-pilgrim",
      title: "朝圣者",
      lines: ["火焰魔法在这里特别猛烈。", "注意脚下的熔岩缝。"],
      gold: 40,
    },
  ],
  "celica-mire": [
    {
      id: "mire-guide",
      title: "沼泽向导",
      lines: ["沼泽会拖住铠甲兵。", "轻装通过会更快。"],
      gold: 35,
      fullHeal: true,
    },
  ],
  "celica-mouth": [
    {
      id: "mouth-echo",
      title: "洞穴回声",
      lines: ["前面就是杜马神殿的入口。", "屏住呼吸，继续前进。"],
      gold: 50,
    },
  ],
  "celica-pirate-2": [
    {
      id: "pirate2-sailor",
      title: "获救水手",
      lines: ["还有一伙海盗在东岸。", "谢谢你们！"],
      gold: 55,
      fullHeal: true,
    },
  ],
  "celica-white-door": [
    {
      id: "white-door-monk",
      title: "白门修士",
      lines: ["白之门后是神殿的禁地。", "愿米拉与你同在。"],
      fullHeal: true,
      gold: 90,
    },
  ],
  "celica-coast": [
    {
      id: "coast-fisher",
      title: "渔民",
      lines: [
        "想过海？你们自己可不行——得雇个佣兵。",
        "诺维斯港酒馆里有个叫赛巴的，刀法不错。",
      ],
      gold: 40,
    },
  ],
  "alm-rigel-plains": [
    {
      id: "plains-scout",
      title: "平原斥候",
      lines: ["利格尔军在平原布阵。", "小心重装骑士的冲锋。"],
      gold: 55,
    },
  ],
  "alm-dragons-maw": [
    {
      id: "maw-hunter",
      title: "猎龙人",
      lines: ["龙之口有死灵龙出没。", "带上圣属性武器。"],
      gold: 70,
      item: "blessed_sword",
    },
  ],
  "alm-border": [
    {
      id: "border-guard",
      title: "国境卫兵",
      lines: ["索菲亚与利格尔的国境线。", "过了这里就回不去了。"],
      gold: 60,
      fullHeal: true,
    },
  ],
  "alm-secret-shrine": [
    {
      id: "secret-oracle",
      title: "隐士",
      lines: ["秘密神殿回应勇者的祈祷。", "愿力量与你同在。"],
      gold: 80,
      fullHeal: true,
    },
  ],
  "celica-arena": [
    {
      id: "arena-bookie",
      title: "竞技场管事",
      lines: ["赢了就有赏金。", "输了也不扣命——这次是演习。"],
      gold: 30,
    },
  ],
  "overworld-skirmish": [
    {
      id: "skirmish-farmer",
      title: "逃难农民",
      lines: ["游荡敌军烧了田地……", "拜托消灭他们！"],
      gold: 25,
      fullHeal: true,
    },
  ],
};

export function eventsForChapter(chapterId: string): VillageEvent[] {
  return VILLAGE_EVENTS[chapterId] ?? [];
}

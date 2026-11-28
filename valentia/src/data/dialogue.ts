/**
 * Gaiden-style battle briefings and death / boss quotes.
 * Shown at chapter start and on unit defeat.
 */

export interface DialogueBeat {
  speaker: string;
  /** Optional portrait lookup — character id or class id */
  portraitId?: string;
  classId?: string;
  lines: string[];
}

/** Opening briefing when a battle begins (first overlay). */
export const CHAPTER_OPENINGS: Record<string, DialogueBeat[]> = {
  ch1: [
    {
      speaker: "迈森",
      portraitId: "mycen",
      lines: [
        "阿尔姆，休息一下吧。今天的剑术练完了。",
        "去玩吧……不过别出村。最近附近有山贼出没。",
      ],
    },
    {
      speaker: "卢卡",
      portraitId: "lukas",
      lines: [
        "你就是迈森将军的孙子，阿尔姆吧？我是卢卡，解放军的士兵。",
        "恶名昭彰的宰相德塞发动了政变。国王利马四世已被杀害。",
      ],
    },
    {
      speaker: "阿尔姆",
      portraitId: "alm",
      lines: [
        "等一下——我代替爷爷加入解放军。",
        "格雷、托宾、克里夫——跟我来！",
      ],
    },
  ],
  "alm-thieves-shrine": [
    {
      speaker: "丝尔珂",
      portraitId: "silque",
      lines: [
        "我是侍奉大地母神米拉的神官丝尔珂。",
        "被山贼掳到这座神殿……请带我离开这里。",
      ],
    },
    {
      speaker: "托宾",
      portraitId: "tobin",
      lines: ["神殿里全是山贼……", "小心脚下，别被伏击。"],
    },
  ],
  "alm-ram-valley": [
    {
      speaker: "卢卡",
      portraitId: "lukas",
      lines: [
        "前方就是谷口的南方要塞。",
        "德塞的巡逻队把守着南下之路——冲过去！",
      ],
    },
    {
      speaker: "克莱尔",
      portraitId: "clair",
      lines: [
        "谢谢你们救了我。我是索菲亚骑士克莱尔。",
        "解放军的领袖克莱夫是我的哥哥——一起回据点吧。",
      ],
    },
  ],
  "alm-deliverance": [
    {
      speaker: "克莱夫",
      portraitId: "clive",
      lines: [
        "啊，你就是阿尔姆？谢谢你照顾我妹妹。",
        "不愧是迈森将军的孙子——从今天起，请你担任我们的领袖。",
      ],
    },
    {
      speaker: "福赛斯",
      portraitId: "forsyth",
      lines: [
        "听说德塞向北方的利格尔求援了。",
        "若利格尔出兵，索菲亚就完了——我们必须尽快夺回王城。",
      ],
    },
    {
      speaker: "阿尔姆",
      portraitId: "alm",
      lines: ["诸神之约还在……米拉大人不会允许开战。", "不过，米拉失踪的传闻……我也听说了。"],
    },
  ],
  "celica-seabound": [
    {
      speaker: "赛莉卡",
      portraitId: "celica",
      lines: [
        "海上神殿……海盗把这里也玷污了。",
        "我们去净化它，寻找米拉大人的启示。",
      ],
    },
    {
      speaker: "吉妮",
      portraitId: "genny",
      lines: ["这座神殿曾经充满米拉的祝福……", "请务必小心。"],
    },
  ],
  "celica-sylvan": [
    {
      speaker: "吉妮",
      portraitId: "genny",
      lines: [
        "这座神殿感觉很温暖……",
        "米拉大人的力量还在这里。",
      ],
    },
    {
      speaker: "赛莉卡",
      portraitId: "celica",
      lines: ["如果米拉还在守望……", "愿她指引我们前往神殿的路。"],
    },
  ],
  "alm-swamps": [
    {
      speaker: "阿尔姆",
      portraitId: "alm",
      lines: [
        "沼泽里的空气令人窒息。",
        "小心脚下，魔物随时会冒出来。",
      ],
    },
    {
      speaker: "丝尔珂",
      portraitId: "silque",
      lines: ["杜马的瘴气在这里更浓……", "别一个人掉队。"],
    },
  ],
  "merge-border": [
    {
      speaker: "阿尔姆",
      portraitId: "alm",
      lines: ["赛……赛莉卡？真的是你！", "离开拉姆村以后，我一直想见你。"],
    },
    {
      speaker: "赛莉卡",
      portraitId: "celica",
      lines: [
        "阿尔姆……终于又见面了。",
        "利格尔与索菲亚都是瓦伦西亚的子民——我们一起前进吧。",
      ],
    },
  ],
  "alm-zofia-castle": [
    {
      speaker: "德塞",
      lines: [
        "叛军的虫子！以为打得过我？",
        "斯雷德，指挥骑兵——把他们冲散！",
      ],
    },
    {
      speaker: "克莱夫",
      portraitId: "clive",
      lines: ["索菲亚城近在眼前。", "解放军的旗帜，今天必须升起。"],
    },
    {
      speaker: "阿尔姆",
      portraitId: "alm",
      lines: ["为了索菲亚——冲锋！"],
    },
  ],
  "alm-desaix": [
    {
      speaker: "德塞",
      lines: [
        "叛军的虫子们攻来了？",
        "该死……弓箭手！处刑牢房里的那个丫头！！",
      ],
    },
    {
      speaker: "阿尔姆",
      portraitId: "alm",
      lines: ["德塞……你对索菲亚做的一切，今天了结。", "玛希尔达！我们来救你了！"],
    },
  ],
  "alm-nuibaba": [
    {
      speaker: "奴伊芭芭",
      lines: [
        "呵呵……踏入这座山的人，都会成为我的祭品。",
        "去吧，メデューサ！现在正是履行契约之时！",
      ],
    },
    {
      speaker: "琉希尔",
      portraitId: "luthier",
      lines: ["戴尔西娅……等等我。", "奴伊芭芭，放开她！"],
    },
    {
      speaker: "阿尔姆",
      portraitId: "alm",
      lines: ["传说中的巫师奴伊芭芭……", "救出塔齐亚娜和戴尔西娅！"],
    },
  ],
  "alm-rigel-castle": [
    {
      speaker: "鲁道夫",
      lines: [
        "阿尔姆……我的儿子。",
        "来吧。用那把剑——了结这一切。",
      ],
    },
    {
      speaker: "阿尔姆",
      portraitId: "alm",
      lines: ["利格尔城……父亲？", "不——我们先夺回这座城，再谈真相。"],
    },
  ],
  "celica-novis": [
    {
      speaker: "赛莉卡",
      portraitId: "celica",
      lines: [
        "诺维斯墓地……亡者在此苏醒。",
        "米拉大人，请指引我们。",
      ],
    },
    {
      speaker: "梅伊",
      portraitId: "mae",
      lines: ["呜哇，僵尸！", "赛莉卡，别一个人冲！"],
    },
  ],
  "celica-grieth": [
    {
      speaker: "格里斯",
      lines: [
        "哈哈哈！敢来惹我格里斯的麻烦！",
        "把那个丫头抓起来——奴隶市场上能卖好价钱！",
      ],
    },
    {
      speaker: "赛莉卡",
      portraitId: "celica",
      lines: ["格里斯……你的暴行到此为止。", "被抓的人，我们会全部救出。"],
    },
  ],
  "celica-mila": [
    {
      speaker: "神官",
      lines: [
        "利格尔军突然来袭。",
        "大地母神米拉被皇帝鲁道夫用圣剑封印了。",
      ],
    },
    {
      speaker: "赛莉卡",
      portraitId: "celica",
      lines: [
        "封印米拉的剑……在杜马之塔下。",
        "我们去救出米拉大人！",
      ],
    },
  ],
  "celica-duma-tower": [
    {
      speaker: "杰达",
      lines: [
        "我是杜马第一使徒杰达。",
        "不知杜马之力的蠢货……",
        "结界每第4回合才会松动——尽管来吧。",
      ],
    },
    {
      speaker: "赛莉卡",
      portraitId: "celica",
      lines: ["杰达把信徒关在塔里。", "我不会让教团继续亵渎信仰。"],
    },
  ],
  "final-duma": [
    {
      speaker: "杜马",
      lines: [
        "力量……才是真理……",
        "HP 低于 52 时，唯有法尔西昂能打破封印。",
      ],
    },
    {
      speaker: "杰达",
      lines: [
        "不知杜马之力的蠢货……",
        "结界每第4回合才会松动——尽管来吧。",
      ],
    },
    {
      speaker: "阿尔姆",
      portraitId: "alm",
      lines: ["杜马……瓦伦西亚的苦难到此为止。法尔西昂在此！"],
    },
    {
      speaker: "赛莉卡",
      portraitId: "celica",
      lines: ["我们一起。米拉与杜马，终将和解。"],
    },
  ],
  "alm-sofia-port": [
    {
      speaker: "卢卡",
      portraitId: "lukas",
      lines: [
        "前方是德塞军的南方前哨。",
        "拿下据点，南索菲亚就敞开了。",
      ],
    },
    {
      speaker: "派森",
      portraitId: "python",
      lines: ["港口的风闻起来像火药……", "别让弓兵从码头偷袭。"],
    },
  ],
  "alm-fleecer": [
    {
      speaker: "托宾",
      portraitId: "tobin",
      lines: [
        "剪羊毛者之林……山贼又在抢劫商人。",
        "我们去教训他们。",
      ],
    },
    {
      speaker: "格雷",
      portraitId: "gray",
      lines: ["拉姆村迟早也会被袭击。", "先把德塞那帮人打回去！"],
    },
  ],
  "alm-duma-gate": [
    {
      speaker: "阿尔姆",
      portraitId: "alm",
      lines: [
        "杜马之门……没有回头路了。",
        "穿过这扇门，就是邪神的领域。",
      ],
    },
    {
      speaker: "迈森",
      portraitId: "mycen",
      lines: ["帝国军还占据着大门。", "别松懈——前进。"],
    },
  ],
  "celica-dragons-maw": [
    {
      speaker: "赛莉卡",
      portraitId: "celica",
      lines: [
        "龙之口……死灵龙的巢穴。",
        "没有天使之力很难取胜——带上勇气前进。",
      ],
    },
    {
      speaker: "诺玛",
      portraitId: "nomah",
      lines: ["死灵龙惧怕神圣之力。", "赛莉卡，握紧你的信仰。"],
    },
  ],
  "merge-ready": [
    {
      speaker: "迈森",
      portraitId: "mycen",
      lines: [
        "两军汇合。命运残酷——但你们必须走自己的路。",
        "阿尔姆、赛莉卡……超越我，为了瓦伦西亚。",
      ],
    },
    {
      speaker: "阿尔姆",
      portraitId: "alm",
      lines: ["赛莉卡……这次我们绝不分开。", "一起打倒杜马。"],
    },
    {
      speaker: "赛莉卡",
      portraitId: "celica",
      lines: ["嗯。米拉与杜马……终将和解。"],
    },
  ],
  "alm-south-zofia-1": [
    {
      speaker: "阿尔姆",
      portraitId: "alm",
      lines: ["南索菲亚的道路并不平静。", "小心德塞的巡逻队。"],
    },
    {
      speaker: "卢卡",
      portraitId: "lukas",
      lines: ["保持队形。", "我们要尽快抵达南方要塞。"],
    },
  ],
  "alm-south-zofia-2": [
    {
      speaker: "格雷",
      portraitId: "gray",
      lines: ["前面还有卡哨。", "一口气冲过去！"],
    },
    {
      speaker: "托宾",
      portraitId: "tobin",
      lines: ["弓箭手注意掩护！", "别让他们合围。"],
    },
  ],
  "alm-forest-cross": [
    {
      speaker: "克里夫",
      portraitId: "kliff",
      lines: ["岔路口……选错方向就麻烦了。", "跟着阿尔姆走。"],
    },
    {
      speaker: "阿尔姆",
      portraitId: "alm",
      lines: ["向北是索菲亚城。", "别掉队。"],
    },
  ],
  "alm-forest-skirmish": [
    {
      speaker: "卢卡",
      portraitId: "lukas",
      lines: ["帝国斥候在附近。", "别被发现包围。"],
    },
    {
      speaker: "克莱尔",
      portraitId: "clair",
      lines: ["我从空中警戒。", "发现敌军立刻呼叫。"],
    },
  ],
  "alm-zofia-forest": [
    {
      speaker: "克莱尔",
      portraitId: "clair",
      lines: ["城外森林里有埋伏。", "飞马可以从上空侦察。"],
    },
    {
      speaker: "克莱夫",
      portraitId: "clive",
      lines: ["索菲亚城就在前方。", "今天一定要升起解放军的旗帜。"],
    },
  ],
  "alm-northern-gate": [
    {
      speaker: "斯雷德",
      lines: ["死吧，叛军！德塞大人的骑兵会冲散你们！"],
    },
    {
      speaker: "克莱夫",
      portraitId: "clive",
      lines: ["北门一开，索菲亚就自由了。"],
    },
  ],
  "alm-sluice": [
    {
      speaker: "塔塔拉",
      lines: [
        "呵呵呵。戴尔西娅！用奥拉消灭这些蠢货！",
        "向他们展示神之怒！！",
      ],
    },
    {
      speaker: "福赛斯",
      portraitId: "forsyth",
      lines: ["切断水门，切断补给！小心术士塔塔拉。"],
    },
  ],
  "alm-rigel-forest": [
    {
      speaker: "阿尔姆",
      portraitId: "alm",
      lines: ["利格尔的森林……帝国的影子更浓了。", "大家小心。"],
    },
    {
      speaker: "玛希尔达",
      portraitId: "mathilda",
      lines: ["帝国骑兵擅长森林伏击。", "别让他们冲散阵型。"],
    },
  ],
  "alm-rigel-falls": [
    {
      speaker: "派森",
      portraitId: "python",
      lines: ["瀑布后面有巡逻。", "我可不想被浇成落汤鸡。"],
    },
    {
      speaker: "福赛斯",
      portraitId: "forsyth",
      lines: ["瀑布是天然屏障。", "利用地形，各个击破！"],
    },
  ],
  "alm-fear-mountain": [
    {
      speaker: "丝尔珂",
      portraitId: "silque",
      lines: ["恐惧之山……米拉的光也照不进这里。", "请大家互相照应。"],
    },
    {
      speaker: "琉希尔",
      portraitId: "luthier",
      lines: ["奴伊芭芭的巢穴就在山上。", "戴尔西娅……等着我。"],
    },
  ],
  "alm-fear-shrine": [
    {
      speaker: "阿尔姆",
      portraitId: "alm",
      lines: ["被污染的神殿……我们夺回来。", "这里也能晋升剑士。"],
    },
    {
      speaker: "丝尔珂",
      portraitId: "silque",
      lines: ["恐惧神殿曾是圣地。", "愿米拉的光再次照耀。"],
    },
  ],
  "alm-last-bastion": [
    {
      speaker: "玛希尔达",
      portraitId: "mathilda",
      lines: ["守住这座堡垒！", "解放军不能在这里倒下。"],
    },
    {
      speaker: "克莱夫",
      portraitId: "clive",
      lines: ["过了这里就是杜马之门。", "阿尔姆，我们跟你到最后。"],
    },
  ],
  "alm-lost-treescape": [
    {
      speaker: "迈森",
      portraitId: "mycen",
      lines: ["迷失的树海会吞噬粗心的人。", "跟着彼此前进。"],
    },
    {
      speaker: "阿尔姆",
      portraitId: "alm",
      lines: ["爷爷……这次请让我走在前面。", "我不会迷路。"],
    },
  ],
  "celica-pirate": [
    {
      speaker: "赛莉卡",
      portraitId: "celica",
      lines: ["港口外有海盗。", "先救下被抓的人。"],
    },
    {
      speaker: "梅伊",
      portraitId: "mae",
      lines: ["哼，海盗有什么好怕的！", "赛莉卡，我们上！"],
    },
  ],
  "celica-pirate-2": [
    {
      speaker: "赛巴",
      portraitId: "saber",
      lines: ["又是海盗？", "报酬可别少算。"],
    },
    {
      speaker: "博伊",
      portraitId: "boey",
      lines: ["赛莉卡大人，请退后。", "让我们先冲。"],
    },
  ],
  "celica-pirate-throne": [
    {
      speaker: "海盗王",
      lines: ["敢来惹海盗王达哈的麻烦！我要把你们砍成碎片！"],
    },
    {
      speaker: "巴尔博",
      portraitId: "valbar",
      lines: ["打倒达哈，他的手下就会逃散——上！"],
    },
  ],
  "celica-desert": [
    {
      speaker: "博伊",
      portraitId: "boey",
      lines: ["沙漠行军……注意补给。", "沙暴一起来就看不见了。"],
    },
    {
      speaker: "赛莉卡",
      portraitId: "celica",
      lines: ["前方是格里斯的地盘。", "被抓的人还在等我们。"],
    },
  ],
  "celica-desert-keep": [
    {
      speaker: "梅伊",
      portraitId: "mae",
      lines: ["沙漠要塞里还有奴隶……快救人！", "杰西和索尼娅可能在附近。"],
    },
    {
      speaker: "赛莉卡",
      portraitId: "celica",
      lines: ["格里斯……你的暴行到此为止。"],
    },
  ],
  "celica-valley": [
    {
      speaker: "赛莉卡",
      portraitId: "celica",
      lines: ["峡谷埋伏着山贼。", "小心两侧峭壁。"],
    },
    {
      speaker: "阿特拉斯",
      portraitId: "atlas",
      lines: ["山贼抢走了我的兄弟……", "我跟你们走！"],
    },
  ],
  "celica-dolth": [
    {
      speaker: "珍妮",
      portraitId: "genny",
      lines: ["多尔斯砦的魔物……米拉保佑。", "请不要硬闯。"],
    },
    {
      speaker: "多尔斯",
      lines: ["……咯呵呵……污秽的生灵啊，", "遵从杰达大人的命令——击退他们！"],
    },
  ],
  "celica-mila-statue": [
    {
      speaker: "诺玛",
      portraitId: "nomah",
      lines: ["米拉的雕像……愿她仍在守望。", "赛莉卡，握紧信念。"],
    },
    {
      speaker: "赛莉卡",
      portraitId: "celica",
      lines: ["米拉大人……我们来救你了。"],
    },
  ],
  "celica-duma-tower-1": [
    {
      speaker: "赛莉卡",
      portraitId: "celica",
      lines: ["塔下有石像鬼。", "一层一层往上——艾丝特可能被关在里面。"],
    },
    {
      speaker: "帕奥拉",
      portraitId: "palla",
      lines: ["妹妹……等着我们。", "白骑士不会退缩。"],
    },
  ],
  "celica-duma-tower-3": [
    {
      speaker: "赛莉卡",
      portraitId: "celica",
      lines: ["塔顶近了……杰达就在上面。", "释放米拉！"],
    },
    {
      speaker: "杰达",
      lines: ["不知杜马之力的蠢货……", "结界每第4回合才会松动——尽管来吧。"],
    },
  ],
  "celica-mire": [
    {
      speaker: "多尔斯",
      lines: [
        "……咯呵呵……污秽的生灵啊，",
        "遵从杰达大人的命令——击退他们！",
      ],
    },
    {
      speaker: "卡缪",
      portraitId: "kamui",
      lines: ["沼泽……别陷进去。死灵龙也在附近。"],
    },
  ],
  "celica-mouth": [
    {
      speaker: "雷欧",
      portraitId: "leo",
      lines: ["洞穴前面就是神殿入口。", "巴尔博，掩护侧翼。"],
    },
    {
      speaker: "赛莉卡",
      portraitId: "celica",
      lines: ["杜马神殿……米拉被封印的地方。", "我们进去。"],
    },
  ],
  "celica-beast-hunt": [
    {
      speaker: "阿特拉斯",
      portraitId: "atlas",
      lines: ["魔物从神殿方向涌来！", "保护赛莉卡！"],
    },
    {
      speaker: "赛莉卡",
      portraitId: "celica",
      lines: ["大家别散开。", "一起击退它们。"],
    },
  ],
  "celica-fire-skirmish": [
    {
      speaker: "杰西",
      portraitId: "jesse",
      lines: ["火焰魔法……小心脚下。", "别被烧成炭。"],
    },
    {
      speaker: "索尼娅",
      portraitId: "sonya",
      lines: ["有趣……就让我看看你们的本事。"],
    },
  ],
  "celica-white-door": [
    {
      speaker: "帕奥拉",
      portraitId: "palla",
      lines: ["白之门后是禁地。", "三姐妹，一起上——三角形攻击！"],
    },
    {
      speaker: "卡秋娅",
      portraitId: "catria",
      lines: ["艾丝特，别逞强。", "我们并肩作战。"],
    },
    {
      speaker: "艾丝特",
      portraitId: "est",
      lines: ["嗯！姐姐们……我准备好了！"],
    },
  ],
  "duma-temple-1": [
    {
      speaker: "阿尔姆",
      portraitId: "alm",
      lines: ["杜马神殿……开始了。", "赛莉卡，跟紧我。"],
    },
    {
      speaker: "赛莉卡",
      portraitId: "celica",
      lines: ["杰达的信徒还在守着。", "我们一起前进。"],
    },
  ],
  "duma-temple-2": [
    {
      speaker: "赛莉卡",
      portraitId: "celica",
      lines: ["越往下，气息越重。", "杜马的意志在压迫我们。"],
    },
    {
      speaker: "诺玛",
      portraitId: "nomah",
      lines: ["保持冷静。", "圣光会指引道路。"],
    },
  ],
  "duma-temple-3": [
    {
      speaker: "杰刚",
      portraitId: "zeke",
      lines: ["石像鬼的翅膀……抬头。", "塔齐亚娜，别离开我身边。"],
    },
    {
      speaker: "塔齐亚娜",
      portraitId: "tatiana",
      lines: ["我会为大家祈祷。", "请小心。"],
    },
  ],
  "duma-temple-4": [
    {
      speaker: "塔齐亚娜",
      portraitId: "tatiana",
      lines: ["……请小心。", "石像鬼王就在前方。"],
    },
    {
      speaker: "帕奥拉",
      portraitId: "palla",
      lines: ["飞兵对付飞兵。", "三姐妹，准备三角形！"],
    },
  ],
  "duma-temple-5": [
    {
      speaker: "阿尔姆",
      portraitId: "alm",
      lines: ["死灵龙……法尔西昂，拜托了。", "圣剑会撕裂它们。"],
    },
    {
      speaker: "赛莉卡",
      portraitId: "celica",
      lines: ["天使之力也能奏效。", "别硬拼。"],
    },
  ],
  "duma-temple-6": [
    {
      speaker: "赛莉卡",
      portraitId: "celica",
      lines: ["门后就是邪神。", "我们一起。"],
    },
    {
      speaker: "阿尔姆",
      portraitId: "alm",
      lines: ["杜马……瓦伦西亚的苦难到此为止。", "法尔西昂在此！"],
    },
  ],
  "celica-coast": [
    {
      speaker: "赛莉卡",
      portraitId: "celica",
      lines: ["索菲亚海岸……海盗封锁了航路。", "我们必须打开前往圣地的路。"],
    },
    {
      speaker: "诺玛",
      portraitId: "nomah",
      lines: ["赛莉卡，记住你的使命。", "米拉在等待答案。"],
    },
  ],
  "alm-rigel-plains": [
    {
      speaker: "阿尔姆",
      portraitId: "alm",
      lines: ["利格尔平原上布满帝国军。", "冲破他们，直取王城。"],
    },
    {
      speaker: "克莱夫",
      portraitId: "clive",
      lines: ["诸神之约已破。", "为了索菲亚——冲锋！"],
    },
  ],
  "alm-dragons-maw": [
    {
      speaker: "迈森",
      portraitId: "mycen",
      lines: ["龙之口有死灵龙盘踞。", "阿尔姆，握紧法尔西昂。"],
    },
    {
      speaker: "阿尔姆",
      portraitId: "alm",
      lines: ["我明白了，爷爷。", "大家，跟我上！"],
    },
  ],
  "alm-border": [
    {
      speaker: "阿尔姆",
      portraitId: "alm",
      lines: [
        "国境线……过了这里，就再也回不去索菲亚了。",
        "为了赛莉卡，也为了大家。",
      ],
    },
    {
      speaker: "卢卡",
      portraitId: "lukas",
      lines: ["解放军会跟你到最后。", "前进吧，领袖。"],
    },
  ],
  "alm-secret-shrine": [
    {
      speaker: "丝尔珂",
      portraitId: "silque",
      lines: ["秘密神殿回应勇者的祈祷。", "愿米拉赐福于你们。"],
    },
    {
      speaker: "阿尔姆",
      portraitId: "alm",
      lines: ["谢谢你，丝尔珂。", "我们会带回和平。"],
    },
  ],
  "celica-arena": [
    {
      speaker: "赛巴",
      portraitId: "saber",
      lines: ["竞技场只认胜负。", "赢了有赏金——别丢命就行。"],
    },
    {
      speaker: "赛莉卡",
      portraitId: "celica",
      lines: ["我不喜欢无谓的杀戮……", "但若能筹措旅费，就去吧。"],
    },
  ],
  "overworld-skirmish": [
    {
      speaker: "斥候",
      lines: ["游荡敌军出现了！", "消灭他们，保护附近的村庄。"],
    },
    {
      speaker: "阿尔姆",
      portraitId: "alm",
      lines: ["各就各位！", "别让他们靠近村庄。"],
    },
  ],
};

/** Spoken when a unit is defeated (bosses get priority boss quotes). */
/** Death lines adapted from NES Gaiden script (Shimizu Hitomi / pegasusknight). */
export const DEATH_QUOTES: Record<string, string> = {
  alm: "可恶……再差一点……",
  celica: "我果然不行……大家，对不起……",
  lukas: "阿尔姆……原谅我……",
  gray: "啊……好人短命原来是真的……",
  tobin: "阿尔姆……我相信你……",
  kliff: "阿尔姆……对不起……",
  clair: "大家……保护好阿尔姆……",
  clive: "梦想还未实现……就倒下了吗……",
  forsyth: "真……真遗憾……",
  python: "啧……是我的错……",
  mathilda: "克莱夫……本想和你安稳度日……",
  silque: "对不起……大家……",
  saber: "切……见鬼……",
  mycen: "阿尔姆、赛莉卡……超越我，为了瓦伦西亚……",
  mae: "真是的！搞砸了……",
  boey: "赛莉卡大人，别为我消沉……",
  genny: "赛莉卡大人……我帮不上忙了……对不起……",
  luthier: "这……也是命运吗……",
  delthea: "不要～～我还不想死……",
  zeke: "原谅我，塔齐亚娜……",
  tatiana: "啊……杰刚大人……",
  nomah: "赛莉卡……还有未竟之事……不可放弃……",
  kamui: "……刀……折了……",
  valbar: "这一生……没有遗憾……",
  leo: "巴尔博……先走一步……",
  atlas: "……兄弟……抱歉……",
  jesse: "……佣金……免了……",
  sonya: "……有趣……就到这……",
  deen: "……刀刃……已钝……",
  catria: "艾丝特……姐姐……",
  palla: "艾丝特……卡秋娅……",
  est: "姐姐……对不起……",
};

/** Boss death / last words adapted from NES Gaiden script. */
export const BOSS_QUOTES: Record<string, string> = {
  德塞: "迈森那家伙……要把索菲亚卖给鲁道夫的小鬼？叛徒……！",
  奴伊芭芭: "巫术……不会……消亡……",
  "奴伊芭芭亲卫": "为主人……献上……",
  杰达: "不知杜马之力的蠢货……你们会后悔……",
  格里斯: "你们高兴去吧！我……居然……呃……",
  海盗王: "敢来惹海盗王达哈……我要把你们砍成碎片……",
  海盗头目: "达哈大人……报仇……",
  古龙: "……吼……",
  杜马: "力量……才是……真理……！",
  鲁道夫: "阿尔姆……我的儿子……原谅我……",
  多尔斯: "愿杜马……保佑……",
  "扉之守护": "白扉……不可……开启……",
  德塞亲信: "德塞大人……快逃……",
  斯雷德: "死吧，叛军……！",
  塔塔拉: "你们以为能打倒我塔塔拉大人……？",
  炎之祭司: "杜马的怒火……降临……",
  高阶祭司: "教团……不会……败给……小孩……",
  杜马卫士: "邪神……不灭……",
  杜马亲卫: "……门后……是……",
};

/** Spoken when a player first engages the boss in combat. */
export const BOSS_BATTLE_QUOTES: Record<string, string> = {
  德塞: "就这点本事？……不过，我德塞可不会轻易倒下！",
  奴伊芭芭: "呵呵……踏入我的领域，就别想活着出去。",
  杰达: "呵呵，索菲亚的公主……我等你很久了。",
  格里斯: "呵呵呵……蠢货。你们是来送死的吗？",
  海盗王: "敢来找海盗王达哈的麻烦！我要把你们砍成碎片！",
  古龙: "……吼————！",
  杜马: "力量……才是一切……！",
  鲁道夫: "阿尔姆……来吧。用你的剑，了结这一切。",
  多尔斯: "……咯呵呵……污秽的生灵啊，遵从杰达大人的命令！",
  斯雷德: "死吧，叛军！",
  塔塔拉: "呵呵呵。戴尔西娅！用奥拉消灭这些蠢货！",
  "扉之守护": "白扉……不可开启……",
};

export function openingForChapter(chapterId: string): DialogueBeat[] {
  return CHAPTER_OPENINGS[chapterId] ?? [];
}

export function deathQuoteFor(unit: {
  name: string;
  characterId?: string;
  boss?: boolean;
}): string | undefined {
  if (unit.boss) {
    const b = BOSS_QUOTES[unit.name];
    if (b) return b;
  }
  if (unit.characterId && DEATH_QUOTES[unit.characterId]) {
    return DEATH_QUOTES[unit.characterId];
  }
  if (unit.boss) return `${unit.name}：……不可……能……`;
  return undefined;
}

export function bossBattleQuoteFor(unit: {
  name: string;
  boss?: boolean;
}): string | undefined {
  if (!unit.boss) return undefined;
  return BOSS_BATTLE_QUOTES[unit.name] ?? `${unit.name}：来吧……！`;
}

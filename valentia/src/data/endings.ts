/**
 * NES Gaiden–style post-clear cast epilogues (Chinese).
 * Short fate lines shown in the ending crawl for surviving roster members.
 * Fallen units (permanent death) are omitted by EndingView.
 */
export const ENDINGS: Record<string, string> = {
  alm: "继承索菲亚王位，与赛莉卡共治瓦伦西亚的和平岁月。",
  celica: "与阿尔姆并肩立国，米拉信仰再度照亮南方。",
  mycen: "隐退拉姆村，继续守护两位王嗣的童年故里。",
  nomah: "重返诺维斯修道院，教导下一代神官。",
  lukas: "留在解放军，整顿国境守备。",
  kliff: "远游求学，把战场见闻写成旅途札记。",
  tobin: "回到拉姆村，与格雷并肩重建家园。",
  gray: "辞去军职，在村中开起铁匠铺。",
  clair: "重返贵族宅邸，仍以天马骑士的身份巡视领民。",
  clive: "解散解放军番号，转入王都近卫。",
  forsyth: "继续追随克莱夫，钻研枪术与战术书。",
  python: "嫌弃军纪，当起逍遥的佣兵弓手。",
  mathilda: "与克莱夫成婚，共守索菲亚边疆。",
  silque: "游历各地神殿，传播米拉的治愈之光。",
  luthier: "潜心研究咒术，偶尔回家看望戴尔西娅。",
  delthea: "从塔塔拉的控制中解脱，重拾活泼的少女日常。",
  tatiana: "与杰刚重逢，在利格尔的神殿静心侍奉。",
  zeke: "恢复鲁道夫托付的记忆，守护北方的残存希望。",
  mae: "与博伊吵吵闹闹地继续神官修行。",
  boey: "守在赛莉卡身边，认真过头地学习法术。",
  genny: "温柔地治疗伤兵，把修道院变成避风港。",
  saber: "收下佣金，却仍以浪人剑客的身份游荡港口。",
  kamui: "跟着剑客伙伴走南闯北，寻找下一份差事。",
  valbar: "重建被山贼摧毁的村庄，成为当地守卫长。",
  leo: "收起强弓，守护瓦尔巴的重建之路。",
  atlas: "回到山村，开垦被战火烧掉的田地。",
  jesse: "继续自称「英雄」，在沙漠开起小小佣兵团。",
  sonya: "斩断与黑暗的纠葛，独自走向未知旅途。",
  deen: "放下佣兵刀，沉默地消失在利格尔的风雪里。",
  catria: "与姐妹重聚后返回马其顿，继续白骑士的使命。",
  palla: "带领白骑士小队，守护姐妹们的归途。",
  est: "活泼依旧，缠着姐姐们讲述瓦伦西亚的冒险。",
};

export function endingFor(characterId: string): string {
  return ENDINGS[characterId] ?? "在和平到来后，继续自己的人生。";
}

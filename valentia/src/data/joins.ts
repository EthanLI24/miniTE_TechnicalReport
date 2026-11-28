/** Join lines shown when a character first appears in a chapter battle. */

/** Join fanfare lines — phrasing aligned with NES Gaiden recruit scenes. */
export const JOIN_LINES: Record<string, string> = {
  clair: "克莱尔加入了队伍！「一起回据点吧。」",
  clive: "克莱夫加入了队伍！「请指挥解放军，拯救索菲亚。」",
  forsyth: "福赛斯加入了队伍！「米拉的力量……真的在衰退吗？」",
  python: "派森加入了队伍！「为了索菲亚解放，干吧！」",
  mathilda: "玛希尔达加入了队伍！「克莱夫……」",
  silque: "丝尔珂加入了队伍！「请带我离开这里。」",
  saber: "赛巴加入了队伍！「行，我跟你们走。」",
  kamui: "卡缪加入了队伍！「死灵龙就算了……」",
  valbar: "巴尔博加入了队伍！「你们去哪，我就去哪。」",
  leo: "雷欧加入了队伍！「弓的话——我有点自信。」",
  atlas: "阿特拉斯加入了队伍！「那家伙，我亲手了结！」",
  jesse: "杰西加入了队伍！「杀一个，另一个或许会倒戈。」",
  nomah: "诺玛加入了队伍！「终究还是放心不下……」",
  deen: "迪恩加入了队伍！「好，我借你们力量。」",
  sonya: "索尼娅加入了队伍！「好，借你们一臂之力。」",
  catria: "卡秋娅加入了队伍！「我们三个有很厉害的招式哦。」",
  palla: "帕奥拉加入了队伍！「即使只有我们，也想助一臂之力。」",
  est: "艾丝特加入了队伍！「姐姐们来了！太好了！」",
  mycen: "迈森加入了队伍！「走你自己的路吧。」",
  luthier: "琉希尔加入了队伍！「……我在找妹妹。」",
  delthea: "戴尔西娅加入了队伍！「哼，看好了！」",
  tatiana: "塔齐亚娜加入了队伍！「杰刚……他一定还在等我。」",
  zeke: "杰刚加入了队伍！「为了塔齐亚娜。」",
  gray: "格雷加入了队伍！「拉姆村迟早也会遭殃。」",
  tobin: "托宾加入了队伍！「阿尔姆，我们跟你走。」",
  kliff: "克里夫加入了队伍！",
  lukas: "鲁卡思加入了队伍！「解放军需要你们。」",
  mae: "梅伊加入了队伍！「赛莉卡，一起上！」",
  boey: "博伊加入了队伍！「赛莉卡大人……」",
  genny: "珍妮加入了队伍！「米拉保佑……」",
};

export function joinLine(characterId: string): string | undefined {
  return JOIN_LINES[characterId];
}

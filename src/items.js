// One-time items: bought in the shop with 星屑, carried into a run and used
// from the left-hand bar during battle. They are separate from chest cards.

export const ITEMS = [
  {
    id: "medkit",
    name: "急救包",
    icon: "hp",
    price: 30,
    color: "#57e39b",
    desc: "立即回复 45 点生命",
    tag: "回复",
    apply(g) {
      const before = g.hp;
      g.hp = Math.min(g.stats.maxHp, g.hp + 45);
      g.floatText(g.player.x, g.player.y - 120, `+${Math.round(g.hp - before)}`, g.colors?.jade ?? "#57e39b", 20, 0.9);
      g.ring(g.player.x, g.player.y - 40, 60, "#57e39b");
    },
  },
  {
    id: "bounty",
    name: "赏金令",
    icon: "greed",
    price: 40,
    color: "#ffd166",
    desc: "立即获得 350 分",
    tag: "分数",
    apply(g) {
      g.score += 350;
      g.floatText(g.player.x, g.player.y - 120, "+350", "#ffd166", 20, 0.9);
    },
  },
  {
    id: "frenzy",
    name: "狂暴药剂",
    icon: "rate",
    price: 60,
    color: "#ff5d8f",
    desc: "接下来 8 秒射速 ×1.6",
    tag: "增益",
    apply(g) {
      g.rateBoost = { mul: 1.6, time: 8 };
      g.floatText(g.player.x, g.player.y - 120, "狂暴 8s", "#ff5d8f", 18, 0.9);
    },
  },
  {
    id: "rain",
    name: "箭雨清场",
    icon: "explode",
    price: 90,
    color: "#c084fc",
    desc: "场上所有敌人 60 伤害，首领额外损失 8% 最大生命",
    tag: "清场",
    apply(g) {
      for (const e of g.enemies) {
        if (!e.dead) g.hitEnemy(e, 60, { crit: false, source: "item" });
      }
      if (g.boss) g.hitBoss(g.boss.maxHp * 0.08, { crit: false });
      g.ring(g.player.x, g.player.y - 60, 420, "#ffd166");
      g.burst(g.player.x, g.player.y - 120, 30, "#ffe9b0", 360, 0.9);
      g.shake = Math.max(g.shake, 8);
      g.audio.sfx("bossdown");
    },
  },
];

export const ITEM_BY_ID = Object.fromEntries(ITEMS.map((item) => [item.id, item]));

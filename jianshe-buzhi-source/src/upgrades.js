// Bows, the upgrade pool, and weighted chest rolls.

import { C } from "./render/theme.js";

export const BOWS = {
  plain: {
    id: "plain",
    name: "素弓",
    short: "素弓",
    rarity: "bow-plain",
    color: "#e8dcc0",
    icon: "bow-plain",
    tagline: "什么都没有，只有一排箭",
    desc: "没有任何加成：4 支箭、6 点伤害、每 0.36 秒一排",
    mods: {},
    refine: [
      { desc: "箭数 +1（锻造后 5 支）" },
      { desc: "箭数再 +1（锻造后 6 支）" },
    ],
  },
  red: {
    id: "red",
    name: "赤羽 · 红弓",
    short: "赤羽",
    rarity: "bow-red",
    color: "#ff7a6b",
    icon: "bow-red",
    tagline: "重箭穿透，一箭换一命",
    desc: "伤害 +45%，穿透 +2，暴击率 +25%，射速 -8%",
    mods: { dmg: 1.45, rate: 0.92, pierce: 2, crit: 0.25 },
    refine: [
      { desc: "命中爆炸：半径 48，20% 箭伤" },
      { desc: "爆炸半径 62，30% 箭伤" },
      { desc: "爆炸半径 76，40% 箭伤" },
    ],
  },
  blue: {
    id: "blue",
    name: "苍流 · 蓝弓",
    short: "苍流",
    rarity: "bow-blue",
    color: "#6ee7ff",
    icon: "bow-blue",
    tagline: "箭如雨下，密不透风",
    desc: "箭数 +3，射速 +30%，单发伤害 -15%",
    mods: { arrows: 3, dmg: 0.85, rate: 1.3, crit: 0.04 },
    refine: [
      { desc: "25% 概率追加一轮连发" },
      { desc: "35% 概率追加两轮连发" },
      { desc: "45% 概率追加两轮连发" },
    ],
  },
  violet: {
    id: "violet",
    name: "夜弦 · 紫弓",
    short: "夜弦",
    rarity: "bow-violet",
    color: "#c084fc",
    icon: "bow-violet",
    tagline: "箭会自己找上门",
    desc: "箭数 +2，轻微追踪，击杀分裂出两支子箭",
    mods: { arrows: 2, dmg: 1, rate: 1.05, crit: 0.08, homing: true, split: true },
    refine: [
      { desc: "命中 25% 概率分裂 2 支追踪箭" },
      { desc: "命中 35% 概率分裂 2 支追踪箭" },
      { desc: "命中 45% 概率分裂 3 支追踪箭" },
    ],
  },
};

const U = (def) => ({
  weight: 10,
  maxLevel: 1,
  rarity: "common",
  rarityLabel: "普通",
  requires: null,
  ...def,
});

export const UPGRADES = [
  U({
    id: "arrows",
    name: "增箭",
    icon: "arrows",
    rarity: "common",
    maxLevel: 10,
    weight: 26,
    desc: (g) => `箭数 ${Math.round(g.stats.arrows)} → ${Math.round(g.stats.arrows + 2)}`,
    apply: (g) => {
      g.stats.arrows += 2;
    },
  }),
  U({
    id: "damage",
    name: "锋锐箭镞",
    icon: "damage",
    rarity: "common",
    maxLevel: 24,
    weight: 24,
    desc: (g) => `箭伤 +18%：${(g.stats.damage).toFixed(1)} → ${(g.stats.damage * 1.18).toFixed(1)}`,
    apply: (g) => {
      g.stats.damage *= 1.18;
    },
  }),
  U({
    id: "rate",
    name: "快弓",
    icon: "rate",
    rarity: "common",
    maxLevel: 12,
    weight: 20,
    desc: (g) => `射速 +12%：${(1 / g.stats.fireInterval).toFixed(1)} → ${(1 / g.stats.fireInterval * 1.12).toFixed(1)} 排/秒`,
    apply: (g) => {
      g.stats.fireInterval = Math.max(0.075, g.stats.fireInterval / 1.12);
    },
  }),
  U({
    id: "hp",
    name: "坚韧",
    icon: "hp",
    rarity: "common",
    maxLevel: 20,
    weight: 16,
    desc: (g) => `生命上限 ${Math.round(g.stats.maxHp)} → ${Math.round(g.stats.maxHp + 30)}，并回复 30`,
    apply: (g) => {
      g.stats.maxHp += 30;
      g.hp = Math.min(g.stats.maxHp, g.hp + 30);
    },
  }),
  U({
    id: "pierce",
    name: "贯穿",
    icon: "pierce",
    rarity: "rare",
    rarityLabel: "稀有",
    maxLevel: 6,
    weight: 14,
    desc: (g) => `穿透 ${g.stats.pierce} → ${g.stats.pierce + 1} 个敌人`,
    apply: (g) => {
      g.stats.pierce += 1;
    },
  }),
  U({
    id: "crit",
    name: "破晓一击",
    icon: "crit",
    rarity: "rare",
    rarityLabel: "稀有",
    maxLevel: 8,
    weight: 13,
    desc: (g) => `暴击率 ${Math.round(g.stats.crit * 100)}% → ${Math.round((g.stats.crit + 0.1) * 100)}%（暴击伤害 ×${(g.stats.critMul || 2).toFixed(1)}）`,
    apply: (g) => {
      g.stats.crit += 0.1;
    },
  }),
  U({
    id: "lifesteal",
    name: "血饮",
    icon: "lifesteal",
    rarity: "rare",
    rarityLabel: "稀有",
    maxLevel: 6,
    weight: 11,
    desc: (g) => `击杀回复 ${(g.stats.lifesteal * 100).toFixed(0)}% → ${(g.stats.lifesteal * 100 + 3).toFixed(0)}% 生命`,
    apply: (g) => {
      g.stats.lifesteal += 0.03;
    },
  }),
  U({
    id: "sword",
    name: "御剑",
    icon: "sword",
    rarity: "rare",
    rarityLabel: "稀有",
    maxLevel: 8,
    weight: 16,
    desc: (g) => `御剑 ${g.stats.swords} → ${g.stats.swords + 1} 把（环绕斩击近身之敌）`,
    apply: (g) => {
      g.stats.swords += 1;
    },
  }),
  U({
    id: "sworddmg",
    name: "剑意",
    icon: "sworddmg",
    rarity: "rare",
    rarityLabel: "稀有",
    maxLevel: 8,
    weight: 11,
    requires: (g) => g.stats.swords > 0,
    desc: (g) => `御剑伤害 ${Math.round(g.stats.swordDamage)} → ${Math.round(g.stats.swordDamage * 1.35)}`,
    apply: (g) => {
      g.stats.swordDamage *= 1.35;
    },
  }),
  U({
    id: "dog",
    name: "猎犬",
    icon: "dog",
    rarity: "rare",
    rarityLabel: "稀有",
    maxLevel: 3,
    weight: 12,
    desc: (g) => `猎犬 ${g.stats.dogs} → ${g.stats.dogs + 1} 只（自动索敌射箭）`,
    apply: (g) => {
      g.stats.dogs += 1;
    },
  }),
  U({
    id: "shield",
    name: "灵盾",
    icon: "shield",
    rarity: "rare",
    rarityLabel: "稀有",
    maxLevel: 3,
    weight: 12,
    desc: (g) => `护盾 ${g.stats.shield} → ${g.stats.shield + 1} 层（每层抵挡一次伤害）`,
    apply: (g) => {
      g.stats.shield += 1;
    },
  }),
  U({
    id: "dragon",
    name: "幼龙",
    icon: "dragon",
    rarity: "epic",
    rarityLabel: "史诗",
    maxLevel: 2,
    weight: 10,
    desc: (g) =>
      g.stats.dragons === 0
        ? "一条幼龙盘旋头顶，每 2.3 秒向正上方喷出火柱，灼烧上方整列敌人"
        : "第二条幼龙加入，两道火柱一起扫上方",
    apply: (g) => {
      g.stats.dragons += 1;
    },
  }),
  U({
    id: "explode",
    name: "爆裂箭",
    icon: "explode",
    rarity: "epic",
    rarityLabel: "史诗",
    maxLevel: 3,
    weight: 9,
    desc: (g) => `命中爆炸：半径 ${58 + g.stats.explode * 22} → ${58 + (g.stats.explode + 1) * 22}`,
    apply: (g) => {
      g.stats.explode += 1;
    },
  }),
  U({
    id: "slow",
    name: "冰霜箭",
    icon: "slow",
    rarity: "epic",
    rarityLabel: "史诗",
    maxLevel: 2,
    weight: 9,
    desc: () => "命中使敌人减速 40%，持续 1.6 秒",
    apply: (g) => {
      g.stats.slow += 1;
    },
  }),
  U({
    id: "multi",
    name: "双重齐射",
    icon: "multi",
    rarity: "epic",
    rarityLabel: "史诗",
    maxLevel: 3,
    weight: 8,
    desc: (g) => `齐射补排概率 ${25 * g.stats.multishot}% → ${25 * (g.stats.multishot + 1)}%`,
    apply: (g) => {
      g.stats.multishot += 1;
    },
  }),
  U({
    id: "homing",
    name: "追踪箭",
    icon: "homing",
    rarity: "epic",
    rarityLabel: "史诗",
    maxLevel: 1,
    weight: 8,
    desc: () => "所有箭矢会自动修正方向，追击最近的敌人",
    apply: (g) => {
      g.stats.homing = true;
    },
  }),
  U({
    id: "greed",
    name: "贪欲",
    icon: "greed",
    rarity: "epic",
    rarityLabel: "史诗",
    maxLevel: 1,
    weight: 6,
    desc: () => "敌人数量 +50%，但获得分数 +35%",
    apply: (g) => {
      g.stats.spawnMul += 0.5;
      g.stats.scoreMul += 0.35;
    },
  }),
  U({
    id: "echo",
    name: "回响之箭",
    icon: "echo",
    rarity: "epic",
    rarityLabel: "史诗",
    maxLevel: 2,
    weight: 9,
    desc: (g) => `击杀回响 ${30 * g.stats.echo}% → ${30 * (g.stats.echo + 1)}%（原地再射两箭）`,
    apply: (g) => {
      g.stats.echo += 1;
    },
  }),
  U({
    id: "knock",
    name: "震荡之箭",
    icon: "knock",
    rarity: "common",
    maxLevel: 2,
    weight: 12,
    desc: (g) => `击退等级 ${g.stats.knock} → ${g.stats.knock + 1}（命中后向上推开，对首领无效）`,
    apply: (g) => {
      g.stats.knock += 1;
    },
  }),
  U({
    id: "armor",
    name: "破甲",
    icon: "armor",
    rarity: "rare",
    rarityLabel: "稀有",
    maxLevel: 3,
    weight: 12,
    desc: (g) => `破甲 ${25 * g.stats.armor}% → ${25 * (g.stats.armor + 1)}%（对石卫与首领）`,
    apply: (g) => {
      g.stats.armor += 1;
    },
  }),
  U({
    id: "critdmg",
    name: "猎杀本能",
    icon: "critdmg",
    rarity: "rare",
    rarityLabel: "稀有",
    maxLevel: 3,
    weight: 11,
    desc: (g) => { const m = g.stats.critMul || 2; return `暴击伤害倍率 ×${m.toFixed(1)} → ×${(m + 0.4).toFixed(1)}`; },
    apply: (g) => {
      g.stats.critMul = (g.stats.critMul || 2) + 0.4;
    },
  }),
  U({
    id: "wide",
    name: "箭幕扩张",
    icon: "wide",
    rarity: "common",
    maxLevel: 3,
    weight: 14,
    desc: (g) => `箭幕间距 +${18 * g.stats.wide}% → +${18 * (g.stats.wide + 1)}%（覆盖更宽）`,
    apply: (g) => {
      g.stats.wide += 1;
    },
  }),
  U({
    id: "swift",
    name: "疾风",
    icon: "swift",
    rarity: "common",
    maxLevel: 4,
    weight: 13,
    desc: (g) => `移动速度 +${7 * (g.stats.swiftLv || 0)}% → +${7 * ((g.stats.swiftLv || 0) + 1)}%`,
    apply: (g) => {
      g.stats.speed *= 1.07;
      g.stats.swiftLv = (g.stats.swiftLv || 0) + 1;
    },
  }),
  U({
    id: "guard",
    name: "护体",
    icon: "guard",
    rarity: "rare",
    rarityLabel: "稀有",
    maxLevel: 3,
    weight: 12,
    desc: (g) => `减伤 ${Math.round((1 - g.stats.damageTaken) * 100)}% → ${Math.round((1 - g.stats.damageTaken * 0.88) * 100)}%`,
    apply: (g) => {
      g.stats.damageTaken *= 0.88;
    },
  }),
  U({
    id: "fury",
    name: "血怒",
    icon: "fury",
    rarity: "epic",
    rarityLabel: "史诗",
    maxLevel: 2,
    weight: 8,
    desc: (g) => `残血加成 +${30 * g.stats.fury}% → +${30 * (g.stats.fury + 1)}%（生命低于 40% 时）`,
    apply: (g) => {
      g.stats.fury += 1;
    },
  }),
  U({
    id: "snipe",
    name: "狙击",
    icon: "snipe",
    rarity: "epic",
    rarityLabel: "史诗",
    maxLevel: 1,
    weight: 7,
    desc: () => "每 5 次齐射追加一支 4 倍伤害的粗穿透箭",
    apply: (g) => {
      g.stats.snipe = 1;
    },
  }),
  U({
    id: "firearrow",
    name: "烈焰箭",
    icon: "fury",
    rarity: "rare",
    rarityLabel: "稀有",
    maxLevel: 3,
    weight: 10,
    desc: (g) => `命中点燃：2 秒内每秒 ${40 * (g.stats.burn + 1)}% 箭伤`,
    apply: (g) => {
      g.stats.burn += 1;
    },
  }),
  U({
    id: "chainarrow",
    name: "雷弧箭",
    icon: "bolt",
    rarity: "epic",
    rarityLabel: "史诗",
    maxLevel: 2,
    weight: 8,
    desc: (g) => `命中后向附近另一名敌人弹射 ${50 * (g.stats.chain + 1)}% 伤害`,
    apply: (g) => {
      g.stats.chain += 1;
    },
  }),
  U({
    id: "splitarrow",
    name: "裂空箭",
    icon: "split",
    rarity: "epic",
    rarityLabel: "史诗",
    maxLevel: 2,
    weight: 8,
    desc: (g) => `命中时有 ${25 * (g.stats.split3 + 1)}% 概率分裂成 3 支斜向小箭`,
    apply: (g) => {
      g.stats.split3 += 1;
    },
  }),
  U({
    id: "bounce",
    name: "回弹箭",
    icon: "bounce",
    rarity: "rare",
    rarityLabel: "稀有",
    maxLevel: 1,
    weight: 9,
    desc: () => "箭矢飞到顶后会反弹回来，反弹后伤害 70%",
    apply: (g) => {
      g.stats.bounce = 1;
    },
  }),
  U({
    id: "overkill",
    name: "溢流",
    icon: "explode",
    rarity: "epic",
    rarityLabel: "史诗",
    maxLevel: 1,
    weight: 8,
    desc: () => "击杀时会溢出 150% 的过量伤害，炸向周围敌人",
    apply: (g) => {
      g.stats.overkill = 1;
    },
  }),
  U({
    id: "nova",
    name: "霜环",
    icon: "slow",
    rarity: "rare",
    rarityLabel: "稀有",
    maxLevel: 2,
    weight: 9,
    desc: (g) => `击杀时释放霜环，减速 260 范围内敌人（冷却 ${9 - g.stats.nova} 秒）`,
    apply: (g) => {
      g.stats.nova += 1;
    },
  }),
  U({
    id: "combo",
    name: "连击增幅",
    icon: "combo",
    rarity: "common",
    maxLevel: 3,
    weight: 12,
    desc: (g) => `每 10 连击 +6% 箭伤，当前上限 +${30 * g.stats.combo}% → +${30 * (g.stats.combo + 1)}%`,
    apply: (g) => {
      g.stats.combo += 1;
    },
  }),
  U({
    id: "execute",
    name: "斩杀",
    icon: "execute",
    rarity: "epic",
    rarityLabel: "史诗",
    maxLevel: 1,
    weight: 7,
    desc: () => "命中生命低于 15% 的敌人时直接斩杀（首领无效）",
    apply: (g) => {
      g.stats.execute = 1;
    },
  }),
  U({
    id: "pierceramp",
    name: "越战越勇",
    icon: "pierce",
    rarity: "rare",
    rarityLabel: "稀有",
    maxLevel: 2,
    weight: 10,
    desc: (g) => `每穿透一个敌人，这支箭伤害 +${15 * g.stats.pierceramp}% → +${15 * (g.stats.pierceramp + 1)}%`,
    apply: (g) => {
      g.stats.pierceramp += 1;
    },
  }),
  U({
    id: "chainboom",
    name: "连锁爆破",
    icon: "chainboom",
    rarity: "epic",
    rarityLabel: "史诗",
    maxLevel: 1,
    weight: 7,
    desc: () => "被爆炸炸死的敌人也会再炸一次",
    apply: (g) => {
      g.stats.chainboom = 1;
    },
  }),
  U({
    id: "wingshot",
    name: "两翼齐射",
    icon: "wide",
    rarity: "rare",
    rarityLabel: "稀有",
    maxLevel: 2,
    weight: 10,
    desc: (g) => `每 6 次齐射向左右各射一排斜箭（伤害 ${40 + 10 * g.stats.wingshot}% → ${40 + 10 * (g.stats.wingshot + 1)}%）`,
    apply: (g) => {
      g.stats.wingshot += 1;
    },
  }),
  U({
    id: "luck",
    name: "幸运",
    icon: "luck",
    rarity: "rare",
    rarityLabel: "稀有",
    maxLevel: 2,
    weight: 9,
    desc: (g) => `宝箱多一个选项（变为 ${3 + Math.min(2, g.stats.luck + 1)} 选 1）`,
    apply: (g) => {
      g.stats.luck += 1;
    },
  }),
];

const RARITY_ORDER = { common: 0, rare: 1, epic: 2 };

function eligible(u, game) {
  if ((game.levels[u.id] || 0) >= u.maxLevel) return false;
  if (u.id === "homing" && game.stats.homing) return false;
  if (u.id === "slow" && game.stats.slow >= u.maxLevel) return false;
  return !u.requires || u.requires(game);
}

export function rollChoices(game, rand, count = 3, { boss = false } = {}) {
  const pool = UPGRADES.filter((u) => eligible(u, game));
  const chosen = [];
  const working = [...pool];

  // Early waves should not hand out the whole fantasy at once.
  // Epic weight ramps from 25% at wave 1-2 to 100% at wave 8+.
  const wave = Math.max(1, game.wave || 1);
  const epicScale = wave <= 2 ? 0.25 : wave >= 8 ? 1 : 0.25 + (0.75 * (wave - 2)) / 6;
  const rareScale = wave <= 2 ? 0.7 : wave >= 6 ? 1 : 0.7 + (0.3 * (wave - 2)) / 4;
  const weightOf = (u) =>
    u.weight * (u.rarity === "epic" ? epicScale : u.rarity === "rare" ? rareScale : 1);

  if (boss && working.length > 1) {
    const good = working.filter((u) => RARITY_ORDER[u.rarity] >= 1);
    if (good.length) {
      const pickIdx = Math.floor(rand() * good.length) % good.length;
      chosen.push(good[pickIdx]);
      working.splice(working.indexOf(good[pickIdx]), 1);
    }
  }

  while (chosen.length < count && working.length) {
    const total = working.reduce((s, u) => s + weightOf(u), 0);
    let roll = rand() * total;
    let idx = 0;
    for (let i = 0; i < working.length; i++) {
      roll -= weightOf(working[i]);
      if (roll <= 0) {
        idx = i;
        break;
      }
    }
    chosen.push(working[idx]);
    working.splice(idx, 1);
  }

  return chosen.map((u) => {
    const lvl = game.levels[u.id] || 0;
    return {
      id: u.id,
      name: u.name,
      icon: u.icon,
      rarity: u.rarity,
      rarityLabel: u.rarityLabel,
      trait: u.trait || null,
      consumable: !!u.consumable,
      desc: typeof u.desc === "function" ? u.desc(game) : u.desc,
      level: lvl,
      maxLevel: u.maxLevel,
      apply: u.apply,
    };
  });
}

export function upgradeById(id) {
  return UPGRADES.find((u) => u.id === id) || null;
}

/* ------------------------------------------------------- traits (synergy) */

export const TRAITS = {
  volley: {
    name: "箭幕",
    icon: "arrows",
    color: "#ffd166",
    tiers: [
      { at: 2, desc: "箭伤 +10%", apply: (b) => (b.dmgMul *= 1.1) },
      { at: 4, desc: "箭数 +1", apply: (b) => (b.arrowAdd += 1) },
      { at: 6, desc: "射速 +10%", apply: (b) => (b.rateMul *= 1.1) },
    ],
  },
  blade: {
    name: "御器",
    icon: "sword",
    color: "#6ee7ff",
    tiers: [
      { at: 1, desc: "御剑伤害 +25%", apply: (b) => (b.swordMul *= 1.25) },
      { at: 2, desc: "御剑 +1 把", apply: (b) => (b.swordAdd += 1) },
      { at: 3, desc: "受到的伤害 -8%", apply: (b) => (b.damageTakenMul *= 0.92) },
    ],
  },
  beast: {
    name: "兽群",
    icon: "dog",
    color: "#57e39b",
    tiers: [
      { at: 1, desc: "宠物伤害 +30%", apply: (b) => (b.petMul *= 1.3) },
      { at: 2, desc: "幼龙吐息快 25%", apply: (b) => (b.dragonRate *= 1.25) },
    ],
  },
  arcane: {
    name: "秘术",
    icon: "crit",
    color: "#c084fc",
    tiers: [
      { at: 2, desc: "暴击率 +6%", apply: (b) => (b.critAdd += 0.06) },
      { at: 4, desc: "击杀回复 +2% 生命", apply: (b) => (b.lifestealAdd += 0.02) },
    ],
  },
};

const TRAIT_OF = {
  arrows: "volley",
  damage: "volley",
  rate: "volley",
  pierce: "volley",
  crit: "volley",
  critdmg: "volley",
  multi: "volley",
  homing: "volley",
  wide: "volley",
  snipe: "volley",
  echo: "volley",
  firearrow: "volley",
  chainarrow: "volley",
  splitarrow: "volley",
  bounce: "volley",
  overkill: "arcane",
  nova: "arcane",
  combo: "volley",
  execute: "volley",
  pierceramp: "volley",
  chainboom: "arcane",
  wingshot: "volley",
  sword: "blade",
  sworddmg: "blade",
  shield: "blade",
  guard: "blade",
  dog: "beast",
  dragon: "beast",
  hp: "arcane",
  lifesteal: "arcane",
  explode: "arcane",
  slow: "arcane",
  fury: "arcane",
  knock: "arcane",
  armor: "arcane",
  luck: "arcane",
  swift: "arcane",
  greed: "arcane",
};

for (const u of UPGRADES) {
  u.trait = TRAIT_OF[u.id] || null;
}

export function traitCounts(levels) {
  const counts = { volley: 0, blade: 0, beast: 0, arcane: 0 };
  for (const [id, level] of Object.entries(levels || {})) {
    if (!level) continue;
    const u = upgradeById(id);
    if (u && u.trait) counts[u.trait] += 1;
  }
  return counts;
}

export function traitTier(trait, counts) {
  let active = 0;
  for (const tier of TRAITS[trait].tiers) {
    if (counts[trait] >= tier.at) active += 1;
  }
  return active;
}

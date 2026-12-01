// Out-of-run progression: coins, bow unlocks, permanent perks.
// Saved in localStorage so a run's earnings survive a reload.

export const SAVE_KEY = "arrow-never-stops.v1";
export const LEGACY_SAVE_KEY = "arrowrow.v1";

export const BOW_ORDER = ["plain", "red", "blue", "violet"];
export const ITEM_ORDER = ["medkit", "bounty", "frenzy", "rain"];

/** Cost of the next refinement level for each bow (index = current level). */
export const BOW_REFINE_COST = {
  plain: [0, 60, 90],
  red: [0, 80, 140, 220],
  blue: [0, 80, 140, 220],
  violet: [0, 80, 140, 220],
};

export const BOW_UNLOCK_COST = {
  plain: 0,
  red: 120,
  blue: 190,
  violet: 300,
};

export const PERKS = [
  {
    id: "hp",
    name: "强体",
    icon: "hp",
    max: 8,
    base: 50,
    step: 28,
    desc: "每级最大生命 +10",
  },
  {
    id: "dmg",
    name: "锐箭",
    icon: "damage",
    max: 10,
    base: 55,
    step: 30,
    desc: "每级箭矢伤害 +4%",
  },
  {
    id: "arrows",
    name: "备箭",
    icon: "arrows",
    max: 6,
    base: 90,
    step: 50,
    desc: "每级开局多 1 支箭",
  },
  {
    id: "speed",
    name: "疾步",
    icon: "rate",
    max: 5,
    base: 60,
    step: 36,
    desc: "每级移动速度 +3%",
  },
  {
    id: "greed",
    name: "拾荒",
    icon: "greed",
    max: 5,
    base: 75,
    step: 42,
    desc: "每级得分 +5%",
  },
];

export function perkById(id) {
  return PERKS.find((p) => p.id === id) || null;
}

export function perkCost(perk, level) {
  return perk.base + perk.step * level;
}

/** Coins earned by a finished run, split by source for the summary page. */
export function runRewardParts({ score = 0, wave = 0, bossIndex = 0 } = {}) {
  const parts = { score: Math.floor(score / 28), wave: wave * 3, boss: bossIndex * 10 };
  parts.total = Math.max(3, parts.score + parts.wave + parts.boss);
  return parts;
}

export function runReward(result) {
  return runRewardParts(result).total;
}

export class Progress {
  constructor() {
    this.best = 0;
    this.bestWave = 0;
    this.coins = 0;
    this.runs = 0;
    this.muted = false;
    this.unlocked = { plain: true };
    this.equipped = "plain";
    this.perks = {};
    this.items = {};
    this.bowLevels = {};
    this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY) || localStorage.getItem(LEGACY_SAVE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      this.best = Number(data.best) || 0;
      this.bestWave = Number(data.bestWave) || 0;
      this.coins = Number(data.coins) || 0;
      this.runs = Number(data.runs) || 0;
      this.muted = !!data.muted;
      if (data.unlocked && typeof data.unlocked === "object") {
        for (const id of BOW_ORDER) {
          if (data.unlocked[id]) this.unlocked[id] = true;
        }
      }
      if (typeof data.equipped === "string" && this.unlocked[data.equipped]) {
        this.equipped = data.equipped;
      }
      if (data.items && typeof data.items === "object") {
        for (const id of ITEM_ORDER) {
          const n = Math.floor(Number(data.items[id]) || 0);
          if (n > 0) this.items[id] = n;
        }
      }
      if (data.bowLevels && typeof data.bowLevels === "object") {
        for (const id of BOW_ORDER) {
          const lv = Math.floor(Number(data.bowLevels[id]) || 0);
          if (lv > 0) this.bowLevels[id] = lv;
        }
      }
      if (data.perks && typeof data.perks === "object") {
        for (const p of PERKS) {
          const lv = Math.floor(Number(data.perks[p.id]) || 0);
          this.perks[p.id] = Math.max(0, Math.min(p.max, lv));
        }
      }
    } catch {
      /* storage can be unavailable; start fresh */
    }
    this.unlocked.plain = true;
    if (!this.unlocked[this.equipped]) this.equipped = "plain";
  }

  save() {
    try {
      localStorage.setItem(
        SAVE_KEY,
        JSON.stringify({
          best: this.best,
          bestWave: this.bestWave,
          coins: this.coins,
          runs: this.runs,
          muted: this.muted,
          unlocked: this.unlocked,
          equipped: this.equipped,
          perks: this.perks,
          items: this.items,
          bowLevels: this.bowLevels,
        })
      );
    } catch {
      /* ignore */
    }
  }

  isUnlocked(bowId) {
    return !!this.unlocked[bowId];
  }

  unlock(bowId) {
    const cost = BOW_UNLOCK_COST[bowId];
    if (!cost || this.isUnlocked(bowId) || this.coins < cost) return false;
    this.coins -= cost;
    this.unlocked[bowId] = true;
    this.equipped = bowId;
    this.save();
    return true;
  }

  equip(bowId) {
    if (!this.isUnlocked(bowId)) return false;
    this.equipped = bowId;
    this.save();
    return true;
  }

  itemCount(id) {
    return this.items[id] || 0;
  }

  buyItem(id, price) {
    if (this.coins < price) return false;
    this.coins -= price;
    this.items[id] = (this.items[id] || 0) + 1;
    this.save();
    return true;
  }

  consumeItem(id) {
    if (!this.items[id]) return false;
    this.items[id] -= 1;
    if (this.items[id] <= 0) delete this.items[id];
    this.save();
    return true;
  }

  bowLevel(id) {
    return this.bowLevels[id] || 0;
  }

  bowRefineCost(id) {
    const table = BOW_REFINE_COST[id];
    if (!table) return Infinity;
    const level = this.bowLevel(id);
    return level + 1 < table.length ? table[level + 1] : Infinity;
  }

  refineBow(id) {
    if (!this.isUnlocked(id)) return false;
    const cost = this.bowRefineCost(id);
    if (!Number.isFinite(cost) || this.coins < cost) return false;
    this.coins -= cost;
    this.bowLevels[id] = this.bowLevel(id) + 1;
    this.save();
    return true;
  }

  perkLevel(id) {
    return this.perks[id] || 0;
  }

  perkCost(id) {
    const perk = perkById(id);
    if (!perk) return Infinity;
    return perkCost(perk, this.perkLevel(id));
  }

  buyPerk(id) {
    const perk = perkById(id);
    if (!perk) return false;
    const level = this.perkLevel(id);
    if (level >= perk.max) return false;
    const cost = perkCost(perk, level);
    if (this.coins < cost) return false;
    this.coins -= cost;
    this.perks[id] = level + 1;
    this.save();
    return true;
  }

  setMuted(muted) {
    this.muted = muted;
    this.save();
  }

  /** Bank a finished run; returns the coins gained. */
  awardRun(result) {
    const gain = runReward(result);
    this.coins += gain;
    this.runs += 1;
    this.best = Math.max(this.best, result.score || 0);
    this.bestWave = Math.max(this.bestWave, result.wave || 0);
    this.save();
    return gain;
  }

  nextLockedBow() {
    for (const id of BOW_ORDER) {
      if (!this.isUnlocked(id)) return { id, cost: BOW_UNLOCK_COST[id] };
    }
    return null;
  }
}

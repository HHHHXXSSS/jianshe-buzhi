// Core simulation: run state, wave flow, the arrow rows, enemies, bosses,
// helpers, collisions, particles and rendering.

import { Background } from "./render/background.js";
import * as S from "./render/sprites.js";
import { C, clamp, lerp, mulberry32, rgba, text } from "./render/theme.js";
import { BOWS, rollChoices, upgradeById, TRAITS, traitCounts } from "./upgrades.js";
import { ITEM_BY_ID } from "./items.js";
import { runRewardParts } from "./progress.js";

const TAU = Math.PI * 2;
const WORLD_H = 1000;
const WORLD_W_MIN = 540;
const WORLD_W_MAX = 1000;
const PLAYER_Y = WORLD_H - 118;
const PLAYER_R = 26;
const ROW_MAX = 13;

function emptyBonus() {
  return {
    dmgMul: 1,
    rateMul: 1,
    arrowAdd: 0,
    critAdd: 0,
    swordAdd: 0,
    swordMul: 1,
    petMul: 1,
    damageTakenMul: 1,
    lifestealAdd: 0,
    dragonRate: 1,
    counts: { volley: 0, blade: 0, beast: 0, arcane: 0 },
    tiers: { volley: 0, blade: 0, beast: 0, arcane: 0 },
  };
}

const ENEMY_DEFS = {
  slime: { hp: 26, speed: 68, r: 25, score: 10 },
  moth: { hp: 22, speed: 98, r: 21, score: 12 },
  guard: { hp: 92, speed: 44, r: 33, score: 24 },
  wisp: { hp: 36, speed: 80, r: 22, score: 16 },
  beetle: { hp: 58, speed: 46, r: 30, score: 20 },
  raven: { hp: 20, speed: 122, r: 19, score: 14 },
  lantern: { hp: 40, speed: 58, r: 24, score: 18 },
};

const BOSS_DEFS = [
  {
    name: "角兽 · 石守",
    shape: "beast",
    color: "#ff5d8f",
    body: "#43102a",
    bodyDark: "#1e0813",
    bodyLight: "#712043",
  },
  {
    name: "夜龙 · 焚喉",
    shape: "dragon",
    color: "#ffb347",
    body: "#43240b",
    bodyDark: "#1c0e04",
    bodyLight: "#7d3f12",
  },
  {
    name: "织夜 · 巨蛛",
    shape: "spider",
    color: "#7cf0c8",
    body: "#0e3a31",
    bodyDark: "#05201a",
    bodyLight: "#1c6b58",
  },
  {
    name: "骨将 · 无面",
    shape: "skeleton",
    color: "#b9c8ff",
    body: "#262b47",
    bodyDark: "#0d1020",
    bodyLight: "#485079",
  },
];

export class Game {
  constructor(canvas, ui, audio, progress) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: false });
    this.ui = ui;
    this.audio = audio;
    this.progress = progress;
    this.bg = new Background();

    this.seed = 20240127;
    this.rand = mulberry32(this.seed);
    this.state = "menu";
    this.time = 0;
    this.bgTime = 0;
    this.shake = 0;
    this.uid = 1;
    this.cards = [];
    this.pointer = { active: false, x: 0, target: null };
    this.keys = { left: false, right: false };

    this.view = {
      cssW: 800,
      cssH: 1000,
      dpr: 1,
      scale: 1,
      originX: 0,
      originY: 0,
      worldW: 640,
    };

    this.player = { x: 320, y: PLAYER_Y, dir: 1, moving: false, recoil: 0 };
    this.clearEntities();
    this.resetRunStats(this.progress.equipped);
    this.resize();
  }

  /* ------------------------------------------------------------ lifecycle */

  setSeed(seed) {
    this.seed = seed >>> 0;
    this.rand = mulberry32(this.seed);
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const cssW = Math.max(1, Math.round(rect.width));
    const cssH = Math.max(1, Math.round(rect.height));
    const dpr = Math.min(2, window.devicePixelRatio || 1);

    this.canvas.width = Math.round(cssW * dpr);
    this.canvas.height = Math.round(cssH * dpr);

    const aspect = cssW / cssH;
    const worldW = clamp(Math.round(WORLD_H * aspect), WORLD_W_MIN, WORLD_W_MAX);
    const scale = Math.min(cssW / worldW, cssH / WORLD_H);
    const originX = (cssW - worldW * scale) / 2;
    const originY = (cssH - WORLD_H * scale) / 2;

    this.view = { cssW, cssH, dpr, worldW, scale, originX, originY };

    const groundY = originY + (PLAYER_Y + 6) * scale;
    this.bg.resize(cssW, cssH, dpr, groundY);

    this.player.x = clamp(this.player.x, 36, worldW - 36);
    if (this.state === "menu") this.player.x = worldW / 2;
    this.player.y = PLAYER_Y;
    this.pointer.x = clamp(this.pointer.x, 36, worldW - 36);
    for (const e of this.enemies) e.x = clamp(e.x, 30, worldW - 30);
  }

  clearEntities() {
    this.enemies = [];
    this.arrows = [];
    this.projectiles = [];
    this.particles = [];
    this.boss = null;
  }

  resetRunStats(bowId = this.progress.equipped) {
    const bow = BOWS[bowId] || BOWS.plain;
    const m = bow.mods;
    this.bow = bow.id;
    this.bowLevel = this.progress.bowLevel(bow.id) || 0;
    const perks = this.progress.perks || {};
    const lv = (id) => perks[id] || 0;
    this.stats = {
      arrows: 4 + (m.arrows || 0) + lv("arrows") + (bow.id === "plain" ? this.progress.bowLevel("plain") : 0),
      damage: 6 * (m.dmg || 1) * (1 + 0.04 * lv("dmg")),
      fireInterval: 0.36 / (m.rate || 1),
      pierce: m.pierce || 0,
      crit: m.crit || 0,
      critMul: 2,
      lifesteal: 0,
      swords: 0,
      swordDamage: 26,
      dogs: 0,
      dragons: 0,
      explode: 0,
      slow: 0,
      burn: 0,
      chain: 0,
      split3: 0,
      swiftLv: 0,
      bounce: 0,
      overkill: 0,
      nova: 0,
      combo: 0,
      execute: 0,
      pierceramp: 0,
      chainboom: 0,
      wingshot: 0,
      multishot: 0,
      homing: !!m.homing,
      split: !!m.split,
      shield: 0,
      spawnMul: 1,
      scoreMul: 1 + 0.05 * lv("greed"),
      maxHp: 100 + 10 * lv("hp"),
      speed: 560 * (1 + 0.03 * lv("speed")),
      armor: 0,
      knock: 0,
      wide: 0,
      echo: 0,
      fury: 0,
      snipe: 0,
      luck: 0,
      damageTaken: 1,
    };
    this.levels = {};
    this.items = { ...this.progress.items };
    this.bonus = emptyBonus();
    this.rateBoost = null;
    this.hp = this.stats.maxHp;
    this.invuln = 0;
    this.fireTimer = 0;
    this.recoil = 0;
    this.score = 0;
    this.wave = 0;
    this.combo = 0;
    this.comboT = 0;
    this.maxCombo = 0;
    this.kills = 0;
    this.leaks = 0;
    this.bossIndex = 0;
    this.bossKills = 0;
    this.runTime = 0;
    this.frameLeak = 0;
    this.frameLeakCount = 0;
    this.swordAngle = 0;
    this.dragonStates = [];
    this.beams = [];
    this.volleyCount = 0;
    this.novaReady = 0;
    this.dogStates = [];;
    this.cards = [];
    this.waveIsBoss = false;
    this.spawnQueue = [];
    this.waveTime = 0;
    this.waveTotal = 0;
    this.waveDelay = 0;
    this.pendingBoss = false;
    this.settled = false;
    this.shake = 0;
    this.recomputeTraits();
  }

  recomputeTraits() {
    const counts = traitCounts(this.levels);
    const bonus = emptyBonus();
    bonus.counts = counts;
    for (const key of Object.keys(TRAITS)) {
      let active = 0;
      for (const tier of TRAITS[key].tiers) {
        if (counts[key] >= tier.at) {
          tier.apply(bonus);
          active += 1;
        }
      }
      bonus.tiers[key] = active;
    }
    this.bonus = bonus;
    return bonus;
  }

  startRun(bowId = this.progress.equipped) {
    if (!this.progress.isUnlocked(bowId)) bowId = "plain";
    this.clearEntities();
    this.clearPointerTarget();
    this.resetRunStats(bowId);
    this.player.x = this.view.worldW / 2;
    this.player.dir = 1;
    this.fireTimer = 0.25;
    this.state = "playing";
    this.ui.hideOverlay();
    this.ui.showHud(true);
    this.fireTimer = 0.25;
    this.state = "playing";
    this.ui.hideOverlay();
    this.ui.showHud(true);
    this.startWave(1);

    this.audio.startMusic();
    this.audio.sfx("start");
  }

  /** Bank the current run once; quitting or restarting counts too. */
  settleRun() {
    if (this.settled) return 0;
    this.settled = true;
    return this.progress.awardRun({ score: this.score, wave: this.wave, bossIndex: this.bossKills });
  }

  restart() {
    if (this.state === "playing" || this.state === "paused") {
      const coins = this.settleRun();
      this.startRun(this.progress.equipped);
      if (coins > 0) this.ui.toast(`本局结算 · +${coins} 星屑`);
      return;
    }
    this.startRun(this.progress.equipped);
  }

  /** Use a shop item from the in-battle bar. */
  useItem(id) {
    if (this.state !== "playing") return false;
    const def = ITEM_BY_ID[id];
    if (!def || !(this.items[id] > 0)) return false;
    this.items[id] -= 1;
    if (this.items[id] <= 0) delete this.items[id];
    this.progress.consumeItem(id);
    def.apply(this);
    this.audio.sfx("pick");
    this.ui.toast(`使用 · ${def.name}`);
    this.ui.updateHud(this);
    return true;
  }

  toMenu() {
    let earned = 0;
    if (this.state === "playing" || this.state === "paused") earned = this.settleRun();
    this.state = "menu";
    this.clearEntities();
    this.clearPointerTarget();
    this.resetRunStats(this.progress.equipped);
    this.player.x = this.view.worldW / 2;
    this.audio.stopMusic();
    this.ui.showHud(false);
    this.ui.showHome(earned);
  }

  pause() {
    if (this.state !== "playing") return;
    this.state = "paused";
    this.ui.showPause();
  }

  resume() {
    if (this.state !== "paused") return;
    this.state = "playing";
    this.ui.hideOverlay();
  }

  togglePause() {
    if (this.state === "playing") this.pause();
    else if (this.state === "paused") this.resume();
  }

  /* --------------------------------------------------------------- input */

  setKey(name, down) {
    if (name in this.keys) this.keys[name] = down;
  }

  setPointer(worldX, active) {
    const x = clamp(worldX, 36, this.view.worldW - 36);
    this.pointer.x = x;
    this.pointer.target = x;
    this.pointer.active = active;
  }

  clearPointerTarget() {
    this.pointer.active = false;
    this.pointer.target = null;
  }

  /* ---------------------------------------------------------------- waves */

  startWave(n) {
    this.wave = n;
    this.enemies = [];
    this.projectiles = [];
    this.arrows = [];
    this.spawnQueue = [];
    this.boss = null;
    this.cards = [];
    this.waveTime = 0;
    this.waveDelay = 0;
    this.pendingBoss = false;
    this.waveIsBoss = n % 4 === 0;
    this.waveTotal = 0;

    if (this.waveIsBoss) {
      this.bossIndex += 1;
      this.pendingBoss = true;
      this.waveDelay = 1.4;
      this.waveTotal = 1;
      this.ui.banner(`首领 ${this.bossIndex} · 来袭`, true);
      this.audio.sfx("warn");
    } else {
      const count = Math.min(18, Math.max(4, Math.round((4 + n * 1.15) * this.stats.spawnMul)));
      const kinds = ["slime"];
      if (n >= 2) kinds.push("moth");
      if (n >= 4) kinds.push("guard");
      if (n >= 3) kinds.push("beetle");
      if (n >= 5) kinds.push("raven");
      if (n >= 6) kinds.push("wisp");
      if (n >= 7) kinds.push("lantern");
      let at = 0;
      for (let i = 0; i < count; i++) {
        const kind = kinds[Math.floor(this.rand() * kinds.length) % kinds.length];
        this.spawnQueue.push({
          kind,
          at,
          x: 70 + this.rand() * Math.max(1, this.view.worldW - 140),
        });
        at += 0.24 + this.rand() * 0.26;
      }
      this.waveTotal = count;
    }
    this.ui.updateHud(this);
  }

  spawnEnemy(kind, x, y = -70) {
    const def = ENEMY_DEFS[kind];
    const scale = Math.pow(1.2, this.wave - 1);
    const hp = Math.round(def.hp * scale);
    this.enemies.push({
      id: this.uid++,
      kind,
      x: clamp(x, 40, this.view.worldW - 40),
      y,
      baseX: x,
      r: def.r,
      hp,
      maxHp: hp,
      speed: def.speed * (1 + this.wave * 0.012),
      score: def.score * (1 + this.wave * 0.04),
      vx: this.rand() > 0.5 ? 1 : -1,
      phase: this.rand() * TAU,
      flash: 0,
      slow: 0,
      swordCd: 0,
      dead: false,
    });
  }

  spawnBoss() {
    const def = BOSS_DEFS[(this.bossIndex - 1) % BOSS_DEFS.length];
    const hp = Math.round(560 * Math.pow(1.5, this.bossIndex - 1));
    this.boss = {
      id: this.uid++,
      name: def.name,
      shape: def.shape || "beast",
      color: def.color,
      body: def.body,
      bodyDark: def.bodyDark,
      bodyLight: def.bodyLight,
      x: this.view.worldW / 2,
      y: -190,
      targetY: 340,
      r: 86,
      hp,
      maxHp: hp,
      flash: 0,
      t: 0,
      fireTimer: 1.8,
      summonTimer: 3.6,
      swayDir: 1,
    };
    this.ui.banner(def.name, false);
    this.audio.sfx("boss");
  }

  completeWave() {
    if (this.state !== "playing") return;
    const healed = this.waveIsBoss;
    if (healed) this.hp = Math.min(this.stats.maxHp, this.hp + 20);

    const cards = rollChoices(this, this.rand, 3 + Math.min(2, this.stats.luck || 0), { boss: this.waveIsBoss });
    if (cards.length === 0) {
      // Every upgrade is maxed (or ineligible): never leave the run stuck on
      // an empty choice screen, hand out a supply drop and keep going.
      this.awardFullBuild();
      return;
    }

    this.state = "chest";
    this.cards = cards;
    this.audio.sfx("chest");
    this.ui.showChest(cards, { wave: this.wave, boss: this.waveIsBoss, healed });
  }

  awardFullBuild() {
    const heal = 25;
    const bonus = 250;
    const healedFor = Math.min(heal, Math.max(0, this.stats.maxHp - this.hp));
    this.hp = Math.min(this.stats.maxHp, this.hp + heal);
    this.score += bonus;
    this.state = "playing";
    this.cards = [];
    this.audio.sfx("pick");
    this.ui.hideOverlay();
    this.ui.toast(`强化已满 · +${bonus} 分${healedFor > 0 ? ` · +${Math.round(healedFor)} 生命` : ""}`);
    this.floatText(this.player.x, this.player.y - 130, `满级补给 +${bonus}`, C.gold, 18);
    this.burst(this.player.x, this.player.y - 60, 14, C.gold, 240, 0.6);
    this.startWave(this.wave + 1);
  }

  chooseCard(index) {
    const card = this.cards[index];
    if (!card) return;
    if (this.state !== "chest") return;
    const beforeTiers = { ...this.bonus.tiers };
    card.apply(this);
    this.levels[card.id] = (this.levels[card.id] || 0) + 1;
    const bonus = this.recomputeTraits();
    this.audio.sfx("pick");
    this.state = "playing";
    this.ui.hideOverlay();
    this.ui.toast(`${card.name} · LV ${this.levels[card.id]}`);
    for (const key of Object.keys(TRAITS)) {
      if ((bonus.tiers[key] || 0) > (beforeTiers[key] || 0)) {
        const tier = TRAITS[key].tiers[bonus.tiers[key] - 1];
        this.ui.banner(`${TRAITS[key].name} · ${tier.desc}`, true);
        this.audio.sfx("chest");
      }
    }
    this.startWave(this.wave + 1);
  }

  /* --------------------------------------------------------------- update */

  update(dt) {
    this.bgTime += dt;
    this.shake = Math.max(0, this.shake - dt * 46);
    this.updateParticles(dt);

    if (this.state === "menu") {
      this.time += dt;
      this.updateDemo(dt);
      return;
    }

    if (this.state !== "playing") return;

    this.time += dt;
    this.runTime += dt;
    if (this.rateBoost) {
      this.rateBoost.time -= dt;
      if (this.rateBoost.time <= 0) this.rateBoost = null;
    }
    this.invuln = Math.max(0, this.invuln - dt);
    this.comboT = Math.max(0, this.comboT - dt);
    if (this.comboT <= 0 && this.combo > 0) this.combo = 0;
    this.player.recoil = Math.max(0, this.player.recoil - dt * 6);

    this.updatePlayer(dt);
    this.updateFiring(dt);
    this.updateArrows(dt);
    this.updateEnemies(dt);
    this.updateSwords(dt);
    this.updatePets(dt);
    this.updateProjectiles(dt);
    this.updateWaveFlow(dt);
    this.beams = this.beams.filter((b) => (b.life -= dt) > 0);

    this.ui.updateHud(this);
  }

  updateDemo(dt) {
    const w = this.view.worldW;
    this.player.x = w / 2 + Math.sin(this.time * 0.55) * w * 0.18;
    this.player.dir = Math.cos(this.time * 0.55) >= 0 ? 1 : -1;
    this.player.moving = Math.abs(Math.cos(this.time * 0.55)) > 0.3;
    this.fireTimer -= dt;
    if (this.fireTimer <= 0) {
      this.fireTimer = 0.42;
      this.fireVolley(0.35, true);
    }
    for (const a of this.arrows) {
      a.prevX = a.x;
      a.prevY = a.y;
      a.y += a.vy * dt;
      a.angle = Math.atan2(a.vy, a.vx);
    }
    this.arrows = this.arrows.filter((a) => a.y > -80 && a.life > 0);
  }

  updatePlayer(dt) {
    const p = this.player;
    let dir = 0;
    let moved = false;

    // Pointer / touch: the archer walks to the tapped spot and keeps going
    // after the finger lifts, which makes taps work as well as drags.
    if (this.pointer.target != null) {
      const dx = this.pointer.target - p.x;
      if (Math.abs(dx) < 2) {
        this.pointer.target = null;
      } else {
        dir = Math.sign(dx);
        p.x += dir * Math.min(Math.abs(dx), this.stats.speed * 1.7 * dt);
        moved = true;
      }
    }

    if (!moved) {
      let kdir = 0;
      if (this.keys.left) kdir -= 1;
      if (this.keys.right) kdir += 1;
      if (kdir !== 0) {
        p.x += kdir * this.stats.speed * dt;
        dir = kdir;
      }
    }

    if (dir !== 0) p.dir = dir;
    p.moving = dir !== 0;
    p.x = clamp(p.x, 36, this.view.worldW - 36);
  }

  updateFiring(dt) {
    this.fireTimer -= dt;
    if (this.fireTimer <= 0) {
      this.fireVolley();
      // 苍流锻造：概率追加连发
      if (this.bow === "blue" && this.bowLevel > 0 && this.rand() < 0.15 + 0.1 * this.bowLevel) {
        const extra = this.bowLevel >= 2 ? 2 : 1;
        for (let i = 0; i < extra; i++) this.fireVolley(0.85, false, 20 * (i + 1));
        this.floatText(this.player.x, this.player.y - 150, "连发", "#6ee7ff", 15, 0.5);
      }
      let interval = this.stats.fireInterval / (this.bonus.rateMul || 1);
      if (this.rateBoost) interval /= this.rateBoost.mul;
      this.fireTimer = interval;
      if (this.stats.multishot > 0 && this.rand() < 0.25 * this.stats.multishot) {
        this.fireVolley(1, false, 26);
      }
    }
  }

  fireVolley(damageScale = 1, demo = false, extraOffset = 0) {
    const st = this.stats;
    const bow = BOWS[this.bow];
    const total = Math.max(1, Math.round(st.arrows + (this.bonus.arrowAdd || 0)));
    const rows = clamp(Math.ceil(total / ROW_MAX), 1, 3);
    const perRow = Math.ceil(total / rows);
    const spacing = clamp(30 - total * 0.85, 14, 27) * (1 + 0.18 * (st.wide || 0));
    const speed = 1080;
    const critMul = st.critMul || 2;
    const furyMul = st.fury > 0 && this.hp <= st.maxHp * 0.4 ? 1 + 0.3 * st.fury : 1;
    const comboMul = st.combo > 0 ? 1 + Math.min(0.6, Math.floor(this.combo / 10) * 0.06 * st.combo) : 1;
    if (!demo) this.volleyCount += 1;

    for (let r = 0; r < rows; r++) {
      for (let i = 0; i < perRow; i++) {
        const idx = r * perRow + i;
        if (idx >= total) break;
        if (demo && idx > 6) continue;
        const x = this.player.x + (i - (perRow - 1) / 2) * spacing;
        const y = this.player.y - 96 - r * 18 - extraOffset;
        const kinds = [];
    if (st.burn > 0) kinds.push("fire");
    if (st.slow > 0) kinds.push("frost");
    if (st.chain > 0) kinds.push("chain");
    if (st.split3 > 0) kinds.push("split");
    const crit = this.rand() < st.crit + (this.bonus.critAdd || 0);
        const dmg = st.damage * damageScale * furyMul * comboMul * (this.bonus.dmgMul || 1) * (crit ? critMul : 1);
        this.arrows.push({
          id: this.uid++,
          x,
          prevX: x,
          y,
          prevY: y,
          vx: (this.rand() - 0.5) * 14,
          vy: -speed,
          angle: -Math.PI / 2,
          length: 19,
          width: 2.6,
          color: demo ? rgba(bow.color, 0.9) : bow.color,
          dmg,
          crit,
          pierce: st.pierce,
          homing: st.homing,
          split: st.split,
          explode: st.explode,
          slow: st.slow,
          burn: st.burn,
          chain: st.chain,
          split3: st.split3,
          hits: new Set(),
          life: 2.4,
          glow: true,
          source: "bow",
          kind: kinds[0] || "base",
          kinds,
        });
      }
    }

    // 狙击：每 5 次齐射追加一支粗大的穿透箭
    if (!demo && st.snipe > 0 && this.volleyCount % 5 === 0) {
      const x = this.player.x;
      const y = this.player.y - 120 - extraOffset;
      this.arrows.push({
        id: this.uid++,
        x,
        prevX: x,
        y,
        prevY: y,
        vx: 0,
        vy: -1200,
        angle: -Math.PI / 2,
        length: 34,
        width: 5.4,
        color: C.goldSoft,
        dmg: st.damage * 4 * furyMul * st.snipe * (this.bonus.dmgMul || 1),
        crit: false,
        pierce: 3 + st.pierce,
        homing: false,
        split: false,
        explode: st.explode,
        slow: st.slow,
        hits: new Set(),
        life: 2.4,
        glow: true,
        source: "snipe",
      });
      this.floatText(x, y - 22, "狙击", C.gold, 15, 0.6);
    }

    // 两翼齐射
    if (!demo && st.wingshot > 0 && this.volleyCount % 6 === 0) {
      const count = Math.max(1, Math.ceil(total / 2));
      const scale = 0.4 + 0.1 * st.wingshot;
      this.fireAngled(-0.5, count, scale);
      this.fireAngled(0.5, count, scale);
    }

    if (!demo) {
      this.player.recoil = 1;
      this.audio.sfx("bow");
    }
  }

  /** A half-row of arrows fired at an angle (used by 两翼齐射). */
  fireAngled(offset, count, damageScale) {
    const st = this.stats;
    const a0 = -Math.PI / 2 + offset;
    const perp = a0 + Math.PI / 2;
    const spacing = 24;
    for (let i = 0; i < count; i++) {
      const off = (i - (count - 1) / 2) * spacing;
      const x = this.player.x + Math.cos(perp) * off;
      const y = this.player.y - 96 + Math.sin(perp) * off;
      this.arrows.push({
        id: this.uid++,
        x,
        prevX: x,
        y,
        prevY: y,
        vx: Math.cos(a0) * 900,
        vy: Math.sin(a0) * 900,
        angle: a0,
        length: 16,
        width: 2.1,
        color: BOWS[this.bow].color,
        dmg: st.damage * damageScale * (this.bonus.dmgMul || 1),
        crit: false,
        pierce: st.pierce,
        homing: false,
        split: false,
        explode: st.explode,
        slow: st.slow,
        burn: st.burn,
        chain: st.chain,
        split3: st.split3,
        hits: new Set(),
        life: 2.2,
        glow: true,
        source: "wing",
        kind: "base",
        kinds: [],
      });
    }
  }

  updateArrows(dt) {
    const out = [];
    for (const a of this.arrows) {
      a.life -= dt;
      a.prevX = a.x;
      a.prevY = a.y;

      if (a.homing) {
        const target = this.nearestEnemy(a.x, a.y, 300);
        if (target) {
          const desired = Math.atan2(target.y - a.y, target.x - a.x);
          const current = Math.atan2(a.vy, a.vx);
          let diff = desired - current;
          while (diff > Math.PI) diff -= TAU;
          while (diff < -Math.PI) diff += TAU;
          const turn = clamp(diff, -2.6 * dt, 2.6 * dt);
          const speed = Math.hypot(a.vx, a.vy);
          const na = current + turn;
          a.vx = Math.cos(na) * speed;
          a.vy = Math.sin(na) * speed;
        }
      }

      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.angle = Math.atan2(a.vy, a.vx);

      // 回弹箭：飞到顶部后折回
      if (a.y < -50 && this.stats.bounce > 0 && !a.bounced) {
        a.bounced = true;
        a.vy = Math.abs(a.vy) * 0.85;
        a.vx *= 0.5;
        a.dmg *= 0.7;
        a.y = -50;
        this.burst(a.x, -50, 4, a.color, 120, 0.3);
      }

      if (a.y < -70 || a.x < -40 || a.x > this.view.worldW + 40 || a.life <= 0) continue;

      // vs enemies
      let consumed = false;
      for (const e of this.enemies) {
        if (e.dead || a.hits.has(e.id)) continue;
        if (segCircle(a.prevX, a.prevY, a.x, a.y, e.x, e.y, e.r + 6)) {
          a.hits.add(e.id);
          this.hitEnemy(e, a.dmg, a);
          this.applyArrowEffects(a, e);
          if (a.pierce > 0) {
            a.pierce -= 1;
            if (this.stats.pierceramp > 0) a.dmg *= 1 + 0.15 * this.stats.pierceramp;
          } else {
            consumed = true;
            break;
          }
        }
      }

      // vs boss: an arrow hits the same boss only once, and the boss absorbs it
      if (!consumed && this.boss) {
        const b = this.boss;
        if (!a.hits.has(b.id) && segCircle(a.prevX, a.prevY, a.x, a.y, b.x, b.y, b.r)) {
          a.hits.add(b.id);
          this.hitBoss(a.dmg, a);
          this.applyArrowEffects(a, b);
          consumed = true;
        }
      }

      if (!consumed) out.push(a);
    }
    this.arrows = out;
    this.enemies = this.enemies.filter((e) => !e.dead);
  }

  applyArrowEffects(a, target) {
    const x = a.x;
    const y = a.y;
    this.burst(x, y, 4, a.color, 140, 0.3);

    // 赤羽锻造：命中爆炸
    if (this.bow === "red" && this.bowLevel > 0 && target) {
      const radius = 34 + 14 * this.bowLevel;
      const dmg = a.dmg * (0.1 + 0.1 * this.bowLevel);
      this.ring(x, y, radius, "#ff7a3b");
      for (const other of this.enemies) {
        if (other.dead || other === target) continue;
        if (Math.hypot(other.x - x, other.y - y) < radius + other.r) {
          this.hitEnemy(other, dmg, { crit: false, source: "explode" });
        }
      }
      if (this.boss && target !== this.boss && Math.hypot(this.boss.x - x, this.boss.y - y) < radius + this.boss.r) {
        this.hitBoss(dmg, { crit: false });
      }
    }

    // 夜弦锻造：命中概率分裂追踪子箭
    if (this.bow === "violet" && this.bowLevel > 0 && target && this.rand() < 0.15 + 0.1 * this.bowLevel) {
      const n = this.bowLevel >= 3 ? 3 : 2;
      for (let i = 0; i < n; i++) {
        const ang = -Math.PI / 2 + (i - (n - 1) / 2) * 0.5;
        this.arrows.push({
          id: this.uid++,
          x,
          prevX: x,
          y,
          prevY: y,
          vx: Math.cos(ang) * 780,
          vy: Math.sin(ang) * 780,
          angle: ang,
          length: 12,
          width: 1.6,
          color: BOWS.violet.color,
          dmg: a.dmg * 0.4,
          crit: false,
          pierce: 0,
          homing: true,
          split: false,
          explode: 0,
          slow: 0,
          burn: 0,
          chain: 0,
          split3: 0,
          hits: new Set(),
          life: 1.4,
          glow: true,
          source: "evo",
          kind: "split",
          kinds: [],
        });
      }
    }

    if (a.explode > 0) {
      const radius = 58 + a.explode * 22;
      this.ring(x, y, radius, "#ffb347");
      for (const e of this.enemies) {
        if (e.dead || e === target) continue;
        const d = Math.hypot(e.x - x, e.y - y);
        if (d < radius + e.r) {
          this.hitEnemy(e, a.dmg * 0.6 * (1 - d / (radius * 2)), { crit: false, source: "explode" });
        }
      }
      this.audio.sfx("boom");
    }

    if (a.slow > 0 && target && target.hp > 0) target.slow = 1.6;

    // 元素箭的命中表现（纯视觉，效果仍由上面的机制决定）
    const elements = a.kinds || (a.kind && a.kind !== "base" ? [a.kind] : []);
    if (elements.includes("fire")) {
      this.burst(x, y, 9, "#ff6a3c", 230, 0.45);
      this.ring(x, y, 34, "#ff9a5c");
    }
    if (elements.includes("frost")) {
      this.burst(x, y, 7, "#cfeaff", 150, 0.35);
      for (let i = 0; i < 3; i++) {
        this.particles.push({
          kind: "shard", x, y,
          vx: (this.rand() - 0.5) * 90, vy: -40 - this.rand() * 70,
          rot: this.rand() * 6, life: 0.5, maxLife: 0.5,
          size: 3 + this.rand() * 2, color: "#bfe9ff",
        });
      }
    }
    if (elements.includes("split")) {
      this.burst(x, y, 6, "#c9a8ff", 180, 0.4);
    }

    // 烈焰箭：点燃持续伤害（对首领无效）
    if (a.burn > 0 && target && target !== this.boss && target.hp > 0) {
      target.dot = { dps: this.stats.damage * 0.4 * a.burn, time: 2, color: "#ff9a5c" };
    }

    // 雷弧箭：向附近另一名敌人弹射
    if (a.chain > 0 && target) {
      const other = this.nearestEnemyOther(target.x, target.y, 170, target);
      if (other) {
        this.hitEnemy(other, a.dmg * 0.5 * a.chain, { crit: false, source: "chain" });
        this.particles.push({
          kind: "arc",
          x: target.x,
          y: target.y,
          x2: other.x,
          y2: other.y,
          life: 0.18,
          maxLife: 0.18,
          size: 2.4,
          color: "#6ee7ff",
        });
      }
    }

    // 裂空箭：命中后概率分裂
    if (a.split3 > 0 && target && this.rand() < 0.25 * a.split3) {
      for (const side of [-1, 0, 1]) {
        const ang = -Math.PI / 2 + side * 0.5;
        this.arrows.push({
          id: this.uid++,
          x: target.x,
          prevX: target.x,
          y: target.y,
          prevY: target.y,
          vx: Math.cos(ang) * 820,
          vy: Math.sin(ang) * 820,
          angle: ang,
          length: 13,
          width: 1.7,
          color: "#9df6ff",
          dmg: a.dmg * 0.35,
          crit: false,
          pierce: 0,
          homing: false,
          split: false,
          explode: 0,
          slow: 0,
          burn: 0,
          chain: 0,
          split3: 0,
          hits: new Set(),
          life: 1.0,
          glow: true,
          source: "split3",
        });
      }
    }
  }

  hitEnemy(e, dmg, a) {
    if (e.dead) return;
    let final = dmg;
    if (e.kind === "guard" && this.stats.armor > 0) final *= 1 + 0.25 * this.stats.armor;
    e.hp -= final;
    e.flash = 0.07;
    e.dmgAcc = (e.dmgAcc || 0) + final;
    e.dmgCrit = !!e.dmgCrit || !!(a && a.crit);
    e.dmgT = e.dmgT == null ? 0.16 : e.dmgT;

    if (this.stats.knock > 0 && !(e.knockCd > 0)) {
      e.y = Math.max(-40, e.y - 9 * this.stats.knock);
      e.knockCd = 0.25;
    }

    if (this.stats.execute > 0 && e.hp > 0 && e.hp < e.maxHp * 0.15) {
      e.hp = 0;
      this.floatText(e.x, e.y - e.r - 24, "斩杀", C.rose, 17, 0.7);
    }
    if (a && a.crit) this.burst(e.x, e.y, 7, C.gold, 200, 0.4);
    if (e.hp <= 0) this.killEnemy(e, a);
  }

  /** One readable damage number per target, aggregated over a short window. */
  flushDamage(target, force = false) {
    if (!target || !(target.dmgAcc > 0)) return;
    if (!force && (target.dmgT || 0) > 0) return;
    const crit = !!target.dmgCrit;
    this.floatText(
      target.x + (this.rand() - 0.5) * 16,
      target.y - (target.r || 50) - 6,
      `${crit ? "暴击 " : ""}${Math.round(target.dmgAcc)}`,
      crit ? C.gold : "#fdf3e0",
      crit ? 19 : 13,
      crit ? 0.85 : 0.55
    );
    if (crit) this.burst(target.x, target.y, 4, C.gold, 150, 0.3);
    target.dmgAcc = 0;
    target.dmgCrit = false;
    target.dmgT = 0.16;
  }

  killEnemy(e, a) {
    if (e.dead) return;
    this.flushDamage(e, true);
    e.dead = true;
    this.kills += 1;
    this.combo += 1;
    this.comboT = 2.4;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.addScore(e.score);
    this.burst(e.x, e.y, 12, "#ffd9a0", 220, 0.5);
    this.burst(e.x, e.y, 6, "#ffffff", 120, 0.3);
    this.ring(e.x, e.y, 34, rgba(C.gold, 0.6));
    this.audio.sfx("kill");

    // 溢流：过量伤害炸开
    const overflow = Math.max(0, -e.hp);
    if (this.stats.overkill > 0 && overflow > 0.5) {
      const radius = 80;
      this.ring(e.x, e.y, radius, "#ffb347");
      for (const other of this.enemies) {
        if (other.dead) continue;
        if (Math.hypot(other.x - e.x, other.y - e.y) < radius + other.r) {
          this.hitEnemy(other, overflow * 1.5, { crit: false, source: "overkill" });
        }
      }
      if (this.boss && Math.hypot(this.boss.x - e.x, this.boss.y - e.y) < radius + this.boss.r) {
        this.hitBoss(overflow * 1.5, { crit: false });
      }
    }

    // 霜环：周期性减速全场
    if (this.stats.nova > 0 && this.time >= (this.novaReady || 0)) {
      this.novaReady = this.time + Math.max(4, 9 - this.stats.nova);
      this.ring(e.x, e.y, 260, "#bfe9ff");
      for (const other of this.enemies) {
        if (other.dead) continue;
        if (Math.hypot(other.x - e.x, other.y - e.y) < 300) other.slow = Math.max(other.slow, 1.2);
      }
    }

    // 连锁爆破：被爆炸炸死的敌人再炸一次
    if (this.stats.chainboom > 0 && a && a.source === "explode") {
      const radius = 70;
      const dmg = Math.max(20, e.maxHp * 0.3);
      this.ring(e.x, e.y, radius, "#ff9a5c");
      for (const other of this.enemies) {
        if (other.dead) continue;
        if (Math.hypot(other.x - e.x, other.y - e.y) < radius + other.r) {
          this.hitEnemy(other, dmg, { crit: false, source: "explode2" });
        }
      }
    }

    const lifesteal = this.stats.lifesteal + (this.bonus.lifestealAdd || 0);
    if (lifesteal > 0) {
      const heal = this.stats.maxHp * lifesteal;
      this.hp = Math.min(this.stats.maxHp, this.hp + heal);
    }

    if (a && a.split) {
      for (const side of [-1, 1]) {
        const ang = -Math.PI / 2 + side * 0.5;
        this.arrows.push({
          id: this.uid++,
          x: e.x,
          prevX: e.x,
          y: e.y,
          prevY: e.y,
          vx: Math.cos(ang) * 800,
          vy: Math.sin(ang) * 800,
          angle: ang,
          length: 13,
          width: 1.8,
          color: BOWS.violet.color,
          dmg: a.dmg * 0.45,
          crit: false,
          pierce: 0,
          homing: true,
          split: false,
          explode: 0,
          slow: 0,
          hits: new Set(),
          life: 1.2,
          glow: false,
          source: "split",
        });
      }
    }

    // 回响之箭：击杀时有概率原地再射出两支小箭
    if (this.stats.echo > 0 && this.rand() < 0.3 * this.stats.echo) {
      for (const side of [-1, 1]) {
        const ang = -Math.PI / 2 + side * 0.22;
        this.arrows.push({
          id: this.uid++,
          x: e.x,
          prevX: e.x,
          y: e.y,
          prevY: e.y,
          vx: Math.cos(ang) * 820,
          vy: Math.sin(ang) * 820,
          angle: ang,
          length: 14,
          width: 1.9,
          color: C.goldSoft,
          dmg: this.stats.damage * 0.45,
          crit: false,
          pierce: 0,
          homing: this.stats.homing,
          split: false,
          explode: 0,
          slow: 0,
          hits: new Set(),
          life: 1.3,
          glow: true,
          source: "echo",
        });
      }
    }
  }

  addScore(base) {
    const mult = 1 + Math.min(4, this.combo * 0.08);
    this.score += Math.round(base * mult * this.stats.scoreMul);
  }

  hitBoss(dmg, a) {
    const b = this.boss;
    if (!b) return;
    let final = dmg;
    if (this.stats.armor > 0) final *= 1 + 0.25 * this.stats.armor;
    b.hp -= final;
    b.flash = 0.06;
    b.dmgAcc = (b.dmgAcc || 0) + final;
    b.dmgCrit = !!b.dmgCrit || !!(a && a.crit);
    b.dmgT = b.dmgT == null ? 0.16 : b.dmgT;
    if (a && a.crit) this.burst(b.x + (this.rand() - 0.5) * 60, b.y - 20, 5, C.gold, 180, 0.35);
    if (b.hp <= 0) this.killBoss();
  }

  killBoss() {
    const b = this.boss;
    if (!b) return;
    this.boss = null;
    this.bossKills += 1;
    this.addScore(500 + 120 * (this.bossIndex - 1));
    this.burst(b.x, b.y, 46, b.color, 420, 0.9);
    this.burst(b.x, b.y, 26, "#fff3d0", 300, 0.7);
    for (let i = 0; i < 3; i++) this.ring(b.x, b.y, 90 + i * 70, b.color);
    this.floatText(b.x, b.y - 60, `+${500 + 120 * (this.bossIndex - 1)}`, C.gold, 24);
    this.shake = 18;
    this.audio.sfx("bossdown");

    // leftover minions scatter
    for (const e of this.enemies) {
      e.dead = true;
      this.burst(e.x, e.y, 8, "#ffd9a0", 200, 0.5);
      this.addScore(e.score);
    }
    this.enemies = [];
  }

  updateEnemies(dt) {
    const t = this.time;
    this.frameLeak = 0;
    this.frameLeakCount = 0;
    for (const e of this.enemies) {
      if (e.dead) continue;
      e.flash = Math.max(0, e.flash - dt);
      e.slow = Math.max(0, e.slow - dt);
      e.swordCd = Math.max(0, e.swordCd - dt);
      e.knockCd = Math.max(0, (e.knockCd || 0) - dt);
      e.dmgT = (e.dmgT || 0) - dt;
      if (e.dmgAcc > 0) this.flushDamage(e);

      if (e.dot) {
        e.dot.time -= dt;
        if (e.dot.time <= 0) {
          e.dot = null;
        } else {
          this.hitEnemy(e, e.dot.dps * dt, { crit: false, source: "dot" });
          if (this.rand() < dt * 8) this.burst(e.x, e.y - 6, 1, "#ff9a5c", 70, 0.35);
        }
        if (e.dead) continue;
      }
      const slowFactor = e.slow > 0 ? 0.6 : 1;
      e.y += e.speed * slowFactor * dt;

      if (e.kind === "slime") {
        e.x = e.baseX + Math.sin(t * 1.4 + e.phase) * 16;
      } else if (e.kind === "moth") {
        e.x = e.baseX + Math.sin(t * 2 + e.phase) * 66;
      } else if (e.kind === "beetle") {
        e.x += e.vx * 26 * slowFactor * dt;
        if (e.x < 44 || e.x > this.view.worldW - 44) e.vx *= -1;
      } else if (e.kind === "raven") {
        e.x = e.baseX + Math.sin(t * 3.1 + e.phase) * 112;
      } else if (e.kind === "lantern") {
        e.x = e.baseX + Math.sin(t * 1.1 + e.phase) * 42;
      } else if (e.kind === "guard") {
        e.x += e.vx * 16 * dt;
        if (e.x < 44 || e.x > this.view.worldW - 44) e.vx *= -1;
      } else {
        e.x += e.vx * 120 * slowFactor * dt;
        if (e.x < 44 || e.x > this.view.worldW - 44) e.vx *= -1;
      }
      e.x = clamp(e.x, 26, this.view.worldW - 26);

      // Player contact
      if (this.state === "playing") {
        const dx = e.x - this.player.x;
        const dy = e.y - (this.player.y - 34);
        if (dx * dx + dy * dy < (e.r + PLAYER_R) * (e.r + PLAYER_R)) {
          e.dead = true;
          this.burst(e.x, e.y, 14, e.kind === "guard" ? "#8fb6ff" : "#ff9ad5", 240, 0.5);
          this.hitPlayer(10 + this.wave * 1.4);
        }
      }

      // Reaching the bottom is a leak: it costs health and the enemy climbs
      // back to the top, so a wave can only end by actually killing it.
      if (e.y > PLAYER_Y + 64) this.leakEnemy(e);
    }
    this.enemies = this.enemies.filter((e) => !e.dead);

    // All leaks from this frame land as one hit, so a burst still hurts.
    if (this.frameLeak > 0) {
      const total = this.frameLeak;
      const n = this.frameLeakCount;
      this.frameLeak = 0;
      this.frameLeakCount = 0;
      this.hitPlayer(total, { text: n > 1 ? `漏怪 ×${n} -${Math.round(total)}` : `漏怪 -${Math.round(total)}` });
    }

    // Boss
    const b = this.boss;
    if (b) {
      b.t += dt;
      b.flash = Math.max(0, b.flash - dt);
      b.dmgT = (b.dmgT || 0) - dt;
      if (b.dmgAcc > 0) this.flushDamage(b);
      b.y = lerp(b.y, b.targetY, Math.min(1, dt * 2.4));
      b.x = this.view.worldW / 2 + Math.sin(b.t * 0.75) * this.view.worldW * 0.24;

      b.fireTimer -= dt;
      if (b.fireTimer <= 0 && b.y > 40) {
        b.fireTimer = Math.max(1.1, 1.9 - this.bossIndex * 0.08);
        this.bossVolley(b);
      }
      b.summonTimer -= dt;
      if (b.summonTimer <= 0) {
        b.summonTimer = 5.2;
        for (let i = 0; i < 2; i++) {
          this.spawnEnemy(this.wave >= 6 && i === 0 ? "guard" : "moth", b.x + (i === 0 ? -90 : 90), b.y + 30);
        }
        this.ring(b.x, b.y, 120, b.color);
      }

      const dx = b.x - this.player.x;
      const dy = b.y - (this.player.y - 34);
      if (dx * dx + dy * dy < (b.r * 0.8 + PLAYER_R) * (b.r * 0.8 + PLAYER_R)) {
        this.hitPlayer(22 + this.wave);
      }
    }
  }

  bossVolley(b) {
    // An odd count keeps one beam aimed straight at the player.
    const count = 5 + 2 * Math.min(2, Math.floor(this.bossIndex / 2));
    const base = Math.atan2(this.player.y - 40 - b.y, this.player.x - b.x);
    const spread = 0.17;
    for (let i = 0; i < count; i++) {
      const ang = base + (i - (count - 1) / 2) * spread;
      this.projectiles.push({
        x: b.x + Math.cos(ang) * b.r * 0.6,
        y: b.y + Math.sin(ang) * b.r * 0.6,
        vx: Math.cos(ang) * (290 + this.bossIndex * 12),
        vy: Math.sin(ang) * (290 + this.bossIndex * 12),
        r: 10,
        color: b.color,
        life: 5,
      });
    }
    this.audio.sfx("shot");
  }

  updateSwords(dt) {
    const st = this.stats;
    const swords = st.swords + (this.bonus.swordAdd || 0);
    if (swords <= 0) return;
    this.swordAngle += dt * (2.1 + swords * 0.05);
    const radius = 122;
    for (let i = 0; i < swords; i++) {
      const a = this.swordAngle + (i * TAU) / swords;
      const x = this.player.x + Math.cos(a) * radius;
      const y = this.player.y - 42 + Math.sin(a) * radius * 0.58;
      for (const e of this.enemies) {
        if (e.dead || e.swordCd > 0) continue;
        const dx = e.x - x;
        const dy = e.y - y;
        if (dx * dx + dy * dy < (e.r + 20) * (e.r + 20)) {
          this.hitEnemy(e, st.swordDamage * (this.bonus.swordMul || 1), { crit: false, source: "sword" });
          e.swordCd = 0.42;
          this.burst(x, y, 3, C.cyan, 120, 0.25);
          this.audio.sfx("slash");
        }
      }
      if (this.boss) {
        const dx = this.boss.x - x;
        const dy = this.boss.y - y;
        if (dx * dx + dy * dy < (this.boss.r + 20) * (this.boss.r + 20)) {
          this.hitBoss(st.swordDamage * 0.8 * (this.bonus.swordMul || 1), { crit: false });
          this.burst(x, y, 3, C.cyan, 120, 0.25);
        }
      }
    }
  }

  updatePets(dt) {
    const st = this.stats;
    if (st.dogs > 0) {
      while (this.dogStates.length < st.dogs + 1) {
        this.dogStates.push({ x: this.player.x, y: this.player.y, dir: 1, timer: 0 });
      }
      this.dogStates.length = st.dogs + 1;

      for (let i = 1; i <= st.dogs; i++) {
        const d = this.dogStates[i];
        const tx = this.player.x - this.player.dir * (58 + (i - 1) * 42);
        const ty = this.player.y + 6 - (i - 1) * 4;
        d.x = lerp(d.x, tx, Math.min(1, dt * 6));
        d.y = lerp(d.y, ty, Math.min(1, dt * 6));
        d.dir = this.player.dir;
        d.timer -= dt;
        if (d.timer > 0) continue;

        const foe = this.nearestEnemy(d.x, d.y, 760);
        const targetPoint = foe || this.boss;
        if (!targetPoint) {
          d.timer = 0.25;
          continue;
        }
        d.timer = 0.62;
        const ang = Math.atan2(targetPoint.y - d.y, targetPoint.x - d.x);
        this.arrows.push({
          id: this.uid++,
          x: d.x,
          prevX: d.x,
          y: d.y,
          prevY: d.y,
          vx: Math.cos(ang) * 760,
          vy: Math.sin(ang) * 760,
          angle: ang,
          length: 12,
          width: 1.8,
          color: C.jade,
          dmg: st.damage * 0.55 * (this.bonus.petMul || 1),
          crit: false,
          pierce: 0,
          homing: false,
          split: false,
          explode: 0,
          slow: 0,
          hits: new Set(),
          life: 1.6,
          glow: true,
          source: "dog",
        });
      }
    }

    if (st.dragons > 0) {
      while (this.dragonStates.length < st.dragons) {
        const i = this.dragonStates.length;
        this.dragonStates.push({ trail: [], phase: i * Math.PI, breath: 1.4 + i * 0.9 });
      }
      this.dragonStates.length = st.dragons;

      for (const d of this.dragonStates) {
        const headX = this.player.x + Math.cos(this.time * 0.8 + d.phase) * 155;
        const headY = this.player.y - 400 + Math.sin(this.time * 1.3 + d.phase) * 50;
        d.trail.unshift({ x: headX, y: headY });
        if (d.trail.length > 16) d.trail.length = 16;

        d.breath -= dt;
        if (d.breath <= 0) {
          d.breath = 2.3 / (this.bonus.dragonRate || 1);
          this.dragonBeam(headX, headY);
        }
      }
    }
  }

  /** Dragon breath: a wide column straight up, hits the incoming wave. */
  dragonBeam(x, y) {
    const halfW = 78;
    this.beams.push({ x, y, life: 0.32, maxLife: 0.32 });
    this.burst(x, y, 22, "#9df6ff", 260, 0.6);
    this.ring(x, y, 72, C.cyan);
    for (const e of this.enemies) {
      if (e.dead) continue;
      if (e.y < y + 20 && Math.abs(e.x - x) < halfW + e.r) {
        this.hitEnemy(e, this.stats.damage * 2.8 * (this.bonus.petMul || 1), { crit: false, source: "dragon" });
        e.slow = Math.max(e.slow, 1.2);
      }
    }
    if (this.boss && Math.abs(this.boss.x - x) < halfW + this.boss.r) {
      this.hitBoss(this.stats.damage * 2.4 * (this.bonus.petMul || 1), { crit: false });
    }
    this.audio.sfx("breath");
  }

  updateProjectiles(dt) {
    const out = [];
    for (const p of this.projectiles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0 || p.y > WORLD_H + 40 || p.x < -40 || p.x > this.view.worldW + 40) continue;
      const dx = p.x - this.player.x;
      const dy = p.y - (this.player.y - 34);
      if (dx * dx + dy * dy < (p.r + PLAYER_R) * (p.r + PLAYER_R)) {
        this.hitPlayer(10 + this.wave * 0.8);
        this.burst(p.x, p.y, 8, p.color, 200, 0.4);
        continue;
      }
      out.push(p);
    }
    this.projectiles = out;
  }

  updateWaveFlow(dt) {
    this.waveTime += dt;

    if (this.pendingBoss) {
      this.waveDelay -= dt;
      if (this.waveDelay <= 0) {
        this.pendingBoss = false;
        this.spawnBoss();
      }
      return;
    }

    while (this.spawnQueue.length && this.spawnQueue[0].at <= this.waveTime) {
      const s = this.spawnQueue.shift();
      this.spawnEnemy(s.kind, s.x);
    }

    if (this.waveIsBoss) {
      if (!this.boss) this.completeWave();
      return;
    }
    if (this.spawnQueue.length === 0 && this.enemies.length === 0) {
      this.completeWave();
    }
  }

  leakEnemy(e) {
    if (e.dead) return;
    this.leaks += 1;
    const dmg = 5 + this.wave * 0.6;
    this.frameLeak = (this.frameLeak || 0) + dmg;
    this.frameLeakCount = (this.frameLeakCount || 0) + 1;
    this.audio.sfx("leak");
    if (this.state !== "playing") {
      e.dead = true;
      return;
    }
    this.burst(Math.min(Math.max(e.x, 60), this.view.worldW - 60), PLAYER_Y + 20, 10, C.rose, 220, 0.45);
    this.shake = Math.max(this.shake, 5);
    e.leaked = (e.leaked || 0) + 1;
    e.x = 60 + this.rand() * Math.max(1, this.view.worldW - 120);
    e.baseX = e.x;
    e.y = -90 - this.rand() * 130;
    e.phase = this.rand() * TAU;
  }

  hitPlayer(dmg, opts = {}) {
    if (this.state !== "playing" || this.invuln > 0) return;
    if (this.stats.shield > 0) {
      this.stats.shield -= 1;
      this.invuln = 0.6;
      this.ring(this.player.x, this.player.y - 40, 70, C.cyan);
      this.audio.sfx("shield");
      this.floatText(this.player.x, this.player.y - 110, "护盾格挡", C.cyan, 16);
      return;
    }
    this.hp -= dmg * (this.stats.damageTaken || 1) * (this.bonus.damageTakenMul || 1);
    this.invuln = 1.0;
    this.shake = 12;
    this.combo = 0;
    this.comboT = 0;
    this.burst(this.player.x, this.player.y - 40, 12, C.rose, 240, 0.5);
    this.floatText(this.player.x, this.player.y - 110, opts.text || `-${Math.round(dmg)}`, opts.color || C.rose, opts.size || 18);
    this.audio.sfx("hurt");
    if (this.hp <= 0) {
      this.hp = 0;
      this.endRun();
    }
  }

  endRun() {
    this.state = "over";
    const newBest = this.score > this.progress.best;
    this.audio.stopMusic();
    this.audio.sfx("lose");
    const coins = this.settleRun();
    this.settleNext = "home";
    this.ui.showGameOver(this.settlementPayload(coins, newBest));
  }

  /** Leaving a run always goes through the settlement screen.
   *  next: "home" | "restart" — what the 继续 button does afterwards. */
  quitToSettlement(next = "home") {
    if (this.state !== "playing" && this.state !== "paused") return;
    const newBest = this.score > this.progress.best;
    const coins = this.settleRun();
    this.state = "over";
    this.settleNext = next;
    this.audio.stopMusic();
    this.audio.sfx("pick");
    this.ui.showGameOver(this.settlementPayload(coins, newBest, { quit: true, next }));
  }

  settlementPayload(coins, newBest, extra = {}) {
    const reward = runRewardParts({ score: this.score, wave: this.wave, bossIndex: this.bossKills });
    return {
      score: this.score,
      wave: this.wave,
      kills: this.kills,
      best: this.progress.best,
      newBest,
      coins,
      totalCoins: this.progress.coins,
      canUnlock: this.progress.nextLockedBow(),
      bow: BOWS[this.bow],
      duration: this.runTime,
      leaks: this.leaks,
      bossKills: this.bossKills,
      maxCombo: this.maxCombo,
      traits: this.bonus ? this.bonus.counts : null,
      reward,
      grade: this.grade(),
      build: this.buildSummary(6),
      quit: !!extra.quit,
      next: extra.next || "home",
      stats: {
        arrows: Math.round(this.stats.arrows),
        damage: Math.round(this.stats.damage * 10) / 10,
        rate: 1 / this.stats.fireInterval,
        crit: this.stats.crit,
        pierce: this.stats.pierce,
        maxHp: Math.round(this.stats.maxHp),
      },
    };
  }

  grade() {
    const s = this.score;
    const w = this.wave;
    if (s >= 5000 || w >= 15) return "S";
    if (s >= 2500 || w >= 10) return "A";
    if (s >= 1000 || w >= 6) return "B";
    return "C";
  }

  buildSummary(max = 8) {
    const rows = [];
    for (const [id, level] of Object.entries(this.levels)) {
      if (!level) continue;
      const u = upgradeById(id);
      if (!u || u.consumable) continue;
      rows.push({ id, name: u.name, icon: u.icon, level, rarity: u.rarity, trait: u.trait });
    }
    rows.sort((a, b) => b.level - a.level || a.name.localeCompare(b.name));
    return rows.slice(0, max);
  }

  /* ------------------------------------------------------------- entities */

  nearestEnemyOther(x, y, maxDist, exclude) {
    let best = null;
    let bestD = maxDist * maxDist;
    for (const e of this.enemies) {
      if (e.dead || e === exclude) continue;
      const d = (e.x - x) * (e.x - x) + (e.y - y) * (e.y - y);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    return best;
  }

  nearestEnemy(x, y, maxDist) {
    let best = null;
    let bestD = maxDist * maxDist;
    for (const e of this.enemies) {
      if (e.dead) continue;
      const d = (e.x - x) * (e.x - x) + (e.y - y) * (e.y - y);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    return best;
  }

  burst(x, y, count, color, speed = 200, life = 0.45) {
    for (let i = 0; i < count; i++) {
      const a = this.rand() * TAU;
      const v = speed * (0.35 + this.rand() * 0.8);
      this.particles.push({
        kind: "spark",
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: life * (0.6 + this.rand() * 0.6),
        maxLife: life,
        size: 1.6 + this.rand() * 2.6,
        color,
      });
    }
    this.trimParticles();
  }

  ring(x, y, radius, color) {
    this.particles.push({
      kind: "ring",
      x,
      y,
      vx: 0,
      vy: 0,
      life: 0.5,
      maxLife: 0.5,
      size: radius,
      color,
    });
    this.trimParticles();
  }

  floatText(x, y, str, color, size = 16, life = 0.9) {
    this.particles.push({
      kind: "text",
      x,
      y,
      vx: (this.rand() - 0.5) * 20,
      vy: -70,
      life,
      maxLife: life,
      size,
      color,
      text: str,
    });
    this.trimParticles();
  }

  trimParticles() {
    if (this.particles.length > 620) this.particles.splice(0, this.particles.length - 620);
  }

  updateParticles(dt) {
    const out = [];
    for (const p of this.particles) {
      p.life -= dt;
      if (p.life <= 0) continue;
      if (p.kind === "text") {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 40 * dt;
      } else if (p.kind !== "ring") {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 1 - 2.4 * dt;
        p.vy = p.vy * (1 - 2.4 * dt) + 120 * dt;
      }
      out.push(p);
    }
    this.particles = out;
  }

  /* --------------------------------------------------------------- render */

  render() {
    const { ctx, view } = this;
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    ctx.clearRect(0, 0, view.cssW, view.cssH);
    this.bg.draw(ctx, this.bgTime);

    const amp = this.shake;
    const sx = amp > 0.1 ? (Math.random() - 0.5) * amp : 0;
    const sy = amp > 0.1 ? (Math.random() - 0.5) * amp : 0;

    ctx.save();
    ctx.translate(view.originX + sx, view.originY + sy);
    ctx.scale(view.scale, view.scale);
    ctx.save();
    ctx.beginPath();
    ctx.rect(-20, -20, view.worldW + 40, WORLD_H + 40);
    ctx.clip();

    const p = this.player;

    // Light pool under the archer
    S.drawGlow(ctx, p.x, p.y - 16, 170, C.gold, 0.2);

    // Enemies
    for (const e of this.enemies) S.drawEnemy(ctx, e, this.time);
    if (this.boss) S.drawBoss(ctx, this.boss, this.time);

    // Projectiles
    for (const pr of this.projectiles) S.drawProjectile(ctx, pr, this.time);

    // Pets
    for (const d of this.dragonStates) {
      if (d.trail.length > 1) S.drawDragon(ctx, { trail: d.trail }, this.time);
    }
    if (this.dogStates) {
      for (let i = 1; i < this.dogStates.length; i++) S.drawDog(ctx, this.dogStates[i], this.time);
    }

    // Player
    S.drawArcher(ctx, p, this.time, {
      dir: p.dir,
      moving: p.moving,
      recoil: p.recoil,
      hurt: this.invuln > 0 ? 1 : 0,
      bowColor: BOWS[this.bow].color,
    });

    // Flying swords orbit in front
    if (this.stats.swords > 0) {
      for (let i = 0; i < this.stats.swords; i++) {
        const a = this.swordAngle + (i * TAU) / this.stats.swords;
        S.drawSword(
          ctx,
          p.x + Math.cos(a) * 122,
          p.y - 42 + Math.sin(a) * 122 * 0.58,
          a + Math.PI / 2,
          C.cyan,
          this.time
        );
      }
    }

    // Arrows last so they read as a bright curtain
    for (const a of this.arrows) S.drawArrow(ctx, a);

    // Dragon breath columns
    if (this.beams.length) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const b of this.beams) {
        const t = Math.max(0, b.life / b.maxLife);
        const w = 86 + 64 * t;
        const grad = ctx.createLinearGradient(0, b.y, 0, 0);
        grad.addColorStop(0, `rgba(157,246,255,${0.6 * t})`);
        grad.addColorStop(0.55, `rgba(110,231,255,${0.3 * t})`);
        grad.addColorStop(1, "rgba(110,231,255,0)");
        ctx.fillStyle = grad;
        ctx.fillRect(b.x - w / 2, 0, w, b.y);
        ctx.fillStyle = `rgba(205,250,255,${0.6 * t})`;
        ctx.fillRect(b.x - 11 * t, 0, 22 * t, b.y);
      }
      ctx.restore();
    }

    // Particles
    for (const pt of this.particles) S.drawParticle(ctx, pt);

    // Boss health bar (world space, below the HUD)
    if (this.boss) {
      const b = this.boss;
      const bw = Math.min(view.worldW * 0.7, 560);
      const bx = (view.worldW - bw) / 2;
      const by = 150;
      const pct = clamp(b.hp / b.maxHp, 0, 1);
      ctx.save();
      ctx.fillStyle = "rgba(8,6,18,0.7)";
      ctx.beginPath();
      ctx.roundRect(bx - 3, by - 3, bw + 6, 16, 9);
      ctx.fill();
      const g = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      g.addColorStop(0, b.color);
      g.addColorStop(1, "#ffb347");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw * pct, 10, 5);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.12)";
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, 5, 3);
      ctx.fill();
      text(ctx, b.name, view.worldW / 2, by - 16, {
        size: 14,
        color: rgba(b.color, 0.95),
        weight: 800,
      });
      text(ctx, `${Math.ceil(b.hp)}`, bx + bw, by - 16, {
        size: 12,
        color: "rgba(255,238,220,0.9)",
        align: "right",
        mono: true,
      });
      ctx.restore();
    }

    // Wave incoming hint in the empty field
    if (this.state === "playing" && this.spawnQueue.length > 0 && this.enemies.length === 0) {
      text(ctx, "箭 雨 将 至", view.worldW / 2, 320, {
        size: 16,
        color: "rgba(180,170,220,0.35)",
        weight: 700,
      });
    }

    ctx.restore();
    ctx.restore();
    this.bg.drawVignette(ctx);
  }

  snapshot() {
    return {
      state: this.state,
      bow: this.bow,
      score: this.score,
      wave: this.wave,
      hp: Math.round(this.hp),
      maxHp: Math.round(this.stats.maxHp),
      combo: this.combo,
      kills: this.kills,
      leaks: this.leaks,
      arrows: this.stats.arrows,
      arrowCount: this.arrows.length,
      enemies: this.enemies.length,
      swords: this.stats.swords,
      dogs: this.stats.dogs,
      dragons: this.stats.dragons,
      shield: this.stats.shield,
      damage: Math.round(this.stats.damage * 10) / 10,
      fireInterval: Math.round(this.stats.fireInterval * 1000) / 1000,
      boss: this.boss ? { hp: Math.round(this.boss.hp), maxHp: this.boss.maxHp, name: this.boss.name } : null,
      cards: this.cards.map((c) => ({ id: c.id, name: c.name, rarity: c.rarity })),
      worldW: this.view.worldW,
      playerX: Math.round(this.player.x),
      playerY: Math.round(this.player.y),
      pointerActive: this.pointer.active,
      best: this.progress.best,
      coins: this.progress.coins,
      equipped: this.progress.equipped,
      unlocked: Object.keys(this.progress.unlocked).filter((id) => this.progress.unlocked[id]),
      perks: { ...this.progress.perks },
      items: { ...this.items },
      traits: this.bonus ? this.bonus.counts : null,
      traitTiers: this.bonus ? this.bonus.tiers : null,
      rateBoost: this.rateBoost ? Math.round(this.rateBoost.time * 10) / 10 : 0,
      bowLevel: this.bowLevel,
    };
  }
}

function segCircle(ax, ay, bx, by, cx, cy, r) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  let t = 0;
  if (len2 > 0.0001) t = ((cx - ax) * dx + (cy - ay) * dy) / len2;
  t = clamp(t, 0, 1);
  const px = ax + dx * t;
  const py = ay + dy * t;
  const ddx = cx - px;
  const ddy = cy - py;
  return ddx * ddx + ddy * ddy <= r * r;
}

export { };

// DOM HUD and screens: home, shop, training, chest, pause, game over.

import { BOWS, TRAITS } from "./upgrades.js";
import { ITEMS, ITEM_BY_ID } from "./items.js";
import { BOW_ORDER, BOW_UNLOCK_COST, PERKS, perkCost } from "./progress.js";

const ICONS = {
  arrows:
    '<path d="M6 20V5m0 0L3 8m3-3 3 3M12 20V5m0 0-3 3m3-3 3 3M18 20V5m0 0-3 3m3-3 3 3"/>',
  damage: '<path d="M12 3l3 7-3 2-3-2z"/><path d="M12 12v9"/><path d="M5 18l14-6" opacity=".5"/>',
  rate: '<path d="M3 8h9a3 3 0 1 0-3-3"/><path d="M3 14h12a3 3 0 1 1-3 3"/><path d="M3 20h6"/>',
  hp: '<path d="M12 20s-7-4.4-7-9a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 4.6-7 9-7 9z"/>',
  pierce: '<path d="M4 12h11"/><path d="M12 7l6 5-6 5"/><circle cx="18" cy="12" r="3" opacity=".55"/>',
  crit: '<path d="M12 3l2.3 5.6L20 10l-4.5 3.9L16.6 20 12 16.8 7.4 20l1.1-6.1L4 10l5.7-1.4z"/>',
  lifesteal: '<path d="M12 3s5 5.6 5 9a5 5 0 0 1-10 0c0-3.4 5-9 5-9z"/><path d="M10 13a2 2 0 0 0 2 2" opacity=".6"/>',
  sword: '<path d="M12 2.5l2.4 3.2v9.3L12 18l-2.4-3V5.7z"/><path d="M7.5 16.5h9"/><path d="M12 18v3.5"/>',
  sworddmg: '<path d="M11 3l2 2.7v8L11 16l-2-2.3V5.7z"/><path d="M7 15h8"/><path d="M11 16.5v3"/><path d="M17 6l1.6-1.6M18 11h2M17 16l1.6 1.6"/>',
  dog: '<ellipse cx="12" cy="15" rx="6" ry="4.4"/><circle cx="7" cy="8" r="2"/><circle cx="12" cy="6" r="2"/><circle cx="17" cy="8" r="2"/><path d="M9.5 15.5h5" opacity=".6"/>',
  shield: '<path d="M12 3l7 2.6v6c0 4.8-3.8 7.9-7 9.4-3.2-1.5-7-4.6-7-9.4v-6z"/><path d="M9.5 12l1.8 1.8 3.4-3.6" opacity=".7"/>',
  dragon:
    '<path d="M4 14c0-4 3-7 7-7 2 0 3 1 4 2l3-2-1 4 2 2-3 1c0 3-2.5 5-5.5 5"/><circle cx="9" cy="11" r="1"/><path d="M7 5l2 3M4 9l3 1"/>',
  explode: '<path d="M12 2l2 4 4-2-1 4 5 2-4 3 2 4-4-1-2 5-2-5-4 1 2-4-4-3 5-2-1-4 4 2z"/>',
  slow: '<path d="M12 2v20M4 7l16 10M20 7L4 17"/><path d="M9 4l3 2 3-2M9 20l3-2 3 2"/>',
  multi: '<path d="M6 21V13m0 0-2 2m2-2 2 2M12 21V13m0 0-2 2m2-2 2 2M18 21V13m0 0-2 2m2-2 2 2"/><path d="M4 7h16" opacity=".5"/>',
  homing: '<circle cx="12" cy="12" r="8" opacity=".5"/><circle cx="12" cy="12" r="3.4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
  greed: '<ellipse cx="9" cy="8" rx="5" ry="3"/><path d="M4 8v3c0 1.7 2.2 3 5 3s5-1.3 5-3V8"/><ellipse cx="15" cy="15" rx="5" ry="3" opacity=".65"/><path d="M10 15v3c0 1.7 2.2 3 5 3s5-1.3 5-3v-3" opacity=".65"/>',
  "bow-plain":
    '<path d="M7 3c5.4 4 5.4 14 0 18"/><path d="M7 3l11 9-11 9" opacity=".4"/><path d="M10 12h9"/><path d="M16 9l3 3-3 3" opacity=".7"/>',
  "bow-red":
    '<path d="M6 3c6 4 6 14 0 18"/><path d="M6 3l13 9-13 9" opacity=".45"/><path d="M9 12h11"/><path d="M17 9l3 3-3 3"/>',
  "bow-blue":
    '<path d="M6 3c6 4 6 14 0 18"/><path d="M6 3l13 9-13 9" opacity=".45"/><path d="M9 12h11"/><path d="M17 9l3 3-3 3"/><path d="M2 7v10" opacity=".5"/>',
  "bow-violet":
    '<path d="M6 3c6 4 6 14 0 18"/><path d="M6 3l13 9-13 9" opacity=".45"/><path d="M9 12h11"/><path d="M17 9l3 3-3 3"/><circle cx="4" cy="12" r="1.4"/>',
  echo: '<path d="M9 21V7m0 0-3 3m3-3 3 3"/><path d="M16 3c3.6 2.2 3.6 8 0 10.2"/><path d="M16 14l-2.4-2.4M16 14l2.4-2.4"/>',
  knock: '<path d="M12 19V6m0 0-4 4m4-4 4 4"/><path d="M4 21h16" opacity=".6"/><path d="M5.5 4.5l2.2 2.2M18.5 4.5l-2.2 2.2"/>',
  armor: '<path d="M12 3l7 2.6v6c0 4.8-3.8 7.9-7 9.4-3.2-1.5-7-4.6-7-9.4v-6z"/><path d="M12 7v10" opacity=".55"/><path d="M8.5 10.5h7"/><path d="M8.5 14h7" opacity=".6"/>',
  critdmg: '<path d="M10 3l1.9 4.6L16.6 9l-3.7 3.2.9 5-3.8-2.6L6.2 17l.9-5L3.4 9l4.7-1.4z"/><path d="M18.5 14v6M15.5 17h6"/>',
  wide: '<path d="M12 20V8m0 0-3 3m3-3 3 3"/><path d="M4 20v-7m0 0-2 2m2-2 2 2M20 20v-7m0 0-2 2m2-2 2 2" opacity=".65"/>',
  swift: '<path d="M3 16c5.2 0 9.2-3.2 12-9.4 1 5.4-2 10.4-7 11.4-2 .4-3 0-5-2z"/><path d="M6 19.5c3-1 5-3 6-6"/>',
  guard: '<path d="M12 2.5l7.5 2.8v6.2c0 5-4 8.2-7.5 9.8-3.5-1.6-7.5-4.8-7.5-9.8V5.3z"/><path d="M12 6.6l4 1.5v4c0 2.7-2.1 4.6-4 5.6-1.9-1-4-2.9-4-5.6v-4z" opacity=".5"/>',
  fury: '<path d="M12 22c4 0 6.5-2.8 6.5-6.2 0-4.5-4.5-6.6-4.5-11.3-2.4 1.6-3.4 4-3.4 6.1-1.1-.5-1.9-1.4-2.3-2.6-1 1.7-2.8 3.9-2.8 7.2C5.5 19 8 22 12 22z"/>',
  snipe: '<path d="M12 22V4m0 0-4 4m4-4 4 4"/><path d="M8.5 12h7" opacity=".6"/><path d="M7 18h10" opacity=".35"/>',
  luck: '<path d="M12 3v6M12 15v6M3 12h6M15 12h6"/><path d="M8 8l2.2 2.2M16 16l-2.2-2.2M16 8l-2.2 2.2M8 16l2.2-2.2"/>',
  bolt: '<path d="M13 2L4.5 14H10l-1 8 8.5-12H12z"/>',
  split: '<path d="M12 21V13"/><path d="M12 13L6 5.5M12 13l6-7.5"/><path d="M6 5.5l2.6.4M6 5.5l.4 2.6M18 5.5l-2.6.4M18 5.5l-.4 2.6"/>',
  bounce: '<path d="M5 21V10a5 5 0 0 1 10 0v7"/><path d="M12 14l3 3 3-3"/>',
  combo: '<path d="M4 6l8 5 8-5"/><path d="M4 12l8 5 8-5"/><path d="M4 18l8 5 8-5" opacity=".55"/>',
  execute: '<circle cx="12" cy="12" r="8" opacity=".5"/><path d="M8 8l8 8M16 8l-8 8"/>',
  chainboom: '<circle cx="8" cy="9" r="4"/><circle cx="16" cy="15" r="4"/><path d="M11 11l2 2"/>',
};

export function icon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${
    ICONS[name] || ICONS.arrows
  }</svg>`;
}

const fmt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
const coin = (n) => `<b class="coin">✦ ${fmt(n)}</b>`;

const formatDuration = (seconds) => {
  const total = Math.max(0, Math.round(seconds || 0));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
};

const RARITY_CLASS = { common: "common", rare: "rare", epic: "epic" };

const ITEM_KEYS = ["medkit", "bounty", "frenzy", "rain"];
const ITEM_KEY_LABEL = { medkit: "Q", bounty: "W", frenzy: "E", rain: "R" };

function buildChip(u) {
  const cls = RARITY_CLASS[u.rarity] || "common";
  return `<span class="build-chip ${cls}">${icon(u.icon)}<span>${u.name}</span><b>×${u.level}</b></span>`;
}

export class Ui {
  constructor() {
    this.overlay = document.getElementById("overlay");
    this.hud = document.getElementById("hud");
    this.el = {
      score: document.getElementById("score"),
      combo: document.getElementById("combo"),
      waveName: document.getElementById("waveName"),
      waveClear: document.getElementById("waveClear"),
      waveBar: document.getElementById("waveBar"),
      hpBar: document.getElementById("hpBar"),
      hpText: document.getElementById("hpText"),
      shieldRow: document.getElementById("shieldRow"),
      bowChip: document.getElementById("bowChip"),
      bowName: document.getElementById("bowName"),
      helperChips: document.getElementById("helperChips"),
      pauseBtn: document.getElementById("pauseBtn"),
      muteBtn: document.getElementById("muteBtn"),
      banner: document.getElementById("banner"),
      toast: document.getElementById("toast"),
      traitbar: document.getElementById("traitbar"),
      itembar: document.getElementById("itembar"),
    };
    this.game = null;
    this.audio = null;
    this.progress = null;
    this.screen = null;
    this.cache = {};
    this.bannerTimer = null;
    this.toastTimer = null;

    this.overlay.addEventListener("click", (e) => this.onOverlayClick(e));
    this.el.itembar.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-item]");
      if (!btn) return;
      this.audio.unlock();
      this.game.useItem(btn.dataset.item);
    });
    this.el.pauseBtn.addEventListener("click", () => this.game && this.game.pause());
    this.el.muteBtn.addEventListener("click", () => this.toggleMute());
  }

  bind(game, audio) {
    this.game = game;
    this.audio = audio;
    this.progress = game.progress;
    this.syncMute();
  }

  /* ------------------------------------------------------------- actions */

  onOverlayClick(e) {
    const card = e.target.closest(".card");
    if (card && this.screen === "chest") {
      this.audio.unlock();
      this.game.chooseCard(Number(card.dataset.index));
      return;
    }

    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    this.audio.unlock();

    switch (btn.dataset.action) {
      case "start-run":
        this.game.startRun(this.progress.equipped);
        break;
      case "restart":
        this.game.restart();
        break;
      case "home":
        if (this.game.state === "paused" || this.game.state === "over") this.game.toMenu();
        else this.showHome();
        break;
      case "menu":
        this.game.toMenu();
        break;
      case "quit":
        this.game.quitToSettlement(btn.dataset.next || "home");
        break;
      case "continue":
        this.continueFromSettlement();
        break;
      case "shop":
        this.showShop();
        break;
      case "shoptab":
        if (!this.shopReady()) break;
        this.shopTab = btn.dataset.tab;
        this.showShop();
        break;
      case "training":
        this.showTraining();
        break;
      case "equip": {
        if (!this.shopReady()) break;
        if (this.progress.equip(btn.dataset.bow)) {
          this.audio.sfx("pick");
          this.showShop();
        }
        break;
      }
      case "unlock": {
        if (!this.shopReady()) break;
        if (this.progress.unlock(btn.dataset.bow)) {
          this.audio.sfx("chest");
          this.showShop();
        } else {
          this.showShop();
        }
        break;
      }
      case "refine": {
        if (!this.shopReady()) break;
        if (this.progress.refineBow(btn.dataset.bow)) {
          this.audio.sfx("chest");
          this.toast("锻造成功");
          this.showShop();
        }
        break;
      }
      case "buyitem": {
        if (!this.shopReady()) break;
        const item = ITEM_BY_ID[btn.dataset.item];
        if (item && this.progress.buyItem(item.id, item.price)) {
          this.audio.sfx("chest");
          this.toast(`已购买 · ${item.name}`);
          this.refreshItemRow(item.id, { busy: true });
          setTimeout(() => {
            if (this.screen === "shop") this.refreshItemRow(item.id);
          }, 240);
        }
        break;
      }
      case "buy": {
        if (this.progress.buyPerk(btn.dataset.perk)) {
          this.audio.sfx("pick");
          this.toast(`${btn.dataset.name || "修行"} 已提升`);
        }
        this.showTraining();
        break;
      }
      case "resume":
        this.game.resume();
        break;
      case "mute":
        this.toggleMute();
        break;
      default:
        break;
    }
  }

  /** 继续 on the settlement page does whatever the player asked for. */
  continueFromSettlement() {
    if (this.game.settleNext === "restart") this.game.restart();
    else this.game.toMenu();
  }

  pick(index) {
    if (this.screen !== "chest") return;
    const cards = this.overlay.querySelectorAll(".card");
    const card = cards[index];
    if (card) {
      this.audio.unlock();
      this.game.chooseCard(Number(card.dataset.index));
    }
  }

  /** Escape / back from a menu sub-screen. Returns true when it handled the key. */
  back() {
    if (this.screen === "shop" || this.screen === "training") {
      this.showHome();
      return true;
    }
    return false;
  }

  /** Shop clicks are debounced so a double click can't buy twice. */
  shopReady() {
    const now = Date.now();
    if (now - (this.shopLock || 0) < 200) return false;
    this.shopLock = now;
    return true;
  }

  /** Update one item row in place instead of re-rendering the whole shop. */
  refreshItemRow(id, opts = {}) {
    const item = ITEM_BY_ID[id];
    const row = this.overlay.querySelector(`[data-shopitem="${id}"]`);
    if (!row || !item) return;
    const owned = this.progress.itemCount(id);
    const h3 = row.querySelector("h3");
    if (h3) {
      let tag = h3.querySelector(".tag");
      if (owned > 0) {
        if (!tag) {
          tag = document.createElement("em");
          tag.className = "tag";
          h3.appendChild(tag);
        }
        tag.textContent = `持有 ${owned}`;
      } else if (tag) {
        tag.remove();
      }
    }
    const btn = row.querySelector(".buy");
    if (btn) {
      const canBuy = this.progress.coins >= item.price;
      btn.className = canBuy ? "buy" : "buy locked";
      btn.disabled = !canBuy || !!opts.busy;
      if (canBuy) btn.dataset.action = "buyitem";
      else btn.removeAttribute("data-action");
      btn.textContent = opts.busy ? "购买中…" : canBuy ? `购买 ✦${item.price}` : `需要 ✦${item.price}`;
    }
    this.refreshShopChrome();
  }

  refreshShopChrome() {
    const p = this.progress;
    const coins = this.overlay.querySelector("[data-coins]");
    if (coins) coins.textContent = `✦ ${fmt(p.coins)}`;
    const tabs = this.overlay.querySelectorAll(".shop-tab");
    if (tabs[0]) tabs[0].textContent = `弓 · ${BOW_ORDER.filter((id) => p.isUnlocked(id)).length}/${BOW_ORDER.length}`;
    if (tabs[1]) tabs[1].textContent = `道具 · ${ITEMS.reduce((n, i) => n + p.itemCount(i.id), 0)}`;
  }

  toggleMute() {
    const muted = this.audio.toggleMute();
    this.syncMute();
    if (this.screen === "home") this.showHome();
    return muted;
  }

  syncMute() {
    const muted = this.audio.muted;
    this.el.muteBtn.textContent = muted ? "✕" : "♪";
    this.el.muteBtn.classList.toggle("off", muted);
  }

  showHud(visible) {
    this.hud.classList.toggle("hidden", !visible);
    this.hud.setAttribute("aria-hidden", visible ? "false" : "true");
  }

  hideOverlay() {
    this.overlay.classList.add("hidden");
    this.overlay.innerHTML = "";
    this.screen = null;
  }

  /* ------------------------------------------------------------- screens */

  showHome(earned = 0) {
    const p = this.progress;
    const bow = BOWS[p.equipped] || BOWS.plain;
    const perkLevels = PERKS.reduce((sum, perk) => sum + p.perkLevel(perk.id), 0);
    const unlockedCount = BOW_ORDER.filter((id) => p.isUnlocked(id)).length;
    this.showHud(false);
    this.screen = "home";
    this.overlay.classList.remove("hidden");
    this.overlay.innerHTML = `
      <div class="screen home">
        <div class="kicker">AUTO · ARCHER · ROGUELIKE</div>
        <h1 class="title">箭射<span class="accent">不止</span></h1>
        <p class="tagline">你只负责左右走位，箭会自己成排射出。<br />清波开箱、叠满箭幕，再挑一个首领来试刀。</p>

        <div class="home-row">
          <button class="home-card" data-action="shop" type="button">
            <span class="home-card-label">当前弓 · ${unlockedCount}/${BOW_ORDER.length} 已解锁${p.bowLevel(p.equipped) ? ` · 锻造 ${p.bowLevel(p.equipped)}` : ""}</span>
            <span class="home-bow">
              <span class="home-bow-icon" style="color:${bow.color}">${icon(bow.icon)}</span>
              <span class="home-bow-body">
                <b>${bow.name}</b>
                <small>${bow.desc}</small>
              </span>
            </span>
            <span class="home-card-go">商城 ›</span>
          </button>

          <button class="home-card" data-action="training" type="button">
            <span class="home-card-label">修行 · 局外成长</span>
            <span class="home-bow">
              <span class="home-bow-icon">${icon("crit")}</span>
              <span class="home-bow-body">
                <b>永久强化 ${perkLevels} 级</b>
                <small>生命 · 箭伤 · 箭数 · 移速 · 得分</small>
              </span>
            </span>
            <span class="home-card-go">提升 ›</span>
          </button>
        </div>

        <button class="primary" data-action="start-run" type="button">开始游戏</button>

        <div class="meta-row">
          <span>最高分 <b>${fmt(p.best)}</b></span>
          <span>最高波次 <b>${p.bestWave}</b></span>
          <span>星屑 ${coin(p.coins)}</span>
          <span>音效 <b>${this.audio.muted ? "关" : "开"}</b></span>
        </div>
        ${earned > 0 ? `<p class="coin-gain">中途退出已结算 · +${fmt(earned)} 星屑</p>` : ""}
        <p class="coin-hint">✦ 星屑：每局结算发放，用来买弓、道具与修行</p>
      </div>
    `;
  }

  showShop() {
    const p = this.progress;
    const bowRows = BOW_ORDER.map((id) => {
      const bow = BOWS[id];
      const unlocked = p.isUnlocked(id);
      const equipped = p.equipped === id;
      const cost = BOW_UNLOCK_COST[id] || 0;
      const lvl = p.bowLevel(id);
      const tiers = bow.refine || [];
      const next = tiers[lvl];
      const pips = tiers.map((_, i) => `<i class="${i < lvl ? "on" : ""}"></i>`).join("");

      const actions = [];
      if (equipped) actions.push('<span class="shop-note">使用中</span>');
      else if (unlocked) actions.push(`<button class="buy" data-action="equip" data-bow="${id}" type="button">装备</button>`);
      else if (p.coins >= cost) actions.push(`<button class="buy" data-action="unlock" data-bow="${id}" type="button">解锁 ✦${cost}</button>`);
      else actions.push(`<button class="buy locked" type="button" disabled>需要 ✦${cost}</button>`);

      if (unlocked) {
        const refineCost = p.bowRefineCost(id);
        if (!next) actions.push('<span class="shop-note">锻造已满</span>');
        else if (p.coins >= refineCost)
          actions.push(`<button class="buy refine" data-action="refine" data-bow="${id}" type="button" title="${next.desc}">锻造 ✦${refineCost}</button>`);
        else actions.push(`<button class="buy locked" type="button" disabled title="${next.desc}">需要 ✦${refineCost}</button>`);
      }

      return `
        <article class="shop-card${equipped ? " equipped" : ""}${unlocked ? "" : " locked"}" style="--accent:${bow.color}">
          <span class="icon">${icon(bow.icon)}</span>
          <div class="shop-body">
            <h3>${bow.name}${equipped ? '<em class="tag">已装备</em>' : ""}${lvl ? `<em class="tag">锻造 ${lvl}</em>` : ""}</h3>
            <p>${unlocked || equipped ? bow.desc : "解锁后才能看到它的手感"}</p>
            ${unlocked ? `<div class="pips">${pips}</div>` : ""}
            <p class="shop-sub">${unlocked ? (next ? `下一级：${next.desc}` : "锻造已满") : bow.tagline}</p>
          </div>
          <div class="shop-actions">${actions.join("")}</div>
        </article>`;
    }).join("");

    const itemRows = ITEMS.map((item) => {
      const owned = p.itemCount(item.id);
      const canBuy = p.coins >= item.price;
      const action = canBuy
        ? `<button class="buy" data-action="buyitem" data-item="${item.id}" type="button">购买 ✦${item.price}</button>`
        : `<button class="buy locked" type="button" disabled>需要 ✦${item.price}</button>`;
      return `
        <article class="shop-card${owned ? " equipped" : ""}" data-shopitem="${item.id}" style="--accent:${item.color}">
          <span class="icon">${icon(item.icon)}</span>
          <div class="shop-body">
            <h3>${item.name}${owned ? `<em class="tag">持有 ${owned}</em>` : ""}</h3>
            <p>${item.desc}</p>
            <p class="shop-sub">${item.tag} · 战斗时从左侧道具栏使用</p>
          </div>
          ${action}
        </article>`;
    }).join("");

    const tab = this.shopTab || "bow";
    const unlockedCount = BOW_ORDER.filter((id) => p.isUnlocked(id)).length;
    this.screen = "shop";
    this.overlay.classList.remove("hidden");
    this.overlay.innerHTML = `
      <div class="screen">
        <div class="panel-title">
          <span class="eyebrow">SHOP</span>
          <h2>商城</h2>
          <p>星屑买弓与一次性道具：弓装备后生效，道具带进战斗手动使用</p>
        </div>
        <div class="shop-tabs">
          <button class="shop-tab${tab === "bow" ? " active" : ""}" data-action="shoptab" data-tab="bow" type="button">弓 · ${unlockedCount}/${BOW_ORDER.length}</button>
          <button class="shop-tab${tab === "item" ? " active" : ""}" data-action="shoptab" data-tab="item" type="button">道具 · ${ITEMS.reduce((n, i) => n + p.itemCount(i.id), 0)}</button>
        </div>
        <div class="shop-list">${tab === "bow" ? bowRows : itemRows}</div>
        <div class="row-buttons"><button class="ghost" data-action="home" type="button">返回主页</button></div>
        <div class="meta-row"><span>持有星屑 <b class="coin" data-coins>✦ ${fmt(p.coins)}</b></span></div>
      </div>
    `;
  }

  showTraining() {
    const p = this.progress;
    const rows = PERKS.map((perk) => {
      const level = p.perkLevel(perk.id);
      const maxed = level >= perk.max;
      const cost = perkCost(perk, level);
      const pips = Array.from({ length: perk.max }, (_, i) => `<i class="${i < level ? "on" : ""}"></i>`).join("");
      let action;
      if (maxed) action = '<span class="shop-note">已满级</span>';
      else if (p.coins >= cost)
        action = `<button class="buy" data-action="buy" data-perk="${perk.id}" data-name="${perk.name}" type="button">升级 ✦${cost}</button>`;
      else action = `<button class="buy locked" type="button" disabled>需要 ✦${cost}</button>`;
      return `
        <article class="shop-card${maxed ? " maxed" : ""}" style="--accent:var(--gold)">
          <span class="icon">${icon(perk.icon)}</span>
          <div class="shop-body">
            <h3>${perk.name}<em class="tag">LV ${level} / ${perk.max}</em></h3>
            <p>${perk.desc}</p>
            <div class="pips">${pips}</div>
          </div>
          ${action}
        </article>`;
    }).join("");

    this.screen = "training";
    this.overlay.classList.remove("hidden");
    this.overlay.innerHTML = `
      <div class="screen">
        <div class="panel-title">
          <span class="eyebrow">TRAINING</span>
          <h2>修行</h2>
          <p>局外永久强化，死亡也不会丢</p>
        </div>
        <div class="shop-list">${rows}</div>
        <div class="row-buttons"><button class="ghost" data-action="home" type="button">返回主页</button></div>
        <div class="meta-row"><span>持有星屑 <b class="coin" data-coins>✦ ${fmt(p.coins)}</b></span></div>
      </div>
    `;
  }

  showChest(cards, meta = {}) {
    this.screen = "chest";
    this.overlay.classList.remove("hidden");
    const eyebrow = meta.boss ? `BOSS CHEST · 第 ${meta.wave} 波` : `CHEST · 第 ${meta.wave} 波`;
    const keys = cards.map((_, i) => i + 1).join(" / ");
    this.overlay.innerHTML = `
      <div class="screen">
        <div class="panel-title">
          <span class="eyebrow">${eyebrow}</span>
          <h2>${meta.boss ? "首领宝箱" : "选择一项强化"}</h2>
          <p>${meta.healed ? "首领倒下，已回复 20 生命 · " : ""}按 ${keys} 或点击卡片</p>
        </div>
        <div class="cards${cards.length > 3 ? ` many cols-${cards.length}` : ""}">${cards
          .map(
            (c, i) => `
          <button class="card rarity-${c.rarity}" data-index="${i}" type="button">
            <span class="rarity">${c.rarityLabel}</span>
            <span class="icon">${icon(c.icon)}</span>
            <span class="name">${c.name}</span>
            <span class="desc">${c.desc}</span>
            <span class="level">${c.consumable ? "一次性 · 立即生效" : c.maxLevel ? `LV ${c.level + 1} / ${c.maxLevel}` : ""}${c.trait ? ` · ${TRAITS[c.trait].name}` : ""}</span>
            <span class="key">${i + 1}</span>
          </button>`
          )
          .join("")}
        </div>
      </div>
    `;
  }

  showPause() {
    const g = this.game;
    const s = g.stats;
    const chips = g
      .buildSummary(10)
      .map((u) => buildChip(u))
      .join("");
    this.screen = "pause";
    this.overlay.classList.remove("hidden");
    this.overlay.innerHTML = `
      <div class="screen">
        <div class="panel-title">
          <span class="eyebrow">PAUSED</span>
          <h2>暂停</h2>
          <p>已行进至第 ${g.wave} 波 · 得分 ${fmt(g.score)}</p>
        </div>
        <div class="build-panel">
          <div class="build-stats">
            <div class="build-stat"><span>箭数</span><b>${Math.round(s.arrows)}</b></div>
            <div class="build-stat"><span>箭伤</span><b>${Math.round(s.damage * 10) / 10}</b></div>
            <div class="build-stat"><span>射速</span><b>${(1 / s.fireInterval).toFixed(1)}<i>/s</i></b></div>
            <div class="build-stat"><span>暴击</span><b>${Math.round(s.crit * 100)}<i>%</i></b></div>
            <div class="build-stat"><span>穿透</span><b>${s.pierce}</b></div>
            <div class="build-stat"><span>生命</span><b>${Math.round(s.maxHp)}</b></div>
          </div>
          <div class="build-chips">
            ${chips || '<span class="build-empty">还没有强化，靠宝箱叠起来</span>'}
          </div>
        </div>
        <div class="trait-panel">${traitRows(g)}</div>
        <div class="pause-actions">
          <button class="primary" data-action="resume" type="button">继续</button>
          <div class="row-buttons">
            <button class="ghost" data-action="quit" data-next="home" type="button">返回主页</button>
            <button class="ghost" data-action="quit" data-next="restart" type="button">重新开始</button>
            <button class="ghost" data-action="mute" type="button">音效：${this.audio.muted ? "关" : "开"}</button>
          </div>
          <p class="settle-note">退出或重开都会先进入本局结算</p>
        </div>
      </div>
    `;
  }

  showGameOver(result) {
    const next = result.canUnlock;
    const canAfford = next && result.totalCoins >= next.cost;
    const chips = (result.build || []).map((u) => buildChip(u)).join("");
    const grade = result.grade || "C";
    const reward = result.reward || { score: 0, wave: 0, boss: 0, total: result.coins };
    const traitsLine = result.traits
      ? Object.entries(result.traits)
          .filter(([, n]) => n > 0)
          .map(([key, n]) => `${TRAITS[key].name} ${n}`)
          .join(" · ")
      : "";
    const goalPct = next ? Math.min(100, Math.round((result.totalCoins / next.cost) * 100)) : 100;
    this.screen = "over";
    this.overlay.classList.remove("hidden");
    this.overlay.innerHTML = `
      <div class="screen settlement">
        <div class="panel-title">
          <span class="eyebrow">RUN SUMMARY</span>
          <h2>本局结算</h2>
          <p>第 ${result.wave} 波 · ${result.bow.name}${result.quit ? " · 中途退出" : ""}</p>
        </div>

        <div class="result-hero">
          <div class="grade grade-${grade}"><span>${grade}</span></div>
          <div class="result-score">
            <span class="label">本局得分</span>
            <b data-count="score">0</b>
            ${result.newBest ? '<em class="new-best">NEW RECORD</em>' : ""}
          </div>
        </div>

        <div class="stat-grid six">
          <div class="stat"><span>波次</span><b>${result.wave}</b></div>
          <div class="stat"><span>击杀</span><b>${fmt(result.kills)}</b></div>
          <div class="stat"><span>时长</span><b>${formatDuration(result.duration)}</b></div>
          <div class="stat"><span>漏怪</span><b>${result.leaks || 0}</b></div>
          <div class="stat"><span>首领</span><b>${result.bossKills || 0}</b></div>
          <div class="stat"><span>最高连击</span><b>${result.maxCombo || 0}</b></div>
        </div>

        <div class="recap">
          <span class="recap-label">本局构筑</span>
          <div class="build-chips">${chips || '<span class="build-empty">没有拿到强化</span>'}</div>
          ${traitsLine ? `<div class="trait-tags">羁绊 · ${traitsLine}</div>` : ""}
        </div>

        <div class="coin-box">
          <div class="coin-line">本局获得 <b class="coin">✦ <span data-count="coins">0</span></b>
            <span class="coin-total">共 ${fmt(result.totalCoins)}</span>
          </div>
          <div class="coin-parts">
            <span>分数 <i>+${reward.score}</i></span>
            <span>波次 <i>+${reward.wave}</i></span>
            <span>首领 <i>+${reward.boss}</i></span>
          </div>
        </div>

        ${next
          ? `<div class="next-goal">
              <div class="goal-head">
                <span>${canAfford ? "现在就能解锁" : "再攒 " + fmt(next.cost - result.totalCoins) + " 星屑解锁"}《${BOWS[next.id].name}》</span>
                <b>${fmt(result.totalCoins)} / ${fmt(next.cost)}</b>
              </div>
              <div class="goal-bar"><i style="width:${goalPct}%"></i></div>
            </div>`
          : '<p class="hint-line">所有弓都已解锁</p>'}

        <div class="row-buttons">
          <button class="primary" data-action="continue" type="button">继续</button>
          <button class="ghost" data-action="restart" type="button">再来一局</button>
        </div>
        <p class="settle-hint">继续 = ${result.next === "restart" ? "重新开始" : "回到主页"} · Enter 继续 · Esc 返回主页</p>
      </div>
    `;
    this.animateCount("score", 0, result.score, 720);
    this.animateCount("coins", 0, result.coins, 560, 160);
  }

  /** Count a number up inside the settlement page. */
  animateCount(key, from, to, duration = 600, delay = 0) {
    const el = this.overlay.querySelector(`[data-count="${key}"]`);
    if (!el) return;
    const startAt = performance.now() + delay;
    const tick = (now) => {
      if (!el.isConnected) return;
      const t = Math.min(1, Math.max(0, (now - startAt) / duration));
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = fmt(from + (to - from) * eased);
      if (t < 1) requestAnimationFrame(tick);
      else el.textContent = fmt(to);
    };
    requestAnimationFrame(tick);
  }

  /* ---------------------------------------------------------- hud & toast */

  banner(str, gold = false) {
    const el = this.el.banner;
    if (!el) return;
    el.textContent = str;
    el.classList.toggle("gold", !!gold);
    el.classList.add("hidden");
    void el.offsetWidth;
    el.classList.remove("hidden");
    if (this.bannerTimer) clearTimeout(this.bannerTimer);
    this.bannerTimer = setTimeout(() => el.classList.add("hidden"), 1500);
  }

  toast(str) {
    const el = this.el.toast;
    if (!el) return;
    el.textContent = str;
    el.classList.remove("hidden");
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => el.classList.add("hidden"), 1400);
  }

  set(key, el, value, prop = "textContent") {
    if (!el || this.cache[key] === value) return;
    this.cache[key] = value;
    if (prop === "style.width") el.style.width = value;
    else el[prop] = value;
  }

  updateHud(game) {
    const g = game;
    this.set("score", this.el.score, fmt(g.score));

    const mult = 1 + Math.min(4, g.combo * 0.08);
    this.set("combo", this.el.combo, `×${mult.toFixed(1)}`);
    if (g.combo >= 3) {
      if (this.el.combo.classList.contains("hidden")) this.el.combo.classList.remove("hidden");
    } else if (!this.el.combo.classList.contains("hidden")) {
      this.el.combo.classList.add("hidden");
    }

    this.set("wave", this.el.waveName, g.waveIsBoss ? "首领战" : `第 ${g.wave} 波`);

    let pct = 0;
    let remainText = "";
    if (g.waveIsBoss) {
      pct = g.boss ? 1 - g.boss.hp / g.boss.maxHp : 1;
      remainText = g.boss ? "首领" : "清空";
    } else {
      const remaining = g.spawnQueue.length + g.enemies.length;
      pct = 1 - remaining / Math.max(1, g.waveTotal);
      remainText = `剩余 ${remaining}`;
    }
    this.set("waveClear", this.el.waveClear, remainText);
    this.set("waveBar", this.el.waveBar, `${Math.round(clamp01(pct) * 100)}%`, "style.width");
    const barBox = this.el.waveBar.parentElement;
    if (barBox) barBox.style.visibility = g.waveIsBoss ? "hidden" : "visible";

    const hpPct = clamp01(g.hp / Math.max(1, g.stats.maxHp));
    this.set("hpBar", this.el.hpBar, `${Math.round(hpPct * 100)}%`, "style.width");
    this.el.hpBar.classList.toggle("low", hpPct < 0.32);
    this.set("hpText", this.el.hpText, `${Math.max(0, Math.round(g.hp))} / ${Math.round(g.stats.maxHp)}`);

    const shield = g.stats.shield;
    if (this.cache.shield !== shield) {
      this.cache.shield = shield;
      this.el.shieldRow.innerHTML = Array.from({ length: shield }, () => '<span class="shield-pip"></span>').join("");
    }

    const bow = g.bow;
    if (this.cache.bow !== bow) {
      this.cache.bow = bow;
      const info = BOWS[bow] || BOWS.plain;
      this.el.bowName.textContent = info.short;
      this.el.bowChip.style.setProperty("--gold", info.color);
      const dot = this.el.bowChip.querySelector(".dot");
      if (dot) {
        dot.style.background = info.color;
        dot.style.color = info.color;
      }
    }

    const helpers = [];
    if (g.stats.swords > 0) helpers.push(`<span class="chip">${icon("sword")}${g.stats.swords + (g.bonus.swordAdd || 0)}</span>`);
    if (g.stats.dogs > 0) helpers.push(`<span class="chip">${icon("dog")}${g.stats.dogs}</span>`);
    if (g.stats.dragons > 0) helpers.push(`<span class="chip">${icon("dragon")}${g.stats.dragons}</span>`);
    if (g.rateBoost) helpers.push(`<span class="chip rage">${icon("rate")}${Math.ceil(g.rateBoost.time)}</span>`);
    if (g.bowLevel > 0) helpers.push(`<span class="chip evo">${icon("crit")}锻造 ${g.bowLevel}</span>`);
    const helperKey = helpers.join("");
    if (this.cache.helpers !== helperKey) {
      this.cache.helpers = helperKey;
      this.el.helperChips.innerHTML = helperKey;
    }

    // Right-edge trait strip
    const counts = g.bonus ? g.bonus.counts : null;
    const traitKey = counts
      ? Object.entries(counts).map(([k, n]) => k + n + (g.bonus.tiers[k] || 0)).join("")
      : "";
    if (this.cache.traits !== traitKey) {
      this.cache.traits = traitKey;
      this.el.traitbar.innerHTML = counts
        ? Object.entries(TRAITS)
            .filter(([key]) => (counts[key] || 0) > 0)
            .map(([key, t]) => {
              const count = counts[key] || 0;
              const tier = g.bonus.tiers[key] || 0;
              const pips = t.tiers.map((x) => `<i class="${count >= x.at ? "on" : ""}"></i>`).join("");
              const active = t.tiers.filter((x) => count >= x.at).map((x) => x.desc).join(" / ");
              return `<span class="traitbar-item${tier ? " active" : ""}" style="--c:${t.color}" title="${t.name} ${count} · ${active || "未激活"}"><span class="tb-icon">${icon(t.icon)}</span><span class="tb-name">${t.name}</span><b>${count}</b><span class="tb-pips">${pips}</span></span>`;
            })
            .join("")
        : "";
    }

    // Left-edge item bar
    const itemRows = Object.entries(g.items || {}).filter(([, n]) => n > 0);
    const itemKey = itemRows.map(([id, n]) => id + n).join("");
    if (this.cache.items !== itemKey) {
      this.cache.items = itemKey;
      itemRows.sort((a, b) => ITEM_KEYS.indexOf(a[0]) - ITEM_KEYS.indexOf(b[0]));
      this.el.itembar.innerHTML = itemRows
        .map(([id, n]) => {
          const def = ITEM_BY_ID[id];
          if (!def) return "";
          const key = ITEM_KEY_LABEL[id] || "";
          return `<button type="button" data-item="${id}" style="--c:${def.color}" title="${def.name} · ${def.desc}（快捷键 ${key}）"><span class="ikey">${key}</span>${icon(def.icon)}<span class="icount">${n}</span></button>`;
        })
        .join("");
    }
  }
}

function traitRows(g) {
  return Object.entries(TRAITS)
    .map(([key, t]) => {
      const count = (g.bonus && g.bonus.counts[key]) || 0;
      const tier = (g.bonus && g.bonus.tiers[key]) || 0;
      const next = t.tiers.find((x) => x.at > count);
      const pips = t.tiers
        .map((x) => `<i class="${count >= x.at ? "on" : ""}"></i>`)
        .join("");
      const status = next ? `再 ${next.at - count} 个 → ${next.desc}` : "已满";
      return `<div class="trait-line${tier ? " active" : ""}" style="--c:${t.color}">
        <span class="trait-badge">${icon(t.icon)}${t.name}</span>
        <b>${count}</b>
        <span class="trait-pips">${pips}</span>
        <span class="trait-next">${status}</span>
      </div>`;
    })
    .join("");
}

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

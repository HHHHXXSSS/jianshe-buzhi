import { Game } from "./game.js";
import { Ui } from "./ui.js";
import { Audio } from "./audio.js";
import { Progress } from "./progress.js";

const progress = new Progress();

const canvas = document.getElementById("stage");
const ui = new Ui();
const audio = new Audio(progress);
const game = new Game(canvas, ui, audio, progress);
ui.bind(game, audio);

// The menu is the entry state; a first resize keeps the canvas crisp.
game.resize();
game.toMenu();

/* ------------------------------------------------------------------ input */

const toWorldX = (clientX) => {
  const rect = canvas.getBoundingClientRect();
  const { originX, scale, worldW } = game.view;
  const x = (clientX - rect.left - originX) / scale;
  return Math.max(0, Math.min(worldW, x));
};

window.addEventListener(
  "keydown",
  (e) => {
    const k = e.key.toLowerCase();
    if (["arrowleft", "a"].includes(k)) {
      game.clearPointerTarget();
      game.setKey("left", true);
      e.preventDefault();
    } else if (["arrowright", "d"].includes(k)) {
      game.clearPointerTarget();
      game.setKey("right", true);
      e.preventDefault();
    } else if (k === "p" || k === "escape") {
      if (game.state === "playing") game.pause();
      else if (game.state === "paused") game.resume();
      else if (game.state === "menu") ui.back();
      else if (game.state === "over") game.toMenu();
      e.preventDefault();
    } else if (k === "m") {
      audio.unlock();
      ui.toggleMute();
    } else if (["q", "w", "e", "r"].includes(k) && game.state === "playing") {
      game.useItem({ q: "medkit", w: "bounty", e: "frenzy", r: "rain" }[k]);
    } else if (["1", "2", "3", "4", "5"].includes(k) && game.state === "chest") {
      ui.pick(Number(k) - 1);
    } else if ((k === " " || k === "enter") && game.state === "menu") {
      audio.unlock();
      if (ui.screen === "home") game.startRun(progress.equipped);
      else ui.back();
      e.preventDefault();
    } else if (k === "enter" && game.state === "over") {
      ui.continueFromSettlement();
    }
    if (k === "arrowleft" || k === "arrowright" || k === " ") e.preventDefault();
    audio.unlock();
  },
  { passive: false }
);

window.addEventListener("keyup", (e) => {
  const k = e.key.toLowerCase();
  if (["arrowleft", "a"].includes(k)) game.setKey("left", false);
  if (["arrowright", "d"].includes(k)) game.setKey("right", false);
});

canvas.addEventListener("pointerdown", (e) => {
  audio.unlock();
  if (game.state !== "playing") return;
  game.setPointer(toWorldX(e.clientX), true);
  try {
    canvas.setPointerCapture(e.pointerId);
  } catch {
    /* capture is best-effort */
  }
});

canvas.addEventListener("pointermove", (e) => {
  if (!game.pointer.active) return;
  game.setPointer(toWorldX(e.clientX), true);
});

const releasePointer = () => {
  game.setPointer(game.pointer.x, false);
};
canvas.addEventListener("pointerup", releasePointer);
canvas.addEventListener("pointercancel", releasePointer);
canvas.addEventListener("pointerleave", releasePointer);

window.addEventListener("blur", () => {
  game.setKey("left", false);
  game.setKey("right", false);
  game.clearPointerTarget();
  if (game.state === "playing") game.pause();
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden && game.state === "playing") game.pause();
});

/* ----------------------------------------------------------------- resize */

let resizeRaf = 0;
const scheduleResize = () => {
  if (resizeRaf) return;
  resizeRaf = requestAnimationFrame(() => {
    resizeRaf = 0;
    game.resize();
  });
};
window.addEventListener("resize", scheduleResize);
if (window.ResizeObserver) {
  new ResizeObserver(scheduleResize).observe(document.getElementById("app"));
}

/* ------------------------------------------------------------- main loop */

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  game.update(dt);
  game.render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

/* --------------------------------------------------------- test bridge */

globalThis.__OHMYGAME_PLAYTEST__ = {
  snapshot: () => game.snapshot(),
  reset: () => {
    game.toMenu();
    game.render();
    return game.snapshot();
  },
  setSeed: (seed) => {
    game.setSeed(seed);
    return game.snapshot();
  },
  step: (ms) => {
    const total = Math.max(0, Math.min(600000, Number(ms) || 0)) / 1000;
    const h = 1 / 60;
    for (let t = 0; t < total; t += h) game.update(h);
    game.render();
    return game.snapshot();
  },
};

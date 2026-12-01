// All game art is drawn procedurally in Canvas 2D: the archer, four enemy
// types, the boss, arrows, flying swords, the hound and the dragon.

import { C, rgba, drawGlow, starPath, text, MONO, FONT, clamp, lerp } from "./theme.js";

const TAU = Math.PI * 2;

/* ------------------------------------------------------------------ player */

export function drawArcher(ctx, p, time, opts = {}) {
  const { dir = 1, moving = false, recoil = 0, hurt = 0, bowColor = C.gold } = opts;
  const bob = Math.sin(time * 6.5) * 2 + (moving ? Math.abs(Math.sin(time * 12)) * 2.2 : 0);
  const sway = Math.sin(time * 1.8) * 1.4;

  ctx.save();
  ctx.translate(p.x, p.y);

  // Ground shadow
  ctx.save();
  ctx.globalAlpha = 0.6;
  ctx.fillStyle = "#050409";
  ctx.beginPath();
  ctx.ellipse(0, 4, 28, 8, 0, 0, TAU);
  ctx.fill();
  ctx.restore();

  ctx.translate(0, bob);
  ctx.scale(dir, 1);

  if (hurt > 0) {
    ctx.save();
    ctx.globalAlpha = 0.5 + 0.35 * Math.sin(time * 40);
    ctx.shadowColor = C.rose;
    ctx.shadowBlur = 22;
  }

  // Scarf trailing behind as a tapered ribbon
  const wave = Math.sin(time * 5) * 5;
  ctx.fillStyle = "#cf3f5c";
  ctx.beginPath();
  ctx.moveTo(-5, -80);
  ctx.quadraticCurveTo(-24, -80 + wave * 0.4, -43, -71 + wave);
  ctx.quadraticCurveTo(-24, -74 + wave * 0.3, -5, -73);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ff8b7c";
  ctx.beginPath();
  ctx.moveTo(-5, -78);
  ctx.quadraticCurveTo(-24, -78 + wave * 0.4, -41, -71 + wave);
  ctx.quadraticCurveTo(-24, -74 + wave * 0.3, -5, -75);
  ctx.closePath();
  ctx.fill();

  // Quiver on the back
  ctx.save();
  ctx.translate(-15, -64);
  ctx.rotate(-0.22);
  ctx.fillStyle = "#241d44";
  ctx.beginPath();
  ctx.roundRect(-6.5, -8, 13, 34, 5);
  ctx.fill();
  ctx.strokeStyle = rgba(C.gold, 0.4);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-6.5, -8, 13, 34, 5);
  ctx.stroke();
  for (let i = -1; i <= 1; i++) {
    ctx.strokeStyle = "#c9a86a";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(i * 3.4, -6);
    ctx.lineTo(i * 4.2, -22);
    ctx.stroke();
    ctx.fillStyle = bowColor;
    ctx.beginPath();
    ctx.moveTo(i * 3 - 3.4, -21);
    ctx.lineTo(i * 4.2, -29);
    ctx.lineTo(i * 3 + 3.4, -20);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Legs
  const stride = moving ? Math.sin(time * 12) * 5 : 0;
  ctx.fillStyle = "#191334";
  ctx.beginPath();
  ctx.roundRect(-12 + stride * 0.45, -26, 10, 27, 4.5);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(3 - stride * 0.45, -26, 10, 27, 4.5);
  ctx.fill();
  ctx.fillStyle = "#2f2759";
  ctx.beginPath();
  ctx.roundRect(-14 + stride * 0.45, -6, 14, 6, 3);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(1 - stride * 0.45, -6, 14, 6, 3);
  ctx.fill();

  // Cloak
  const hem = 2 + Math.sin(time * 3) * 1.4;
  const cloak = ctx.createLinearGradient(-26, -86, 24, 4);
  cloak.addColorStop(0, "#4a3d86");
  cloak.addColorStop(0.45, "#332a63");
  cloak.addColorStop(1, "#1b1638");
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(-16, -78);
  ctx.quadraticCurveTo(-24, -48, -21, hem);
  ctx.quadraticCurveTo(0, hem + 7, 21, hem);
  ctx.quadraticCurveTo(24, -48, 16, -78);
  ctx.quadraticCurveTo(0, -85, -16, -78);
  ctx.closePath();
  ctx.fill();

  // Tabard front panel
  ctx.fillStyle = "#41357a";
  ctx.beginPath();
  ctx.moveTo(-9, -76);
  ctx.quadraticCurveTo(-13, -40, -10, hem - 2);
  ctx.quadraticCurveTo(0, hem + 2, 10, hem - 2);
  ctx.quadraticCurveTo(13, -40, 9, -76);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rgba(C.gold, 0.28);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-9, -74);
  ctx.quadraticCurveTo(-12, -40, -9, hem - 4);
  ctx.stroke();

  // Cloak rim light
  ctx.strokeStyle = rgba(C.gold, 0.4);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(17.5, -78);
  ctx.quadraticCurveTo(27, -46, 23, hem - 1);
  ctx.stroke();

  // Belt
  ctx.fillStyle = "#171231";
  ctx.beginPath();
  ctx.roundRect(-18, -50, 36, 7, 3.5);
  ctx.fill();
  ctx.fillStyle = rgba(bowColor, 0.9);
  ctx.beginPath();
  ctx.arc(0, -46.5, 3.2, 0, TAU);
  ctx.fill();

  // Shoulders
  ctx.fillStyle = "#4c3f8c";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * 15, -76, 7.5, 6, side * 0.3, 0, TAU);
    ctx.fill();
  }

  // Hood
  ctx.fillStyle = "#3d3274";
  ctx.beginPath();
  ctx.moveTo(-17, -78);
  ctx.quadraticCurveTo(-21, -101, -4, -108);
  ctx.quadraticCurveTo(16, -104, 17, -78);
  ctx.quadraticCurveTo(0, -72, -17, -78);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rgba(C.gold, 0.45);
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(3, -107);
  ctx.quadraticCurveTo(17, -100, 16, -79);
  ctx.stroke();
  // Hood point at the back
  ctx.fillStyle = "#2f2660";
  ctx.beginPath();
  ctx.moveTo(-13, -99);
  ctx.quadraticCurveTo(-24, -104, -21, -92);
  ctx.quadraticCurveTo(-18, -92, -13, -95);
  ctx.closePath();
  ctx.fill();

  // Face shadow
  ctx.fillStyle = "#0f0b20";
  ctx.beginPath();
  ctx.ellipse(1, -88, 13, 11.5, 0, 0, TAU);
  ctx.fill();

  // Eyes
  const blink = Math.sin(time * 1.6) > 0.985 ? 0.12 : 1;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.fillStyle = C.gold;
  for (const ex of [-4.5, 5]) {
    ctx.beginPath();
    ctx.ellipse(ex, -89, 2.5, 3.4 * blink, 0, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
  drawGlow(ctx, 0.5, -89, 16, C.gold, 0.24);

  // Bow (vertical recurve on the shooting side)
  const recoilX = recoil * 4;
  ctx.save();
  ctx.translate(24 + recoilX, -58);

  ctx.strokeStyle = "#7a5a24";
  ctx.lineWidth = 5.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-3, -21);
  ctx.quadraticCurveTo(11, 0, -3, 21);
  ctx.stroke();
  ctx.strokeStyle = bowColor;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-3, -21);
  ctx.quadraticCurveTo(10, 0, -3, 21);
  ctx.stroke();

  // Bowstring
  const pull = 2 + recoil * 7;
  ctx.strokeStyle = "rgba(255,248,226,0.7)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-3, -21);
  ctx.lineTo(-3 - pull, 0);
  ctx.lineTo(-3, 21);
  ctx.stroke();

  // Nocked arrow pointing up
  if (recoil < 0.55) {
    ctx.strokeStyle = rgba(bowColor, 0.95);
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-3, -6);
    ctx.lineTo(-3, -40);
    ctx.stroke();
    ctx.fillStyle = "#fff2d0";
    ctx.beginPath();
    ctx.moveTo(-3, -46);
    ctx.lineTo(-6, -38);
    ctx.lineTo(0, -38);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();

  if (hurt > 0) ctx.restore();
  ctx.restore();
}

/* ----------------------------------------------------------------- enemies */

const ENEMY_LOOK = {
  slime: { body: "#5fd39a", dark: "#1f7a54", light: "#b6ffd4", eye: "#0d2b1f" },
  moth: { body: "#b18cff", dark: "#5a3b9e", light: "#efe0ff", eye: "#22103f" },
  guard: { body: "#7fa6f0", dark: "#2c437a", light: "#cfe0ff", eye: "#ff9a5c" },
  wisp: { body: "#ff9ad5", dark: "#a83c74", light: "#ffe3f3", eye: "#3d0c26" },
  beetle: { body: "#7d8ce0", dark: "#2d3358", light: "#d3dcff", eye: "#ffe27a" },
  raven: { body: "#463f61", dark: "#171226", light: "#8a7fae", eye: "#ff5d6e" },
  lantern: { body: "#ffb35c", dark: "#a04c1c", light: "#ffe9c4", eye: "#3a1a08" },
};

export function drawEnemy(ctx, e, time) {
  const r = e.r;
  const look = ENEMY_LOOK[e.kind] || ENEMY_LOOK.slime;
  const flash = e.flash > 0;

  ctx.save();
  ctx.translate(e.x, e.y);

  if (e.slow > 0) {
    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = C.cyan;
    ctx.beginPath();
    ctx.arc(0, 0, r + 6, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  if (e.kind === "slime") {
    const wob = Math.sin(time * 4.4 + e.phase) * 0.09;
    const squash = 1 + Math.sin(time * 4.4 + e.phase) * 0.06;
    const grad = ctx.createLinearGradient(0, -r, 0, r);
    grad.addColorStop(0, look.light);
    grad.addColorStop(0.45, look.body);
    grad.addColorStop(1, look.dark);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * (1 + wob), r * (0.92 - wob) * squash, 0, 0, TAU);
    ctx.fill();

    // drips
    ctx.fillStyle = look.dark;
    ctx.beginPath();
    ctx.ellipse(-r * 0.45, r * 0.72, r * 0.2, r * 0.26, 0, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(r * 0.5, r * 0.76, r * 0.15, r * 0.2, 0, 0, TAU);
    ctx.fill();

    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.beginPath();
    ctx.ellipse(-r * 0.32, -r * 0.42, r * 0.24, r * 0.14, -0.5, 0, TAU);
    ctx.fill();

    drawEyes(ctx, r * 0.36, -r * 0.08, r * 0.2, look.eye, time + e.phase);
  } else if (e.kind === "moth") {
    const flap = Math.sin(time * 17 + e.phase);
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.globalAlpha = 0.92;
      const grad = ctx.createLinearGradient(0, 0, side * r * 2.1, 0);
      grad.addColorStop(0, rgba(look.body, 0.9));
      grad.addColorStop(1, rgba(look.dark, 0.65));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(side * r * 1.15, flap * r * 0.28, r * 0.95, r * (0.66 - Math.abs(flap) * 0.16), side * flap * 0.3, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = rgba(look.light, 0.5);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(side * r * 1.9, flap * r * 0.3);
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = look.body;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.42, r * 0.78, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = look.dark;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.3, r * 0.3, r * 0.4, 0, 0, TAU);
    ctx.fill();
    // antennae
    ctx.strokeStyle = rgba(look.light, 0.8);
    ctx.lineWidth = 1.4;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * r * 0.16, -r * 0.6);
      ctx.quadraticCurveTo(side * r * 0.5, -r * 1.15, side * r * 0.86, -r * 1.05);
      ctx.stroke();
    }
    drawEyes(ctx, r * 0.2, -r * 0.24, r * 0.13, look.eye, time + e.phase);
  } else if (e.kind === "guard") {
    ctx.rotate(Math.sin(time * 1.4 + e.phase) * 0.06);
    const plates = 6;
    ctx.fillStyle = look.dark;
    ctx.beginPath();
    for (let i = 0; i < plates; i++) {
      const a = (i / plates) * TAU - Math.PI / 2;
      const px = Math.cos(a) * r * 1.06;
      const py = Math.sin(a) * r * 1.06;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = look.body;
    ctx.beginPath();
    for (let i = 0; i < plates; i++) {
      const a = (i / plates) * TAU - Math.PI / 2;
      const px = Math.cos(a) * r * 0.92;
      const py = Math.sin(a) * r * 0.92;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = rgba(look.dark, 0.9);
    ctx.lineWidth = 2;
    for (let i = 0; i < plates; i++) {
      const a = (i / plates) * TAU - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9);
      ctx.stroke();
    }

    // Glowing eye core
    drawGlow(ctx, 0, 0, r * 0.8, look.eye, 0.6);
    ctx.fillStyle = look.eye;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.3, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#fff6e8";
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.13, 0, TAU);
    ctx.fill();

    // Cracks
    ctx.strokeStyle = rgba(look.eye, 0.55);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-r * 0.2, r * 0.2);
    ctx.lineTo(r * 0.08, r * 0.52);
    ctx.lineTo(-r * 0.02, r * 0.82);
    ctx.stroke();
  } else if (e.kind === "beetle") {
    const wob = Math.sin(time * 2.6 + e.phase) * 0.03;
    // legs
    ctx.strokeStyle = look.dark;
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const lx = side * r * (0.5 + i * 0.22);
        const swing = Math.sin(time * 5 + i + e.phase) * 2;
        ctx.beginPath();
        ctx.moveTo(lx * 0.7, -r * 0.1 + i * r * 0.24);
        ctx.lineTo(lx, r * 0.55 + i * r * 0.16 + swing);
        ctx.stroke();
      }
    }
    // shell
    const shell = ctx.createLinearGradient(-r * 0.6, -r, r * 0.6, r * 0.8);
    shell.addColorStop(0, look.light);
    shell.addColorStop(0.5, look.body);
    shell.addColorStop(1, look.dark);
    ctx.fillStyle = shell;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * (1 + wob), r * 0.92, 0, 0, TAU);
    ctx.fill();
    // shell segments
    ctx.strokeStyle = rgba(look.dark, 0.75);
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.arc(0, i * r * 0.3, r * 0.86, -0.9, 0.9);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.9);
    ctx.lineTo(0, r * 0.9);
    ctx.stroke();
    // horns
    ctx.strokeStyle = look.light;
    ctx.lineWidth = 3;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * r * 0.34, -r * 0.82);
      ctx.quadraticCurveTo(side * r * 0.72, -r * 1.3, side * r * 0.32, -r * 1.42);
      ctx.stroke();
    }
    // eye slit
    drawGlow(ctx, 0, r * 0.42, r * 0.8, look.eye, 0.45);
    ctx.fillStyle = look.eye;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.42, r * 0.42, r * 0.16, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#fffbe6";
    ctx.beginPath();
    ctx.ellipse(0, r * 0.42, r * 0.18, r * 0.08, 0, 0, TAU);
    ctx.fill();
  } else if (e.kind === "raven") {
    const flap = Math.sin(time * 16 + e.phase);
    // wings
    for (const side of [-1, 1]) {
      ctx.fillStyle = rgba(look.dark, 0.95);
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.1);
      ctx.quadraticCurveTo(side * r * 1.4, -r * (0.5 + flap * 0.55), side * r * 2.2, -r * (0.1 - flap * 0.5));
      ctx.quadraticCurveTo(side * r * 1.3, r * 0.5, 0, r * 0.35);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = rgba(look.light, 0.35);
      ctx.lineWidth = 1;
      for (let i = 1; i <= 3; i++) {
        ctx.beginPath();
        ctx.moveTo(side * r * 0.3, r * 0.05);
        ctx.quadraticCurveTo(side * r * (0.8 + i * 0.3), -r * 0.1, side * r * (1.1 + i * 0.3), r * (0.05 + i * 0.06));
        ctx.stroke();
      }
    }
    // tail
    ctx.fillStyle = look.dark;
    ctx.beginPath();
    ctx.moveTo(-r * 0.25, r * 0.6);
    ctx.lineTo(0, r * 1.5);
    ctx.lineTo(r * 0.25, r * 0.6);
    ctx.closePath();
    ctx.fill();
    // body
    ctx.fillStyle = look.body;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.55, r * 0.85, 0, 0, TAU);
    ctx.fill();
    // head
    ctx.fillStyle = look.light;
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.75, r * 0.42, r * 0.38, 0, 0, TAU);
    ctx.fill();
    // beak
    ctx.fillStyle = "#ffcf6a";
    ctx.beginPath();
    ctx.moveTo(-r * 0.12, -r * 0.95);
    ctx.lineTo(r * 0.34, -r * 0.72);
    ctx.lineTo(-r * 0.12, -r * 0.62);
    ctx.closePath();
    ctx.fill();
    // eye
    drawGlow(ctx, 0, -r * 0.82, r * 0.6, look.eye, 0.5);
    ctx.fillStyle = look.eye;
    ctx.beginPath();
    ctx.arc(0, -r * 0.82, r * 0.13, 0, TAU);
    ctx.fill();
  } else if (e.kind === "lantern") {
    const bob = Math.sin(time * 2.2 + e.phase) * r * 0.06;
    ctx.translate(0, bob);
    drawGlow(ctx, 0, 0, r * 1.9, look.body, 0.35);
    // tassel
    ctx.strokeStyle = "#ff7a4a";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, r * 0.95);
    ctx.quadraticCurveTo(Math.sin(time * 3) * 4, r * 1.3, 0, r * 1.6);
    ctx.stroke();
    // body
    const glow = ctx.createRadialGradient(0, -r * 0.2, r * 0.1, 0, 0, r);
    glow.addColorStop(0, "#fff3d0");
    glow.addColorStop(0.55, look.body);
    glow.addColorStop(1, look.dark);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.moveTo(-r * 0.72, -r * 0.55);
    ctx.quadraticCurveTo(0, -r * 0.95, r * 0.72, -r * 0.55);
    ctx.quadraticCurveTo(r * 0.85, r * 0.3, r * 0.5, r * 0.8);
    ctx.quadraticCurveTo(0, r * 1.05, -r * 0.5, r * 0.8);
    ctx.quadraticCurveTo(-r * 0.85, r * 0.3, -r * 0.72, -r * 0.55);
    ctx.closePath();
    ctx.fill();
    // ribs
    ctx.strokeStyle = rgba(look.dark, 0.45);
    ctx.lineWidth = 1.4;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.ellipse(0, i * r * 0.3, r * 0.62, r * 0.12, 0, 0, Math.PI);
      ctx.stroke();
    }
    // caps
    ctx.fillStyle = "#c9873a";
    ctx.beginPath();
    ctx.roundRect(-r * 0.5, -r * 0.95, r, r * 0.24, 4);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(-r * 0.42, r * 0.78, r * 0.84, r * 0.2, 4);
    ctx.fill();
    // face
    ctx.fillStyle = look.eye;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(side * r * 0.26, -r * 0.02, r * 0.09, r * 0.13, 0, 0, TAU);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(0, r * 0.3, r * 0.12, 0.15, Math.PI - 0.15);
    ctx.strokeStyle = look.eye;
    ctx.lineWidth = 2;
    ctx.stroke();
  } else {
    // wisp
    const flick = Math.sin(time * 8 + e.phase);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    drawGlow(ctx, 0, 0, r * 2.2, look.body, 0.45);
    ctx.restore();
    ctx.fillStyle = rgba(look.body, 0.9);
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.35);
    ctx.quadraticCurveTo(r * 0.95, -r * 0.3, r * 0.5, r * 0.7 + flick * 2);
    ctx.quadraticCurveTo(0, r * 1.05, -r * 0.5, r * 0.7 + flick * 2);
    ctx.quadraticCurveTo(-r * 0.95, -r * 0.3, 0, -r * 1.35);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = look.light;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.1, r * 0.32, r * 0.4, 0, 0, TAU);
    ctx.fill();
    drawEyes(ctx, r * 0.24, -r * 0.1, r * 0.14, look.eye, time + e.phase);
  }

  // Slow icon
  if (e.slow > 0) {
    ctx.strokeStyle = rgba(C.cyan, 0.85);
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU + time;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (r + 4), Math.sin(a) * (r + 4));
      ctx.lineTo(Math.cos(a) * (r + 10), Math.sin(a) * (r + 10));
      ctx.stroke();
    }
  }

  // Hit flash
  if (flash) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.32, e.flash * 5);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.95, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  drawEnemyHealthBar(ctx, e);

  ctx.restore();
}

/** Small bar above a damaged enemy (guards always show theirs). */
export function drawEnemyHealthBar(ctx, e) {
  if (e.kind !== "guard" && e.hp >= e.maxHp) return;
  const pct = clamp(e.hp / Math.max(1, e.maxHp), 0, 1);
  const w = Math.max(26, e.r * 1.9);
  const h = 4;
  const x = -w / 2;
  const y = -e.r - 15;

  ctx.save();
  ctx.fillStyle = "rgba(8,6,18,0.82)";
  ctx.beginPath();
  ctx.roundRect(x - 1.5, y - 1.5, w + 3, h + 3, 3);
  ctx.fill();
  ctx.fillStyle = pct > 0.5 ? "#8ef0c0" : pct > 0.25 ? "#ffd166" : "#ff5d8f";
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(2, w * pct), h, 2);
  ctx.fill();
  ctx.restore();
}

function drawEyes(ctx, dx, dy, r, color, t) {
  const blink = Math.sin(t * 1.9) > 0.97 ? 0.15 : 1;
  ctx.fillStyle = "#fdf8ef";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * dx, dy, r * 1.1, r * 1.25 * blink, 0, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = color;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * dx + 1, dy + 1, r * 0.55, r * 0.7 * blink, 0, 0, TAU);
    ctx.fill();
  }
}

/* ------------------------------------------------------------------- boss */

export function drawBoss(ctx, b, time) {
  const r = b.r;
  const flash = b.flash > 0;
  const pulse = 1 + Math.sin(time * 2.2) * 0.02;
  const shape = b.shape || "beast";

  ctx.save();
  ctx.translate(b.x, b.y);

  // Aura ring
  ctx.save();
  ctx.rotate(time * 0.5);
  ctx.strokeStyle = rgba(b.color, 0.28);
  ctx.lineWidth = 2;
  ctx.setLineDash([16, 22]);
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.35, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
  drawGlow(ctx, 0, 0, r * 2.1, b.color, 0.3);

  ctx.scale(pulse, pulse);

  if (shape === "dragon") drawDragonBoss(ctx, b, r, time);
  else if (shape === "spider") drawSpiderBoss(ctx, b, r, time);
  else if (shape === "skeleton") drawSkeletonBoss(ctx, b, r, time);
  else drawBeastBoss(ctx, b, r, time);

  if (flash) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.3, flash * 4);
    ctx.fillStyle = "#fff6ea";
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.02, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

function drawBeastBoss(ctx, b, r, time) {
  const bodyPath = () => {
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.02);
    ctx.bezierCurveTo(r * 0.95, -r * 0.95, r * 1.08, r * 0.1, r * 0.66, r * 0.86);
    ctx.quadraticCurveTo(0, r * 1.06, -r * 0.66, r * 0.86);
    ctx.bezierCurveTo(-r * 1.08, r * 0.1, -r * 0.95, -r * 0.95, 0, -r * 1.02);
    ctx.closePath();
  };
  const body = ctx.createRadialGradient(0, -r * 0.3, r * 0.2, 0, 0, r);
  body.addColorStop(0, b.bodyLight);
  body.addColorStop(0.6, b.body);
  body.addColorStop(1, b.bodyDark);
  bodyPath();
  ctx.fillStyle = body;
  ctx.fill();
  ctx.strokeStyle = rgba(b.bodyDark, 0.9);
  ctx.lineWidth = r * 0.055;
  ctx.stroke();

  ctx.fillStyle = b.bodyDark;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * r * 0.72, -r * 0.42);
    ctx.lineTo(side * r * 1.28, -r * 0.78);
    ctx.lineTo(side * r * 0.94, -r * 0.08);
    ctx.closePath();
    ctx.fill();
  }

  ctx.strokeStyle = b.bodyDark;
  ctx.lineWidth = r * 0.13;
  ctx.lineCap = "round";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * r * 0.34, -r * 0.82);
    ctx.quadraticCurveTo(side * r * 0.9, -r * 1.35, side * r * 0.5, -r * 1.5);
    ctx.stroke();
  }

  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.strokeStyle = rgba(b.color, 0.65);
  ctx.lineWidth = r * 0.045;
  const cracks = [
    [-0.3, 0.15, -0.1, 0.5, -0.24, 0.78],
    [0.22, 0.2, 0.42, 0.42, 0.3, 0.72],
    [-0.55, -0.1, -0.72, 0.2],
  ];
  for (const cr of cracks) {
    ctx.beginPath();
    ctx.moveTo(cr[0] * r, cr[1] * r);
    ctx.lineTo(cr[2] * r, cr[3] * r);
    if (cr.length > 4) ctx.lineTo(cr[4] * r, cr[5] * r);
    ctx.stroke();
  }
  ctx.restore();

  ctx.fillStyle = rgba(b.bodyDark, 0.45);
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.14, r * 0.62, r * 0.5, 0, 0, TAU);
  ctx.fill();

  drawBossEyes(ctx, b, r, time, 0.32, -0.28, 0.15, 0.19);
  drawBossMouth(ctx, b, r);
}

function drawDragonBoss(ctx, b, r, time) {
  // wings
  const flap = Math.sin(time * 2.4) * 0.12;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    ctx.rotate(flap);
    ctx.fillStyle = rgba(b.bodyDark, 0.95);
    ctx.beginPath();
    ctx.moveTo(r * 0.3, -r * 0.2);
    ctx.quadraticCurveTo(r * 1.5, -r * 1.05, r * 1.55, -r * 0.1);
    ctx.quadraticCurveTo(r * 1.15, r * 0.25, r * 0.35, r * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rgba(b.color, 0.4);
    ctx.lineWidth = r * 0.03;
    for (let i = 1; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(r * 0.45, -r * 0.05);
      ctx.quadraticCurveTo(r * (0.8 + i * 0.22), -r * (0.45 + i * 0.1), r * (0.9 + i * 0.2), r * 0.12);
      ctx.stroke();
    }
    ctx.restore();
  }

  // neck + head
  const head = ctx.createRadialGradient(-r * 0.1, -r * 0.45, r * 0.15, 0, 0, r);
  head.addColorStop(0, b.bodyLight);
  head.addColorStop(0.6, b.body);
  head.addColorStop(1, b.bodyDark);
  ctx.fillStyle = head;
  ctx.beginPath();
  ctx.moveTo(-r * 0.58, r * 0.75);
  ctx.quadraticCurveTo(-r * 0.5, -r * 0.35, -r * 0.2, -r * 0.72);
  ctx.quadraticCurveTo(r * 0.3, -r * 0.95, r * 0.62, -r * 0.55);
  ctx.quadraticCurveTo(r * 0.95, -r * 0.2, r * 0.78, r * 0.28);
  ctx.quadraticCurveTo(r * 0.4, r * 0.9, -r * 0.58, r * 0.75);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rgba(b.bodyDark, 0.9);
  ctx.lineWidth = r * 0.05;
  ctx.stroke();

  // snout
  ctx.fillStyle = b.bodyLight;
  ctx.beginPath();
  ctx.moveTo(r * 0.55, -r * 0.5);
  ctx.quadraticCurveTo(r * 1.15, -r * 0.42, r * 1.3, -r * 0.05);
  ctx.quadraticCurveTo(r * 1.05, r * 0.28, r * 0.62, r * 0.2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rgba(b.bodyDark, 0.7);
  ctx.lineWidth = r * 0.035;
  ctx.stroke();

  // horns
  ctx.strokeStyle = b.bodyDark;
  ctx.lineWidth = r * 0.1;
  ctx.lineCap = "round";
  for (const [hx, hy, cx, cy, ex, ey] of [
    [-0.15, -0.75, -0.5, -1.2, -0.9, -1.1],
    [0.15, -0.85, -0.05, -1.35, -0.4, -1.5],
  ]) {
    ctx.beginPath();
    ctx.moveTo(hx * r, hy * r);
    ctx.quadraticCurveTo(cx * r, cy * r, ex * r, ey * r);
    ctx.stroke();
  }

  // ember glow in the throat
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const ember = 0.55 + Math.sin(time * 5) * 0.2;
  drawGlow(ctx, r * 0.95, r * 0.02, r * 0.55, b.color, ember);
  ctx.restore();

  // eye
  drawGlow(ctx, r * 0.12, -r * 0.42, r * 0.5, b.color, 0.6);
  ctx.fillStyle = "#fff4e2";
  ctx.beginPath();
  ctx.ellipse(r * 0.12, -r * 0.42, r * 0.13, r * 0.17, -0.2, 0, TAU);
  ctx.fill();
  ctx.fillStyle = b.color;
  ctx.beginPath();
  ctx.ellipse(r * 0.13, -r * 0.42, r * 0.05, r * 0.13, -0.2, 0, TAU);
  ctx.fill();

  // teeth
  ctx.fillStyle = "#f6e7cf";
  for (let i = 0; i < 4; i++) {
    const tx = r * (0.62 + i * 0.16);
    ctx.beginPath();
    ctx.moveTo(tx, r * 0.16);
    ctx.lineTo(tx + r * 0.05, r * 0.34);
    ctx.lineTo(tx + r * 0.1, r * 0.16);
    ctx.closePath();
    ctx.fill();
  }
}

function drawSpiderBoss(ctx, b, r, time) {
  // legs
  ctx.strokeStyle = rgba(b.bodyDark, 0.95);
  ctx.lineWidth = r * 0.09;
  ctx.lineCap = "round";
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const swing = Math.sin(time * 2.4 + i * 0.7) * r * 0.08;
      const baseY = -r * 0.5 + i * r * 0.22;
      const kneeX = side * r * (0.95 + i * 0.04);
      const kneeY = baseY - r * 0.38 + swing;
      const footX = side * r * (1.38 + i * 0.08);
      const footY = baseY + r * 0.2 + swing * 0.5;
      ctx.beginPath();
      ctx.moveTo(side * r * 0.3, baseY);
      ctx.quadraticCurveTo(kneeX, kneeY, footX, footY);
      ctx.stroke();
    }
  }

  // abdomen pattern
  const abd = ctx.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.15, 0, 0, r);
  abd.addColorStop(0, b.bodyLight);
  abd.addColorStop(0.65, b.body);
  abd.addColorStop(1, b.bodyDark);
  ctx.fillStyle = abd;
  ctx.beginPath();
  ctx.ellipse(-r * 0.1, r * 0.1, r * 0.95, r * 0.88, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = rgba(b.color, 0.45);
  ctx.lineWidth = r * 0.04;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(-r * 0.1, r * (0.05 + i * 0.18), r * (0.55 - i * 0.13), 0.2, Math.PI - 0.2);
    ctx.stroke();
  }

  // head
  ctx.fillStyle = b.bodyLight;
  ctx.beginPath();
  ctx.ellipse(r * 0.06, -r * 0.62, r * 0.45, r * 0.38, 0, 0, TAU);
  ctx.fill();

  // fangs
  ctx.fillStyle = "#e8f6ff";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(r * 0.06 + side * r * 0.12, -r * 0.34);
    ctx.lineTo(r * 0.06 + side * r * 0.05, -r * 0.1);
    ctx.lineTo(r * 0.06 + side * r * 0.18, -r * 0.32);
    ctx.closePath();
    ctx.fill();
  }

  // many eyes
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const [ex, ey, er] of [
    [-0.2, -0.72, 0.1],
    [0.02, -0.78, 0.12],
    [0.24, -0.7, 0.09],
    [-0.06, -0.55, 0.06],
  ]) {
    drawGlow(ctx, r * (0.06 + ex), r * ey, r * 0.4, b.color, 0.5);
  }
  ctx.restore();
  ctx.fillStyle = "#fff6ea";
  for (const [ex, ey, er] of [
    [-0.2, -0.72, 0.1],
    [0.02, -0.78, 0.12],
    [0.24, -0.7, 0.09],
    [-0.06, -0.55, 0.06],
  ]) {
    ctx.beginPath();
    ctx.arc(r * (0.06 + ex), r * ey, r * er, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = b.color;
  for (const [ex, ey, er] of [
    [-0.2, -0.72, 0.04],
    [0.02, -0.78, 0.05],
    [0.24, -0.7, 0.035],
  ]) {
    ctx.beginPath();
    ctx.arc(r * (0.06 + ex), r * ey, r * er, 0, TAU);
    ctx.fill();
  }
}

function drawSkeletonBoss(ctx, b, r, time) {
  // cape
  ctx.fillStyle = rgba(b.bodyDark, 0.95);
  ctx.beginPath();
  ctx.moveTo(-r * 0.9, -r * 0.2);
  ctx.quadraticCurveTo(-r * 1.15, r * 0.9, 0, r * 1.05);
  ctx.quadraticCurveTo(r * 1.15, r * 0.9, r * 0.9, -r * 0.2);
  ctx.closePath();
  ctx.fill();

  // shoulder plates
  ctx.fillStyle = b.bodyLight;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * r * 0.62, r * 0.05, r * 0.36, r * 0.24, side * 0.35, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = rgba(b.bodyDark, 0.85);
    ctx.lineWidth = r * 0.04;
    ctx.stroke();
    ctx.fillStyle = b.bodyDark;
    ctx.beginPath();
    ctx.moveTo(side * r * 0.9, r * 0.0);
    ctx.lineTo(side * r * 1.15, -r * 0.35);
    ctx.lineTo(side * r * 1.02, r * 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = b.bodyLight;
  }

  // ribs
  ctx.strokeStyle = rgba(b.color, 0.5);
  ctx.lineWidth = r * 0.05;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(0, r * (0.2 + i * 0.16), r * 0.4, 0.25, Math.PI - 0.25);
    ctx.stroke();
  }

  // skull
  const skull = ctx.createRadialGradient(-r * 0.15, -r * 0.6, r * 0.1, 0, -r * 0.4, r * 0.7);
  skull.addColorStop(0, "#f4f6ff");
  skull.addColorStop(0.7, b.bodyLight);
  skull.addColorStop(1, b.bodyDark);
  ctx.fillStyle = skull;
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.42, r * 0.58, r * 0.52, 0, 0, TAU);
  ctx.fill();
  // jaw
  ctx.fillStyle = b.bodyLight;
  ctx.beginPath();
  ctx.roundRect(-r * 0.34, -r * 0.12, r * 0.68, r * 0.34, r * 0.1);
  ctx.fill();
  // teeth
  ctx.fillStyle = "#fff8ea";
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(-r * 0.28 + i * r * 0.14, -r * 0.08, r * 0.08, r * 0.18);
  }

  // eye sockets
  for (const side of [-1, 1]) {
    ctx.fillStyle = b.bodyDark;
    ctx.beginPath();
    ctx.ellipse(side * r * 0.24, -r * 0.5, r * 0.17, r * 0.2, 0, 0, TAU);
    ctx.fill();
    drawGlow(ctx, side * r * 0.24, -r * 0.5, r * 0.28, b.color, 0.55);
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.arc(side * r * 0.24, -r * 0.5, r * 0.07, 0, TAU);
    ctx.fill();
  }

  // floating blade
  ctx.save();
  ctx.translate(r * 1.05, -r * 0.25);
  ctx.rotate(0.2 + Math.sin(time * 1.6) * 0.06);
  ctx.fillStyle = rgba(b.color, 0.85);
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.75);
  ctx.lineTo(r * 0.09, r * 0.2);
  ctx.lineTo(-r * 0.09, r * 0.2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#e9ecff";
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.72);
  ctx.lineTo(r * 0.04, r * 0.12);
  ctx.lineTo(-r * 0.04, r * 0.12);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBossEyes(ctx, b, r, time, ox, oy, rx, ry) {
  const eyeGlow = 0.7 + Math.sin(time * 4) * 0.25;
  for (const side of [-1, 1]) {
    drawGlow(ctx, side * r * ox, r * oy, r * 0.5, b.color, 0.5 * eyeGlow);
    ctx.fillStyle = "#fff4e6";
    ctx.beginPath();
    ctx.ellipse(side * r * ox, r * oy, r * rx, r * ry, side * 0.22, 0, TAU);
    ctx.fill();
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.ellipse(side * r * ox, r * oy + r * 0.02, r * rx * 0.55, r * ry * 0.6, side * 0.22, 0, TAU);
    ctx.fill();
  }
}

function drawBossMouth(ctx, b, r) {
  ctx.strokeStyle = rgba(b.color, 0.8);
  ctx.lineWidth = r * 0.05;
  ctx.beginPath();
  ctx.moveTo(-r * 0.34, r * 0.24);
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    const mx = -r * 0.34 + t * r * 0.68;
    const my = r * 0.24 + (i % 2 === 0 ? 0 : r * 0.12);
    ctx.lineTo(mx, my);
  }
  ctx.stroke();
}

export function drawBossBar(ctx, b, screenW) {
  if (!b) return;
  const w = Math.min(screenW * 0.62, 560);
  const x = (screenW - w) / 2;
  const y = 92;
  const pct = clamp(b.hp / b.maxHp, 0, 1);

  ctx.save();
  ctx.fillStyle = "rgba(8,6,18,0.72)";
  ctx.beginPath();
  ctx.roundRect(x - 2, y - 2, w + 4, 14, 8);
  ctx.fill();

  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, b.color);
  g.addColorStop(1, "#ffb347");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(x, y, w * pct, 10, 5);
  ctx.fill();

  ctx.fillStyle = "rgba(255,255,255,0.13)";
  ctx.beginPath();
  ctx.roundRect(x, y, w, 5, 3);
  ctx.fill();

  text(ctx, b.name, screenW / 2, y - 14, { size: 13, color: rgba(b.color, 0.95), mono: false, weight: 800 });
  ctx.restore();
}

/* ----------------------------------------------------------------- arrows */

const ARROW_ELEMENT = {
  base: { color: null, trail: 1.9, glow: null },
  fire: { color: "#ff7a3c", trail: 2.4, glow: "#ff9a5c" },
  frost: { color: "#bfe9ff", trail: 1.15, glow: "#cfeaff" },
  chain: { color: "#8fe3ff", trail: 1.6, glow: "#6ee7ff" },
  split: { color: "#c9a8ff", trail: 1.7, glow: "#d9c2ff" },
};

export function drawArrow(ctx, a) {
  const kinds = a.kinds && a.kinds.length ? a.kinds : a.kind && a.kind !== "base" ? [a.kind] : [];
  const primary = ARROW_ELEMENT[a.kind] || ARROW_ELEMENT.base;
  const color = primary.color || a.color;
  const trailLen = a.length * primary.trail;

  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.rotate(a.angle + Math.PI / 2);
  const length = a.length;

  // Trail
  ctx.globalCompositeOperation = "lighter";
  const trail = ctx.createLinearGradient(0, 0, 0, trailLen);
  trail.addColorStop(0, rgba(color, kinds.length ? 0.72 : 0.62));
  trail.addColorStop(1, rgba(color, 0));
  ctx.strokeStyle = trail;
  ctx.lineWidth = a.width * (kinds.length ? 1.9 : 1.5);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, trailLen);
  ctx.stroke();

  // 雷弧：沿轨迹的折线电弧
  if (kinds.includes("chain")) {
    ctx.strokeStyle = rgba("#d8fbff", 0.85);
    ctx.lineWidth = Math.max(1, a.width * 0.5);
    ctx.beginPath();
    ctx.moveTo(0, length * 0.2);
    for (let i = 1; i <= 4; i++) {
      const yy = length * (0.2 + i * 0.34);
      ctx.lineTo((i % 2 === 0 ? 1 : -1) * a.width * 1.6, yy);
    }
    ctx.stroke();
  }
  ctx.globalCompositeOperation = "source-over";

  // Shaft
  ctx.strokeStyle = color;
  ctx.lineWidth = a.width;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, length * 0.55);
  ctx.lineTo(0, -length * 0.35);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,252,240,0.85)";
  ctx.lineWidth = Math.max(0.8, a.width * 0.4);
  ctx.beginPath();
  ctx.moveTo(0, length * 0.2);
  ctx.lineTo(0, -length * 0.3);
  ctx.stroke();

  // Head
  ctx.fillStyle = "#fff6dd";
  ctx.beginPath();
  ctx.moveTo(0, -length * 0.62);
  ctx.lineTo(a.width * 2.1, -length * 0.22);
  ctx.lineTo(0, -length * 0.06);
  ctx.lineTo(-a.width * 2.1, -length * 0.22);
  ctx.closePath();
  ctx.fill();

  // Fletching
  ctx.fillStyle = rgba(color, 0.85);
  ctx.beginPath();
  ctx.moveTo(0, length * 0.62);
  ctx.lineTo(a.width * 2.2, length * 0.2);
  ctx.lineTo(0, length * 0.3);
  ctx.lineTo(-a.width * 2.2, length * 0.2);
  ctx.closePath();
  ctx.fill();

  // 火焰：箭尾余烬
  if (kinds.includes("fire")) {
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 2; i++) {
      ctx.fillStyle = rgba(i ? "#ffd166" : "#ff5d3c", 0.55);
      ctx.beginPath();
      ctx.arc((i ? 1 : -1) * a.width * 1.2, length * (0.75 + i * 0.22), a.width * (1.1 - i * 0.2), 0, TAU);
      ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
  }

  // 冰霜：箭镞凝成冰晶
  if (kinds.includes("frost")) {
    ctx.fillStyle = "rgba(224,246,255,0.92)";
    ctx.beginPath();
    ctx.moveTo(0, -length * 0.82);
    ctx.lineTo(a.width * 1.2, -length * 0.52);
    ctx.lineTo(0, -length * 0.24);
    ctx.lineTo(-a.width * 1.2, -length * 0.52);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(150,220,255,0.8)";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(0, -length * 0.82);
    ctx.lineTo(0, -length * 0.24);
    ctx.stroke();
  }

  // 裂空：箭镞两侧的碎刃
  if (kinds.includes("split")) {
    ctx.strokeStyle = rgba("#d9c2ff", 0.9);
    ctx.lineWidth = 1.3;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * a.width * 1.4, -length * 0.5);
      ctx.lineTo(side * a.width * 3.2, -length * 0.28);
      ctx.stroke();
    }
  }

  ctx.restore();

  const glowColor = primary.glow || a.color;
  if (a.glow || kinds.length) drawGlow(ctx, a.x, a.y, a.length * (kinds.length ? 1.8 : 1.4), glowColor, kinds.length ? 0.42 : 0.32);
}


export function drawSword(ctx, x, y, angle, color, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle + Math.PI / 2);

  drawGlow(ctx, 0, -4, 26, color, 0.35);

  // Motion trail
  const trail = ctx.createLinearGradient(0, 8, 0, 44);
  trail.addColorStop(0, rgba(color, 0.5));
  trail.addColorStop(1, rgba(color, 0));
  ctx.strokeStyle = trail;
  ctx.lineWidth = 3.4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, 10);
  ctx.lineTo(0, 44);
  ctx.stroke();

  // Blade
  const grad = ctx.createLinearGradient(0, -30, 0, 14);
  grad.addColorStop(0, "#ffffff");
  grad.addColorStop(0.45, color);
  grad.addColorStop(1, rgba(color, 0.35));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, -32);
  ctx.lineTo(4.6, -6);
  ctx.lineTo(3, 12);
  ctx.lineTo(-3, 12);
  ctx.lineTo(-4.6, -6);
  ctx.closePath();
  ctx.fill();

  // Guard + hilt
  ctx.strokeStyle = "#f5e3b8";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-7, 12);
  ctx.lineTo(7, 12);
  ctx.stroke();
  ctx.strokeStyle = rgba(color, 0.9);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 12);
  ctx.lineTo(0, 22);
  ctx.stroke();

  // Motion sparkle
  const tw = 0.5 + 0.5 * Math.sin(time * 6 + x * 0.05);
  ctx.globalAlpha = tw;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(0, -30, 1.8, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/* ------------------------------------------------------------------- pets */

export function drawDog(ctx, d, time) {
  const { x, y, dir } = d;
  const bob = Math.sin(time * 12 + x * 0.1) * 1.8;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(dir, 1);

  ctx.fillStyle = "rgba(5,4,10,0.45)";
  ctx.beginPath();
  ctx.ellipse(2, 7, 18, 5, 0, 0, TAU);
  ctx.fill();

  // Tail
  ctx.strokeStyle = "#2f7d5e";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-14, -6);
  ctx.quadraticCurveTo(-26, -12 + Math.sin(time * 12) * 4, -22, -22);
  ctx.stroke();

  // Legs
  ctx.strokeStyle = "#1f6a4e";
  ctx.lineWidth = 3.5;
  for (let i = 0; i < 2; i++) {
    const swing = Math.sin(time * 14 + i * 2.5) * 3.5;
    ctx.beginPath();
    ctx.moveTo(-9 + i * 15, 0);
    ctx.lineTo(-9 + i * 15 + swing, 9);
    ctx.stroke();
  }

  // Body
  const g = ctx.createLinearGradient(0, -12, 0, 8);
  g.addColorStop(0, "#62e8ac");
  g.addColorStop(1, "#1f6a4e");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, -6, 16, 10, 0, 0, TAU);
  ctx.fill();

  // Head
  ctx.fillStyle = "#57e39b";
  ctx.beginPath();
  ctx.ellipse(15, -14, 10.5, 9.5, 0, 0, TAU);
  ctx.fill();

  // Ears
  ctx.fillStyle = "#2f8a63";
  ctx.beginPath();
  ctx.moveTo(9, -20);
  ctx.lineTo(10.5, -30);
  ctx.lineTo(16, -21);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(18, -21);
  ctx.lineTo(23, -29);
  ctx.lineTo(24.5, -17);
  ctx.closePath();
  ctx.fill();

  // Snout
  ctx.fillStyle = "#2a7a5b";
  ctx.beginPath();
  ctx.ellipse(23, -11, 5.5, 4, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#0e2a20";
  ctx.beginPath();
  ctx.arc(26.5, -11.5, 1.6, 0, TAU);
  ctx.fill();

  // Eye
  drawGlow(ctx, 15, -16, 11, C.cyan, 0.35);
  ctx.fillStyle = "#eafff5";
  ctx.beginPath();
  ctx.arc(15, -16, 2.3, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#0b2b21";
  ctx.beginPath();
  ctx.arc(15.6, -16, 1.1, 0, TAU);
  ctx.fill();

  // Collar
  ctx.strokeStyle = C.gold;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(11, -9, 8, -0.5, 2);
  ctx.stroke();

  ctx.restore();
}

export function drawDragon(ctx, d, time) {
  const pts = d.trail;
  if (!pts || pts.length < 2) return;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = pts.length - 1; i > 0; i--) {
    const t = i / pts.length;
    const p = pts[i];
    const width = 24 * (1 - t) + 5;
    ctx.strokeStyle = rgba(i % 2 === 0 ? "#6ee7ff" : "#4fd3b0", 0.22 + (1 - t) * 0.34);
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(pts[i - 1].x, pts[i - 1].y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }
  ctx.restore();

  const head = pts[0];
  const next = pts[1];
  const angle = Math.atan2(head.y - next.y, head.x - next.x);

  drawGlow(ctx, head.x, head.y, 62, C.cyan, 0.4);

  ctx.save();
  ctx.translate(head.x, head.y);
  ctx.rotate(angle);

  // Wings
  const flap = Math.sin(time * 6) * 0.4;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.rotate(side * (0.5 + flap));
    ctx.fillStyle = rgba("#6ee7ff", 0.42);
    ctx.beginPath();
    ctx.moveTo(-2, 0);
    ctx.quadraticCurveTo(-24, side * 22, -40, side * 8);
    ctx.quadraticCurveTo(-20, side * 3, -2, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Head
  ctx.fillStyle = "#bff6ff";
  ctx.beginPath();
  ctx.ellipse(0, 0, 20, 12, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#7fe6c8";
  ctx.beginPath();
  ctx.moveTo(16, -8);
  ctx.lineTo(34, -1);
  ctx.lineTo(16, 7);
  ctx.closePath();
  ctx.fill();
  drawGlow(ctx, 5, -3, 22, C.gold, 0.65);
  ctx.fillStyle = "#fff8e4";
  ctx.beginPath();
  ctx.arc(5, -3, 3, 0, TAU);
  ctx.fill();

  // Horns
  ctx.strokeStyle = "#e6ffff";
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-6, -9);
  ctx.lineTo(-16, -19);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(3, -11);
  ctx.lineTo(-6, -22);
  ctx.stroke();

  ctx.restore();
}

/* ------------------------------------------------------- projectiles & fx */

export function drawProjectile(ctx, p, time) {
  drawGlow(ctx, p.x, p.y, p.r * 3.4, p.color, 0.6);
  ctx.save();
  ctx.translate(p.x, p.y);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, p.r);
  g.addColorStop(0, "#fff0f4");
  g.addColorStop(0.55, p.color);
  g.addColorStop(1, rgba(p.color, 0.15));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, p.r, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = rgba("#ffffff", 0.55);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, p.r * (0.6 + Math.sin(time * 8 + p.x) * 0.08), 0, TAU);
  ctx.stroke();
  ctx.restore();
}

export function drawParticle(ctx, p) {
  const t = p.life / p.maxLife;
  ctx.save();
  ctx.globalAlpha = Math.max(0, t) * (p.alpha ?? 1);
  if (p.kind === "ring") {
    ctx.strokeStyle = p.color;
    ctx.lineWidth = p.size * 0.18 * t;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (1 - t) + p.size * 0.15, 0, TAU);
    ctx.stroke();
  } else if (p.kind === "shard") {
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot ?? 0);
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.size * 0.5, -p.size * 0.5, p.size, p.size * 1.6);
  } else if (p.kind === "arc") {
    ctx.strokeStyle = p.color;
    ctx.lineWidth = p.size * (0.5 + t);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    const mx = (p.x + p.x2) / 2 + (p.y2 - p.y) * 0.18;
    const my = (p.y + p.y2) / 2 - (p.x2 - p.x) * 0.18;
    ctx.lineTo(mx, my);
    ctx.lineTo(p.x2, p.y2);
    ctx.stroke();
  } else if (p.kind === "text") {
    ctx.font = `${p.weight ?? 800} ${p.size}px ${p.mono ? MONO : FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = p.color;
    ctx.strokeStyle = "rgba(6,4,14,0.8)";
    ctx.lineWidth = 3;
    ctx.strokeText(p.text, p.x, p.y);
    ctx.fillText(p.text, p.x, p.y);
  } else {
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * t, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

export { starPath, drawGlow };

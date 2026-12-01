// Layered procedural night sky: stars, low moon, mist, three hill silhouettes,
// a cliff edge with grass, and drifting fireflies.

import { C, rgba, mulberry32, drawGlow } from "./theme.js";

export class Background {
  constructor() {
    this.w = 0;
    this.h = 0;
    this.dpr = 1;
    this.groundY = 0;
    this.stars = [];
    this.motes = [];
    this.cache = null;
    this.vignette = null;
    this.time = 0;
  }

  resize(w, h, dpr, groundY) {
    this.w = w;
    this.h = h;
    this.dpr = dpr;
    this.groundY = groundY;

    const rand = mulberry32(20240127);
    const starCount = Math.round((w * h) / 7600);
    this.stars = Array.from({ length: starCount }, () => {
      const y = rand() * groundY * 0.95;
      return {
        x: rand() * w,
        y,
        r: 0.5 + rand() * 1.5,
        base: 0.25 + rand() * 0.6,
        speed: 0.4 + rand() * 1.6,
        phase: rand() * Math.PI * 2,
        warm: rand() > 0.82,
      };
    });

    this.motes = Array.from({ length: 26 }, () => ({
      x: rand() * w,
      y: groundY - rand() * h * 0.55,
      r: 1 + rand() * 1.8,
      vy: -6 - rand() * 16,
      drift: 8 + rand() * 18,
      phase: rand() * Math.PI * 2,
      hue: rand() > 0.6 ? C.gold : C.jade,
    }));

    this.buildCache(rand);
    this.cacheCtx = this.cache.getContext("2d");
    this.cacheCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.paintCache(rand);

    this.vignette = null;
  }

  buildCache(rand) {
    const cv = document.createElement("canvas");
    cv.width = Math.max(1, Math.round(this.w * this.dpr));
    cv.height = Math.max(1, Math.round(this.h * this.dpr));
    this.cache = cv;
    this._rand = rand;
  }

  hillPath(ctx, baseY, amp, freqs, phase) {
    ctx.beginPath();
    ctx.moveTo(-40, this.h + 40);
    ctx.lineTo(-40, baseY);
    for (let x = -40; x <= this.w + 40; x += 12) {
      let y = baseY;
      y -= Math.sin(x * freqs[0] + phase) * amp;
      y -= Math.sin(x * freqs[1] + phase * 1.7) * amp * 0.45;
      y -= Math.sin(x * freqs[2] + phase * 0.6) * amp * 0.22;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(this.w + 40, this.h + 40);
    ctx.closePath();
  }

  paintCache(rand) {
    const ctx = this.cacheCtx;
    const { w, h, groundY } = this;
    ctx.clearRect(0, 0, w, h);

    // Sky
    const sky = ctx.createLinearGradient(0, 0, 0, groundY);
    sky.addColorStop(0, "#0a0820");
    sky.addColorStop(0.35, "#141034");
    sky.addColorStop(0.7, "#1d1745");
    sky.addColorStop(1, "#2a1f52");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, groundY + 2);

    // Moon glow
    const moonX = w * 0.76;
    const moonY = Math.max(70, groundY * 0.16);
    const moonR = Math.min(w, groundY) * 0.085;
    const halo = ctx.createRadialGradient(moonX, moonY, moonR * 0.4, moonX, moonY, moonR * 4.6);
    halo.addColorStop(0, "rgba(255,232,180,0.34)");
    halo.addColorStop(0.35, "rgba(255,196,120,0.12)");
    halo.addColorStop(1, "rgba(255,160,90,0)");
    ctx.fillStyle = halo;
    ctx.fillRect(moonX - moonR * 5, moonY - moonR * 5, moonR * 10, moonR * 10);

    // Moon disc
    const disc = ctx.createRadialGradient(moonX - moonR * 0.35, moonY - moonR * 0.4, moonR * 0.15, moonX, moonY, moonR);
    disc.addColorStop(0, "#fff6dc");
    disc.addColorStop(0.72, "#ffe4ad");
    disc.addColorStop(1, "#f7c27d");
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
    ctx.fillStyle = disc;
    ctx.fill();

    // Craters
    ctx.save();
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
    ctx.clip();
    const craters = [
      [0.28, -0.18, 0.16],
      [-0.24, 0.26, 0.12],
      [0.1, 0.44, 0.08],
      [-0.42, -0.32, 0.07],
    ];
    for (const [cx, cy, cr] of craters) {
      ctx.beginPath();
      ctx.arc(moonX + cx * moonR, moonY + cy * moonR, cr * moonR, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(210,158,96,0.22)";
      ctx.fill();
    }
    ctx.restore();

    // Flocks of distant birds
    ctx.strokeStyle = "rgba(200,190,230,0.35)";
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 7; i++) {
      const bx = w * (0.18 + rand() * 0.5);
      const by = groundY * (0.18 + rand() * 0.25);
      const s = 3 + rand() * 4;
      ctx.beginPath();
      ctx.moveTo(bx - s, by);
      ctx.quadraticCurveTo(bx - s * 0.4, by - s * 0.7, bx, by);
      ctx.quadraticCurveTo(bx + s * 0.4, by - s * 0.7, bx + s, by);
      ctx.stroke();
    }

    // Hill layer 3 (farthest)
    this.hillPath(ctx, groundY - h * 0.2, h * 0.055, [0.0042, 0.011, 0.02], 1.4);
    ctx.fillStyle = "#181338";
    ctx.fill();

    // Hill layer 2
    const l2base = groundY - h * 0.115;
    this.hillPath(ctx, l2base, h * 0.05, [0.0031, 0.0083, 0.017], 4.2);
    ctx.fillStyle = "#120e2b";
    ctx.fill();

    // Pagoda silhouette on layer 2
    const px = w * 0.2;
    const py = l2base - h * 0.028;
    ctx.fillStyle = "#0d0a20";
    for (let i = 0; i < 4; i++) {
      const ew = 26 - i * 4.5;
      const ey = py - i * 16;
      ctx.beginPath();
      ctx.moveTo(px - ew, ey);
      ctx.lineTo(px + ew, ey);
      ctx.lineTo(px + ew * 0.55, ey - 9);
      ctx.lineTo(px - ew * 0.55, ey - 9);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(px - ew * 0.55, ey - 9, ew * 1.1, 7);
    }
    ctx.beginPath();
    ctx.moveTo(px, py - 78);
    ctx.lineTo(px + 5, py - 64);
    ctx.lineTo(px - 5, py - 64);
    ctx.closePath();
    ctx.fill();

    // Hill layer 1 (nearest ridge)
    const l1base = groundY - h * 0.028;
    this.hillPath(ctx, l1base, h * 0.035, [0.0026, 0.0068, 0.015], 2.1);
    ctx.fillStyle = "#0b081a";
    ctx.fill();

    // Pine tree line on the near ridge
    const treeRand = mulberry32(77);
    for (let i = 0; i < 22; i++) {
      const tx = w * (0.04 + i * 0.044) + treeRand() * 22;
      const th = 16 + treeRand() * 30;
      const ty = l1base + 4 + treeRand() * 10;
      ctx.fillStyle = "#080614";
      ctx.beginPath();
      ctx.moveTo(tx, ty - th);
      ctx.lineTo(tx + th * 0.2, ty);
      ctx.lineTo(tx - th * 0.2, ty);
      ctx.closePath();
      ctx.fill();
    }

    // Cliff / ground band
    const g = ctx.createLinearGradient(0, groundY, 0, h);
    g.addColorStop(0, "#14102c");
    g.addColorStop(0.35, "#0c0919");
    g.addColorStop(1, "#06050e");
    ctx.fillStyle = g;
    ctx.fillRect(0, groundY, w, h - groundY);

    // Warm rim light along the edge
    const rim = ctx.createLinearGradient(0, groundY - 6, 0, groundY + 14);
    rim.addColorStop(0, "rgba(255,196,120,0)");
    rim.addColorStop(0.45, "rgba(255,196,120,0.5)");
    rim.addColorStop(1, "rgba(255,150,90,0)");
    ctx.fillStyle = rim;
    ctx.fillRect(0, groundY - 6, w, 22);

    // Grass tufts on the cliff edge
    const grassRand = mulberry32(1234);
    ctx.strokeStyle = "rgba(120,190,160,0.5)";
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 46; i++) {
      const gx = grassRand() * w;
      const gh = 7 + grassRand() * 18;
      const sway = (grassRand() - 0.5) * 10;
      ctx.beginPath();
      ctx.moveTo(gx, groundY + 2);
      ctx.quadraticCurveTo(gx + sway * 0.4, groundY - gh * 0.6, gx + sway, groundY - gh);
      ctx.stroke();
    }

    // Rocks
    ctx.fillStyle = "#0a0816";
    for (let i = 0; i < 12; i++) {
      const rx = grassRand() * w;
      const rw = 20 + grassRand() * 54;
      const rh = 8 + grassRand() * 16;
      ctx.beginPath();
      ctx.ellipse(rx, groundY + 8 + grassRand() * 10, rw / 2, rh / 2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  draw(ctx, time) {
    const { w, h, groundY } = this;
    ctx.drawImage(this.cache, 0, 0, w, h);

    // Twinkling stars
    ctx.save();
    for (const s of this.stars) {
      const tw = 0.55 + 0.45 * Math.sin(time * s.speed + s.phase);
      ctx.globalAlpha = s.base * tw;
      ctx.fillStyle = s.warm ? "#ffd9a0" : "#dcd7ff";
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
      if (s.r > 1.6) {
        ctx.globalAlpha = s.base * tw * 0.5;
        ctx.fillRect(s.x - s.r * 3, s.y - 0.4, s.r * 6, 0.8);
        ctx.fillRect(s.x - 0.4, s.y - s.r * 3, 0.8, s.r * 6);
      }
    }
    ctx.restore();

    // Drifting mist bands
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 3; i++) {
      const bandY = groundY - h * (0.06 + i * 0.075);
      const off = ((time * (5 + i * 3) + i * 220) % (w + 400)) - 200;
      const grad = ctx.createLinearGradient(off - 220, bandY, off + 260, bandY + 30);
      grad.addColorStop(0, "rgba(120,140,255,0)");
      grad.addColorStop(0.5, `rgba(140,150,255,${0.05 + i * 0.012})`);
      grad.addColorStop(1, "rgba(120,140,255,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(off - 240, bandY, 500, 34 + i * 12);
    }
    ctx.restore();

    // Fireflies
    ctx.save();
    for (const m of this.motes) {
      m.y += m.vy * 0.016;
      if (m.y < groundY - h * 0.6) m.y = groundY - 8;
      const x = m.x + Math.sin(time * 0.7 + m.phase) * m.drift;
      const pulse = 0.45 + 0.55 * Math.sin(time * 2.2 + m.phase);
      drawGlow(ctx, x, m.y, m.r * 7, m.hue, 0.32 * pulse);
      ctx.globalAlpha = 0.5 + pulse * 0.5;
      ctx.fillStyle = m.hue;
      ctx.beginPath();
      ctx.arc(x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawVignette(ctx) {
    const { w, h } = this;
    if (!this.vignette) {
      const r = Math.hypot(w, h) * 0.62;
      const g = ctx.createRadialGradient(w * 0.5, h * 0.48, r * 0.34, w * 0.5, h * 0.48, r);
      g.addColorStop(0, "rgba(4,3,10,0)");
      g.addColorStop(0.72, "rgba(4,3,10,0.34)");
      g.addColorStop(1, "rgba(3,2,8,0.82)");
      this.vignette = g;
    }
    ctx.fillStyle = this.vignette;
    ctx.fillRect(0, 0, w, h);
  }
}

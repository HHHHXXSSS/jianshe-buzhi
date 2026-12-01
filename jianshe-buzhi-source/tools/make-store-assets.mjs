// Generates store assets (icon + covers) as PNG without any image library.
// Shapes are drawn at 2x into an RGBA buffer and box-filtered down for smooth edges.
//
// usage: node tools/make-store-assets.mjs
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

/* ------------------------------------------------------------------ png */

const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

function encodePng(width, height, rgba) {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/* --------------------------------------------------------------- canvas */

class Canvas {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.px = new Float64Array(w * h * 4);
  }

  blend(x, y, r, g, b, a) {
    if (a <= 0 || x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4;
    const p = this.px;
    const sa = Math.min(1, a);
    const da = p[i + 3];
    const oa = sa + da * (1 - sa);
    if (oa <= 0) return;
    p[i] = (r * sa + p[i] * da * (1 - sa)) / oa;
    p[i + 1] = (g * sa + p[i + 1] * da * (1 - sa)) / oa;
    p[i + 2] = (b * sa + p[i + 2] * da * (1 - sa)) / oa;
    p[i + 3] = oa;
  }

  add(x, y, r, g, b, a) {
    if (a <= 0 || x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4;
    const p = this.px;
    p[i] = Math.min(255, p[i] + r * a);
    p[i + 1] = Math.min(255, p[i + 1] + g * a);
    p[i + 2] = Math.min(255, p[i + 2] + b * a);
    p[i + 3] = Math.min(1, p[i + 3] + a * 0.6);
  }

  /** fills a rectangle with a vertical gradient */
  gradient(x0, y0, x1, y1, stops) {
    const h = y1 - y0;
    for (let y = Math.max(0, y0); y < Math.min(this.h, y1); y++) {
      const t = (y - y0) / h;
      const c = sampleStops(stops, t);
      for (let x = Math.max(0, x0); x < Math.min(this.w, x1); x++) {
        this.blend(x, y, c[0], c[1], c[2], 1);
      }
    }
  }

  /** soft radial light, additive */
  glow(cx, cy, radius, color, strength = 1) {
    const r0 = Math.max(0, Math.floor(cx - radius));
    const r1 = Math.min(this.w, Math.ceil(cx + radius));
    const c0 = Math.max(0, Math.floor(cy - radius));
    const c1 = Math.min(this.h, Math.ceil(cy + radius));
    for (let y = c0; y < c1; y++) {
      for (let x = r0; x < r1; x++) {
        const d = Math.hypot(x - cx, y - cy) / radius;
        if (d >= 1) continue;
        const f = Math.pow(1 - d, 2.2) * strength;
        this.add(x, y, color[0], color[1], color[2], f);
      }
    }
  }

  disc(cx, cy, radius, stops, centerX = cx, centerY = cy, gradR = radius) {
    const r0 = Math.max(0, Math.floor(cx - radius));
    const r1 = Math.min(this.w, Math.ceil(cx + radius));
    const c0 = Math.max(0, Math.floor(cy - radius));
    const c1 = Math.min(this.h, Math.ceil(cy + radius));
    for (let y = c0; y < c1; y++) {
      for (let x = r0; x < r1; x++) {
        if (Math.hypot(x - cx, y - cy) > radius) continue;
        const t = Math.min(1, Math.hypot(x - centerX, y - centerY) / gradR);
        const c = sampleStops(stops, t);
        this.blend(x, y, c[0], c[1], c[2], 1);
      }
    }
  }

  polygon(points, color, alpha = 1) {
    let minY = Infinity;
    let maxY = -Infinity;
    for (const p of points) {
      minY = Math.min(minY, p[1]);
      maxY = Math.max(maxY, p[1]);
    }
    for (let y = Math.max(0, Math.floor(minY)); y < Math.min(this.h, Math.ceil(maxY)); y++) {
      const xs = [];
      for (let i = 0; i < points.length; i++) {
        const a = points[i];
        const b = points[(i + 1) % points.length];
        if (a[1] === b[1]) continue;
        const yMin = Math.min(a[1], b[1]);
        const yMax = Math.max(a[1], b[1]);
        if (y < yMin || y >= yMax) continue;
        xs.push(a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      }
      xs.sort((p, q) => p - q);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const from = Math.max(0, Math.ceil(xs[i]));
        const to = Math.min(this.w - 1, Math.floor(xs[i + 1]));
        for (let x = from; x <= to; x++) this.blend(x, y, color[0], color[1], color[2], alpha);
      }
    }
  }

  /** thick arc stroke: pixels whose distance to the arc is within radius ± width/2 */
  arc(cx, cy, radius, width, from, to, color, alpha = 1) {
    const outer = radius + width;
    const r0 = Math.max(0, Math.floor(cx - outer));
    const r1 = Math.min(this.w, Math.ceil(cx + outer));
    const c0 = Math.max(0, Math.floor(cy - outer));
    const c1 = Math.min(this.h, Math.ceil(cy + outer));
    for (let y = c0; y < c1; y++) {
      for (let x = r0; x < r1; x++) {
        const d = Math.hypot(x - cx, y - cy);
        if (Math.abs(d - radius) > width / 2) continue;
        let a = Math.atan2(y - cy, x - cx);
        if (a < 0) a += Math.PI * 2;
        if (a < from || a > to) continue;
        this.blend(x, y, color[0], color[1], color[2], alpha);
      }
    }
  }

  downsample(factor) {
    const out = new Canvas(Math.floor(this.w / factor), Math.floor(this.h / factor));
    for (let y = 0; y < out.h; y++) {
      for (let x = 0; x < out.w; x++) {
        let r = 0;
        let g = 0;
        let b = 0;
        let a = 0;
        for (let dy = 0; dy < factor; dy++) {
          for (let dx = 0; dx < factor; dx++) {
            const i = ((y * factor + dy) * this.w + (x * factor + dx)) * 4;
            r += this.px[i];
            g += this.px[i + 1];
            b += this.px[i + 2];
            a += this.px[i + 3];
          }
        }
        const n = factor * factor;
        const o = (y * out.w + x) * 4;
        out.px[o] = r / n;
        out.px[o + 1] = g / n;
        out.px[o + 2] = b / n;
        out.px[o + 3] = a / n;
      }
    }
    return out;
  }

  toPng() {
    const buf = Buffer.alloc(this.w * this.h * 4);
    for (let i = 0; i < this.w * this.h; i++) {
      buf[i * 4] = Math.max(0, Math.min(255, Math.round(this.px[i * 4])));
      buf[i * 4 + 1] = Math.max(0, Math.min(255, Math.round(this.px[i * 4 + 1])));
      buf[i * 4 + 2] = Math.max(0, Math.min(255, Math.round(this.px[i * 4 + 2])));
      buf[i * 4 + 3] = Math.max(0, Math.min(255, Math.round(this.px[i * 4 + 3] * 255)));
    }
    return encodePng(this.w, this.h, buf);
  }
}

function sampleStops(stops, t) {
  const tt = Math.max(0, Math.min(1, t));
  for (let i = 1; i < stops.length; i++) {
    if (tt <= stops[i][0]) {
      const [p0, c0] = stops[i - 1];
      const [p1, c1] = stops[i];
      const k = (tt - p0) / Math.max(1e-6, p1 - p0);
      return [c0[0] + (c1[0] - c0[0]) * k, c0[1] + (c1[1] - c0[1]) * k, c0[2] + (c1[2] - c0[2]) * k];
    }
  }
  return stops[stops.length - 1][1];
}

/* ---------------------------------------------------------------- scene */

const GOLD = [255, 209, 102];
const GOLD_LIGHT = [255, 233, 176];
const CYAN = [110, 231, 255];
const CREAM = [255, 244, 214];

function drawArrow(c, x, y, scale, color) {
  const l = 46 * scale;
  const w = 9.5 * scale;
  c.glow(x, y - l * 0.5, l * 1.05, color, 0.3);
  // shaft
  c.polygon(
    [
      [x - w * 0.5, y + l * 0.52],
      [x + w * 0.5, y + l * 0.52],
      [x + w * 0.5, y - l * 0.3],
      [x - w * 0.5, y - l * 0.3],
    ],
    color
  );
  // head
  c.polygon(
    [
      [x, y - l * 0.68],
      [x + w * 1.75, y - l * 0.16],
      [x - w * 1.75, y - l * 0.16],
    ],
    CREAM
  );
  // fletching (thin barbs, not a second head)
  c.polygon(
    [
      [x - w * 0.5, y + l * 0.52],
      [x - w * 1.45, y + l * 0.38],
      [x - w * 1.45, y + l * 0.3],
      [x - w * 0.5, y + l * 0.3],
    ],
    color
  );
  c.polygon(
    [
      [x + w * 0.5, y + l * 0.52],
      [x + w * 1.45, y + l * 0.38],
      [x + w * 1.45, y + l * 0.3],
      [x + w * 0.5, y + l * 0.3],
    ],
    color
  );
}

function drawRow(c, cx, cy, count, gap, scale, color) {
  for (let i = 0; i < count; i++) {
    const x = cx + (i - (count - 1) / 2) * gap;
    drawArrow(c, x, cy, scale, color);
  }
}

function paintNight(c, w, h) {
  c.gradient(0, 0, w, h, [
    [0, [26, 22, 56]],
    [0.45, [16, 13, 36]],
    [1, [7, 6, 15]],
  ]);
  // stars
  let seed = 1337;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < Math.round((w * h) / 16000); i++) {
    const x = rnd() * w;
    const y = rnd() * h * 0.9;
    const a = 0.25 + rnd() * 0.6;
    c.blend(Math.floor(x), Math.floor(y), 240, 238, 255, a);
  }
}

function paintMoon(c, cx, cy, radius) {
  c.glow(cx, cy, radius * 4.2, [255, 196, 120], 0.5);
  c.disc(cx, cy, radius, [
    [0, [255, 248, 226]],
    [0.72, [255, 228, 175]],
    [1, [247, 194, 125]],
  ], cx - radius * 0.35, cy - radius * 0.4, radius);
  for (const [dx, dy, r] of [[0.26, -0.16, 0.16], [-0.22, 0.24, 0.11], [0.08, 0.42, 0.08]]) {
    c.disc(cx + dx * radius, cy + dy * radius, r * radius, [[0, [214, 166, 108]], [1, [214, 166, 108]]]);
  }
}

function paintHills(c, w, h, baseY) {
  const layers = [
    { base: baseY - h * 0.14, amp: h * 0.035, color: [24, 19, 56] },
    { base: baseY - h * 0.07, amp: h * 0.028, color: [16, 13, 40] },
    { base: baseY, amp: h * 0.022, color: [9, 7, 22] },
  ];
  for (const layer of layers) {
    for (let x = 0; x < w; x += 2) {
      const y =
        layer.base -
        Math.sin(x * 0.0042) * layer.amp -
        Math.sin(x * 0.011 + 1.7) * layer.amp * 0.45;
      for (let yy = Math.max(0, Math.floor(y)); yy < h; yy++) {
        c.blend(x, yy, layer.color[0], layer.color[1], layer.color[2], 1);
        c.blend(x + 1, yy, layer.color[0], layer.color[1], layer.color[2], 1);
      }
    }
  }
  c.glow(w * 0.5, baseY, w * 0.5, [255, 170, 90], 0.16);
}

function makeIcon() {
  const S = 1024; // 2x of 512
  const c = new Canvas(S, S);
  paintNight(c, S, S);
  paintMoon(c, S * 0.79, S * 0.2, S * 0.075);

  // warm stage glow behind the arrows
  c.glow(S * 0.5, S * 0.56, S * 0.5, [255, 176, 70], 0.55);

  // ground band with a warm rim
  for (let y = Math.floor(S * 0.9); y < S; y++) {
    for (let x = 0; x < S; x++) c.blend(x, y, 9, 7, 19, 1);
  }
  c.glow(S * 0.5, S * 0.9, S * 0.55, [255, 170, 90], 0.3);

  drawRow(c, S * 0.5, S * 0.58, 3, S * 0.215, 2.55, GOLD);

  return c.downsample(2).toPng();
}

function makeWide() {
  const W = 1920;
  const H = 1080;
  const c = new Canvas(W, H);
  paintNight(c, W, H);
  paintMoon(c, W * 0.8, H * 0.24, H * 0.13);
  paintHills(c, W, H, H * 0.86);

  c.glow(W * 0.46, H * 0.55, W * 0.3, [255, 176, 70], 0.38);
  drawRow(c, W * 0.46, H * 0.62, 9, W * 0.05, 1.05, GOLD);
  drawRow(c, W * 0.46, H * 0.5, 7, W * 0.05, 0.85, GOLD_LIGHT);
  drawRow(c, W * 0.46, H * 0.38, 5, W * 0.05, 0.7, GOLD);
  // cyan accents for the other two arrows of the trio
  drawArrow(c, W * 0.9, H * 0.55, 0.9, CYAN);
  drawArrow(c, W * 0.06, H * 0.55, 0.9, [255, 122, 107]);
  return c.toPng();
}

function makeTall() {
  const W = 1080;
  const H = 1920;
  const c = new Canvas(W, H);
  paintNight(c, W, H);
  paintMoon(c, W * 0.68, H * 0.16, H * 0.075);
  paintHills(c, W, H, H * 0.88);

  c.glow(W * 0.5, H * 0.55, W * 0.42, [255, 176, 70], 0.4);
  drawRow(c, W * 0.5, H * 0.66, 8, W * 0.075, 1.0, GOLD);
  drawRow(c, W * 0.5, H * 0.55, 6, W * 0.075, 0.82, GOLD_LIGHT);
  drawRow(c, W * 0.5, H * 0.45, 4, W * 0.075, 0.66, GOLD);
  c.glow(W * 0.5, H * 0.84, W * 0.3, [255, 170, 90], 0.24);
  return c.toPng();
}

function makeSquare() {
  const S = 1080;
  const c = new Canvas(S, S);
  paintNight(c, S, S);
  paintMoon(c, S * 0.76, S * 0.22, S * 0.085);
  paintHills(c, S, S, S * 0.85);
  c.glow(S * 0.5, S * 0.56, S * 0.34, [255, 176, 70], 0.4);
  drawRow(c, S * 0.5, S * 0.62, 7, S * 0.068, 0.95, GOLD);
  drawRow(c, S * 0.5, S * 0.5, 5, S * 0.068, 0.78, GOLD_LIGHT);
  return c.toPng();
}

const outDir = resolve("publish");
mkdirSync(outDir, { recursive: true });
const files = [
  ["icon-512.png", makeIcon()],
  ["cover-wide-1920x1080.png", makeWide()],
  ["cover-tall-1080x1920.png", makeTall()],
  ["promo-square-1080x1080.png", makeSquare()],
];
for (const [name, buf] of files) {
  writeFileSync(resolve(outDir, name), buf);
  console.log("wrote publish/" + name, Math.round(buf.length / 1024) + "KB");
}

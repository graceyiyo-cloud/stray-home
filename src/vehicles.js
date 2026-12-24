// 車子和機車：用距離場刻出圓潤的車身，再加上輪子、車燈、車牌
import * as THREE from 'three';
import { carve, sculpt, SD } from './sculpt.js';
import { sign, fitText, FONT } from './kit.js';
import { lerp, clamp } from './util.js';

const geo = new Map(), toGeo = (m) => { const g = new THREE.BufferGeometry(), c = new Float32Array(m.count * 3); for (let i = 0; i < m.count; i++) c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = lerp(0.55, 1, m.ao[i]); g.setAttribute('position', new THREE.BufferAttribute(m.position, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m.normal, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setIndex(m.index); return g; };
const memo = (k, f) => { if (!geo.has(k)) geo.set(k, f()); return geo.get(k); };

// 車款：車頭朝 +z；b 車身下半、c 車廂（底→頂逐漸收窄）、win 側窗範圍、ax 前後輪位置
export const CARS = {
  hatch: { l: 3.4, w: 1.56, bot: 0.41, belt: 0.95, top: 1.5, cz: -0.22, ch: [1.22, 0.9], cw: [0.7, 0.58], shift: -0.08, nose: 0.1, ax: [1.06, -1.08], wr: 0.31, win: [[-1.0, -0.26], [-0.16, 0.62]] },
  sedan: { l: 4.1, w: 1.64, bot: 0.41, belt: 0.92, top: 1.42, cz: -0.22, ch: [1.2, 0.72], cw: [0.72, 0.58], shift: -0.04, nose: 0.06, ax: [1.28, -1.24], wr: 0.32, win: [[-0.88, -0.2], [-0.1, 0.58]] },
  van: { l: 3.9, w: 1.7, bot: 0.42, belt: 1.02, top: 1.92, cz: -0.12, ch: [1.8, 1.52], cw: [0.8, 0.72], shift: -0.12, nose: 0.12, ax: [1.24, -1.2], wr: 0.32, win: [[0.42, 1.12]] },
  truck: { l: 3.7, w: 1.56, bot: 0.45, belt: 1.02, top: 1.72, cz: 1.24, ch: [0.6, 0.46], cw: [0.75, 0.66], shift: -0.04, nose: 0, ax: [1.16, -1.1], wr: 0.29, win: [[0.92, 1.42]], bed: true },
};
function carSdf(t) {
  const C = CARS[t], hl = C.l / 2, hw = C.w / 2, bh = (C.belt - C.bot) / 2;
  const cab = (x, y, z) => { const k = clamp((y - C.belt + 0.08) / (C.top - C.belt + 0.08)), sz = lerp(C.ch[0], C.ch[1], k), sx = lerp(C.cw[0], C.cw[1], k), hh = (C.top - C.belt + 0.2) / 2; return SD.box(x / sx, 0, (z - C.cz - C.shift * k) / sz, 1, 1, 1, 0.24) * Math.min(sx, sz) * 0.96 > -9 ? Math.max(SD.rect(x / sx, (z - C.cz - C.shift * k) / sz, 1, 1, 0.22) * Math.min(sx, sz), Math.abs(y - (C.top + C.belt - 0.2) / 2) - hh) : 1; };
  const roof = (x, y, z) => SD.smax(cab(x, y, z), y - C.top + 0.02 + (x * x) * 0.06, 0.1);
  const low = (x, y, z) => { const f = Math.max(0, z - C.cz - C.ch[0]), n = C.nose * f * 0.5; return C.bed ? Math.min(SD.box(x, y - (C.bot + bh), z - 1.16, hw, bh, hl - 1.16, 0.12), SD.box(x, y - (C.bot + 0.13), z, hw - 0.06, 0.13, hl - 0.04, 0.04)) : SD.box(x, y - (C.bot + bh) + n, z, hw - (Math.abs(z) / hl) ** 6 * 0.07, bh, hl, 0.19); };
  const wells = (x, y, z) => { let d = 9; for (const a of C.ax) d = Math.min(d, Math.max(Math.hypot(y - C.wr, z - a) - C.wr - 0.075, 0.46 - Math.abs(x))); return d; };
  return { C, roof, body: (x, y, z) => SD.smax(SD.smin(low(x, y, z), roof(x, y, z), 0.09), -wells(x, y, z), 0.035), glass: (x, y, z) => {
    const y0 = C.belt + 0.05, y1 = C.top - 0.14, ym = (y0 + y1) / 2, yh = (y1 - y0) / 2; let r = 9; for (const [a, b] of C.win) r = Math.min(r, Math.max(SD.rect(z - (a + b) / 2 - (y - ym) * (b > 0.4 ? -0.14 : 0), y - ym, (b - a) / 2, yh, 0.07), 0.4 - Math.abs(x)));
    r = Math.min(r, Math.max(SD.rect(x, y - ym, C.cw[0] * 0.86 - (y - ym) * 0.12, yh, 0.08), C.cz + C.ch[1] * 0.72 + C.shift - z)); if (!C.bed) r = Math.min(r, Math.max(SD.rect(x, y - ym - 0.02, C.cw[0] * 0.8, yh * 0.82, 0.08), z - (C.cz - C.ch[1] * 0.78 + C.shift))); else r = Math.min(r, Math.max(SD.rect(x, y - ym, C.cw[0] * 0.6, yh * 0.7, 0.06), z - (C.cz - C.ch[1] * 0.6)));
    return SD.smax(roof(x, y, z) - 0.009, r, 0.012); } };
}
const carBody = (t) => memo(`car${t}`, () => { const { C, body } = carSdf(t); return toGeo(carve(body, [-C.w / 2, C.bot - 0.02, -C.l / 2], [C.w / 2, C.top + 0.03, C.l / 2], 0.062, { mirror: true })); });
const carGlass = (t) => memo(`glass${t}`, () => { const { C, glass } = carSdf(t); const m = carve(glass, [-C.cw[0] - 0.04, C.belt, C.cz - C.ch[0] - 0.05], [C.cw[0] + 0.04, C.top, C.cz + C.ch[0] + 0.05], 0.042, { mirror: true, relax: 3 }); m.ao.forEach((_, i) => { m.ao[i] = lerp(0.3, 1.5, clamp((m.position[i * 3 + 1] - C.belt) / (C.top - C.belt)) ** 1.6 + Math.max(0, Math.sin(m.position[i * 3 + 2] * 3.1 + m.position[i * 3 + 1] * 5)) * 0.1); }); return toGeo(m); });

const PLATES = ['MEW-5201', 'CAT-0987', 'WOW-1314', 'PAW-2266', 'FUR-0304', 'ZZZ-0088', 'NAP-1200', 'BOX-0601', 'TUB-7788', 'HUG-0214'];
export function plate(i = 0) { const p = PLATES[i % PLATES.length]; return sign(`plate${p}`, 150, 66, (x, w, h) => { x.fillStyle = '#fbfaf5'; x.beginPath(); x.roundRect(2, 2, w - 4, h - 4, 8); x.fill(); x.strokeStyle = '#8b9096'; x.lineWidth = 2.5; x.stroke(); x.fillStyle = '#3b4247'; fitText(x, p, w / 2, h / 2 + 2, w - 18, 34, FONT.ui); }); }

export function wheel(k, x, y, z, r, w = 0.19) { const s = x > 0 ? 1 : -1; k.lathe([[0, -w / 2], [r * 0.8, -w / 2], [r * 0.96, -w * 0.4], [r, -w * 0.2], [r, w * 0.2], [r * 0.96, w * 0.4], [r * 0.8, w / 2], [0, w / 2]], '#4a4a4e', { x, y, z, rz: Math.PI / 2, n: 24, g: 0.1 }); k.lathe([[0, 0.028], [r * 0.2, 0.026], [r * 0.26, 0.01], [r * 0.52, 0.014], [r * 0.62, 0.03], [r * 0.66, 0.004]], '#d9dbdc', { x: x + s * w * 0.47, y, z, rz: -s * Math.PI / 2, n: 18, g: 0, m: 'p' }); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; k.ball(r * 0.07, '#6f7478', { x: x + s * (w * 0.47 + 0.012), y: y + Math.sin(a) * r * 0.39, z: z + Math.cos(a) * r * 0.39, n: 6, g: 0 }); } }

export function car(k, o) {
  const t = o.kind || 'hatch', C = CARS[t], hw = C.w / 2, hl = C.l / 2, col = o.c || '#d9cdb8', n = o.n || 0;
  k.add(carBody(t), col, { m: 'p', g: 0.12 }); k.add(carGlass(t), '#5c727d', { m: 'g', g: 0 });
  for (const a of C.ax) for (const s of [1, -1]) wheel(k, s * (hw - 0.115), C.wr, a, C.wr);
  k.box(C.w - 0.34, 0.05, C.l - 0.3, '#4d4a48', { y: C.bot - 0.01, r: 0.02, g: 0 }); // 底盤
  const fz = hl - (t === 'truck' ? 0.0 : 0.02), hy = C.bot + (C.belt - C.bot) * (t === 'truck' ? 0.52 : 0.56) - C.nose * 0.22;
  for (const s of [1, -1]) {
    k.ball(t === 'truck' ? [0.1, 0.075, 0.03] : [0.125, 0.085, 0.05], '#fdf5de', { x: s * (hw - 0.27), y: hy, z: fz - 0.012, m: 'e', g: 0 }); k.torus(0.1, 0.012, '#c8c9c6', { x: s * (hw - 0.27), y: hy, z: fz - 0.004, s: [1.22, 0.86, 1], m: 'p', g: 0 }); k.ball([0.05, 0.03, 0.03], '#e8a467', { x: s * (hw - 0.1), y: hy - 0.02, z: fz - 0.06, g: 0 });
    k.box(0.13, 0.17, 0.04, '#c4605a', { x: s * (hw - 0.19), y: hy - 0.06, z: -fz + 0.012, r: 0.03, m: 'e', g: 0 }); k.box(0.1, 0.05, 0.045, '#f3e6d0', { x: s * (hw - 0.19), y: hy - 0.12, z: -fz + 0.012, r: 0.015, g: 0 });
    if (t !== 'truck') for (const [a, b] of C.win) { k.box(0.012, 0.02, 0.13, '#cfd2d1', { x: s * (hw - 0.004), y: C.belt - 0.1, z: a + 0.13, r: 0.006, m: 'p', g: 0 }); k.box(0.006, C.belt - C.bot - 0.12, 0.012, '#4c4a49', { x: s * (hw - 0.003), y: C.bot + 0.09, z: b + 0.05, r: 0, g: 0 }); }
    const mz = C.win.at(-1)[1] + (t === 'truck' ? 0.1 : 0.04); k.box(0.06, 0.02, 0.03, '#5a5856', { x: s * (hw + 0.0), y: C.belt + 0.06, z: mz, r: 0.008, g: 0 }); k.ball([0.05, 0.075, 0.05], col, { x: s * (hw + 0.06), y: C.belt + 0.1, z: mz, m: 'p', g: 0 });
  }
  k.box(C.w - 0.62, 0.1, 0.03, '#55534f', { y: hy - 0.05, z: fz - 0.004, r: 0.03, g: 0 }); k.box(C.w - 0.1, 0.1, 0.08, '#8d8a84', { y: C.bot + 0.02, z: fz - 0.02, r: 0.035, g: 0.1 }); k.box(C.w - 0.1, 0.1, 0.08, '#8d8a84', { y: C.bot + 0.02, z: -fz + 0.02, r: 0.035, g: 0.1 });
  const p = plate(n); k.quad(0.3, 0.13, '#ffffff', { m: 'sign', uvr: p, y: C.bot + 0.1, z: fz + 0.024 }); k.quad(0.3, 0.13, '#ffffff', { m: 'sign', uvr: p, y: C.bot + 0.12, z: -fz - 0.024, ry: Math.PI });
  for (const s of [1, -1]) k.tube([[s * 0.02, C.belt + 0.04, C.cz + C.ch[0] * 0.93], [s * 0.26, C.belt + 0.075, C.cz + C.ch[0] * 0.91], [s * 0.5, C.belt + 0.13, C.cz + C.ch[0] * 0.87]], 0.008, '#3f3d3c', { n: 4, seg: 6, g: 0 });
  if (o.taxi) { k.box(0.44, 0.13, 0.16, '#fdf6e4', { y: C.top - 0.01, z: C.cz, r: 0.04, m: 'e', g: 0 }); const u = sign('taxi', 128, 40, (x, w, h) => { x.fillStyle = '#fdf6e4'; x.fillRect(0, 0, w, h); x.fillStyle = '#c06a4a'; fitText(x, 'TAXI', w / 2, h / 2 + 2, w - 12, 34, FONT.ui); }); for (const s of [0, Math.PI]) k.quad(0.4, 0.11, '#ffffff', { m: 'sign', uvr: u, y: C.top + 0.055, z: C.cz + (s ? -0.082 : 0.082), ry: s }); }
  if (t === 'truck') { // 小發財的車斗
    const y = C.bot + 0.27, z0 = -hl + 0.04, z1 = 0.6, L = z1 - z0; k.box(C.w - 0.02, 0.05, L, '#8f8b84', { y, z: (z0 + z1) / 2, r: 0.01, m: 'wood', g: 0 }); for (const s of [1, -1]) k.box(0.045, 0.32, L, col, { x: s * (hw - 0.03), y: y + 0.03, z: (z0 + z1) / 2, r: 0.015, m: 'p', g: 0 }); k.box(C.w - 0.02, 0.32, 0.045, col, { y: y + 0.03, z: z0 + 0.02, r: 0.015, m: 'p', g: 0 }); k.box(C.w - 0.08, 0.7, 0.04, '#7d7a75', { y: y + 0.03, z: z1 + 0.0, r: 0.015, g: 0 }); for (const s of [-0.5, 0, 0.5]) k.box(0.03, 0.62, 0.05, '#6d6a66', { x: s, y: y + 0.09, z: z1 + 0.0, r: 0.01, g: 0 });
  }
  if (t === 'van' && o.rescue) { // 我們的救援車
    const u = sign('van', 512, 200, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = '#4f7466'; fitText(x, '浪浪回家', w * 0.58, h * 0.5, w * 0.72, 92, FONT.mark); const px = w * 0.13, py = h * 0.54; x.beginPath(); x.ellipse(px, py + 14, 27, 22, 0, 0, 7); x.fill(); for (const [a, b] of [[-27, -12], [-10, -29], [11, -29], [28, -12]]) { x.beginPath(); x.ellipse(px + a, py + b, 9, 12, a * 0.012, 0, 7); x.fill(); } });
    for (const s of [1, -1]) { k.quad(1.9, 0.74, '#ffffff', { m: 'sign', uvr: u, x: s * (hw + 0.004), y: 1.32, z: -0.72, ry: s * Math.PI / 2 }); k.box(0.05, 0.09, C.l - 0.62, '#9fbfae', { x: s * (hw - 0.014), y: C.belt - 0.12, z: -0.03, r: 0.004, g: 0 }); }
  }
}

// 機車：車頭朝 +z
const scooterParts = () => memo('scooter', () => {
  const body = toGeo(sculpt([{ t: 'e', p: [0, 0.6, -0.42], r: [0.15, 0.13, 0.42], k: 0.05 }, { t: 'e', p: [0, 0.47, -0.36], r: [0.135, 0.17, 0.27], k: 0.05 }, { t: 'c', a: [0, 0.31, -0.2], z: [0, 0.3, 0.26], ra: 0.1, rz: 0.1, k: 0.06 }, { t: 'e', p: [0, 0.52, 0.42], r: [0.2, 0.29, 0.065], k: 0.05, rot: [-0.3, 0, 0] }, { t: 'e', p: [0, 0.88, 0.32], r: [0.14, 0.1, 0.12], k: 0.05 }, { t: 'c', a: [0, 0.4, 0.42], z: [0, 0.84, 0.34], ra: 0.07, rz: 0.07, k: 0.05 }, { t: 'e', p: [0, 0.47, 0.68], r: [0.085, 0.06, 0.18], k: 0.02 }], { cell: 0.032 }));
  const seat = toGeo(sculpt([{ t: 'e', p: [0, 0.73, -0.26], r: [0.128, 0.062, 0.25], k: 0.09 }, { t: 'e', p: [0, 0.752, -0.55], r: [0.13, 0.062, 0.26], k: 0.09 }], { cell: 0.026 })); return { body, seat };
});
export function scooter(k, o) {
  const P = scooterParts(), c = o.c || '#c8d4c6'; k.add(P.body, c, { m: 'p', g: 0.1 }); k.add(P.seat, o.seat || '#5b5350', { g: 0 });
  for (const z of [0.68, -0.6]) wheel(k, 0.0001, 0.225, z, 0.225, 0.11); k.box(0.24, 0.03, 0.42, '#6d6864', { y: 0.385, z: 0.08, r: 0.012, g: 0 });
  k.tube([[0.035, 0.25, 0.68], [0.05, 0.55, 0.52], [0.04, 0.86, 0.36]], 0.018, '#b9bcbb', { m: 'p', g: 0 }); k.tube([[-0.035, 0.25, 0.68], [-0.05, 0.55, 0.52], [-0.04, 0.86, 0.36]], 0.018, '#b9bcbb', { m: 'p', g: 0 });
  k.tube([[-0.33, 0.95, 0.2], [-0.2, 0.97, 0.29], [0, 0.95, 0.31], [0.2, 0.97, 0.29], [0.33, 0.95, 0.2]], 0.016, '#6b6764', { g: 0 }); for (const s of [1, -1]) { k.cyl(0.022, 0.022, 0.11, '#4b4745', { x: s * 0.33, y: 0.95, z: 0.2, rz: Math.PI / 2, ry: s * 0.6, mid: 1, n: 8, g: 0 }); k.tube([[s * 0.24, 0.98, 0.27], [s * 0.27, 1.08, 0.27], [s * 0.3, 1.13, 0.26]], 0.008, '#6b6764', { n: 5, g: 0 }); k.ball([0.055, 0.042, 0.018], '#6b6764', { x: s * 0.31, y: 1.17, z: 0.26, g: 0 }); k.ball([0.046, 0.034, 0.01], '#b7c9d1', { x: s * 0.31, y: 1.17, z: 0.246, m: 'g', g: 0 }); }
  k.ball([0.082, 0.07, 0.035], '#fdf5de', { x: 0, y: 0.88, z: 0.43, m: 'e', g: 0 }); k.box(0.17, 0.055, 0.03, '#c4605a', { y: 0.62, z: -0.835, r: 0.015, m: 'e', g: 0 }); k.quad(0.19, 0.085, '#ffffff', { m: 'sign', uvr: plate(o.n || 3), y: 0.47, z: -0.85, ry: Math.PI, rx: 0.25 }); k.box(0.12, 0.3, 0.02, '#4e4a48', { y: 0.34, z: -0.81, rx: 0.25, r: 0.01, g: 0 }); k.tube([[0.14, 0.24, -0.3], [0.16, 0.24, -0.6], [0.16, 0.3, -0.84]], 0.034, '#8d8a86', { m: 'p', g: 0 }); k.tube([[-0.06, 0.32, -0.1], [-0.16, 0.12, -0.12], [-0.2, 0.01, -0.1]], 0.012, '#6b6764', { g: 0 });
  if (o.helmet) { k.ball([0.135, 0.12, 0.15], o.helmet, { x: 0, y: 0.86, z: -0.5, m: 'p', g: 0 }); k.ball([0.12, 0.05, 0.08], '#6c7f88', { x: 0, y: 0.85, z: -0.4, m: 'g', g: 0 }); }
  if (o.bag) { k.ball([0.12, 0.13, 0.08], '#e8b4ac', { x: 0, y: 0.62, z: 0.26, g: 0 }); k.torus(0.05, 0.008, '#e8b4ac', { x: 0, y: 0.78, z: 0.27, g: 0 }); } // 掛在前面的塑膠袋
}

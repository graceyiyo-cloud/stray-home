// 毛色：每一種花色是一個「給我身上的位置，告訴你那裡是什麼顏色」的函式
import * as THREE from 'three';
import { smooth, clamp, noise3, mix3, lerp } from './util.js';

const L = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const C = (o) => { const r = {}; for (const k in o) r[k] = typeof o[k] === 'string' && o[k][0] === '#' ? L(o[k]) : o[k]; return r; };

export const COATS = {
  // 貓
  orange: C({ n: '橘貓', pat: 'tabby', base: '#f0b474', dark: '#d98d50', light: '#fff4e2', nose: '#dd8f86', iris: '#c98a2b', iris2: '#f0c564', line: '#5b3a2a' }),
  tabby: C({ n: '虎斑', pat: 'tabby', base: '#c8b08e', dark: '#7a6652', light: '#f9efdf', nose: '#c07d71', iris: '#8f9a45', iris2: '#cdd07c', line: '#3b2f28' }),
  silver: C({ n: '灰虎斑', pat: 'tabby', base: '#bfc3c8', dark: '#787c86', light: '#f4f2ee', nose: '#c08a84', iris: '#7f9a56', iris2: '#c4d38b', line: '#34343a' }),
  grey: C({ n: '灰貓', pat: 'solid', base: '#a4abb7', dark: '#949ba7', light: '#b9bfc9', nose: '#6f727c', iris: '#c98f2f', iris2: '#efc868', line: '#33353c' }),
  black: C({ n: '黑貓', pat: 'solid', base: '#575054', dark: '#484246', light: '#686165', nose: '#2c2628', iris: '#cda02c', iris2: '#f3d878', line: '#141113' }),
  tux: C({ n: '賓士貓', pat: 'tux', base: '#554e53', dark: '#484247', light: '#fff9ef', nose: '#e0a19b', iris: '#92a548', iris2: '#d2dc8b', line: '#1b181b' }),
  white: C({ n: '白貓', pat: 'solid', base: '#f8f1e5', dark: '#efe4d4', light: '#fffaf1', nose: '#e8a8a4', iris: '#5d9cc4', iris2: '#b4dcf0', line: '#6d5a52' }),
  calico: C({ n: '三花', pat: 'calico', base: '#fbf3e6', a: '#eeb173', b: '#625655', light: '#fdf7ec', nose: '#e39f98', iris: '#a99a3c', iris2: '#e2d583', line: '#4a3a35' }),
  tortie: C({ n: '玳瑁', pat: 'tortie', base: '#625552', a: '#cf9058', light: '#8a5f42', nose: '#5b4340', iris: '#b98f2f', iris2: '#ecca70', line: '#221b1b' }),
  cow: C({ n: '乳牛貓', pat: 'cow', base: '#fbf4e8', b: '#585154', light: '#fdf8ee', nose: '#e2a09b', iris: '#8fa24b', iris2: '#cfda8a', line: '#33292a' }),
  cream: C({ n: '白底橘', pat: 'cap', base: '#fcf4e6', a: '#f2bb80', b: '#e2a066', light: '#fdf8ee', nose: '#e6a29b', iris: '#c08a35', iris2: '#efcb78', line: '#5a4034' }),
  // 狗
  yellow: C({ n: '黃狗', pat: 'dog', base: '#e8bf88', dark: '#d29f66', light: '#fdf2df', nose: '#3a2f2d', iris: '#5b3a26', iris2: '#8a5a38', line: '#2c201c' }),
  dblack: C({ n: '黑狗', pat: 'dogbib', base: '#575053', dark: '#484245', light: '#f3e9da', nose: '#1f1b1c', iris: '#6a4526', iris2: '#a06a3a', line: '#141112' }),
  tan: C({ n: '四眼黑狗', pat: 'dogtan', base: '#575053', dark: '#484245', light: '#dba06a', nose: '#1f1b1c', iris: '#6a4526', iris2: '#a06a3a', line: '#141112' }),
  brindle: C({ n: '虎斑狗', pat: 'brindle', base: '#c2976b', dark: '#6a564c', light: '#ead6b8', nose: '#2c2322', iris: '#5b3a26', iris2: '#8a5a38', line: '#221916' }),
  dwhite: C({ n: '白狗', pat: 'dog', base: '#f6ecdc', dark: '#e8d6ba', light: '#fdf7ec', nose: '#3a2f2f', iris: '#5b3a26', iris2: '#8f6040', line: '#4a3a33' }),
  dpatch: C({ n: '花狗', pat: 'dogpatch', base: '#f8efe0', b: '#9f7756', light: '#fcf5e9', nose: '#34292a', iris: '#5b3a26', iris2: '#8f6040', line: '#3a2b26' }),
};

// g：身體各部位的參考尺寸（由 pet.js 給）
export function painter(coat, g, seed = 0) {
  const c = COATS[coat], [hx, hy, hz] = g.hc, o = seed * 7.13;
  const M = mix3, S = smooth;
  const muzzle = (x, y, z, r) => 1 - S(r * 0.72, r * 1.15, Math.hypot((x - g.mz[0]) * 0.85, (y - g.mz[1]) * 1.1, (z - g.mz[2]) * 0.8));
  const belly = (y, ny) => S(-0.05, -0.75, ny) * S(g.by + 0.03, g.by - 0.02, y);
  const sock = (y, h) => S(h, h * 0.55, y);
  const stripe = (v, w = 0.3) => S(w, w + 0.45, Math.sin(v));
  return (x, y, z, nx, ny, nz, part) => {
    const head = part === 'head', tail = part === 'tail', leg = part === 'leg', n1 = noise3(x * 26 + o, y * 26, z * 26);
    let r = c.base;
    if (c.pat === 'tabby') {
      let k = 0;
      if (head) {
        const u = x / g.hr[0], v = (y - hy) / g.hr[1], w = (z - hz) / g.hr[2];
        const m = Math.max(1 - S(0.03, 0.085, Math.abs(u)), 1 - S(0.03, 0.08, Math.abs(Math.abs(u) - 0.24 - v * 0.05)), 1 - S(0.025, 0.07, Math.abs(Math.abs(u) - 0.46 - v * 0.08))); // 額頭的 M
        k = m * S(0.32, 0.52, v) * S(-0.95, -0.5, w + 0.2) * 0.95;
        k = Math.max(k, stripe((v * 0.9 - w * 0.4) * 13, 0.45) * S(0.62, 0.85, Math.abs(u)) * S(0.5, 0.2, v) * 0.8);
        k = Math.max(k, stripe(w * -12, 0.2) * S(-0.15, -0.45, w) * S(-0.2, 0.2, v) * 0.75);
      } else if (tail) k = Math.max(stripe((z - g.tz) * 118, 0.0) * 0.9, S(g.tz - g.tl * 0.78, g.tz - g.tl * 0.92, z));
      else if (leg) k = stripe(y * 150 + 1, 0.35) * S(0.05, 0.075, y) * 0.75;
      else { k = stripe((z + (n1 - 0.5) * 0.02 - Math.abs(x) * 0.25) * 108 + 0.6, 0.12) * S(-0.35, 0.2, ny) * 0.9; k = Math.max(k, (1 - S(0.008, 0.02, Math.abs(x))) * S(0.5, 0.9, ny) * 0.85); }
      r = M(M(r, c.dark, k), r, 0.12 * n1);
      const li = Math.max(head ? muzzle(x, y, z, g.mr) : 0, head ? S(-0.2, -0.75, ny) * S(hy - 0.02, hy - 0.06, y) : 0, tail || leg ? 0 : belly(y, ny), leg ? sock(y, 0.05) : 0, !head && !tail && !leg ? S(0.35, 0.85, nz) * S(g.by + 0.09, g.by + 0.02, y) * 0.9 : 0);
      return M(r, c.light, li);
    }
    if (c.pat === 'solid') return M(M(r, c.dark, S(0.35, 0.75, n1) * 0.5), c.light, (head ? muzzle(x, y, z, g.mr) * 0.55 : 0) + S(-0.2, -0.9, ny) * 0.35);
    if (c.pat === 'tux') {
      const bib = !head && !tail && !leg ? Math.max(S(0.1, 0.6, nz) * S(g.by + 0.13, g.by + 0.08, y) * S(g.cw * 0.95, g.cw * 0.6, Math.abs(x)), belly(y, ny)) : 0;
      const face = head ? S(0.0, -0.03, y - hy + 0.012 + Math.abs(x) * 0.62) * S(0.0, 0.03, z - hz) : 0; const blaze = head ? S(0.012, 0.006, Math.abs(x) + Math.max(0, y - hy) * 0.16) * S(0.02, 0.04, z - hz) * S(hy + 0.055, hy + 0.03, y) : 0;
      return M(M(r, c.dark, n1 * 0.5), c.light, Math.max(bib, face, blaze, leg ? sock(y, 0.075) : 0, tail ? S(g.tz - g.tl * 0.86, g.tz - g.tl * 0.95, z) : 0));
    }
    if (c.pat === 'calico' || c.pat === 'cow' || c.pat === 'cap') {
      const cow = c.pat === 'cow', cap = c.pat === 'cap', a = c.a || c.b; let ka = 0, kb = 0;
      if (head) {
        const u = x / g.hr[0], v = (y - hy) / g.hr[1], wob = (n1 - 0.5) * 0.25;
        if (cow || cap) { ka = S(0.02, 0.2, v + Math.abs(u) * 0.95 - 0.28 + wob) * S(0.05, 0.13, Math.abs(u)); if (z < hz - 0.02) ka = Math.max(ka, S(-0.35, -0.1, v)); }
        else { ka = S(0.0, 0.14, u - 0.06 + wob) * S(-0.12, 0.06, v); kb = S(0.0, 0.14, -u - 0.14 + wob) * S(-0.02, 0.16, v); if (z < hz - 0.04) { ka = Math.max(ka, S(0, 0.1, u)); kb = Math.max(kb, S(0, 0.1, -u)); } }
      } else if (tail) { ka = S(g.tz - 0.03, g.tz - 0.05, z); if (!cow && !cap) { kb = S(g.tz - g.tl * 0.5, g.tz - g.tl * 0.55, z); } }
      else {
        const top = S(g.by - 0.0, g.by + 0.05, y) * S(-0.45, 0.0, ny), p = noise3(x * 9 + o + 3.1, y * 9 + 1.7, z * 8.5 + 9.2), q = noise3(x * 9 + o + 11.4, y * 9 + 5.3, z * 8.5 + 2.6);
        ka = S(cow ? 0.5 : 0.53, cow ? 0.56 : 0.59, p) * top; kb = cow || cap ? 0 : S(0.55, 0.61, q) * top; if (leg) { ka *= S(0.07, 0.1, y); kb *= S(0.07, 0.1, y); }
      }
      if (cap && ka > 0) { const st = stripe((head ? x * 150 : z * 110) + n1, 0.3) * 0.55; r = M(M(r, a, ka), c.b, st * ka); } else r = M(M(r, a, ka), c.b, cow ? 0 : kb);
      return M(r, c.light, (head ? muzzle(x, y, z, g.mr) : 0) * 0.9);
    }
    if (c.pat === 'tortie') {
      const p = noise3(x * 20 + o, y * 20, z * 18) * 0.65 + noise3(x * 46, y * 46 + o, z * 46) * 0.35; let k = S(0.5, 0.58, p); if (head) { const u = x / g.hr[0]; k = Math.max(k * 0.9, S(0.02, 0.09, u) * S(-0.7, -0.3, (y - hy) / g.hr[1] + n1 * 0.5) * 0.85 * S(0.3, 0.5, p + 0.12)); }
      return M(M(r, c.a, k), c.light, head ? muzzle(x, y, z, g.mr) * 0.5 : 0);
    }
    // 狗
    const bib = !head && !tail && !leg ? Math.max(S(0.15, 0.7, nz) * S(g.by + 0.2, g.by + 0.1, y), belly(y, ny)) : 0, mz = head ? muzzle(x, y, z, g.mr) : 0;
    const ear = head ? S(0.5, 0.8, (y - hy) / g.hr[1]) * S(0.42, 0.62, Math.abs(x) / g.hr[0]) : 0;
    if (c.pat === 'dog') {
      r = M(M(M(r, c.dark, S(0.4, 0.95, ny) * 0.55 + (tail ? 0.25 : 0)), c.base, n1 * 0.4), [c.dark[0] * 0.78, c.dark[1] * 0.7, c.dark[2] * 0.62], ear * 0.85);
      return M(r, c.light, Math.max(bib, mz * 0.9, head ? S(-0.1, -0.7, ny) : 0, leg ? sock(y, 0.09) * 0.9 : 0, tail ? S(0.1, -0.6, ny) * 0.7 : 0));
    }
    if (c.pat === 'dogbib') { const t = Math.min(1, Math.max(0, (y - g.by + 0.01) / 0.18)), w = 0.036 * Math.sin(Math.PI * t ** 1.25) + (n1 - 0.5) * 0.012; return M(M(r, c.dark, n1 * 0.6), c.light, Math.max(!head && !tail && !leg ? S(0.4, 0.75, nz) * S(w + 0.01, w - 0.008, Math.abs(x)) * S(0, 0.12, t) * S(1, 0.88, t) : 0, leg ? sock(y, 0.045) * 0.9 : 0)); }
    if (c.pat === 'dogtan') {
      const brow = head ? 1 - S(0.011, 0.017, Math.hypot(Math.abs(x) - g.ex * 0.82, y - g.ey - g.er * 1.45, (z - g.ez) * 0.4)) : 0, cheek = head ? mz * S(0.012, 0.022, Math.abs(x)) : 0;
      return M(M(r, c.dark, n1 * 0.6), c.light, Math.max(brow, cheek * 0.95, head ? S(-0.35, -0.8, ny) : 0, leg ? sock(y, 0.13) : 0, !head && !tail && !leg ? S(0.4, 0.8, nz) * (1 - S(0.012, 0.03, Math.abs(Math.abs(x) - 0.038))) * S(g.by + 0.16, g.by + 0.1, y) : 0));
    }
    if (c.pat === 'brindle') {
      const w = noise3(x * 14, y * 14, z * 14) * 5, k = leg ? stripe(y * 120 + w, 0.1) : head ? stripe((y * 0.6 - z) * 120 + w, 0.35) * 0.8 : stripe(z * 125 + y * 30 + w, 0.1);
      return M(M(r, c.dark, clamp(k * 0.9 + (head ? mz * 0.8 : 0))), c.light, Math.max(bib * 0.8, leg ? sock(y, 0.05) : 0));
    }
    // dogpatch
    let k = 0; if (head) k = S(0.02, 0.16, Math.abs(x) / g.hr[0] - 0.16 + (y - hy) * 1.2 + (n1 - 0.5) * 0.2) * S(-0.5, -0.2, (y - hy) / g.hr[1]); else if (tail) k = S(g.tz - 0.02, g.tz - 0.05, z) * S(g.tz - g.tl * 0.85, g.tz - g.tl * 0.7, z); else if (!leg) k = S(0.52, 0.58, noise3(x * 7 + o + 4.2, y * 7, z * 6.4 + 3.3)) * S(-0.3, 0.1, ny);
    return M(M(r, c.b, k * (1 - mz)), c.light, lerp(0, 0.5, bib));
  };
}

// 積木：把很多小零件合併成少數幾個大網格，顏色寫在頂點上；貼圖全部用畫布現場畫
import * as THREE from 'three';
import { clamp, lerp, rng, smooth, TAU } from './util.js';

const M4 = THREE.Matrix4, V3 = THREE.Vector3, Q4 = THREE.Quaternion, Eu = THREE.Euler;
const _c = new THREE.Color(), _v = new V3(), _n = new V3(), _m = new M4(), _q = new Q4(), _e = new Eu(), _s = new V3(), _p = new V3();
const geo = new Map();

// 圓角方塊：把細分過的方塊往內縮再吹圓
function rbox(w, h, d, r, seg = 1) {
  const key = `b${w.toFixed(3)},${h.toFixed(3)},${d.toFixed(3)},${r.toFixed(3)},${seg}`; if (geo.has(key)) return geo.get(key);
  let g; r = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4);
  if (r <= 0.0005) g = new THREE.BoxGeometry(w, h, d);
  else {
    const n = seg * 2 + 1, P = [], N = [], I = [], hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r;
    const ang = []; for (let i = 0; i <= seg; i++) ang.push(Math.tan((i / seg - 1) * Math.PI / 4)); const co = [...ang.map((a) => [-1, a]), ...ang.slice().reverse().map((a) => [1, -a])]; // [在哪一側, 偏移 -1..0..1]
    for (let f = 0; f < 6; f++) { const ax = f >> 1, sg = f & 1 ? -1 : 1, u = (ax + 1) % 3, v = (ax + 2) % 3, b = P.length / 3; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const o = [0, 0, 0], q = [0, 0, 0], H = [hx, hy, hz]; o[ax] = sg; q[ax] = sg * H[ax]; o[u] = co[i][1]; q[u] = co[i][0] * H[u]; o[v] = co[j][1]; q[v] = co[j][0] * H[v]; const l = Math.hypot(...o); P.push(q[0] + o[0] / l * r, q[1] + o[1] / l * r, q[2] + o[2] / l * r); N.push(o[0] / l, o[1] / l, o[2] / l); } for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = b + j * (n + 1) + i, c = a + n + 1; if (sg > 0) I.push(a, a + 1, c, a + 1, c + 1, c); else I.push(a, c, a + 1, a + 1, c, c + 1); } }
    g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I);
  }
  geo.set(key, g); return g;
}
const memo = (key, f) => { if (!geo.has(key)) geo.set(key, f()); return geo.get(key); };

export class Kit {
  constructor() { this.b = new Map(); this.M = new M4(); this.stack = []; this.tris = 0; }
  push(x = 0, y = 0, z = 0, ry = 0, s = 1) { this.stack.push(this.M.clone()); this.M.multiply(_m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(0, ry, 0)), _s.setScalar(s))); return this; }
  pushM(m) { this.stack.push(this.M.clone()); this.M.multiply(m); return this; }
  pop() { this.M = this.stack.pop(); return this; }
  at(x = 0, y = 0, z = 0) { return new V3(x, y, z).applyMatrix4(this.M); }
  // o：{ x,y,z, rx,ry,rz, s, m:材質, g:底部變暗的程度, top:頂端顏色, uv:貼圖大小, flat }
  add(g, c, o = {}) {
    const key = o.m || 'm'; let b = this.b.get(key); if (!b) this.b.set(key, b = { p: [], n: [], c: [], u: [], i: [], k: 0 });
    const s = o.s, mt = new M4().compose(_p.set(o.x || 0, o.y || 0, o.z || 0), _q.setFromEuler(_e.set(o.rx || 0, o.ry || 0, o.rz || 0)), Array.isArray(s) ? _s.set(...s) : _s.setScalar(s || 1)), W = this.M.clone().multiply(mt), nm = new THREE.Matrix3().getNormalMatrix(W), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, vc = g.attributes.color, I = g.index, base = b.k;
    _c.set(c || '#ffffff'); const r = _c.r, gg = _c.g, bb = _c.b; let t = null; if (o.top) { _c.set(o.top); t = [_c.r, _c.g, _c.b]; } let lo = 1e9, hi = -1e9; if (t) { g.computeBoundingBox(); lo = g.boundingBox.min.y; hi = g.boundingBox.max.y; } const gr = o.g ?? 0.26, big = Array.isArray(s) ? s : [s || 1, s || 1, s || 1], us = o.uv || 1;
    for (let i = 0; i < P.count; i++) {
      _v.fromBufferAttribute(P, i); _n.fromBufferAttribute(N, i); const ly = _v.y, ax = Math.abs(_n.x), ay = Math.abs(_n.y), az = Math.abs(_n.z);
      if (o.uvr && U) b.u.push(o.uvr[0] + U.getX(i) * o.uvr[2], o.uvr[1] + U.getY(i) * o.uvr[3]); else if (ay > ax && ay > az) b.u.push(((o.x || 0) + _v.x * big[0]) / us, ((o.z || 0) + _v.z * big[2]) / us); else if (ax > az) b.u.push(((o.z || 0) + _v.z * big[2]) / us, ((o.y || 0) + _v.y * big[1]) / us); else b.u.push(((o.x || 0) + _v.x * big[0]) / us, ((o.y || 0) + _v.y * big[1]) / us);
      _v.applyMatrix4(W); _n.applyMatrix3(nm).normalize(); b.p.push(_v.x, _v.y, _v.z); b.n.push(_n.x, _n.y, _n.z); let a = 1 - gr * (1 - smooth(0, 0.42, _v.y)); if (_n.y < -0.5) a *= 0.72; let R = r, G = gg, B = bb; if (t) { const k = (ly - lo) / (hi - lo || 1); R = lerp(r, t[0], k); G = lerp(gg, t[1], k); B = lerp(bb, t[2], k); } if (vc) { R *= vc.getX(i); G *= vc.getY(i); B *= vc.getZ(i); } b.c.push(R * a, G * a, B * a);
    }
    if (I) for (let i = 0; i < I.count; i++) b.i.push(base + I.getX(i)); else for (let i = 0; i < P.count; i++) b.i.push(base + i); b.k += P.count; this.tris += (I ? I.count : P.count) / 3; return this;
  }
  // 位置指底面中心，方便直接放在地上
  box(w, h, d, c, o = {}) { return this.add(rbox(w, h, d, o.r ?? 0.02, o.seg), c, { ...o, y: (o.y || 0) + (o.mid ? 0 : h / 2) }); }
  cyl(r0, r1, h, c, o = {}) { const n = o.n || 16; return this.add(memo(`c${r0},${r1},${h},${n},${o.open || 0}`, () => new THREE.CylinderGeometry(r1, r0, h, n, 1, !!o.open)), c, { ...o, y: (o.y || 0) + (o.mid ? 0 : h / 2) }); }
  ball(r, c, o = {}) { return this.add(memo(`s${o.n || 14}`, () => new THREE.SphereGeometry(1, o.n || 14, Math.ceil((o.n || 14) * 0.7))), c, { ...o, s: Array.isArray(r) ? r : [r, r, r] }); }
  lathe(pts, c, o = {}) { return this.add(memo(`l${pts.join('|')}${o.n || 20}`, () => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), o.n || 20)), c, o); }
  tube(pts, r, c, o = {}) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new V3(...p)), false, 'catmullrom', o.t ?? 0.5), o.seg || Math.max(4, pts.length * 5), r, o.n || 6), c, o); }
  torus(R, r, c, o = {}) { return this.add(memo(`t${R},${r},${o.n || 20},${o.arc || TAU}`, () => new THREE.TorusGeometry(R, r, 8, o.n || 20, o.arc || TAU)), c, o); }
  quad(w, h, c, o = {}) { return this.add(memo(`q${w},${h}`, () => new THREE.PlaneGeometry(w, h)), c, { g: 0, ...o }); } // 面向 +z
  floor(w, d, c, o = {}) { return this.add(memo(`f${w},${d}`, () => new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2)), c, { g: 0, ...o }); }
  // 直接塞入頂點（樹葉用）
  raw(key, P, N, C, I) { let b = this.b.get(key); if (!b) this.b.set(key, b = { p: [], n: [], c: [], u: [], i: [], k: 0 }); const nm = new THREE.Matrix3().getNormalMatrix(this.M), n = P.length / 3; for (let i = 0; i < n; i++) { _v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).applyMatrix4(this.M); _n.set(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]).applyMatrix3(nm).normalize(); b.p.push(_v.x, _v.y, _v.z); b.n.push(_n.x, _n.y, _n.z); b.c.push(C[i * 3], C[i * 3 + 1], C[i * 3 + 2]); b.u.push(0, 0); } for (const i of I) b.i.push(b.k + i); b.k += n; this.tris += I.length / 3; return this; }
  build(mats) {
    const G = new THREE.Group();
    for (const [k, b] of this.b) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2)); g.setIndex(b.k > 65535 ? new THREE.Uint32BufferAttribute(b.i, 1) : new THREE.Uint16BufferAttribute(b.i, 1)); const m = new THREE.Mesh(g, mats(k)); m.name = k; m.castShadow = !/^(e|floor|sign|glow)/.test(k); m.receiveShadow = !/^(e|glow)/.test(k); G.add(m); }
    return G;
  }
}

// ── 還給顯示卡 ──
// 模型、陰影貼圖、只有這個場景在用的圖。共用的模型下次畫的時候會自己再傳一次
export function free(g) { g.traverse((o) => { if (o.isLight) o.dispose(); o.geometry?.dispose(); if (o.isSkinnedMesh) o.skeleton.dispose(); if (o.material?.map?.userData.once) o.material.map.dispose(); }); }

// ── 貼圖 ──
const texCache = new Map();
export function canvasTex(key, w, h, draw, { repeat = true, srgb = true, aniso = 8 } = {}) {
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h); const t = new THREE.CanvasTexture(c); if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; texCache.set(key, t); return t;
}
const grey = (v, a = 1) => `rgba(${v | 0},${v | 0},${v | 0},${a})`;
function speckle(x, w, h, r, n, lo, hi, s0, s1, a = 1) { for (let i = 0; i < n; i++) { const px = r() * w, py = r() * h, s = r.range(s0, s1); x.fillStyle = grey(r.range(lo, hi), a); for (const ox of [0, w, -w]) for (const oy of [0, h, -h]) if (px + ox > -s && px + ox < w + s && py + oy > -s && py + oy < h + s) { x.beginPath(); x.ellipse(px + ox, py + oy, s, s * r.range(0.6, 1), r() * 3, 0, 7); x.fill(); } } }
function blotch(x, w, h, r, n, lo, hi, s0, s1, a) { for (let i = 0; i < n; i++) { const px = r() * w, py = r() * h, s = r.range(s0, s1), v = r.range(lo, hi); for (const ox of [0, w, -w]) for (const oy of [0, h, -h]) { if (px + ox < -s || px + ox > w + s || py + oy < -s || py + oy > h + s) continue; const g = x.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, s); g.addColorStop(0, grey(v, a)); g.addColorStop(1, grey(v, 0)); x.fillStyle = g; x.fillRect(px + ox - s, py + oy - s, s * 2, s * 2); } } }
const DRAW = {
  tile: (x, w, h) => { const r = rng(3), R = 14, C = 4; x.fillStyle = grey(196); x.fillRect(0, 0, w, h); for (let j = 0; j < R; j++) for (let i = -1; i < C; i++) { const a = w / C, b = h / R, ox = j % 2 ? a / 2 : 0, v = 236 + r() * 19; const seed = rng((j * 31 + ((i + C) % C)) * 7 + 5)(); x.fillStyle = grey(228 + seed * 27); x.fillRect(i * a + ox + 1.6, j * b + 1.6, a - 3.2, b - 3.2); x.fillStyle = grey(255, 0.35); x.fillRect(i * a + ox + 1.6, j * b + 1.6, a - 3.2, 2); x.fillStyle = grey(120, 0.12); x.fillRect(i * a + ox + 1.6, (j + 1) * b - 4, a - 3.2, 2.4); void v; } },
  mosaic: (x, w, h) => { const n = 12, a = w / n; x.fillStyle = grey(206); x.fillRect(0, 0, w, h); const r = rng(9); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { x.fillStyle = grey(226 + r() * 29); x.beginPath(); x.roundRect(i * a + 1.6, j * a + 1.6, a - 3.2, a - 3.2, 3); x.fill(); } },
  brick: (x, w, h) => { const r = rng(5), R = 12, C = 4; x.fillStyle = grey(214); x.fillRect(0, 0, w, h); for (let j = 0; j < R; j++) for (let i = -1; i < C; i++) { const a = w / C, b = h / R, ox = j % 2 ? a / 2 : 0; x.fillStyle = grey(200 + rng(j * 17 + (i + C) % C)() * 48); x.beginPath(); x.roundRect(i * a + ox + 2.5, j * b + 2.5, a - 5, b - 5, 3); x.fill(); } speckle(x, w, h, r, 700, 150, 255, 0.5, 1.6, 0.35); },
  corr: (x, w, h) => { const n = 10; for (let i = 0; i < w; i++) { x.fillStyle = grey(222 + 30 * Math.sin(i / w * n * TAU)); x.fillRect(i, 0, 1, h); } const r = rng(2); blotch(x, w, h, r, 14, 130, 170, 30, 90, 0.18); },
  shutter: (x, w, h) => { const n = 12; for (let j = 0; j < h; j++) { const t = (j / h * n) % 1; x.fillStyle = grey(t < 0.1 ? 170 : 226 + 26 * Math.sin(t * Math.PI)); x.fillRect(0, j, w, 1); } },
  concrete: (x, w, h) => { const r = rng(7); x.fillStyle = grey(234); x.fillRect(0, 0, w, h); blotch(x, w, h, r, 46, 190, 255, 40, 130, 0.22); speckle(x, w, h, r, 1500, 175, 255, 0.4, 1.4, 0.4); },
  wood: (x, w, h) => { const r = rng(4), n = 5; for (let i = 0; i < n; i++) { x.fillStyle = grey(222 + r() * 26); x.fillRect(0, i * h / n, w, h / n); for (let k = 0; k < 26; k++) { x.strokeStyle = grey(180, 0.22); x.lineWidth = r.range(0.5, 1.6); const y = (i + r()) * h / n; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(w * 0.3, y + r.range(-3, 3), w * 0.6, y + r.range(-3, 3), w, y); x.stroke(); } x.fillStyle = grey(150, 0.55); x.fillRect(0, i * h / n, w, 1.6); } },
  asphalt: (x, w, h) => { const r = rng(11); x.fillStyle = grey(222); x.fillRect(0, 0, w, h); blotch(x, w, h, r, 30, 180, 250, 60, 170, 0.2); speckle(x, w, h, r, 9000, 160, 255, 0.5, 1.5, 0.5); speckle(x, w, h, r, 900, 235, 255, 0.8, 1.8, 0.7); },
  paver: (x, w, h) => { const r = rng(13), n = 4, a = w / n; x.fillStyle = grey(186); x.fillRect(0, 0, w, h); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const v = 226 + r() * 29; x.fillStyle = grey(v); x.beginPath(); x.roundRect(i * a + 2, j * a + 2, a - 4, a - 4, 5); x.fill(); x.strokeStyle = grey(200, 0.5); x.lineWidth = 1.5; for (let k = 1; k < 4; k++) { x.beginPath(); if ((i + j) % 2) { x.moveTo(i * a + 8, j * a + k * a / 4); x.lineTo(i * a + a - 8, j * a + k * a / 4); } else { x.moveTo(i * a + k * a / 4, j * a + 8); x.lineTo(i * a + k * a / 4, j * a + a - 8); } x.stroke(); } } speckle(x, w, h, r, 2200, 170, 255, 0.4, 1.3, 0.35); },
  grass: (x, w, h) => { const r = rng(17); x.fillStyle = grey(222); x.fillRect(0, 0, w, h); blotch(x, w, h, r, 60, 170, 255, 30, 90, 0.3); for (let i = 0; i < 5200; i++) { const px = r() * w, py = r() * h, l = r.range(5, 13), a = r.range(-0.7, 0.7) - Math.PI / 2; x.strokeStyle = grey(r.range(165, 255), 0.5); x.lineWidth = r.range(0.7, 1.7); x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); } },
  dirt: (x, w, h) => { const r = rng(19); x.fillStyle = grey(226); x.fillRect(0, 0, w, h); blotch(x, w, h, r, 60, 175, 255, 30, 120, 0.3); speckle(x, w, h, r, 1300, 150, 255, 0.6, 3.2, 0.45); },
  plaster: (x, w, h) => { const r = rng(23); x.fillStyle = grey(244); x.fillRect(0, 0, w, h); blotch(x, w, h, r, 40, 215, 255, 50, 150, 0.3); speckle(x, w, h, r, 1600, 215, 255, 0.4, 1.4, 0.35); },
  terrazzo: (x, w, h) => { const r = rng(29); x.fillStyle = grey(240); x.fillRect(0, 0, w, h); speckle(x, w, h, r, 1500, 150, 255, 1.2, 4.6, 0.75); x.strokeStyle = 'rgba(176,150,96,.8)'; x.lineWidth = 3; x.strokeRect(0, 0, w, h); },
  terra: (x, w, h) => { const r = rng(37); x.fillStyle = grey(238); x.fillRect(0, 0, w, h); speckle(x, w, h, r, 1700, 150, 255, 1, 3.8, 0.7); },
  fabric: (x, w, h) => { const r = rng(31); x.fillStyle = grey(238); x.fillRect(0, 0, w, h); for (let i = 0; i < h; i += 3) { x.fillStyle = grey(r.range(205, 235), 0.5); x.fillRect(0, i, w, 1.4); } for (let i = 0; i < w; i += 3) { x.fillStyle = grey(r.range(225, 255), 0.4); x.fillRect(i, 0, 1.4, h); } },
};
export const tex = (k) => canvasTex(`t:${k}`, 512, 512, DRAW[k]);

// ── 材質 ──（所有場景共用；time 用來搖樹葉，night 讓燈亮起來）
export const U = { time: { value: 0 }, night: { value: 0 }, wind: { value: 1 } };
const mats = new Map();
export const SWAY = 'float sw_=sin(uTime*1.35+wp_.x*.9+wp_.z*1.1)+.5*sin(uTime*2.7+wp_.x*2.3+wp_.y*1.7);';
function swayMat() { const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); m.onBeforeCompile = (s) => { s.uniforms.uTime = U.time; s.uniforms.uWind = U.wind; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime,uWind;').replace('#include <begin_vertex>', `vec3 transformed=position;{vec3 wp_=position;${SWAY}transformed.xz+=sw_*.012*uWind*smoothstep(.1,2.5,position.y);transformed.y+=sin(uTime*3.1+wp_.x*7.+wp_.z*5.)*.004*uWind;}`); softBack(s); }; return m; }
// 葉子背光時也要透亮，不要變成黑的
export function softBack(s) { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);').replace('#include <opaque_fragment>', 'outgoingLight+=diffuseColor.rgb*.1;\n#include <opaque_fragment>'); }
export function mat(k) {
  if (mats.has(k)) return mats.get(k); let m; const [a, b] = k.split(':');
  if (a === 'm') m = new THREE.MeshLambertMaterial({ vertexColors: true });
  else if (a === 'm2') m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  else if (a === 'g') m = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: '#9fb4c0' });
  else if (a === 'p') m = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 46, specular: '#4d4a46' });
  else if (a === 'e') { m = new THREE.MeshBasicMaterial({ vertexColors: true }); m.onBeforeCompile = (s) => { s.uniforms.uNight = U.night; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=mix(.62,1.25,uNight);'); }; }
  else if (a === 'w') { m = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 80, specular: '#8fa3ad' }); m.onBeforeCompile = (s) => { s.uniforms.uNight = U.night; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;').replace('#include <opaque_fragment>', 'outgoingLight+=diffuseColor.rgb*vec3(1.35,1.02,.62)*uNight*1.5;\n#include <opaque_fragment>'); }; } // 夜裡會亮的窗
  else if (a === 'glass') m = new THREE.MeshPhongMaterial({ vertexColors: true, transparent: true, opacity: 0.22, shininess: 120, specular: '#ffffff', depthWrite: false, side: THREE.DoubleSide });
  else if (a === 'floor') { m = new THREE.MeshLambertMaterial({ vertexColors: true, map: tex(b), polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }); }
  else if (a === 'sign') m = new THREE.MeshLambertMaterial({ vertexColors: true, map: signTex(), alphaTest: 0.35, alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  else if (a === 'signe') { m = new THREE.MeshLambertMaterial({ vertexColors: true, map: signTex(), alphaTest: 0.35, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }); m.onBeforeCompile = (s) => { s.uniforms.uNight = U.night; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;').replace('#include <opaque_fragment>', 'outgoingLight+=diffuseColor.rgb*(uNight*.85+.06);\n#include <opaque_fragment>'); }; }
  else if (a === 'leaf') m = swayMat();
  else m = new THREE.MeshLambertMaterial({ vertexColors: true, map: tex(b || a) });
  mats.set(k, m); return m;
}

// ── 招牌與紙張：全部畫在同一張圖集上 ──
let atlas, ax, cur = { x: 0, y: 0, h: 0 }, slots = new Map(), pending = [];
const AS = 2048;
function signTex() { if (!atlas) { const c = document.createElement('canvas'); c.width = c.height = AS; ax = c.getContext('2d'); atlas = new THREE.CanvasTexture(c); atlas.colorSpace = THREE.SRGBColorSpace; atlas.anisotropy = 8; } return atlas; }
// draw(ctx, w, h) 會在字型載入後再重畫一次
export function sign(key, w, h, draw) {
  signTex(); if (slots.has(key)) return slots.get(key).uv;
  if (cur.x + w + 4 > AS) { cur.x = 0; cur.y += cur.h + 4; cur.h = 0; } const s = { x: cur.x, y: cur.y, w, h, draw }; cur.x += w + 4; cur.h = Math.max(cur.h, h); if (s.y + h > AS) console.warn('招牌圖集滿了', key);
  s.uv = [s.x / AS, 1 - (s.y + h) / AS, w / AS, h / AS]; slots.set(key, s); pending.push(s); paintSign(s); return s.uv;
}
function paintSign(s) { ax.save(); ax.clearRect(s.x, s.y, s.w, s.h); ax.beginPath(); ax.rect(s.x, s.y, s.w, s.h); ax.clip(); ax.translate(s.x, s.y); s.draw(ax, s.w, s.h); ax.restore(); atlas.needsUpdate = true; }
export function repaintSigns() { for (const s of slots.values()) paintSign(s); }
export const FONT = { mark: '"LXGW Marker Gothic","LXGW WenKai TC","Microsoft JhengHei",sans-serif', hand: '"Iansui","DFKai-SB","BiauKai",serif', ui: '"Huninn","PingFang TC","Microsoft JhengHei",sans-serif' };
export function fitText(x, t, cx, cy, maxW, size, font, vertical) {
  x.textAlign = 'center'; x.textBaseline = 'middle';
  if (vertical) { const ch = [...t], st = Math.min(size, maxW / ch.length); x.font = `${st * 0.92}px ${font}`; ch.forEach((c, i) => x.fillText(c, cx, cy + (i - (ch.length - 1) / 2) * st)); return; }
  x.font = `${size}px ${font}`; const w = x.measureText(t).width; if (w > maxW) x.font = `${size * maxW / w}px ${font}`; x.fillText(t, cx, cy);
}

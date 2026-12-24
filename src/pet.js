// 貓狗：捏出身體、長毛、骨架、姿勢與表情
import * as THREE from 'three';
import { sculpt } from './sculpt.js';
import { painter, COATS } from './coats.js';
import { Ground } from './ground.js';
import { free } from './kit.js';
import { clamp, damp, lerp, smooth, wrap, TAU } from './util.js';

const HIPS = 0, SPINE = 1, CHEST = 2, NECK = 3, HEAD = 4, EARL = 5, EARR = 6, TAIL = 7, TN = 6, LEG = 13, PAW = 17; // 腿與腳的順序：左前、右前、左後、右後（牠自己的左邊是 +x）
const { Vector3: V3, Quaternion: Q4, Euler } = THREE;

// ── 體型 ──
const CAT = {
  sp: 'cat', cell: 0.0088, hips: [0, 0.165, -0.115], spine: [0, 0.17, -0.012], chest: [0, 0.17, 0.082], neck: [0, 0.2, 0.115], head: [0, 0.25, 0.145], hc: [0, 0.302, 0.172], hr: [0.12, 0.1, 0.098],
  jf: [0.046, 0.135, 0.098], jb: [0.054, 0.12, -0.122], pf: [0.046, 0.024, 0.11], pb: [0.054, 0.024, -0.106], tail: [0, 0.2, -0.175], tl: 0.3, tr: [0.025, 0.021], ear: { w: 0.082, h: 0.086, d: 0.026, x: 0.07, y: 0.068, z: -0.006, rz: 0.3, ry: 0.32 },
  eye: { x: 0.05, y: -0.01, r: 0.0335 }, fat: 1, leg: 0.028, fur: 0.017, by: 0.13, cw: 0.07,
};
const DOG = {
  sp: 'dog', cell: 0.0108, hips: [0, 0.31, -0.17], spine: [0, 0.315, -0.02], chest: [0, 0.305, 0.115], neck: [0, 0.36, 0.165], head: [0, 0.45, 0.2], hc: [0, 0.49, 0.232], hr: [0.104, 0.095, 0.104],
  jf: [0.055, 0.245, 0.13], jb: [0.058, 0.235, -0.185], pf: [0.055, 0.028, 0.146], pb: [0.058, 0.028, -0.172], tail: [0, 0.355, -0.25], tl: 0.3, tr: [0.026, 0.02], ear: { w: 0.075, h: 0.098, d: 0.026, x: 0.066, y: 0.066, z: -0.012, rz: 0.24, ry: 0.35 },
  eye: { x: 0.046, y: 0.006, r: 0.026 }, fat: 1, leg: 0.03, fur: 0.013, by: 0.25, cw: 0.075, mz: 0.13,
};
const PUP = {
  sp: 'dog', cell: 0.0088, hips: [0, 0.155, -0.105], spine: [0, 0.16, -0.01], chest: [0, 0.16, 0.078], neck: [0, 0.195, 0.108], head: [0, 0.24, 0.135], hc: [0, 0.29, 0.16], hr: [0.112, 0.1, 0.1],
  jf: [0.048, 0.125, 0.092], jb: [0.052, 0.115, -0.112], pf: [0.048, 0.027, 0.106], pb: [0.052, 0.027, -0.096], tail: [0, 0.195, -0.165], tl: 0.17, tr: [0.023, 0.015], ear: { w: 0.078, h: 0.092, d: 0.022, x: 0.088, y: 0.05, z: -0.004, rz: 0.55, ry: 0.25 },
  eye: { x: 0.045, y: -0.004, r: 0.026 }, fat: 1.06, leg: 0.031, fur: 0.015, by: 0.12, cw: 0.07, mz: 0.075,
};
const BODY = {
  cat: CAT, fat: { ...CAT, fat: 1.32, by: 0.12 }, slim: { ...CAT, fat: 0.9 }, kit: { ...CAT, sc: 0.74, hr: [0.126, 0.106, 0.102], eye: { x: 0.052, y: -0.014, r: 0.036 }, tl: 0.22 },
  dog: DOG, big: { ...DOG, sc: 1.12, fat: 1.08 }, pup: PUP,
};

function prims(s) {
  const P = [], w = s.fat, e = (b, p, r, k = 0.03, rot) => P.push({ t: 'e', b, p, r, k, rot }), c = (b, a, z, ra, rz, k = 0.02) => P.push({ t: 'c', b, a, z, ra, rz, k }), two = (f) => { f(1, 0); f(-1, 1); };
  const [hx, hy, hz] = s.hc, h = s.hr, cat = s.sp === 'cat', pup = s === PUP, g = cat || pup ? 1 : 1.12;
  if (cat || pup) {
    e(HIPS, [0, s.hips[1] - 0.002, s.hips[2] + 0.003], [0.081 * w, 0.08 * lerp(1, w, 0.8), 0.088], 0.05); e(SPINE, [0, s.spine[1] - 0.006 - (w - 1) * 0.05, s.spine[2]], [0.08 * w, 0.081 * lerp(1, w, 0.9), 0.092], 0.05); e(CHEST, [0, s.chest[1] - 0.001, s.chest[2] - 0.004], [0.076 * lerp(1, w, 0.6), 0.082, 0.078], 0.05);
    c(NECK, [0, s.neck[1] - 0.002, s.neck[2] - 0.018], [0, s.head[1] + 0.008, s.head[2] + 0.004], 0.06, 0.064, 0.035);
  } else {
    e(HIPS, s.hips, [0.08, 0.084, 0.098], 0.05); e(SPINE, [0, s.spine[1] - 0.002, s.spine[2]], [0.076 * w, 0.078 * w, 0.115], 0.05); e(CHEST, [0, s.chest[1] - 0.012, s.chest[2]], [0.086 * w, 0.106 * w, 0.1], 0.05);
    c(NECK, [0, s.neck[1] - 0.022, s.neck[2] - 0.02], [0, s.head[1] + 0.004, s.head[2] + 0.008], 0.07, 0.06, 0.04);
  }
  e(HEAD, s.hc, h, 0.03);
  if (cat) {
    two((x) => e(HEAD, [x * 0.056 * (w > 1.1 ? 1.12 : 1), hy - 0.026, hz + 0.026], [0.054 * (w > 1.1 ? 1.14 : 1), 0.046, 0.05], 0.03)); two((x) => e(HEAD, [x * 0.019, hy - 0.036, hz + 0.09], [0.025, 0.0205, 0.022], 0.012)); e(HEAD, [0, hy - 0.052, hz + 0.08], [0.02, 0.013, 0.018], 0.012); e(HEAD, [0, hy - 0.012, hz + 0.086], [0.017, 0.02, 0.016], 0.018);
  } else {
    const m = s.mz, by = hy - 0.03; two((x) => e(HEAD, [x * 0.045, hy - 0.024, hz + 0.02], [0.05, 0.045, 0.05], 0.03));
    c(HEAD, [0, by, hz + 0.055], [0, by - 0.006, hz + 0.06 + m * 0.72], 0.047 * (pup ? 0.95 : 1), 0.034 * (pup ? 1.02 : 1), 0.028); two((x) => e(HEAD, [x * 0.014, by - 0.012, hz + 0.058 + m * 0.7], [0.022, 0.02, 0.026], 0.014));
  }
  two((x, i) => {
    e(CHEST, [x * s.jf[0] * 1.02, s.jf[1] + 0.012 * g, s.jf[2] - 0.004], [0.036 * g, 0.052 * g, 0.042 * g], 0.03); c(LEG + i, [x * s.jf[0], s.jf[1], s.jf[2]], [x * s.pf[0], s.pf[1] + 0.012, s.pf[2] - 0.007], s.leg * 1.08, s.leg * 0.93, 0.022); e(PAW + i, [x * s.pf[0], s.pf[1], s.pf[2] + 0.004], [s.leg * 1.12, s.pf[1], s.leg * 1.45], 0.014);
    e(HIPS, [x * s.jb[0] * lerp(1, w, 0.5), s.jb[1] + 0.012 * g, s.jb[2] - 0.002], [0.042 * g, 0.062 * g * (cat || pup ? 1 : 1.18), 0.06 * g], 0.032); c(LEG + 2 + i, [x * s.jb[0], s.jb[1] - 0.012, s.jb[2]], [x * s.pb[0], s.pb[1] + 0.012, s.pb[2] - 0.009], s.leg * 1.2, s.leg * 0.93, 0.024); e(PAW + 2 + i, [x * s.pb[0], s.pb[1], s.pb[2] + 0.004], [s.leg * 1.12, s.pb[1], s.leg * 1.5], 0.014);
  });
  return P;
}

// ── 網格：身體＋尾巴＋耳朵合成一張皮 ──
const cache = new Map();
function base(body, tip) {
  const key = `${body}|${tip || ''}`; if (cache.has(key)) return cache.get(key);
  const s = BODY[body], m = cache.get(`${body}|raw`) || sculpt(prims(s), { cell: s.cell }); cache.set(`${body}|raw`, m);
  const pos = [...m.position], nor = [...m.normal], idx = [...m.index], si = [...m.skinIndex], sw = [...m.skinWeight], ao = [...m.ao], part = [], inner = [];
  for (let i = 0; i < m.count; i++) { const b = m.prims[m.near[i]].b; part.push(b === HEAD ? 'head' : b >= LEG ? 'leg' : 'body'); inner.push(0); }
  // 尾巴
  const RN = 26, SN = 10, [r0, r1] = s.tr, t0 = pos.length / 3, t1 = 1 - r1 / s.tl;
  for (let i = 0; i <= RN; i++) { const e = i - (RN - 6), t = e > 0 ? t1 + (1 - t1) * Math.sin(e / 6 * Math.PI / 2) : i / (RN - 6) * t1, cp = e > 0 ? Math.cos(e / 6 * Math.PI / 2) : 1, r = lerp(r0, r1, t) * (s.sp === 'dog' ? 0.85 + 0.5 * Math.sin(t * Math.PI * 0.8) : 1) * cp + 1e-4, z = s.tail[2] - t * s.tl, f = t * TN - 0.5, b0 = clamp(Math.floor(f), 0, TN - 1), b1 = Math.min(TN - 1, b0 + 1), w1 = clamp(f - b0);
    for (let j = 0; j < SN; j++) { const a = j / SN * TAU, x = Math.sin(a), y = Math.cos(a); pos.push(x * r, s.tail[1] + y * r, z); nor.push(x * cp, y * cp, e > 0 ? -Math.sin(e / 6 * Math.PI / 2) : 0); const root = 1 - smooth(0, 0.12, t); si.push(TAIL + b0, TAIL + b1, HIPS, 0); sw.push((1 - w1) * (1 - root), w1 * (1 - root), root, 0); ao.push(lerp(0.75, 1, smooth(0, 0.15, t))); part.push('tail'); inner.push(0); } }
  for (let i = 0; i < RN; i++) for (let j = 0; j < SN; j++) { const a = t0 + i * SN + j, b = t0 + i * SN + (j + 1) % SN; idx.push(a, b, a + SN, b, b + SN, a + SN); }
  // 耳朵：前後兩面的三角殼；剪耳就是把尖端壓平
  const E = s.ear, UN = 8, VN = 8;
  for (const sd of [1, -1]) {
    const bone = sd > 0 ? EARL : EARR, cut = tip && ((tip === 'L') === (sd > 0)) ? 0.68 : 9, q = new Q4().setFromEuler(new Euler(-0.12, sd * E.ry, -sd * E.rz, 'YXZ')), o = new V3(sd * E.x, s.hc[1] + E.y, s.hc[2] + E.z), v = new V3();
    for (const face of [0, 1]) {
      const g0 = pos.length / 3, tmp = [];
      for (let j = 0; j <= VN; j++) for (let i = 0; i <= UN; i++) { const vv = j / VN, u = i / UN * 2 - 1, half = E.w * 0.5 * Math.pow(1 - vv, 0.78) * (1 + 0.12 * Math.sin(vv * Math.PI)) + 0.0015, bul = (1 - u * u) * (1 - vv * 0.72), y = Math.min(vv, cut) * E.h - 0.016 + (vv > cut ? Math.sin(i * 2.4) * 0.0012 : 0);
        v.set(u * half, y, (face ? -0.22 : -1) * E.d * bul - 0.002 * face * bul); tmp.push(v.clone()); }
      const at = (j, i) => tmp[j * (UN + 1) + i], a = new V3(), b = new V3();
      for (let j = 0; j <= VN; j++) for (let i = 0; i <= UN; i++) {
        a.subVectors(at(j, Math.min(UN, i + 1)), at(j, Math.max(0, i - 1))); b.subVectors(at(Math.min(VN, j + 1), i), at(Math.max(0, j - 1), i)); const n = a.cross(b); if (n.lengthSq() < 1e-14) n.set(0, 0, 1); n.normalize(); if ((face ? n.z : -n.z) < 0) n.negate(); const p = at(j, i).clone().applyQuaternion(q).add(o); n.applyQuaternion(q);
        pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); si.push(bone, HEAD, 0, 0); const lowr = 1 - smooth(0.05, 0.3, j / VN); sw.push(1 - lowr * 0.6, lowr * 0.6, 0, 0); ao.push(face ? lerp(0.62, 1, j / VN) : lerp(0.8, 1, j / VN)); part.push('head'); inner.push(face ? smooth(0.95, 0.6, Math.abs(i / UN * 2 - 1)) * smooth(0.98, 0.8, j / VN) : -0.5);
      }
      for (let j = 0; j < VN; j++) for (let i = 0; i < UN; i++) { const p = g0 + j * (UN + 1) + i, r = p + UN + 1; if (face) idx.push(p, p + 1, r, p + 1, r + 1, r); else idx.push(p, r, p + 1, p + 1, r, r + 1); }
    }
  }
  // 五官的位置：從外面往臉打一條線，找到真正的表面
  const F = m.field, hit = (x, y) => { let z = s.hc[2] + 0.32; for (let i = 0; i < 80; i++) { const d = F(x, y, z); if (d < 0.0003) break; z -= Math.max(0.0004, d * 0.8); } return z; };
  const grad = (x, y, z) => { const e = 0.003; return new V3(F(x + e, y, z) - F(x - e, y, z), F(x, y + e, z) - F(x, y - e, z), F(x, y, z + e) - F(x, y, z - e)).normalize(); };
  const ex = s.eye.x, ey = s.hc[1] + s.eye.y, ez = hit(ex, ey), cat = s.sp === 'cat', ny = cat ? s.hc[1] - 0.022 : s.hc[1] - 0.012, nz = hit(0, ny), my = cat ? s.hc[1] - 0.037 : s.hc[1] - 0.05, mz = hit(0, my);
  const g = { hc: s.hc, hr: s.hr, mz: [0, cat ? s.hc[1] - 0.038 : s.hc[1] - 0.036, cat ? s.hc[2] + 0.09 : s.hc[2] + 0.06 + s.mz * 0.5], mr: cat ? 0.05 : 0.058, by: s.by, cw: s.cw * s.fat, tz: s.tail[2], tl: s.tl, ex, ey, ez, er: s.eye.r };
  // 每一點的毛長與毛流
  const N = pos.length / 3, fur = new Float32Array(N * 4), d3 = (i, x, y, z) => Math.hypot(pos[i * 3] - x, pos[i * 3 + 1] - y, pos[i * 3 + 2] - z), dir = new V3(), nn = new V3();
  for (let i = 0; i < N; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; let l = 1; dir.set(0, -0.45, -0.9); nn.set(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]).normalize();
    if (part[i] === 'head') {
      const de = Math.min(d3(i, ex, ey, ez), d3(i, -ex, ey, ez)), dn = d3(i, g.mz[0], g.mz[1], g.mz[2] + 0.012); l = 0.62 + 0.55 * smooth(0.55, 1, Math.abs(x) / s.hr[0]) * smooth(0.03, -0.05, y - s.hc[1]); l *= lerp(0.1, 1, smooth(s.eye.r * 0.95, s.eye.r * 2.1, de)) * lerp(0.22, 1, smooth(0.024, cat ? 0.062 : 0.1, dn)); if (!cat) l *= 0.8;
      dir.set(x, y - g.mz[1], (z - g.mz[2]) * 0.8); if (inner[i] !== 0) { l = inner[i] > 0 ? 0.28 : 0.3; dir.set(0, 1, -0.2); }
    } else if (part[i] === 'leg') { l = lerp(0.3, 0.62, smooth(0.03, s.jf[1], y)); dir.set(0, -1, -0.15); } else if (part[i] === 'tail') { l = 1.05; dir.set(0, 0, -1); } else { l = 0.9 + 0.35 * smooth(0.2, 0.9, nn.z) * smooth(s.by - 0.02, s.by + 0.05, y); if (nn.y < -0.5) l *= 0.75; }
    dir.addScaledVector(nn, -dir.dot(nn)); if (dir.lengthSq() > 1e-8) dir.normalize(); const len = l * s.fur; fur[i * 4] = dir.x * len; fur[i * 4 + 1] = dir.y * len; fur[i * 4 + 2] = dir.z * len; fur[i * 4 + 3] = len;
  }
  const r = { s, g, part, inner, ao, N, hit, grad, nose: [0, ny, nz], mouth: [0, my, mz], attr: { position: new THREE.Float32BufferAttribute(pos, 3), normal: new THREE.Float32BufferAttribute(nor, 3), skinIndex: new THREE.Uint16BufferAttribute(si, 4), skinWeight: new THREE.Float32BufferAttribute(sw, 4), aFur: new THREE.Float32BufferAttribute(fur, 4) }, index: new THREE.Uint16BufferAttribute(idx, 1) };
  cache.set(key, r); return r;
}
const colors = new Map();
function paint(b, body, coat, tip, seed) {
  const key = `${body}|${tip}|${coat}|${seed}`; if (colors.has(key)) return colors.get(key);
  const f = painter(coat, b.g, seed), P = b.attr.position.array, Nn = b.attr.normal.array, out = new Float32Array(b.N * 3), c = COATS[coat], pink = new THREE.Color(coat === 'black' || coat === 'dblack' || coat === 'tan' || coat === 'grey' || coat === 'tortie' ? '#6d5452' : '#e6b0a4');
  for (let i = 0; i < b.N; i++) { let r = f(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], Nn[i * 3], Nn[i * 3 + 1], Nn[i * 3 + 2], b.part[i]); const a = lerp(0.5, 1, b.ao[i]), k = Math.max(0, b.inner[i]) * 0.85; r = [lerp(r[0], pink.r, k), lerp(r[1], pink.g, k), lerp(r[2], pink.b, k)]; out[i * 3] = r[0] * a; out[i * 3 + 1] = r[1] * a * 0.995; out[i * 3 + 2] = r[2] * a * 0.98; }
  const at = new THREE.BufferAttribute(out, 3); colors.set(key, at); return at;
}

// ── 材質 ──
export const FUR = { rim: { value: new THREE.Color('#ffe9cf').multiplyScalar(0.16) }, amb: { value: 1 }, glow: { value: 0 }, dens: { value: 340 } };
const HASH = 'float h31(vec3 p);float vn3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}float h31(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}';
const RIM = 'float rim_=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.6);outgoingLight+=diffuseColor.rgb*rim_*uRim;\n#include <opaque_fragment>';
function lambert(fur) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, alphaToCoverage: fur, ...(fur ? { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } : {}) });
  m.onBeforeCompile = (s) => {
    s.uniforms.uRim = FUR.rim; s.uniforms.uDens = FUR.dens;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aFur;${fur ? 'attribute float aShell;varying float vSh;varying vec3 vRest;varying float vLen;' : ''}`);
    if (fur) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vSh=aShell;vRest=position;vLen=aFur.w;vec3 transformed=position+normal*aFur.w*aShell*.92+aFur.xyz*aShell*aShell*.72;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform vec3 uRim;uniform float uDens;${fur ? `varying float vSh;varying vec3 vRest;varying float vLen;${HASH}` : ''}`).replace('#include <opaque_fragment>', RIM);
    s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n${fur ? 'vec3 q_=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6)*vRest*uDens;vec3 fw_=fwidth(q_);float lod_=smoothstep(.34,.95,max(fw_.x,max(fw_.y,fw_.z)));vec3 i_=floor(q_);float n_=mix(h31(i_),.5,lod_);float cl_=vn3(vRest*95.);float top_=(.45+.55*n_)*(.62+.5*cl_);vec3 j_=vec3(h31(i_+7.),h31(i_+19.),h31(i_+31.))-.5;float r_=length(fract(q_)-.5-j_*.5);float R_=mix(.86,.12,vSh/top_);float a_=clamp((R_-r_)/max(fwidth(r_),.001)+.5,0.,1.)*step(vSh,top_);a_=mix(a_,clamp(1.25-vSh*1.25,0.,1.),lod_);if(a_<.04)discard;diffuseColor.a=a_;diffuseColor.rgb*=mix(.66,1.05,smoothstep(0.,.75,vSh))*(.93+.14*n_)*(.92+.16*cl_);' : 'diffuseColor.rgb*=.74;'}`);
  };
  m.customProgramCacheKey = () => (fur ? 'pet-fur' : 'pet-skin'); return m;
}
let SKIN, HAIR; const SHELLS = {};
const shells = (n) => (SHELLS[n] ||= new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: n }, (_, i) => (i + 1) / n)), 1));

const EYE_V = 'varying vec2 vP;attribute vec2 aP;void main(){vP=aP;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const EYE_F = `varying vec2 vP;uniform vec3 uIris,uIris2,uLine;uniform float uPupil,uOpen,uSmile,uAmb,uGlow,uDog;uniform vec2 uLook;
void main(){vec2 p=vP;float r=length(p);if(r>1.)discard;float x2=1.-p.x*p.x;
float ln=-.16+uSmile*.62*(x2-.55);float top=mix(ln,1.35-.32*(1.-x2),uOpen),bot=mix(ln,-1.3,uOpen);
float ir=length(p-uLook*.12);vec3 c=mix(uIris2,uIris,smoothstep(.1,.95,ir));c=mix(c,uIris2*1.25,smoothstep(.15,-.95,p.y)*.7);
vec2 q=p-uLook*.24;vec2 ps=mix(vec2(mix(.15,.76,uPupil),.8),vec2(.7+.12*uPupil),uDog);float d=length(q/ps),aa=fwidth(d)*1.2;c=mix(vec3(.028,.02,.024),c,smoothstep(1.-aa,1.+aa,d));
c=mix(c,uLine,smoothstep(.8,.92,r)*.95);
float w=fwidth(r)*1.5;float h1=smoothstep(.25+w,.25-w,length(p-vec2(-.28,.36)));float h2=smoothstep(.115+w,.115-w,length(p-vec2(.31,-.34)));
c*=uAmb;c+=uIris2*uGlow*smoothstep(1.,.2,r);c=mix(c,vec3(1.)*max(uAmb,.55),h1);c=mix(c,vec3(1.)*max(uAmb,.5),h2*.8);
float s=max(p.y-top,bot-p.y);float th=.12,ww=fwidth(p.y)*1.3;float dark=smoothstep(-th-ww,-th+ww,s);c=mix(c,uLine*uAmb,dark*(1.-uOpen*.25));if(s>th*.85+ww*.5)discard;
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
let eyeGeo; function discGeo() { if (eyeGeo) return eyeGeo; const P = [0, 0, 1], A = [0, 0], I = [], R = 7, S = 26; for (let i = 1; i <= R; i++) for (let j = 0; j < S; j++) { const r = i / R, a = j / S * TAU, x = Math.cos(a) * r, y = Math.sin(a) * r; P.push(x, y, 1 - r * r); A.push(x, y); if (i === 1) I.push(0, 1 + j, 1 + (j + 1) % S); else { const p = 1 + (i - 2) * S, q = p + S; I.push(p + j, q + j, p + (j + 1) % S, p + (j + 1) % S, q + j, q + (j + 1) % S); } } eyeGeo = new THREE.BufferGeometry(); eyeGeo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); eyeGeo.setAttribute('aP', new THREE.Float32BufferAttribute(A, 2)); eyeGeo.setIndex(I); return eyeGeo; }

// ── 姿勢 ──（dy/dz 臀部位移；hp/sp/cp/np 臀腰胸頸往上抬的角度；*Y 往左彎；f* 前腳、b* 後腳；t* 尾巴；ear 1＝飛機耳）
const Z = { dy: 0, dz: 0, hp: 0, sp: 0, cp: 0, np: 0, hY: 0, sY: 0, cY: 0, nY: 0, pitch: 0, roll: 0, turn: 0, lift: 0, fX: 1, fY: 0, fZ: 0, fA: 0, bX: 1, bY: 0, bZ: 0, bA: 0, thin: 1, tP: 0.25, tC: 0.12, tY: 0, tW: 0, ear: 0, str: 1, open: 1, smile: 0, pupil: 0.45, mouth: 0 };
const P = (o) => ({ ...Z, ...o });
const POSES = {
  cat: {
    stand: P({ tP: 0.9, tC: 0.12 }), walk: P({ tP: 0.75, tC: 0.16 }), run: P({ dy: 0.012, np: -0.35, tP: 0.1, tC: 0.03, ear: 0.25 }),
    sit: P({ dy: -0.082, dz: -0.01, hp: 0.62, sp: 0.16, cp: 0.12, np: -0.3, fZ: -0.028, bX: 1.42, bZ: 0.112, tP: -0.05, tC: 0, tY: 0.5, tW: 0.42 }),
    loaf: P({ dy: -0.083, cp: 0.12, np: -0.12, fX: 0.6, fZ: -0.03, fY: -0.006, thin: 0.75, bX: 1.25, bZ: 0.05, bY: -0.006, tP: -0.05, tC: 0, tY: 0.75, tW: 0.36, smile: -0.3 }),
    crouch: P({ dy: -0.058, hp: -0.06, cp: -0.02, np: -0.55, fZ: 0.018, bZ: 0.05, bX: 1.25, tP: -0.1, tC: 0, tY: 0.25, tW: 0.12, ear: 0.55, pupil: 0.95 }),
    sleep: P({ dy: -0.086, dz: 0.05, hY: -0.95, sY: 0.75, cY: 0.75, nY: 0.75, np: -1.75, pitch: -0.12, roll: 0.22, fX: 0.5, fZ: -0.03, fY: -0.006, bZ: 0.09, bY: -0.006, thin: 0.75, tP: -0.05, tC: 0, tY: -0.75, tW: -0.52, open: 0, smile: -0.55 }),
    eat: P({ dy: -0.004, hp: -0.1, sp: -0.14, cp: -0.2, np: -1.05, pitch: -0.62, fZ: 0.02, tP: 0.35, tC: 0.05 }),
    roll: P({ dy: -0.02, turn: 2.75, lift: 0.235, fY: 0.035, fZ: 0.02, bY: 0.03, bZ: 0.045, bX: 1.25, tP: 0.2, tW: 0.15, np: -0.1, pitch: 0.25, open: 0, smile: 0.75, ear: 0.2 }),
    held: P({ dy: 0.06, dz: 0.115, hp: 1.42, sp: 0, cp: 0.02, np: -1.2, str: 1.55, fX: 1.6, fY: 0.36, fZ: 0.035, fA: 0.5, bY: 0.02, bZ: 0.2, bA: 0.9, bX: 1.0, tP: -1.3, tC: 0.12, ear: 0.3, pupil: 0.8 }),
    play: P({ dy: -0.07, dz: -0.01, hp: 0.85, sp: 0.25, cp: 0.12, np: -0.5, fY: 0.13, fZ: 0.05, fA: 0.4, bX: 1.42, bZ: 0.11, tP: 0, tC: 0, tY: 0.3, tW: 0.12, ear: -0.2, pupil: 1 }),
    wiggle: P({ dy: 0.0, hp: -0.3, sp: -0.1, cp: 0.05, np: -0.1, fZ: 0.03, tP: 0.25, tC: 0.05, ear: -0.25, pupil: 1 }),
    groom: P({ dy: -0.082, dz: -0.01, hp: 0.55, sp: 0.12, cp: 0.05, np: -0.7, pitch: -0.45, fZ: -0.02, bX: 1.42, bZ: 0.112, tP: -0.05, tC: 0, tY: 0.5, tW: 0.42, open: 0.25, smile: -0.2 }),
    jump: P({ dy: 0.03, hp: 0.35, sp: 0.05, np: -0.3, fZ: 0.09, fY: 0.07, bZ: -0.07, bY: 0.03, tP: 0.15, tC: -0.03, ear: -0.1, pupil: 0.9 }),
    hiss: P({ dy: -0.01, hp: -0.05, sp: -0.35, cp: -0.25, np: -0.1, fZ: -0.02, tP: 1.2, tC: -0.05, ear: 1, pupil: 0.15, mouth: 0.8 }),
  },
  dog: {
    stand: P({ tP: 0.95, tC: 0.3 }), walk: P({ tP: 0.95, tC: 0.3 }), run: P({ np: -0.25, tP: 0.4, tC: 0.05, ear: 0.35 }),
    sit: P({ dy: -0.205, dz: 0.0, hp: 0.72, sp: 0.1, cp: 0.1, np: -0.35, fZ: -0.055, bX: 1.45, bZ: 0.17, tP: 0.0, tC: 0.03, tY: 0.25, tW: 0.12 }),
    loaf: P({ dy: -0.222, cp: 0.16, np: 0.0, fX: 1.15, fZ: 0.15, bX: 1.5, bZ: 0.12, tP: 0, tC: 0, tY: 0.45, tW: 0.2 }),
    crouch: P({ dy: -0.13, hp: 0.0, sp: -0.05, cp: -0.05, np: -0.75, fZ: 0.03, bZ: 0.06, bX: 1.2, tP: -0.75, tC: -0.3, ear: 0.9 }),
    sleep: P({ dy: -0.226, dz: 0.05, hY: -0.6, sY: 0.55, cY: 0.55, nY: 0.45, np: -1.75, pitch: -0.05, roll: 0.15, fX: 1.0, fZ: 0.04, bX: 1.35, bZ: 0.14, tP: -0.05, tC: 0, tY: -0.6, tW: -0.42, open: 0, smile: -0.5 }),
    eat: P({ dy: -0.012, hp: -0.12, sp: -0.12, cp: -0.25, np: -1.5, pitch: -0.75, fZ: 0.03, tP: 0.8, tC: 0.2 }),
    roll: P({ dy: -0.03, turn: 2.85, lift: 0.42, fY: 0.11, fZ: 0.02, bY: 0.1, bZ: 0.05, bX: 1.25, tP: 0.2, pitch: 0.3, open: 0, smile: 0.75, mouth: 0.6 }),
    held: P({ dy: 0.02, dz: 0.16, hp: 1.35, np: -1.1, str: 1.05, fX: 1.4, fY: 0.36, fZ: 0.03, fA: 0.4, bY: 0.05, bZ: 0.2, bA: 0.8, tP: -1.0, tC: 0.15, ear: 0.3 }),
    play: P({ dy: 0.0, hp: -0.35, sp: -0.18, cp: 0.05, np: 0.35, fZ: 0.11, tP: 1.15, tC: 0.2, ear: -0.2, mouth: 0.7 }),
    wiggle: P({ dy: 0.0, hp: -0.35, sp: -0.18, cp: 0.05, np: 0.35, fZ: 0.11, tP: 1.15, tC: 0.2, ear: -0.2, mouth: 0.7 }),
    groom: P({ dy: -0.205, hp: 0.72, sp: 0.1, cp: 0.1, np: -0.35, fZ: -0.055, bX: 1.45, bZ: 0.17, tP: 0, tC: 0.03, tY: 0.25, tW: 0.12, mouth: 0.5, smile: 0.6, open: 0.0 }),
    jump: P({ dy: 0.03, hp: 0.3, np: -0.1, fZ: 0.1, fY: 0.1, bZ: -0.1, bY: 0.03, tP: 0.6, ear: 0.2 }),
    hiss: P({ dy: -0.02, hp: 0.05, np: -0.1, fZ: 0.03, tP: 0.7, tC: 0.05, ear: 0.5, mouth: 0.9 }),
  },
};
POSES.pup = Object.fromEntries(Object.entries(POSES.dog).map(([k, v]) => { const o = { ...v }; const c = POSES.cat[k]; for (const x of ['dy', 'dz', 'fY', 'fZ', 'bY', 'bZ', 'lift', 'str']) o[x] = c[x]; if (k === 'loaf') { o.fZ = 0.07; o.bZ = 0.07; } if (k === 'play' || k === 'wiggle') { o.dy = 0; o.fZ = 0.05; o.fY = 0; } if (k === 'crouch') o.np = -0.6; if (k === 'eat') o.np = -1.05; return [k, o]; }));

const lathe = (pts, n, m) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n), m);
const _q = new Q4(), _q2 = new Q4(), _e = new Euler(0, 0, 0, 'YXZ'), _v = new V3(), _w = new V3(), _d = new V3(), QH = new Q4(), QS = new Q4(), QC = new Q4(), QN = new Q4(), PH = new V3(), PS = new V3(), PC = new V3(), PN = new V3(), PD = new V3();

export class Pet {
  constructor(look) {
    this.look = look; SKIN ||= lambert(false); HAIR ||= lambert(true);
    const body = look.body || look.sp, b = this.b = base(body, look.tip), s = this.s = b.s, coat = COATS[look.coat], col = paint(b, body, look.coat, look.tip || '', look.seed || 0);
    this.set = POSES[body === 'pup' ? 'pup' : s.sp]; this.cat = s.sp === 'cat'; this.unit = s.sc || 1;
    const G = this.group = new THREE.Group(), B = this.body = new THREE.Group(); G.add(B); G.scale.setScalar(this.unit); this.ground = new Ground(G);
    const rest = [s.hips, s.spine, s.chest, s.neck, s.head]; for (const x of [1, -1]) rest.push([x * s.ear.x, s.hc[1] + s.ear.y, s.hc[2] + s.ear.z]); this.seg = s.tl / TN; for (let i = 0; i < TN; i++) rest.push([0, s.tail[1], s.tail[2] - i * this.seg]);
    for (const [j] of [[s.jf], [s.jb]]) for (const x of [1, -1]) rest.push([x * j[0], j[1], j[2]]); for (const j of [s.pf, s.pb]) for (const x of [1, -1]) rest.push([x * j[0], j[1], j[2]]);
    this.rest = rest; this.bones = rest.map((p) => { const o = new THREE.Bone(); o.position.fromArray(p); B.add(o); return o; }); B.updateMatrixWorld(true); const skel = this.skel = new THREE.Skeleton(this.bones);
    const g = new THREE.BufferGeometry(); g.setIndex(b.index); for (const k in b.attr) g.setAttribute(k, b.attr[k]); g.setAttribute('color', col);
    const f = this.fg = new THREE.InstancedBufferGeometry(); f.setIndex(b.index); for (const k in b.attr) f.setAttribute(k, b.attr[k]); f.setAttribute('color', col); f.setAttribute('aShell', shells(8)); f.instanceCount = 8;
    this.skin = new THREE.SkinnedMesh(g, SKIN); this.fur = new THREE.SkinnedMesh(f, HAIR); for (const m of [this.skin, this.fur]) { m.frustumCulled = false; m.receiveShadow = true; B.add(m); m.bind(skel, new THREE.Matrix4()); } this.skin.castShadow = true;
    // 臉：眼睛、鼻子、嘴、鬍鬚都掛在頭骨上
    const H = this.head = this.bones[HEAD], o = s.head, at = (x, y, z) => [x - o[0], y - o[1], z - o[2]]; this.eyes = [];
    for (const x of [1, -1]) { const m = new THREE.Mesh(discGeo(), new THREE.ShaderMaterial({ vertexShader: EYE_V, fragmentShader: EYE_F, uniforms: { uIris: { value: new THREE.Color(look.iris || COATS[look.coat].irisHex || 0) }, uIris2: { value: new THREE.Color() }, uLine: { value: new THREE.Color() }, uPupil: { value: 0.45 }, uOpen: { value: 1 }, uSmile: { value: 0 }, uLook: { value: new THREE.Vector2() }, uAmb: FUR.amb, uGlow: { value: 0 }, uDog: { value: this.cat ? 0 : 1 } } }));
      const u = m.material.uniforms; u.uIris.value.setRGB(...coat.iris); u.uIris2.value.setRGB(...coat.iris2); u.uLine.value.setRGB(...coat.line); if (look.odd && x > 0) { u.uIris.value.set('#5d9cc4'); u.uIris2.value.set('#b4dcf0'); }
      const n = b.grad(x * b.g.ex, b.g.ey, b.g.ez); n.x *= 0.62; n.y *= 0.4; n.z = Math.max(n.z, 0.8); n.normalize(); m.quaternion.setFromUnitVectors(_v.set(0, 0, 1), n); m.position.set(...at(x * b.g.ex, b.g.ey, b.g.ez)).addScaledVector(n, 0.0028); m.scale.set(s.eye.r, s.eye.r * (this.cat ? 1.07 : 1.05), s.eye.r * 0.3); m.renderOrder = 2; H.add(m); this.eyes.push(m); }
    const dark = new THREE.MeshLambertMaterial({ color: new THREE.Color(...coat.line) }), nose = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshPhongMaterial({ color: new THREE.Color(...coat.nose), shininess: 60, specular: '#555555' })), [nx, ny, nz] = b.nose;
    if (this.cat) { nose.scale.set(0.0118, 0.0075, 0.0078); nose.position.set(...at(nx, ny, nz + 0.0025)); } else { const k = body === 'pup' ? 0.84 : 1; nose.scale.set(0.0205 * k, 0.0155 * k, 0.0155 * k); nose.position.set(...at(nx, ny - 0.001, nz + 0.001)); } H.add(nose); this.noseM = nose;
    const mz = b.mouth[2], my = b.mouth[1], r = this.cat ? 0.0118 : 0.017, pts = []; for (const x of [1, -1]) { const c = []; for (let i = 0; i <= 8; i++) { const a = Math.PI * (i / 8) * (this.cat ? 0.92 : 0.82), px = x * (r - Math.cos(a) * r), py = my - Math.sin(a) * r * 0.62; c.push(new V3(...at(px, py, b.hit(px, py) + 0.0012))); } pts.push(c); }
    for (const c of pts) { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c), 10, this.cat ? 0.0017 : 0.0021, 5), dark); H.add(m); } { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.0015, 0.0015, Math.max(0.002, ny - my - 0.004), 5), dark); m.position.set(...at(0, (ny + my) / 2 - 0.002, (b.hit(0, (ny + my) / 2 - 0.002)) + 0.001)); H.add(m); }
    const M = this.mouthM = new THREE.Group(), red = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshLambertMaterial({ color: '#7d3a3c' })), tg = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshLambertMaterial({ color: '#e58f8c' })); red.scale.set(r * 0.95, r * 0.95, r * 0.5); tg.scale.set(r * 0.62, r * 0.72, r * 0.36); tg.position.set(0, -r * 0.42, r * 0.28); M.add(red, tg); M.position.set(...at(0, my - r * 0.8, b.hit(0, my - r * 0.8) - 0.001)); M.visible = false; H.add(M); this.tongue = tg;
    if (this.cat) { const wp = [], y0 = my + 0.002; for (const x of [1, -1]) for (let i = 0; i < 3; i++) { const sx = x * 0.028, sy = y0 - i * 0.0068 + 0.004, sz = b.hit(sx, sy), a = (0.16 - i * 0.17), l = 0.085 - i * 0.004, ex = sx + x * Math.cos(a) * l, ey = sy + Math.sin(a) * l, ez = sz - 0.012; wp.push(...at(sx, sy + 0.0007, sz), ...at(sx, sy - 0.0007, sz), ...at(ex, ey, ez)); } const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); const wm = new THREE.Mesh(wg, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false })); wm.renderOrder = 3; H.add(wm); this.whisk = wm; }
    this.p = { ...this.set.stand }; this.time = Math.random() * 50; this.phase = Math.random(); this.hy = 0; this.hx = 0; this.hr = 0; this.blink = 1 + Math.random() * 3; this.bl = 0; this.tw = [0, 0]; this.moving = 0; this.gear = {}; this.mood = 0; this.update(0, { pose: 'stand', snap: true });
  }
  detail(n) { n = n < 1 ? 0 : n < 4 ? 3 : n < 7 ? 6 : n < 12 ? 10 : 16; if (n === this.dn) return; this.dn = n; this.fur.visible = n > 0; if (n) { this.fg.setAttribute('aShell', shells(n)); this.fg.instanceCount = n; } }
  // c：{ pose, speed, look:{x,y,z}, alert, happy, sleepy, groom, wag, snap, tilt }
  update(dt, c) {
    const p = this.p, s = this.s, cat = this.cat; this.time += dt; const T = this.time, sp = c.speed || 0, name = sp > 0.08 && ['stand', 'walk', 'run'].includes(c.pose) ? (sp > 2.2 ? 'run' : 'walk') : c.pose, t = this.set[name] || this.set.stand, k = c.snap ? 1 : 1 - Math.exp(-dt * (c.rate || (name === 'jump' ? 16 : 8.5)));
    for (const i in Z) p[i] += (t[i] - p[i]) * k; const al = c.alert || 0;
    // 走路：四隻腳輪流往前；跑步時前後腳成對，身體上下起伏
    const u = this.unit, v = sp / u, run = smooth(1.6 / 1, 3, v), str = lerp(cat ? 0.13 : 0.2, cat ? 0.34 : 0.5, run) * (s === PUP ? 0.8 : 1), fr = v / (str * 1.7); this.phase = (this.phase + fr * dt) % 1; this.moving = damp(this.moving, sp > 0.06 ? 1 : 0, 10, dt || 1); const mv = this.moving, off = [lerp(0.25, 0.5, run), lerp(0.75, 0.6, run), lerp(0, 0, run), lerp(0.5, 0.1, run)], duty = lerp(0.62, 0.38, run), foot = [];
    for (let i = 0; i < 4; i++) { const f = (this.phase + off[i]) % 1; if (f < duty) foot.push([0, lerp(0.5, -0.5, f / duty) * str]); else { const q = (f - duty) / (1 - duty); foot.push([Math.sin(q * Math.PI) * lerp(0.035, 0.075, run) * (cat || s === PUP ? 1 : 1.5), lerp(-0.5, 0.5, smooth(0, 1, q)) * str]); } }
    const bob = mv * (lerp(0.004, 0.02, run) * Math.sin(this.phase * TAU * (run > 0.5 ? 1 : 2))), rock = mv * run * 0.2 * Math.sin(this.phase * TAU + 0.8), br = Math.sin(T * (al > 0.5 ? 7 : name === 'sleep' ? 1.5 : 2.4)) * (name === 'sleep' ? 1.4 : 1), wig = name === 'wiggle' ? Math.sin(T * 17) * 0.13 : 0, shiver = c.shiver ? Math.sin(T * 55) * 0.0016 * c.shiver : 0;
    // 身體鏈
    PH.set(shiver, s.hips[1] + p.dy + bob, s.hips[2] + p.dz); QH.setFromEuler(_e.set(-p.hp - rock, p.hY + wig, wig * 0.6)); const rel = (a, b, q, from, out) => out.set(a[0] - b[0], a[1] - b[1], a[2] - b[2]).multiplyScalar(p.str).applyQuaternion(q).add(from);
    rel(s.spine, s.hips, QH, PH, PS); QS.copy(QH).multiply(_q.setFromEuler(_e.set(-p.sp + rock * 0.8, p.sY - wig * 0.6, 0))); rel(s.chest, s.spine, QS, PS, PC); QC.copy(QS).multiply(_q.setFromEuler(_e.set(-p.cp + rock * 0.9, p.cY - wig * 0.4, 0))); rel(s.neck, s.chest, QC, PC, PN); QN.copy(QC).multiply(_q.setFromEuler(_e.set(-p.np, p.nY, 0))); rel(s.head, s.neck, QN, PN, PD);
    const b = this.bones, put = (i, pos, q) => { b[i].position.copy(pos); b[i].quaternion.copy(q); }; put(HIPS, PH, QH); put(SPINE, PS, QS); put(CHEST, PC, QC); put(NECK, PN, QN); const bs = 1 + br * 0.012; b[SPINE].scale.set(bs, bs, 1); b[CHEST].scale.set(1 + br * 0.008, 1 + br * 0.01, 1);
    // 頭：看向目標，看不到的角度就用眼睛補
    let yaw = p.hY + p.sY + p.cY + p.nY, pit = p.pitch, lx = 0, ly = 0; const base = yaw;
    if (c.look && name !== 'sleep') { this.group.updateMatrixWorld(); _v.set(c.look.x, c.look.y, c.look.z); this.body.worldToLocal(_v).sub(PD); _v.y -= 0.04; const wy = Math.atan2(_v.x, _v.z), wp = Math.atan2(_v.y, Math.hypot(_v.x, _v.z)), dy = wrap(wy - base), lim = Math.abs(dy) > 2.3 ? 0.15 : 1; yaw = base + clamp(dy, -1.2, 1.2) * lim; pit = clamp(wp, -0.75, 0.75); lx = clamp((dy * lim - (yaw - base)) * 1.2 + (yaw - this.hy) * 1.4, -1, 1); ly = clamp((wp - this.hx) * 1.2, -1, 1); }
    if (!Number.isFinite(yaw + pit)) { yaw = base; pit = lx = ly = 0; } // 目標算不出來就看前面
    const hk = c.snap ? 1 : 1 - Math.exp(-dt * (cat ? 9 : 7)); this.hy += wrap(yaw - this.hy) * hk; this.hx += (pit - this.hx) * hk; this.hr += ((c.tilt || 0) + p.roll - this.hr) * (c.snap ? 1 : 1 - Math.exp(-dt * 7));
    const nod = c.groom || name === 'groom' ? Math.sin(T * 9) * 0.12 : name === 'eat' ? Math.sin(T * 11) * 0.07 : 0; _q.setFromEuler(_e.set(-this.hx + nod - mv * 0.03 * Math.sin(this.phase * TAU * 2), this.hy, this.hr)); put(HEAD, PD, _q);
    // 耳朵
    const ear = clamp(p.ear + al * 0.9 + (c.ear || 0), -0.35, 1.1); for (let i = 0; i < 2; i++) { const x = i ? -1 : 1; this.tw[i] = Math.max(0, this.tw[i] - dt * 5); if (Math.random() < dt * 0.14) this.tw[i] = 1; const r = b[EARL + i], fl = this.look.ear === 'flop'; _w.set(x * s.ear.x - s.head[0], s.hc[1] + s.ear.y - s.head[1], s.hc[2] + s.ear.z - s.head[2]).applyQuaternion(_q).add(PD); if (fl) _q2.setFromEuler(_e.set(2.2 + bob * 9 - ear * 0.25, x * 0.35, -x * (0.25 + ear * 0.35), 'ZYX')); else _q2.setFromEuler(_e.set(-ear * 0.28, x * ear * 0.75, -x * (ear * 0.72 + Math.sin(this.tw[i] * 9) * 0.22 * this.tw[i]), 'YXZ')); r.position.copy(_w); r.quaternion.copy(_q).multiply(_q2); if (fl) r.scale.set(1.3, 1.62, 1.25); }
    // 尾巴：一節一節接下去，碰到地面就貼平
    const wag = c.wag || 0, sway = Math.sin(T * (wag ? 15 : 1.6)) * (wag ? 0.55 * wag : 0.13) * (name === 'sleep' ? 0.12 : 1), flr = s.tr[0] * 0.85; _w.set(0, s.tail[1] - s.hips[1], s.tail[2] - s.hips[2]).multiplyScalar(1).applyQuaternion(QH).add(PH); const ty0 = p.hY + p.tY + sway * (wag ? 1 : 0.6); let tp = p.tP - al * (cat ? -0.3 : 0.9) * (name === 'crouch' ? 0 : 1), ty = ty0; const tk = this.tuck = c.snap || !dt ? +!!c.tuck : damp(this.tuck || 0, +!!c.tuck, 6, dt); tp = lerp(tp, 1.3, tk); const grounded = p.turn < 0.5;
    for (let i = 0; i < TN; i++) { let a = tp; if (grounded) { const lo = (flr - _w.y) / this.seg; if (Math.sin(a) < lo) a = Math.asin(clamp(lo, -1, 1)); } _q2.setFromEuler(_e.set(a, ty, 0)); const r = b[TAIL + i]; r.position.copy(_w); r.quaternion.copy(_q2); _w.add(_d.set(0, 0, -this.seg).applyQuaternion(_q2)); tp += lerp(p.tC, 0.16, tk); ty += lerp(p.tW, 0, tk) + sway * (wag ? 0.18 : 0.35) * Math.sin(T * 1.6 - i * 0.6 + 1); const puff = 1 + al * (cat ? 0.7 : 0.1) * (i / TN + 0.4); r.scale.set(puff, puff, 1); }
    // 腿：從肩、臀直接連到腳掌，長度自己伸縮
    for (let i = 0; i < 4; i++) {
      const front = i < 2, x = i % 2 ? -1 : 1, j = front ? s.jf : s.jb, pw = front ? s.pf : s.pb, o = front ? s.chest : s.hips, q = front ? QC : QH, from = front ? PC : PH, th = p.thin; _v.set(x * j[0], j[1], j[2]).sub(_d.fromArray(o)).applyQuaternion(q).add(from);
      let px = x * pw[0] * (front ? p.fX : p.bX), py = pw[1] + (front ? p.fY : p.bY), pz = pw[2] + (front ? p.fZ : p.bZ), pa = front ? p.fA : p.bA; py += foot[i][0] * mv; pz += foot[i][1] * mv; pa -= foot[i][0] * mv * 7;
      if (name === 'groom' && i === 0) { py += 0.155 * (cat ? 1 : 0); pz += 0.055; px *= 0.45; pa += 0.4; py += Math.sin(T * 9) * 0.012; } if (name === 'play') { const w = Math.max(0, Math.sin(T * 8 + i * 2.4)); if (front && cat) { py += w * 0.075; pz += w * 0.055; } } if (name === 'roll') { py += Math.sin(T * 3 + i * 1.7) * 0.014; } if (name === 'held' && !front) { pz += Math.sin(T * 1.9 + i) * 0.02; }
      if (name === 'held' || name === 'sleep') { _w.copy(_v); if (name === 'sleep') { _w.add(_d.set(-x * 0.01, -0.06, front ? 0.05 : 0.06).applyQuaternion(_q2.setFromEuler(_e.set(0, front ? p.hY + p.sY + p.cY : p.hY, 0)))); px = _w.x; pz = _w.z; py = pw[1] * 0.8; } }
      const len = _w.set(px, py + 0.012, pz - 0.007).sub(_v).length(), r = b[LEG + i], a = b[PAW + i]; r.position.copy(_v); r.quaternion.setFromUnitVectors(_d.set(x * (pw[0] - j[0]), pw[1] + 0.012 - j[1], pw[2] - 0.007 - j[2]).normalize(), _w.normalize()); r.scale.set(th, len / Math.hypot(pw[0] - j[0], pw[1] + 0.012 - j[1], pw[2] - 0.007 - j[2]), th); a.position.set(px, py, pz); a.quaternion.setFromEuler(_e.set(-pa, name === 'sleep' ? (front ? p.hY + p.sY + p.cY : p.hY) : 0, 0)); a.scale.setScalar(th);
      if (this.look.legs3 && i === 3) { r.scale.set(0.9, 0.34, 0.9); a.scale.setScalar(0.001); a.position.copy(_v).add(_d.set(0, -0.05, 0)); }
    }
    this.body.rotation.z = p.turn; this.body.position.y = p.lift; // 翻肚
    { const w = s.hips[0] + (cat ? 0.05 : 0.07), P4 = [PAW, PAW + 1, PAW + 2, PAW + 3].map((i) => b[i].position), low = clamp(1.9 - 2 * Math.min(PH.y / s.hips[1], PC.y / s.chest[1])); const up = +!!(c.air ?? this.airy); this.air = c.snap || !dt ? up : damp(this.air || 0, up, 14, dt); this.ground.set(Math.min(PH.x - w, PC.x - w, ...P4.map((q) => q.x - 0.02)), Math.max(PH.x + w, PC.x + w, ...P4.map((q) => q.x + 0.02)), Math.min(PH.z - w * 0.8, ...P4.map((q) => q.z - 0.02)), Math.max(PC.z, ...P4.map((q) => q.z + 0.035)), name === 'held' ? 0 : lerp(0.4, 0.6, low) * (1 - this.air), c.bend && [c.bend[0] / this.unit, c.bend[1]]); }
    // 表情
    this.blink -= dt; if (this.blink < 0) { this.blink = c.slow ? 2.2 + Math.random() * 2 : 1.6 + Math.random() * 4; this.bl = c.slow ? 1.5 : 0.22; this.bd = this.bl; } this.bl = Math.max(0, this.bl - dt); const bk = this.bl > 0 ? 1 - Math.sin((1 - this.bl / this.bd) * Math.PI) ** 0.5 : 1; this.mood = damp(this.mood, c.happy || 0, 8, dt || 1); const op = Math.min(p.open, lerp(1, c.sleepy ? 0.35 : 1, c.sleepy || 0), 1 - this.mood) * (c.stare ? 1 : bk), sm = lerp(p.smile, 0.8, this.mood); this.openE = op;
    for (const e of this.eyes) { const uu = e.material.uniforms; uu.uOpen.value = clamp(op + (al > 0.4 ? 0.1 : 0)); uu.uSmile.value = sm; uu.uPupil.value = clamp(damp(uu.uPupil.value, c.pupil ?? lerp(p.pupil, 1, al), 8, dt || 1)); uu.uLook.value.set(lx * (1), ly); uu.uGlow.value = c.glow || 0; }
    const mo = Math.max(p.mouth, c.mouth || 0) * (cat ? 1 : 0.8 + 0.2 * Math.sin(T * 12)); this.mouthM.visible = mo > 0.05; this.mouthM.scale.set(0.7 + mo * 0.45, 0.25 + mo * 1.05, 1); if (this.whisk) this.whisk.rotation.x = 0;
  }
  headPos(v = new V3()) { return this.bones[HEAD].getWorldPosition(v); }
  dispose() { this.group.removeFromParent(); free(this.group); this.ground.dispose(); for (const e of this.eyes) e.material.dispose(); this.fg.dispose(); this.skel.dispose(); }
}

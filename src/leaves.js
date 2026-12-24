// 植物：葉子是一片片小菱形，草叢可以撥開，高草會被經過的動物推開
import * as THREE from 'three';
import { U, SWAY, softBack } from './kit.js';
import { rng, lerp, TAU, smooth } from './util.js';

const V3 = THREE.Vector3, col = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
export const GREENS = { bush: ['#5d7a58', '#a9c08a'], hedge: ['#567457', '#9dba86'], tree: ['#5f7e5c', '#b3c78f'], banyan: ['#4f6e55', '#94b07e'], pot: ['#5a7a58', '#a4c08c'], olive: ['#7a8560', '#c3c795'], blossom: ['#d49a9a', '#f6d9d3'], dry: ['#a58d62', '#dcc895'], veg: ['#5f8a58', '#b8d48e'] };

function ballLeaves({ r = [0.5, 0.5, 0.5], n = 120, size = 0.15, pal = 'bush', seed = 1, inner = 0.72, low = -0.55 }) {
  const f = rng(seed * 977 + 13), P = [], N = [], C = [], I = [], A = [], [d0, l0] = GREENS[pal].map(col), dir = new V3(), up = new V3(), a = new V3(), b = new V3(), c = new V3(), q = new V3();
  for (let i = 0; i < n; i++) {
    const y = lerp(1, low, (i + f() * 0.8) / n), an = i * 2.39996 + f() * 0.5, rr = Math.sqrt(Math.max(0, 1 - y * y)), k = lerp(inner, 1.04, Math.sqrt(f())); dir.set(Math.cos(an) * rr, y, Math.sin(an) * rr); c.set(dir.x * r[0] * k, dir.y * r[1] * k, dir.z * r[2] * k);
    up.set(f() - 0.5, 0.35 + f() * 0.5, f() - 0.5).addScaledVector(dir, 0.25); a.copy(dir).add(q.set(f() - 0.5, f() - 0.3, f() - 0.5).multiplyScalar(0.9)).normalize(); up.addScaledVector(a, -up.dot(a)).normalize(); b.crossVectors(up, a);
    const l = size * f.range(0.75, 1.25), w = l * 0.36, t = THREE.MathUtils.clamp(0.42 + dir.y * 0.34 + (k - 0.9) * 1.7 + f.range(-0.2, 0.2), 0, 1), s0 = P.length / 3, cc = [lerp(d0[0], l0[0], t), lerp(d0[1], l0[1], t), lerp(d0[2], l0[2], t)];
    for (const [u, v, z] of [[0, -0.45, 0], [1, 0, 0.12], [0, 0.6, 0.05], [-1, 0, 0.12]]) { P.push(c.x + b.x * u * w + up.x * v * l + a.x * z * l, c.y + b.y * u * w + up.y * v * l + a.y * z * l, c.z + b.z * u * w + up.z * v * l + a.z * z * l); q.copy(dir).lerp(a, 0.25).add(up.clone().multiplyScalar(0.12)).normalize(); N.push(q.x, q.y + 0.18, q.z); const e = v < 0 ? 0.82 : v > 0.3 ? 1.1 : 1; C.push(cc[0] * e, cc[1] * e, cc[2] * e); A.push(c.x, c.y, c.z); }
    I.push(s0, s0 + 1, s0 + 2, s0, s0 + 2, s0 + 3);
  }
  return { P, N, C, I, A };
}
// 樹冠、盆栽：合併進場景
export function leaves(k, o) { const g = ballLeaves(o); k.push(o.x || 0, o.y || 0, o.z || 0, o.ry || 0); k.raw('leaf', g.P, g.N, g.C, g.I); k.pop(); }

// 可以躲、可以撥開的草叢：每一叢有自己的狀態
export function bush(o) {
  const { r = 0.75, h = 0.72, w = 1 } = o, f = rng((o.seed || 1) * 31), parts = [], blob = (x, y, z, s, n) => { const g = ballLeaves({ r: [s * w, s * (h / r) * 0.95, s], n, size: 0.17, pal: o.pal || 'bush', seed: (o.seed || 1) * 7 + parts.length, inner: 0.62, low: -0.75 }); for (let i = 0; i < g.P.length; i += 3) { g.P[i] += x; g.P[i + 1] = Math.max(0.01, g.P[i + 1] + y); g.P[i + 2] += z; g.A[i] += x; g.A[i + 1] += y; g.A[i + 2] += z; } parts.push(g); };
  blob(0, h * 0.5, 0, r * 0.82, 250); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + f(); blob(Math.cos(a) * r * 0.42 * w, h * f.range(0.36, 0.66), Math.sin(a) * r * 0.42, r * f.range(0.42, 0.56), 82); }
  const P = [], N = [], C = [], A = [], I = []; for (const g of parts) { const b = P.length / 3; P.push(...g.P); N.push(...g.N); C.push(...g.C); A.push(...g.A); for (const i of g.I) I.push(i + b); }
  for (let i = 0; i < C.length; i += 3) { const y = smooth(0, h * 0.7, P[i + 1]); const e = lerp(0.62, 1.04, y); C[i] *= e; C[i + 1] *= e; C[i + 2] *= e; }
  const g = new THREE.BufferGeometry(); for (const [n, a] of [['position', P], ['normal', N], ['color', C], ['aC', A]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, 3)); g.setIndex(I);
  const u = { uOpen: { value: 0 }, uShake: { value: 0 }, uDir: { value: new THREE.Vector2(0, 1) }, uR: { value: r } }, inj = (s) => { Object.assign(s.uniforms, u, { uTime: U.time, uWind: U.wind }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aC;uniform float uTime,uWind,uOpen,uShake,uR;uniform vec2 uDir;').replace('#include <begin_vertex>', `vec3 transformed=position;{vec3 wp_=aC+modelMatrix[3].xyz;${SWAY}transformed.xz+=sw_*.011*uWind*(.3+aC.y);transformed+=vec3(sin(uTime*31.+aC.y*17.),sin(uTime*27.+aC.x*13.)*.5,cos(uTime*29.+aC.z*15.))*uShake*.028;vec2 t_=vec2(-uDir.y,uDir.x);float f_=dot(aC.xz,uDir)/uR,s_=dot(aC.xz,t_)/uR;float k_=uOpen*smoothstep(-.35,.25,f_)*smoothstep(1.05,.0,abs(s_));transformed.xz+=t_*(s_>=0.?1.:-1.)*k_*uR*.62;transformed.y-=k_*.12*aC.y;}`); };
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); m.onBeforeCompile = (s) => { inj(s); softBack(s); }; m.customProgramCacheKey = () => 'bush';
  const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); dm.onBeforeCompile = inj; dm.customProgramCacheKey = () => 'bushd';
  const mesh = new THREE.Mesh(g, m); mesh.customDepthMaterial = dm; mesh.castShadow = mesh.receiveShadow = true; mesh.position.set(o.x || 0, 0, o.z || 0); mesh.userData.u = u; return mesh;
}

// 高草與芒草：一片區域一次長出來。push 是會推開草的東西（人、貓、狗）
export const PUSH = { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0.4, 0)) };
export function grassField(areas, { seed = 1 } = {}) {
  const f = rng(seed * 101), P = [], N = [], C = [], R = [], I = [], blade = (x, z, h, w, a, lean, c0, c1, y0 = 0) => {
    const s = 4, b = P.length / 3, dx = Math.cos(a), dz = Math.sin(a), px = -dz, pz = dx; for (let i = 0; i <= s; i++) { const t = i / s, ww = w * (1 - t * t * 0.92) * (i === s ? 0.05 : 1), ox = dx * lean * t * t * h, oz = dz * lean * t * t * h, y = y0 + h * t * (1 - lean * lean * t * 0.35); for (const e of [-1, 1]) { P.push(x + ox + px * ww * e, y, z + oz + pz * ww * e); N.push(dx * 0.35 + px * e * 0.25, 0.85, dz * 0.35 + pz * e * 0.25); C.push(lerp(c0[0], c1[0], t), lerp(c0[1], c1[1], t), lerp(c0[2], c1[2], t)); R.push(x, z, (y0 + h * t)); } if (i < s) { const q = b + i * 2; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
  };
  for (const o of areas) {
    const [d, l] = (o.pal || ['#6d8559', '#bccb8e']).map(col), n = Math.round((o.w * o.d) * (o.den || 14)); for (let i = 0; i < n; i++) {
      let x = f.range(-0.5, 0.5), z = f.range(-0.5, 0.5); if (o.round && Math.hypot(x, z) > 0.5) { i--; continue; } x = o.x + x * o.w; z = o.z + z * o.d; const H = (o.h || 0.3) * f.range(0.65, 1.15), m = o.blades || 5; for (let j = 0; j < m; j++) { const v = f.range(-0.1, 0.12), a = f() * TAU; blade(x + f.range(-0.05, 0.05), z + f.range(-0.05, 0.05), H * f.range(0.7, 1.1), (o.bw || 0.012) * f.range(0.8, 1.3), a, f.range(0.15, 0.7), d.map((q) => q * (0.85 + v)), l.map((q) => q * (1 + v))); }
      if (o.plume && f.chance(o.plume)) { const a = f() * TAU, h = H * 1.35, c = col(f.pick(['#efe2cf', '#ead3c4', '#f3ead9'])); blade(x, z, h, 0.007, a, 0.25, d, l); const tx = x + Math.cos(a) * 0.25 * h, tz = z + Math.sin(a) * 0.25 * h; for (let j = 0; j < 7; j++) blade(tx, tz, 0.34 * f.range(0.7, 1.1), 0.013, a + f.range(-0.5, 0.5), 0.55, c.map((q) => q * 0.86), c, h * 0.9); }
    }
  }
  const g = new THREE.BufferGeometry(); for (const [n, a] of [['position', P], ['normal', N], ['color', C], ['aR', R]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, 3)); g.setIndex(P.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : I);
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uTime: U.time, uWind: U.wind, uPush: PUSH }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aR;uniform float uTime,uWind;uniform vec4 uPush[8];').replace('#include <begin_vertex>', `vec3 transformed=position;{vec3 wp_=vec3(aR.x,aR.z,aR.y);${SWAY}float h_=aR.z;transformed.xz+=vec2(sw_,sw_*.6)*.05*uWind*h_*h_;for(int i=0;i<8;i++){vec2 d_=aR.xy-uPush[i].xy;float l_=length(d_)+.001;float k_=uPush[i].w*smoothstep(uPush[i].z,.0,l_)*min(h_,1.2);if(uPush[i].w>4.){transformed.y*=smoothstep(uPush[i].z*.7,uPush[i].z,l_);k_=0.;}transformed.xz+=d_/l_*k_*.42;transformed.y-=k_*.3*h_;}}`); softBack(s); };
  const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.frustumCulled = false; return mesh;
}

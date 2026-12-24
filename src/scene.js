// 把地圖資料蓋成場景，並處理天色、路燈、雨
import * as THREE from 'three';
import { Kit, mat, U, canvasTex } from './kit.js';
import * as P from './props.js';
import * as S from './sights.js';
import { car } from './vehicles.js';
import { grassField } from './leaves.js';
import { clamp, lerp, rng, TAU, smooth } from './util.js';

const V3 = THREE.Vector3, C = (h) => new THREE.Color(h);
// ── 天色 ── [天頂, 地平線, 霧, 天光, 地光, 天光強度, 日光, 日光強度, 方位, 仰角, 夜, 曝光]
const SKY = {
  morning: [['#9ccbe0', '#fdeedb', '#f3ece0', '#eaf2f7', '#e2cfb4', 2.15, '#ffe9c4', 2.3, 118, 31, 0, 1.02], ['#8fc6e0', '#eaf3ee', '#e9efe9', '#ecf4f8', '#dfcfb8', 2.25, '#fff3dc', 2.5, 140, 46, 0, 1.02]],
  noon: [['#8cc4df', '#e3f0ea', '#e2ede2', '#ecf5f8', '#dcd4b4', 2.25, '#fff4de', 2.55, 145, 52, 0, 1], ['#a3c0d2', '#fce3c2', '#f3e2c9', '#efeaf0', '#dcc6a4', 2.0, '#ffdca8', 2.4, 235, 26, 0.12, 1.02]],
  late: [['#9ec2d6', '#fde0bb', '#f3e1c8', '#ecebf2', '#dcc4a4', 2.05, '#ffd9a2', 2.5, 232, 27, 0.05, 1.03], ['#6f86a8', '#f5b592', '#d9b3a0', '#c9c9e0', '#b79c90', 1.55, '#ffab78', 1.5, 256, 10, 0.72, 1.06]],
  dusk: [['#8ba4c2', '#fbc79c', '#ecc6a6', '#dcdcec', '#d2b096', 1.9, '#ffbe86', 2.2, 238, 21, 0.4, 1.05], ['#4b5b82', '#d98f86', '#a88a92', '#a9aeca', '#94818a', 1.35, '#e98f78', 0.95, 262, 9, 0.95, 1.1]],
  gold: [['#93bcd2', '#ffe0ae', '#f8e2bb', '#eceae8', '#dcc99c', 2.05, '#ffd596', 2.7, 246, 23, 0, 1.03], ['#7890b2', '#ffbd8c', '#eeb795', '#d2cfe2', '#c4a88e', 1.65, '#ffa872', 1.9, 262, 9, 0.55, 1.06]],
  night: [['#2b3656', '#76749a', '#4f5474', '#939fcb', '#7c6c74', 1.5, '#b4c4ec', 0.85, 150, 52, 1, 1.18], ['#232c49', '#5c6188', '#454b6b', '#8793bf', '#74656e', 1.4, '#a9bbe6', 0.8, 170, 55, 1, 1.18]],
  rain: [['#36435e', '#7c879c', '#5d6880', '#98a7c6', '#7d7883', 1.6, '#b6c6e0', 0.55, 150, 60, 1, 1.18], ['#2c3850', '#6a768e', '#525d76', '#8b9abb', '#747079', 1.5, '#a9bad6', 0.5, 150, 60, 1, 1.18]],
  room: [['#cfe0e2', '#f7efe0', '#f3e9da', '#f2f2ee', '#e2ccb0', 2.1, '#ffe6bf', 2.0, 40, 42, 0, 1], ['#cfe0e2', '#f7efe0', '#f3e9da', '#f2f2ee', '#e2ccb0', 2.1, '#ffe6bf', 2.0, 40, 42, 0, 1]],
};
const mixC = (o, a, b, t) => o.set(a).lerp(_c.set(b), t), _c = new THREE.Color();
export class Atmos {
  constructor(scene, { size = 13, shadow = 2048 } = {}) {
    this.scene = scene; const sky = this.sky = new THREE.Mesh(new THREE.SphereGeometry(120, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uT: { value: C('#fff') }, uH: { value: C('#fff') }, uS: { value: new V3(0, 1, 0) }, uG: { value: C('#fff') }, uN: U.night, uTime: U.time }, vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform vec3 uT,uH,uG,uS;uniform float uN,uTime;varying vec3 vD;
#include <common>
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 d=normalize(vD);float y=max(d.y,0.);vec3 c=mix(uH,uT,pow(smoothstep(0.,.62,y),.62));float s=max(dot(d,uS),0.);c+=uG*(pow(s,6.)*.16+pow(s,64.)*.35)*(1.-uN*.7);vec2 q=d.xz/(d.y+.16)*1.5+vec2(uTime*.004,0.);float cl=ns(q)*.5+ns(q*2.1+3.)*.3+ns(q*4.3+7.)*.2;cl=smoothstep(.5,.78,cl)*smoothstep(.02,.3,d.y);c=mix(c,mix(uH,vec3(1.),.45)*mix(1.,.6,uN),cl*.62);vec2 g=floor(d.xz/(d.y+.3)*70.);float st=step(.9965,h2(g))*smoothstep(.15,.5,d.y)*uN*(1.-cl);c+=st*.55*(.6+.4*sin(uTime*2.+h2(g+3.)*40.));gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);
    this.hemi = new THREE.HemisphereLight('#fff', '#fff', 1); this.sun = new THREE.DirectionalLight('#fff', 1); const sh = this.sun.shadow; this.sun.castShadow = true; sh.mapSize.set(shadow, shadow); Object.assign(sh.camera, { left: -size, right: size, top: size, bottom: -size, near: 1, far: 70 }); sh.bias = -0.00015; sh.normalBias = 0.012; sh.radius = 3; scene.add(this.hemi, this.sun, this.sun.target); scene.fog = new THREE.Fog('#fff', 18, 74); this.lamps = []; this.pool = []; this.focus = new V3();
  }
  lights(n) { for (let i = 0; i < n; i++) { const l = new THREE.PointLight('#ffd79a', 0, 8, 1.6); this.pool.push(l); this.scene.add(l); } }
  addLamp(p, color, r) { this.lamps.push({ p, color: C(color), r }); }
  halo() { // 地上的光暈
    const t = canvasTex('halo', 128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.35, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }, { repeat: false }), m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), this.haloM = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false }), this.lamps.length); const M = new THREE.Matrix4(); this.lamps.forEach((l, i) => { const s = l.r * 0.95; M.compose(new V3(l.p.x, 0.03, l.p.z), new THREE.Quaternion(), new V3(s, 1, s)); m.setMatrixAt(i, M); m.setColorAt(i, l.color); }); m.renderOrder = 1; if (this.lamps.length) this.scene.add(m); }
  set(kind, t, x = 0, z = 0) {
    const [a, b] = SKY[kind], u = this.sky.material.uniforms, f = this.scene.fog; mixC(u.uT.value, a[0], b[0], t); mixC(u.uH.value, a[1], b[1], t); mixC(f.color, a[2], b[2], t); mixC(this.hemi.color, a[3], b[3], t); mixC(this.hemi.groundColor, a[4], b[4], t); this.hemi.intensity = lerp(a[5], b[5], t); mixC(this.sun.color, a[6], b[6], t); this.sun.intensity = lerp(a[7], b[7], t); u.uG.value.copy(this.sun.color); const az = lerp(a[8], b[8], t) * Math.PI / 180, e = lerp(a[9], b[9], t) * Math.PI / 180, d = u.uS.value.set(Math.sin(az) * Math.cos(e), Math.sin(e), Math.cos(az) * Math.cos(e)); U.night.value = lerp(a[10], b[10], t); this.exposure = lerp(a[11], b[11], t); f.near = kind === 'rain' ? 9 : kind === 'night' ? 14 : 20; f.far = kind === 'rain' ? 44 : kind === 'night' ? 58 : 80;
    const q = this.snap || 0.25; x = Math.round(x / q) * q; z = Math.round(z / q) * q; this.sun.target.position.set(x, 0, z); this.sun.position.set(x, 0, z).addScaledVector(d, 34); const n = U.night.value; if (this.haloM) this.haloM.opacity = n * 0.34;
    if (this.pool.length) { this.lamps.forEach((l) => { l.d = Math.hypot(l.p.x - x, l.p.z - z); }); const s = [...this.lamps].sort((p, r) => p.d - r.d); this.pool.forEach((L, i) => { const l = s[i]; if (!l) { L.intensity = 0; return; } L.position.copy(l.p); L.color.copy(l.color); L.distance = l.r * 1.5; const edge = s[this.pool.length] ? smooth(0, 2.5, s[this.pool.length].d - l.d) : 1; L.intensity = n * l.r * 1.75 * edge; }); }
  }
}
export function rainFx() { const n = 900, P = new Float32Array(n * 6), r = rng(4); for (let i = 0; i < n; i++) { const x = r.range(-9, 9), y = r() * 9, z = r.range(-9, 9), h = r.range(0.22, 0.4); P.set([x, y, z, x + 0.02, y - h, z], i * 6); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.time, uO: { value: new V3() }, uDry: { value: new THREE.Vector4(1, 0, 1, 0) } }, vertexShader: 'uniform float uTime;uniform vec3 uO;varying vec3 vW;void main(){vec3 p=position;float s=p.y;p.y=mod(p.y-uTime*8.5,9.);vec2 c=p.xz-uO.xz;p.xz=uO.xz+mod(c+9.,18.)-9.;vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: 'uniform vec4 uDry;varying vec3 vW;void main(){if(vW.y<2.75&&vW.x>uDry.x&&vW.x<uDry.y&&vW.z>uDry.z&&vW.z<uDry.w)discard;gl_FragColor=vec4(.82,.88,.96,.34);}' }), L = new THREE.LineSegments(g, m); L.frustumCulled = false; return L; }

// ── 地面標線、水窪、河堤 ──
const puddleMat = (seed) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.time, uS: { value: seed } }, vertexShader: 'varying vec3 vW;varying vec2 vP;void main(){vP=position.xz;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: `uniform float uTime,uS;varying vec3 vW;varying vec2 vP;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){float r=length(vP),a=atan(vP.y,vP.x),R=.84+.11*sin(a*2.+uS)+.07*sin(a*3.+uS*2.1)+.03*sin(a*7.-uS);float e=1.-smoothstep(R-.05,R,r);if(e<.01)discard;vec3 V=normalize(vW-cameraPosition);vec2 n=vec2(0.);for(int i=0;i<5;i++){float f=float(i),t=uTime*.9+f*.37,k=floor(t);t=fract(t);vec2 c=vec2(h(vec2(k,f)),h(vec2(f,k+7.)))*2.2-1.1;vec2 d=vW.xz-(vW.xz-vP*1.1)-c*.8;d=vP-c*.8;float l=length(d);n+=d/(l+.01)*sin((l-t*.55)*46.)*exp(-pow((l-t*.55)*13.,2.))*(1.-t);}vec3 N=normalize(vec3(n.x*.55,1.,n.y*.55)),Q=reflect(V,N);float up=clamp(Q.y,0.,1.),fr=.25+.75*pow(1.-clamp(-V.y,0.,1.),2.2);vec3 c=mix(vec3(.33,.39,.52),vec3(.07,.10,.18),smoothstep(.0,.55,up));c+=vec3(.95,.62,.34)*smoothstep(-.12,-.75,Q.z)*smoothstep(.62,.12,up)*.75;c+=vec3(.8,.9,1.)*pow(clamp(dot(N.xz,vec2(.6,.6))+.02,0.,1.),2.)*1.4;gl_FragColor=vec4(c,e*mix(.55,.92,fr));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
const EXTRA = {
  mark: (k, o) => k.floor(o.l, 0.1, o.c || '#efe9da', { y: 0.012 + (o.x % 0.7) * 0.0005, m: 'floor:asphalt', uv: 1.3 }), puddle: (k, o, X) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.3).rotateX(-Math.PI / 2), puddleMat(o.x)); m.scale.set(o.s * 1.35, 1, o.s * 0.85); m.position.copy(k.at(0, 0.016, 0)); m.renderOrder = 1; X.obj(m); },
  lie: (k) => { k.box(0.95, 0.02, 0.7, '#c9a27a', { r: 0.004, ry: 0.1, g: 0 }); k.box(0.8, 0.05, 0.55, '#d8b4a4', { y: 0.02, r: 0.024, m: 'fabric', uv: 0.3, g: 0 }); }, pile: (k) => { P.crate(k, { full: 'orange' }); },
  slope: (k, o) => { const n = 40, P2 = [], N = [], c = [], I = [], a = C('#a5b27c'), b = C('#c4cb95'); const nl = Math.hypot(o.h, o.run); for (let i = 0; i <= n; i++) for (let j = 0; j <= 1; j++) { P2.push((i / n - 0.5) * o.l, j * o.h, -j * o.run); N.push(0, o.run / nl, o.h / nl); const q = j ? b : a; c.push(q.r, q.g, q.b); if (i < n && !j) { const s = i * 2; I.push(s, s + 2, s + 1, s + 1, s + 2, s + 3); } } k.raw('grass', P2, N, c, I); const u = k.b.get('grass').u; for (let i = 0; i < u.length / 2; i++) { u[i * 2] = P2[i * 3] / 3; u[i * 2 + 1] = P2[i * 3 + 2] / 3; } k.box(o.l, 0.5, 2.6, '#d5cbb8', { y: o.h - 0.42, z: -o.run - 1.2, r: 0.02, m: 'concrete', g: 0 }); k.push(0, o.h + 0.05, -o.run - 0.2); P.rail(k, { l: 60 }); k.pop(); k.push(-1.6, 0, 0); for (let i = 0; i < 12; i++) k.box(1.7, 0.3, 0.5, '#d9d0bf', { y: i * o.h / 12 - 0.12, z: -(i + 0.4) * o.run / 12, r: 0.01, m: 'concrete', g: 0 }); k.pop(); },
  bridge: (k) => { const c = '#cfc6b6'; k.box(3, 0.5, 60, c, { y: 4, r: 0, g: 0 }); for (const s of [1, -1]) k.box(0.14, 0.9, 60, '#c98a72', { x: s * 1.45, y: 4.4, r: 0, g: 0 }); for (let i = -2; i <= 2; i++) k.box(1.4, 5, 1.1, '#bdb4a4', { y: -1, z: i * 11, r: 0.1, g: 0 }); },
  lanterns: (k, o, X) => S.lanterns(k, o.a, o.e, o.n, 0.55, X), wire: () => {}, clawX: () => {}, person: () => {},
}; 
export const lookup = (p) => EXTRA[p] || (p === 'car' ? car : S[p] || P[p]);

export function buildPlace(L) {
  const scene = new THREE.Scene(), k = new Kit(), at = new Atmos(scene, { size: 13.5 }), parts = {}, steams = [], bushes = {}, X = { obj: (o) => scene.add(o), part: (id, p) => { if (id) parts[id] = p; }, lamp: (p, c, r) => at.addLamp(p, c, r), steam: (p, r) => steams.push({ p, r, t: 0 }) }, grass = [];
  for (const [t, x, z, w, d, c, y = 0] of L.floor) k.push(0, y, 0).floor(w, d, c, { x, z, m: `floor:${t}`, uv: { asphalt: 3.2, grass: 3, paver: 1.7, dirt: 3, concrete: 3, terrazzo: 1.2 }[t] }).pop();
  for (const o of L.props) {
    if (o.p === 'bush') { const b = P.bush({ ...o, r: o.r || 0.75, pal: o.pal || 'bush' }); scene.add(b); if (o.id) bushes[o.id] = b; continue; }
    if (o.p === 'grass') { grass.push(o); continue; } if (o.p === 'water') { scene.add(S.water(o)); continue; }
    const f = lookup(o.p); if (!f) { console.warn('沒有這個東西', o.p); continue; } k.push(o.x, o.y || 0, o.z, o.r || 0); f(k, o, X); k.pop();
  }
  for (const w of L.wires || []) { P.wire(k, w.slice(0, 3), w.slice(3, 6), w[6]); P.wire(k, [w[0], w[1] + 0.02, w[2] + 0.4], [w[3], w[4] + 0.02, w[5] + 0.4], w[6] * 1.15); }
  if (grass.length) scene.add(grassField(grass, { seed: 3 })); const G = k.build(mat); scene.add(G); at.lights(3); at.halo(); let rain = null; if (L.light === 'rain') { rain = rainFx(); if (L.dry) rain.material.uniforms.uDry.value.set(L.dry[0], L.dry[1], L.dry[2], L.dry[3]); scene.add(rain); }
  const van = new Kit(); car(van, { kind: 'van', c: '#f8f0e0', rescue: 1, n: 8 }); const vg = van.build(mat); vg.position.set(L.vanAt.x, 0, L.vanAt.z); vg.rotation.y = L.vanAt.r; scene.add(vg);
  return { scene, at, parts, steams, bushes, rain, van: vg, tris: k.tris };
}
export function freeScene(s) { s.traverse((o) => { if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose?.(); }); s.clear(); }
void clamp; void TAU;

// 小效果：愛心、灰塵、葉子、亮晶晶、警戒圈、腳印
import * as THREE from 'three';
import { canvasTex, U } from './kit.js';
import { clamp, lerp, TAU } from './util.js';

const V3 = THREE.Vector3, P = { // 每一種小圖都用畫的
  heart: (x) => { x.fillStyle = '#e58f86'; x.beginPath(); x.moveTo(32, 54); x.bezierCurveTo(2, 34, 8, 8, 24, 11); x.bezierCurveTo(30, 12, 32, 20, 32, 20); x.bezierCurveTo(32, 20, 34, 12, 40, 11); x.bezierCurveTo(56, 8, 62, 34, 32, 54); x.fill(); x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.ellipse(20, 22, 5, 7, 0.5, 0, 7); x.fill(); },
  puff: (x) => { const g = x.createRadialGradient(32, 32, 4, 32, 32, 30); g.addColorStop(0, 'rgba(246,238,222,.95)'); g.addColorStop(0.6, 'rgba(240,230,212,.6)'); g.addColorStop(1, 'rgba(240,230,212,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); },
  steam: (x) => { const g = x.createRadialGradient(32, 32, 2, 32, 32, 30); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); },
  leaf: (x) => { x.fillStyle = '#8fae78'; x.beginPath(); x.moveTo(10, 50); x.quadraticCurveTo(8, 14, 54, 10); x.quadraticCurveTo(54, 50, 10, 50); x.fill(); x.strokeStyle = '#6f8f60'; x.lineWidth = 3; x.beginPath(); x.moveTo(12, 49); x.lineTo(44, 20); x.stroke(); },
  petal: (x) => { x.fillStyle = '#f2cdc6'; x.beginPath(); x.ellipse(32, 32, 22, 14, 0.7, 0, 7); x.fill(); },
  spark: (x) => { x.fillStyle = '#fff6da'; x.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 8 : 30, a = i / 8 * TAU; x.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } x.fill(); },
  zzz: (x) => { x.strokeStyle = '#8fa9bd'; x.lineWidth = 6; x.lineJoin = x.lineCap = 'round'; x.beginPath(); x.moveTo(18, 18); x.lineTo(46, 18); x.lineTo(18, 46); x.lineTo(46, 46); x.stroke(); },
  drop: (x) => { x.fillStyle = '#9cc3da'; x.beginPath(); x.moveTo(32, 6); x.quadraticCurveTo(54, 36, 32, 56); x.quadraticCurveTo(10, 36, 32, 6); x.fill(); },
  bang: (x) => { x.fillStyle = '#d9776a'; x.beginPath(); x.roundRect(26, 8, 12, 32, 6); x.fill(); x.beginPath(); x.arc(32, 52, 7, 0, 7); x.fill(); },
  note: (x) => { x.fillStyle = '#6f9a83'; x.beginPath(); x.ellipse(22, 48, 10, 8, -0.3, 0, 7); x.fill(); x.fillRect(29, 12, 5, 36); x.beginPath(); x.moveTo(32, 10); x.quadraticCurveTo(52, 16, 48, 34); x.quadraticCurveTo(46, 24, 32, 22); x.fill(); },
};
const tx = (k) => canvasTex(`fx:${k}`, 64, 64, P[k], { repeat: false, aniso: 1 });
export class Fx {
  constructor(scene) { this.scene = scene; this.list = []; this.pool = {}; }
  add(k, at, { n = 1, spread = 0.12, up = 0.5, out = 0, life = 1.1, size = 0.12, g = 0, spin = 0, grow = 0 } = {}) { for (let i = 0; i < n; i++) { const s = (this.pool[k] ||= []).pop() || new THREE.Sprite(new THREE.SpriteMaterial({ map: tx(k), transparent: true, depthWrite: false, fog: false })), a = Math.random() * TAU, q = Math.random(); s.position.set(at.x + Math.cos(a) * spread * q, at.y + (Math.random() - 0.3) * spread, at.z + Math.sin(a) * spread * q); s.material.rotation = spin ? Math.random() * 6 : (Math.random() - 0.5) * 0.4; s.renderOrder = 20; this.scene.add(s); this.list.push({ k, s, t: 0, life: life * (0.8 + Math.random() * 0.4), v: new V3(Math.cos(a) * out, up * (0.8 + Math.random() * 0.4), Math.sin(a) * out), g, size: size * (0.8 + Math.random() * 0.4), spin: spin * (Math.random() - 0.5), grow, w: Math.random() * 6 }); } }
  update(dt) { for (let i = this.list.length - 1; i >= 0; i--) { const o = this.list[i], s = o.s; o.t += dt; const t = o.t / o.life; if (t >= 1) { this.scene.remove(s); this.pool[o.k].push(s); this.list.splice(i, 1); continue; } o.v.y -= o.g * dt; s.position.addScaledVector(o.v, dt); if (o.k === 'heart' || o.k === 'zzz' || o.k === 'note') s.position.x += Math.sin(o.t * 5 + o.w) * dt * 0.06; if (o.g && s.position.y < 0.03) { s.position.y = 0.03; o.v.set(0, 0, 0); } s.material.rotation += o.spin * dt; const z = o.size * (1 + o.grow * t) * Math.min(1, o.t * 9); s.scale.set(z, z, 1); if (o.k === 'puff') s.position.y = Math.max(s.position.y, z * 0.44); s.material.opacity = Math.min(1, (1 - t) * 2.2); } }
}

// 警戒圈：粉筆畫在地上。綠色弧線是信任，越緊張越紅、越抖
export function ringMesh() {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uR: { value: 1 }, uA: { value: 0 }, uT: { value: 0 }, uO: { value: 0 }, uTime: U.time, uW: { value: 0 }, uYaw: { value: 0 } }, vertexShader: 'varying vec2 vP;uniform float uR;void main(){vP=position.xz*(uR+.2);gl_Position=projectionMatrix*modelViewMatrix*vec4(position.x*(uR+.2),position.y,position.z*(uR+.2),1.);}', fragmentShader: `varying vec2 vP;uniform float uR,uA,uT,uO,uTime,uW,uYaw;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){float r=length(vP),an=atan(vP.x,vP.y)-uYaw,t=fract(an/6.28318+1.);float a=uA*uA;float j=(ns(vec2(t*34.,uTime*9.))-.5)*.16*a+(ns(vec2(t*22.,3.))-.5)*.02;float d=abs(r-uR+j);float px=fwidth(r);float w=.017+.012*a;float line=1.-smoothstep(w,w+px*1.5+.004,d);float dash=smoothstep(.16,.24,abs(fract(t*floor(9.+uR*7.))-.5));float grain=smoothstep(.12,.6,ns(vP*46.)+.25);float arc=step(t,uT)*step(.004,uT);
float tl=(1.-smoothstep(.028,.028+px*1.5+.004,d))*arc;vec3 chalk=mix(vec3(1.,.99,.95),vec3(.93,.42,.34),smoothstep(.12,.75,uA));vec3 mint=vec3(.44,.74,.6);float al=max(line*mix(dash,1.,a)*.88,tl)*mix(.72,1.,grain);vec3 c=mix(chalk,mint,tl*(1.-a*.7));float fill=smoothstep(uR,uR*.2,r)*step(r,uR);al=max(al,(1.-fill)*step(r,uR)*(.05+.2*a));gl_FragColor=vec4(c,al*uO);
#include <colorspace_fragment>
}` })); m.renderOrder = 2; m.frustumCulled = false; m.visible = false; return m;
}
export function pawTrail(scene, list) { // list: [{x,z,a,s}]，慢慢淡掉的腳印
  const t = canvasTex('pawprint', 64, 64, (x) => { x.fillStyle = '#6a5a4e'; x.beginPath(); x.ellipse(32, 42, 13, 10.5, 0, 0, 7); x.fill(); for (const [a, b] of [[14, 27], [25, 17], [39, 17], [50, 27]]) { x.beginPath(); x.ellipse(a, b, 5.4, 7, (a - 32) * 0.016, 0, 7); x.fill(); } }, { repeat: false }), m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.5, depthWrite: false }), list.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), u = new V3(0, 1, 0); list.forEach((p, i) => { M.compose(new V3(p.x, 0.022, p.z), q.setFromAxisAngle(u, p.a + Math.PI), new V3(p.s, 1, p.s)); m.setMatrixAt(i, M); }); m.renderOrder = 1; scene.add(m); return m;
}
void clamp; void lerp;

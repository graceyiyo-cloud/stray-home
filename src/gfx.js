// 畫布：全遊戲共用一個 WebGL 畫面。太慢會自動降解析度；也負責拍照
import * as THREE from 'three';
import { U } from './kit.js';

export const gfx = { r: null, w: 1, h: 1, dpr: 1, max: 2, slow: 0, fast: 0, avg: 16 };
export function initGfx(cv) {
  const r = gfx.r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); r.toneMapping = THREE.NeutralToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.setClearColor('#dfe6df'); gfx.max = Math.min(2, window.devicePixelRatio || 1); gfx.dpr = gfx.max; resize(); addEventListener('resize', resize); return r;
}
export function resize() { gfx.w = Math.max(1, innerWidth); gfx.h = Math.max(1, innerHeight); gfx.r.setPixelRatio(gfx.dpr); gfx.r.setSize(gfx.w, gfx.h, false); }
// 每格回報花了多久，連續太慢就降一級
export function pace(ms) { if (ms > 200) return; gfx.avg += (ms - gfx.avg) * 0.05; if (gfx.avg > 24) gfx.slow++; else gfx.slow = Math.max(0, gfx.slow - 2); if (gfx.slow > 80 && gfx.dpr > 1) { gfx.dpr = Math.max(1, gfx.dpr - 0.25); gfx.slow = 0; gfx.avg = 16; resize(); } }
const full = () => { const r = gfx.r; r.setScissorTest(false); r.setViewport(0, 0, gfx.w, gfx.h); };
export function draw(scene, cam, exposure = 1) { const r = gfx.r; full(); r.toneMappingExposure = exposure; cam.aspect = gfx.w / gfx.h; cam.updateProjectionMatrix(); r.render(scene, cam); }
// 在畫面的一個方框裡再畫一次（誘捕籠特寫）。box 用 CSS 座標
export function inset(scene, cam, [x, y, w, h], exposure = 1, asp) { const r = gfx.r, a = r.shadowMap.autoUpdate; r.setScissorTest(true); const Y = gfx.h - y - h; r.setViewport(x, Y, w, h); r.setScissor(x, Y, w, h); r.toneMappingExposure = exposure; cam.aspect = asp || w / h; cam.updateProjectionMatrix(); r.shadowMap.autoUpdate = false; r.render(scene, cam); r.shadowMap.autoUpdate = a; full(); }
// 拍照：畫在畫布角落，同一格就複製出來，不會被看到
// crop 是畫面上要裁下來的方框（CSS 座標），沒給就用整個鏡頭
export function shot(scene, cam, W, H, exposure = 1, crop) { const r = gfx.r, d = gfx.dpr, k = Math.min(1, gfx.w * d / W, gfx.h * d / H), w = Math.floor(W * k), h = Math.floor(H * k); if (crop) { const v = cam.view; cam.setViewOffset(gfx.w, gfx.h, (v?.enabled ? v.offsetX : 0) + crop[0], (v?.enabled ? v.offsetY : 0) + crop[1], crop[2], crop[3]); } inset(scene, cam, [0, gfx.h - h / d, w / d, h / d], exposure, crop && gfx.w / gfx.h); const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(r.domElement, 0, r.domElement.height - h, w, h, 0, 0, W, H); return c; }
// 臉有幾成沒被擋住：小小畫三次（只有牠、有牠、沒牠），比對中間那一圈
// 畫在畫布角落而不是另開貼圖，這樣用的是已經編譯好的材質，不會卡一下
const N = 40, peek = (scene, cam) => { const r = gfx.r, g = r.getContext(), s = N / gfx.dpr, b = new Uint8Array(N * N * 4), a = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setScissorTest(true); r.setViewport(0, 0, s, s); r.setScissor(0, 0, s, s); r.setClearColor('#ff00ff'); r.render(scene, cam); g.readPixels(0, 0, N, N, g.RGBA, g.UNSIGNED_BYTE, b); r.setClearColor('#dfe6df'); r.shadowMap.autoUpdate = a; full(); return b; };
export function faceSeen(scene, cam, pet) { const bg = scene.background, off = scene.children.filter((o) => o !== pet && o.visible && !o.isLight); cam.aspect = 1; cam.updateProjectionMatrix(); scene.background = null; for (const o of off) o.visible = false; const me = peek(scene, cam); for (const o of off) o.visible = true; scene.background = bg; const on = peek(scene, cam); pet.visible = false; const no = peek(scene, cam); pet.visible = true; let all = 0, see = 0; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4; if ((me[i] > 240 && me[i + 1] < 15 && me[i + 2] > 240) || Math.hypot(x - N / 2, y - N / 2) > N * 0.27) continue; all++; if (Math.abs(on[i] - no[i]) + Math.abs(on[i + 1] - no[i + 1]) + Math.abs(on[i + 2] - no[i + 2]) > 14) see++; } return all ? see / all : 1; }
// 開場前讓顯示卡把材質一起編譯好：平行跑比較快，腳印動畫也不會停住
export async function warm(scene, cam) { const r = gfx.r, L = [...r.compile(scene, cam)], t = performance.now(); do await tick(16); while (performance.now() - t < 8000 && L.some((m) => r.properties.get(m).currentProgram?.isReady() === false)); }
export const tick = (ms = 0) => new Promise((f) => (ms ? setTimeout(f, ms) : requestAnimationFrame(() => setTimeout(f, 0))));
export const clock = (dt) => { U.time.value += dt; };

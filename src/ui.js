// 介面小工具，還有用畫布畫的海報與紀念卡
import * as THREE from 'three';
import { FONT, fitText } from './kit.js';
import { Human } from './human.js';
import { shot } from './gfx.js';

export const $ = (s, r = document) => r.querySelector(s);
export const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
// 短句在標點（或 |）後面換行，不把詞切開；n 是一行放得下幾個字
export const br = (t, n = 10) => { const L = []; for (const c of t.match(/[^，。？！：|]+[，。？！：|]?/g) || [t]) { const p = L.at(-1); if (p != null && [...(p + c)].length <= n + (/[，。]$/.test(c) ? 0.5 : 0)) L[L.length - 1] += c; else L.push(c); } return L.join('<br>').replaceAll('|', ''); };
export const wait = (ms) => new Promise((f) => setTimeout(f, ms));
let tt; export function toast(t, ms = 1900) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), ms); }
export const jpg = (c, q = 0.86) => c.toDataURL('image/jpeg', q);
export const load = async (url) => { const i = new Image(); i.src = url; await i.decode(); return i; };

// ── 大頭照 ──
let hs; const faces = new Map();
export function headshot(look, S = 168) {
  const k = JSON.stringify(look); if (faces.has(k)) return faces.get(k); if (!hs) { const s = new THREE.Scene(); s.background = new THREE.Color('#dfe8e0'); s.add(new THREE.HemisphereLight('#ffffff', '#ead9c6', 2.4)); const d = new THREE.DirectionalLight('#fff2dd', 1.9); d.position.set(1.4, 2.2, 2.6); s.add(d); hs = { s, c: new THREE.PerspectiveCamera(24, 1, 0.1, 20) }; }
  const h = new Human(look); hs.s.add(h.group); h.update(0, { pose: 'stand', snap: true }); h.group.updateMatrixWorld(true); h.skel.update(); const y = 1.24 * h.unit; hs.c.position.set(0.28, y + 0.1, 1.42); hs.c.lookAt(0, y - 0.005, 0); const u = jpg(shot(hs.s, hs.c, S, S, 1)); h.dispose(); faces.set(k, u); return u;
}

// ── 海報 ──
const SHEET = ['#fcf8ec', '#f7e8da', '#e8f0ec', '#fbf1d2', '#e9eef4'];
const wob = (x, X, Y, W, H, r) => { x.beginPath(); x.moveTo(X + r(), Y + r()); x.lineTo(X + W / 2, Y + r()); x.lineTo(X + W + r(), Y + r()); x.lineTo(X + W + r(), Y + H / 2); x.lineTo(X + W + r(), Y + H + r()); x.lineTo(X + W / 2, Y + H + r()); x.lineTo(X + r(), Y + H + r()); x.lineTo(X + r(), Y + H / 2); x.closePath(); };
export function poster(cv, { img, ad, name, d, tags = d.tags }) {
  const W = cv.width = 720, H = cv.height = 1000, x = cv.getContext('2d'), h = [...d.id].reduce((a, c) => a + c.charCodeAt(0), 0); let q = h; const r = () => { q = (q * 73 + 41) % 1009; return (q / 1009 - 0.5) * 7; };
  x.fillStyle = SHEET[h % SHEET.length]; x.fillRect(0, 0, W, H); x.fillStyle = '#35403c'; const L = ad.length > 9 ? [ad.slice(0, ad.search(/[，,]/) > 0 ? ad.search(/[，,]/) + 1 : Math.ceil(ad.length / 2)), ad.slice(ad.search(/[，,]/) > 0 ? ad.search(/[，,]/) + 1 : Math.ceil(ad.length / 2))] : [ad]; L.forEach((t, i) => fitText(x, t, W / 2, L.length > 1 ? 74 + i * 78 : 110, W - 92, L.length > 1 ? 70 : 88, FONT.mark));
  const S = 548, X = (W - S) / 2, Y = 206; x.save(); wob(x, X, Y, S, S, r); x.fillStyle = '#fff'; x.fill(); x.clip(); if (img) x.drawImage(img, X, Y, S, S); x.restore(); x.lineWidth = 5; x.lineJoin = 'round'; x.strokeStyle = '#35403c'; wob(x, X, Y, S, S, r); x.stroke();
  x.fillStyle = '#35403c'; x.textBaseline = 'middle'; const a = `${d.sex === 'm' ? '男生' : '女生'}，${d.age}，${d.kg} 公斤`, b = tags.join('、'); fitText(x, name, 200, 868, 268, 104, FONT.mark); x.fillStyle = '#4f5f58'; fitText(x, a, 526, 838, 316, 36, FONT.hand); fitText(x, b, 526, 894, 316, 36, FONT.hand); x.strokeStyle = '#c4574a'; x.lineWidth = 5; x.lineCap = 'round'; x.beginPath(); x.moveTo(96, 936); x.quadraticCurveTo(200, 950 + r(), 306, 932); x.stroke();
  x.save(); x.translate(X + S - 74, Y + S - 34); x.rotate(-0.16); x.fillStyle = 'rgba(252,248,236,.9)'; x.strokeStyle = x.lineWidth = 6; x.strokeStyle = '#c4574a'; x.beginPath(); x.roundRect(-104, -40, 208, 80, 16); x.fill(); x.stroke(); x.fillStyle = '#c4574a'; fitText(x, '已結紮', 0, 3, 176, 54, FONT.mark); x.restore(); return cv;
}
// 存起來或傳給朋友的紀念卡：遇見牠的那天、現在
export async function keepsake(cv, { met, before, after, name, letter, who }) {
  const W = cv.width = 1080, H = cv.height = 1350, x = cv.getContext('2d'), A = before && await load(before).catch(() => null), B = after && await load(after).catch(() => null); x.fillStyle = '#e8eee9'; x.fillRect(0, 0, W, H); x.fillStyle = 'rgba(157,187,170,.28)'; for (let i = 0; i < 26; i++) for (let j = 0; j < 34; j++) { x.beginPath(); x.arc(20 + i * 42, 16 + j * 41, 2.4, 0, 7); x.fill(); }
  const P = (im, cx, cy, s, a, t) => { x.save(); x.translate(cx, cy); x.rotate(a); x.shadowColor = 'rgba(53,64,60,.3)'; x.shadowBlur = 34; x.shadowOffsetY = 18; x.fillStyle = '#fff'; x.fillRect(-s / 2 - 24, -s / 2 - 24, s + 48, s + 110); x.shadowColor = 'transparent'; if (im) x.drawImage(im, -s / 2, -s / 2, s, s); else { x.fillStyle = '#dfe5dc'; x.fillRect(-s / 2, -s / 2, s, s); } x.fillStyle = '#5d6a63'; fitText(x, t, 0, s / 2 + 43, s, 40, FONT.hand); x.fillStyle = 'rgba(239,195,164,.78)'; x.fillRect(-72, -s / 2 - 46, 144, 42); x.restore(); };
  P(B, 676, 512, 600, 0.03, '現在'); P(A, 262, 300, 324, -0.06, met ? '遇見牠的那天' : '找家的時候'); x.fillStyle = '#35403c'; x.textBaseline = 'middle'; fitText(x, name, 212, 742, 270, 112, FONT.mark); x.strokeStyle = '#c4574a'; x.lineWidth = 7; x.lineCap = 'round'; x.beginPath(); x.moveTo(98, 818); x.quadraticCurveTo(212, 838, 326, 812); x.stroke();
  x.font = `44px ${FONT.hand}`; x.textAlign = 'left'; const lines = []; let l = ''; for (const c of letter) { if (x.measureText(l + c).width > 860 && !'，。？！、」'.includes(c)) { lines.push(l); l = c; } else l += c; } lines.push(l); x.fillStyle = '#35403c'; lines.forEach((t, i) => x.fillText(t, 108, 1010 + i * 66)); x.textAlign = 'right'; x.fillStyle = '#6d7a74'; x.font = `36px ${FONT.hand}`; x.fillText(who, W - 108, 1010 + lines.length * 66 + 6); x.textAlign = 'left'; x.fillStyle = '#4f6f63'; x.font = `42px ${FONT.mark}`; x.fillText('浪浪回家', 108, H - 74); return cv;
}

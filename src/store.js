// 存檔：進度放 localStorage，照片放 IndexedDB。讀不到就當作新的開始
import { PETS, nightCase } from './data.js';
const KEY = 'stray-home.v1', blank = () => ({ v: 1, cases: {}, pets: {}, order: [], night: 0, set: { music: true, sfx: true }, tips: {} });
export let S = blank();
try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o?.v === 1) S = { ...blank(), ...o, set: { ...blank().set, ...o.set } }; } catch { /* 壞掉的存檔就重新開始 */ }
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* 無痕模式存不了，照玩 */ } };

const nights = new Map();
export const night = (n) => { if (!nights.has(n)) nights.set(n, nightCase(n)); return nights.get(n); };
export function petOf(id) { if (PETS[id]) return PETS[id]; const m = /^n(\d+)-\d+$/.exec(id); return m ? night(+m[1]).pets.find((p) => p.id === id) || null : null; }
for (const id of [...S.order]) if (!petOf(id) || !S.pets[id]) { S.order = S.order.filter((q) => q !== id); delete S.pets[id]; }

// 牠的進度：caught 剛帶回來 → fixed 結紮好了 → shot 拍好照了 → posted 貼出公告 → home 有家了
export const NEXT = { caught: '結紮', fixed: '拍照', shot: '貼公告', posted: '看申請' };
export function addPet(d, k) { if (!S.pets[d.id]) { S.pets[d.id] = { id: d.id, s: 'caught', name: d.n, k, t: Date.now(), tries: [] }; S.order.push(d.id); } }
export const waiting = () => S.order.map((id) => S.pets[id]).filter((p) => p.s !== 'home');
export const homed = () => S.order.map((id) => S.pets[id]).filter((p) => p.s === 'home');

// ── 照片 ──
const mem = new Map(); let db = null;
const open = () => new Promise((ok) => { try { const q = indexedDB.open('stray-home', 1); q.onupgradeneeded = () => q.result.createObjectStore('pic'); q.onsuccess = () => ok(q.result); q.onerror = () => ok(null); } catch { ok(null); } });
export async function loadPics() { db = await open(); if (!db) return; await new Promise((ok) => { const t = db.transaction('pic').objectStore('pic').openCursor(); t.onsuccess = () => { const c = t.result; if (!c) return ok(); mem.set(c.key, c.value); c.continue(); }; t.onerror = () => ok(); }); }
export const pic = (id, k) => mem.get(`${id}/${k}`) || null;
export function setPic(id, k, url) { mem.set(`${id}/${k}`, url); try { db?.transaction('pic', 'readwrite').objectStore('pic').put(url, `${id}/${k}`); } catch { /* 存不了就只留在記憶體 */ } }
export function wipe() { const set = S.set; S = blank(); S.set = set; save(); mem.clear(); try { db?.transaction('pic', 'readwrite').objectStore('pic').clear(); } catch { /* 沒有就算了 */ } }

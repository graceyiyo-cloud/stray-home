// 用機器人把每一關、夜巡都玩過，並檢查幾條重要規則。執行：npm test
import { brain, play } from './bot.js';
import { Field, Nav } from '../src/field.js';
import { layout, ORDER } from '../src/places.js';
import { CASES, PETS, casePets, nightCase } from '../src/data.js';
import { dist } from '../src/util.js';
import { stamped } from '../tools/stamp.mjs';

let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('  ✗', m); } }, step = (f, s, I = {}) => { for (let i = 0; i < s * 30; i++) f.step(1 / 30, I); };
// 地圖：每個躲藏點都走得到
for (const k of ORDER) { const L = layout(k), nav = new Nav(L), me = new Nav(L, true), d = me.near(L.door.x, L.door.z); ok(d && Math.hypot(d.x - L.door.x, d.z - L.door.z) < 0.8, `${k} 車門走得到`); for (const s of L.spots) { ok(s.out.some((o) => { const q = nav.near(o.x, o.z); return q && nav.path(q, L.door); }), `${k} ${s.id} 動物走得出來`); const q = me.near(s.x, s.z); ok(q && Math.hypot(q.x - s.x, q.z - s.z) < 1.75 + (s.k === 'grass' ? 1 : 0), `${k} ${s.id} 人走得到旁邊`); } }
// 資料
for (const p of Object.values(PETS)) { ok(p.ask.length === 3 && p.ads.length === 3 && p.letter && p.tell && p.tags.length === 2, `${p.n} 資料完整`); ok(CASES.some((c) => c.pets.includes(p.id)), `${p.n} 有登場`); }
// 規則：在圈裡亂跑會嚇跑；蹲著不動不會；聽不見的貓不怕背後的腳步
{ const d = { ...PETS.zhima, at: 'car2' }, f = new Field('shop', [d]); const P = f.pets[0]; f.p.x = P.x; f.p.z = P.z - 1.6; for (let i = 0; i < 150; i++) f.step(1 / 30, { yaw: i % 16 < 8 ? 1.57 : -1.57, jy: -1, jx: 0 }); ok(f.scares > 0, '在旁邊跑來跑去會嚇到貓'); }
{ const f = new Field('shop', [{ ...PETS.danbing, at: 'car2' }]); const P = f.pets[0]; f.p.x = P.x; f.p.z = P.z - 1.7; step(f, 20, { yaw: 0, duck: true }); ok(f.scares === 0 && P.alert < 0.3, '蹲著不動，貓會安心'); ok(P.trust > 0.1, '耐心等也會累積信任'); }
{ const f = new Field('temple', [{ ...PETS.shishi }]); const P = f.pets[0]; f.boom = 0; P.a = 0; f.p.x = P.x; f.p.z = P.z - 1.5; const a = f.ring(P); f.p.z = P.z + 1.5; ok(f.ring(P) > a * 2, '石獅只看得到前面'); }
{ const f = new Field('lot', [{ ...PETS.beitai, at: 'car4' }]); const P = f.pets[0]; for (let i = 0; i < 40; i++) f.bump(P, 0.2); ok(P.trust < 0.7, '怕人的備胎不會直接讓人抱'); }
{ const f = new Field('shop', [{ ...PETS.danbing, at: 'car2' }]); const P = f.pets[0]; P.found = P.seen = true; P.trust = 0.9; f.p.x = P.x; f.p.z = P.z - 1.3; f.step(1 / 30, { yaw: 0, duck: true }); for (let i = 0; i < 150 && f.action()?.t !== 'hold'; i++) f.step(1 / 30, { yaw: f.yawTo(P), duck: true }); ok(f.action()?.t === 'hold', '信任夠了就可以抱'); f.step(1 / 30, { act: true, yaw: 0, duck: true }); ok(f.p.carry === 0, '抱起來了'); ok(!f.can('can'), '背著貓的時候不能用道具'); }
// 機器人
const T = {}, run = (k, pets, s, tag, max) => { const r = play(k, pets, { seed: s }); ok(r.over, `${tag} 沒有完成：${r.left.join('、')}`); ok(r.t < max * r.limit, `${tag} 太久 ${r.t.toFixed(0)}s`); (T[k] ||= []).push(r); return r; };
for (let s = 1; s <= 8; s++) for (const c of CASES) run(c.k, casePets(c, s), s, `${c.k} 第 ${s} 次`, 1);
const calm = Object.values(T).flat().filter((r) => !r.scares).length, all = Object.values(T).flat().length; ok(calm / all > 0.9, `一次都不嚇到的比例 ${calm}/${all}`); let night = 0; for (let i = 1; i <= 60; i++) { const c = nightCase(i); if (run(c.k, casePets(c, i), i, `夜巡 ${i}`, 1.4).over) night++; }
for (const c of CASES) { const r = play(c.k, casePets(c, 3), { seed: 3, noisy: true, max: 160 }); ok(r.t > 0, `${c.k} 橫衝直撞也不會當掉`); }
ok(stamped(), '版本號不是最新的，請先執行 npm run build');
// 玩到一半一直有人衝過來：跳起來一定會落地，躲藏點不會被佔著不放
{
  let air = 0, kept = 0; const free = (P) => !['done', 'carry', 'lead', 'caged', 'claw'].includes(P.st);
  for (const c of CASES) for (let s = 1; s <= 4; s++) {
    const f = new Field(c.k, casePets(c, s), { seed: s }), think = brain(f, {}), up = new Map(); let rush = 0, next = 6 + s;
    while (!f.over && f.t < 160) {
      let I = think() || {}; if (I.tool === null) delete I.tool; if (f.t > next) { rush = 1.2; next = f.t + 7 + s; }
      if ((rush -= 1 / 30) > 0) { const P = f.pets.filter(free).sort((a, b) => dist(a, f.p) - dist(b, f.p))[0]; if (P) I = { yaw: Math.atan2(P.x - f.p.x, P.z - f.p.z), jx: 0, jy: -1, duck: false }; }
      f.step(1 / 30, I); f.ev.length = 0; for (const P of f.pets) { const t = free(P) && !P.spot && P.y > 0.12 ? (up.get(P) || 0) + 1 : 0; up.set(P, t); if (t === 20) air++; }
    }
    for (const q of f.spots) if (q.who != null && q.k !== 'claw') { const P = f.pets[q.who]; if (P.spot !== q && P.goal !== q) kept++; }
  }
  ok(!air, `有 ${air} 次停在半空中`); ok(!kept, `有 ${kept} 個躲藏點被佔著不放`);
}
console.log(`七關各 8 次、夜巡 60 次：${CASES.map((c) => `${c.k} ${Math.min(...T[c.k].map((r) => r.t)).toFixed(0)}-${Math.max(...T[c.k].map((r) => r.t)).toFixed(0)}s`).join('  ')}  夜巡完成 ${night}/60`); console.log(bad ? `✗ ${bad}/${n} 項沒過` : `✓ ${n} 項全部通過`); process.exit(bad ? 1 : 0);

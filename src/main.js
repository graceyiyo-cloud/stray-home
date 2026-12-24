// 畫面切換、返回鍵、首頁、公布欄、相簿
import { initGfx, pace, gfx, tick, warm } from './gfx.js';
import { repaintSigns } from './kit.js';
import { audio } from './audio.js';
import { icon } from './icons.js';
import { CASES, NPC, PETS } from './data.js';
import { PLACES } from './places.js';
import { hub } from './rooms.js';
import { Play } from './play.js';
import { Care, fonts, who } from './adopt.js';
import { S, save, night, petOf, NEXT, addPet, waiting, homed, loadPics, pic, setPic, wipe } from './store.js';
import { $, br, el, esc, wait, toast, keepsake } from './ui.js';

const UI = $('#ui'), SHEET = $('#sheet'), CUR = $('#curtain'), GO = { caught: 'stethoscope', fixed: 'camera', shot: 'megaphone', posted: 'mail-open' };
const GOAL = ['全部帶回家', '沒嚇到牠們', '沒有拖太久'], caseOf = (k) => (k === 'night' ? night(S.night + 1) : CASES.find((c) => c.k === k)), starN = (k) => (S.cases[k]?.st || []).reduce((a, b) => a + b, 0), stars = (n, s = 17) => `<span class="stars" role="img" aria-label="${n} 顆星">${[0, 1, 2].map((i) => `<span class="${i < n ? 'on' : ''}">${icon('star', s)}</span>`).join('')}</span>`;
let cur = null, room = null, roomKey = '', seq = 0, sheetOn = '', covered = false;

// ── 網址與返回鍵 ──
// 每一筆紀錄記住自己的深度 d；現場前面墊一筆「暫停」，所以按返回會先暫停
const st = () => history.state || {}, nav = {
  push(h, o = {}) { history.pushState({ d: (st().d || 0) + 1, ...o }, '', h); route(); }, swap(h, o = {}) { history.replaceState({ d: st().d || 0, ...o }, '', h); route(); }, home() { const d = st().d || 0; if (d) history.go(-d); else nav.swap('#home'); },
  redo(soft) { route(soft ? 'soft' : 'hard'); }, album(id) { nav.swap(`#album/${id}`); }, async blink(f) { CUR.innerHTML = ''; CUR.hidden = false; CUR.classList.add('off'); void CUR.offsetWidth; CUR.classList.remove('off'); await wait(360); f(); await tick(60); raise(); },
};
const parse = () => location.hash.slice(1).split('/').map(decodeURIComponent);
addEventListener('popstate', () => { if (!history.state) history.replaceState({ d: 1 }, '', location.hash || '#home'); route(); });

const steps = () => `<div class="steps">${`<i>${icon('paw-print', 26)}</i>`.repeat(5)}</div>`;
async function lower(html = steps()) { clearTimeout(CUR.t); CUR.innerHTML = html; CUR.hidden = false; CUR.classList.add('off'); void CUR.offsetWidth; CUR.classList.remove('off'); await wait(240); await tick(20); }
function raise() { CUR.classList.add('off'); clearTimeout(CUR.t); CUR.t = setTimeout(() => { CUR.hidden = true; CUR.innerHTML = ''; }, 380); }
function sheet(h, cls = '') { SHEET.className = cls; SHEET.innerHTML = h; SHEET.hidden = false; SHEET.querySelector('.btn')?.focus({ preventScroll: true, focusVisible: false }); return SHEET; }
const unsheet = () => { SHEET.hidden = true; SHEET.innerHTML = ''; sheetOn = ''; };
const drop = () => { cur?.close?.(); cur = null; }, dropRoom = () => { if (room) { room.dead = true; room.dispose(); room = null; roomKey = ''; } };

async function route(force) {
  const [name, arg] = parse(), my = ++seq, s = st(), key = `${name}/${arg || ''}`;
  if (name === 'play') {
    if (cur instanceof Play && cur.key === arg) { if (s.pause) { if (cur.over || cur.gone) return history.back(); cur.pause(true); pauseSheet(); } else { unsheet(); cur.pause(false); } return; }
    if (s.pause || !s.live) return history.length > 1 && s.d ? history.back() : nav.swap('#cases'); return startPlay(arg, my);
  }
  if (cur?.key === key && !force) { if (name === 'settings') s.ask ? wipeSheet() : settings(); else unsheet(); return; } unsheet();
  if (name === 'care' && S.pets[arg]) { if (force !== 'soft') await lower(); if (my !== seq) return; drop(); UI.innerHTML = ''; dropRoom(); covered = true; const c = new Care(arg, nav); c.key = key; await c.load(); if (my !== seq) { c.R?.dispose(); return; } cur = c; c.open(); covered = !c.R; c.frame(0); await tick(30); raise(); return; }
  if (name === 'cases') { drop(); board(); cur = { key }; covered = true; return raise(); }
  if (name === 'album') { drop(); if (S.pets[arg]?.s === 'home') one(arg); else album(); cur = { key }; covered = true; return raise(); }
  // 首頁與設定
  const want = waiting().map((p) => p.id).join() + homed().length; if (!room || roomKey !== want) { const first = !cur; if (!first || CUR.hidden) await lower(); if (my !== seq) return; drop(); UI.innerHTML = ''; dropRoom(); covered = true; const L = waiting().map((p) => petOf(p.id)), R = await hub(L.length ? L : [], homed().map((p) => ({ url: pic(p.id, 'home') || pic(p.id, 'after'), name: p.name })).filter((p) => p.url), !S.order.length && PETS.danbing); await R.first; await warm(R.scene, R.cam); if (my !== seq) { R.dead = true; R.dispose(); return; } room = R; roomKey = want; } else drop();
  home(); cur = { key, frame: homeFrame }; covered = false; if (name === 'settings') s.ask ? wipeSheet() : settings(); else if (name !== 'home') history.replaceState({ d: 0 }, '', '#home'); homeFrame(0); await tick(30); raise();
}

// ── 首頁 ──
function home() {
  const w = waiting(), h = homed().length, t = w.length ? `${w.length} 隻在等家` : CASES.some((c) => !S.cases[c.k]?.done) ? '有人打電話來了' : `${h} 隻都回家了`; audio.ambient('morning'); audio.music('home');
  UI.innerHTML = `<div class="home"><div id="flags"></div><section class="flyer rise"><div class="head"><h1>浪浪回家</h1><p class="cnt">${t}</p></div><nav class="strips"><button class="strip go" data-go="#cases">出門</button><button class="strip" data-go="#album">相簿</button><button class="strip" data-go="#settings">設定</button></nav></section></div>`; fitHome();
  UI.querySelector('.strips').onclick = async (e) => { const b = e.target.closest('.strip'); if (!b || b.classList.contains('torn')) return; audio.play('tear'); b.classList.add('torn'); await wait(330); nav.push(b.dataset.go); setTimeout(() => b.classList.remove('torn'), 200); };
  const F = $('#flags'); for (const p of w) { const f = el(`<button class="flag" data-id="${p.id}" style="opacity:0">${icon(GO[p.s], 18, 2)}${esc(p.name)}</button>`); f.setAttribute('aria-label', `${p.name}：${NEXT[p.s]}`); f.onclick = () => { audio.play('tap'); nav.push(`#care/${p.id}`); }; F.append(f); }
}
function fitHome() { const b = UI.querySelector('.flyer'); if (!b || !room) return; room.fit?.(); const w = b.offsetWidth, h = b.offsetHeight; room.rect = gfx.h > gfx.w ? [0, 34, gfx.w, gfx.h - h - 30] : [b.offsetLeft + w - 10, 0, gfx.w - b.offsetLeft - w + 10, gfx.h]; if (gfx.h < gfx.w) room.rect[0] = Math.min(room.rect[0], gfx.w * 0.5); }
// 名牌先放頭上；會蓋到誰的臉、或跟別張疊在一起，就換到旁邊
const lap = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
function homeFrame(dt) {
  if (!room) return; room.update(dt); room.render(); const used = [], port = gfx.h > gfx.w, lim = port ? gfx.h - (UI.querySelector('.flyer')?.offsetHeight || 0) - 30 : gfx.h - 30, x0 = port ? 6 : room.rect[0] + 26;
  const face = (b, up, r) => { b.headPos(V); V.y += up; const q = room.screen(V); V.y += r; const h = q.y - room.screen(V).y; return { x: q.x - h, y: q.y - h, w: h * 2, h: h * 2 }; }, F = new Map(room.pets.map((o) => [o.id, face(o.m, 0.06, 0.1)])), all = [...F.values(), face(room.me.h, 0.1, 0.17)];
  for (const f of UI.querySelectorAll('.flag')) { const o = F.get(f.dataset.id); if (!o) { f.style.opacity = 0; f.style.pointerEvents = 'none'; continue; } const w = f.offsetWidth, cx = o.x + o.w / 2, my = o.y + o.h / 2 - 17; let x, y, at, low = 1e9; [[cx - w * 0.3, o.y - 37], [o.x + o.w + 3, my], [o.x - w - 3, my], [cx - w / 2, o.y + o.h + 5], [cx - w * 0.3, o.y - 75], [o.x + o.w + 3, my - 38], [o.x - w - 3, my - 38]].forEach(([a, b], i) => { const p = Math.min(gfx.w - w - 6, Math.max(x0, a)), q = Math.min(lim - 34, Math.max(8, b)), t = { x: p - 2, y: q - 2, w: w + 4, h: 38 }; let s = i * 40 + Math.hypot(p - a, q - b) * 5 - (f.dataset.at === String(i) ? 260 : 0); for (const c of all) s += lap(t, c); for (const u of used) s += lap(t, u) * 4; if (s < low) { low = s; x = p; y = q; at = i; } }); f.dataset.at = at; used.push({ x, y, w, h: 34 }); let A = f.at; if (!A || A.w !== gfx.w || A.h !== gfx.h) A = f.at = { x, y, tx: x, ty: y, w: gfx.w, h: gfx.h }; if (Math.hypot(x - A.tx, y - A.ty) > 12) { A.tx = x; A.ty = y; } const k = 1 - Math.exp(-6 * dt); A.x += (A.tx - A.x) * k; A.y += (A.ty - A.y) * k; f.style.transform = `translate(${Math.round(A.x)}px,${Math.round(A.y)}px)`; f.style.opacity = 1; f.style.pointerEvents = ''; }
}

// ── 公布欄 ──
const bar = (t, r = '') => `<header class="bar"><button class="ic" data-a="back" aria-label="返回">${icon('chevron-left', 25)}</button><h1>${t}</h1>${r}</header>`;
function board() {
  const tot = CASES.reduce((a, c) => a + starN(c.k), 0), ok = (i) => i === 0 || S.cases[CASES[i - 1].k]?.done; let fresh = false;
  const N = CASES.map((c, i) => { if (!ok(i)) return `<div class="note off" aria-label="還沒接到電話">${icon('lock', 22)}</div>`; const nw = !S.cases[c.k]?.done && !fresh; if (nw) fresh = true; return `<button class="note${nw ? ' new' : ''}" data-k="${c.k}"><b>${PLACES[c.k].n}</b><p>${br(c.line, 8)}</p><span class="ft"><span class="who">${c.pets.map((p) => icon(PETS[p].sp, 21)).join('')}</span>${S.cases[c.k] ? stars(starN(c.k)) : NPC[c.by].n}</span></button>`; });
  if (S.cases.lot?.done) { const c = night(S.night + 1); N.splice(CASES.filter((_, i) => ok(i)).length, 0, `<button class="note moon" data-k="night"><b>${icon('moon', 20)}夜巡</b><p>${br(PLACES[c.k].n + c.line, 8)}</p><span class="ft"><span class="who">${c.pets.map((p) => icon(p.sp, 21)).join('')}</span>${S.night ? `第 ${S.night + 1} 晚` : ''}</span></button>`); }
  UI.innerHTML = `<div class="board fade"><div class="grid">${N.join('')}</div></div>${bar('誰打電話來', `<span class="sum">${icon('star', 18)}${tot}</span>`)}`; audio.ambient(''); audio.music('home'); UI.querySelector('.grid').onclick = (e) => { const b = e.target.closest('[data-k]'); if (b) { audio.play('page'); go(b.dataset.k); } };
}
function go(k) { const d = (st().d || 0) + 1; history.pushState({ d, pause: 1 }, '', `#play/${k}`); history.pushState({ d: d + 1, live: 1 }, '', `#play/${k}`); route(); }

// ── 現場 ──
async function startPlay(k, my) {
  const C = caseOf(k), i = CASES.indexOf(C); if (!C || (i > 0 && !S.cases[CASES[i - 1].k]?.done && k !== 'night')) return nav.swap('#cases'); const n = NPC[C.by];
  const t0 = performance.now(); await lower(`<div><div class="call paper"><i class="tape m" style="left:50%;top:-10px;margin-left:-37px"></i><p class="at" style="font:400 34px/1.1 var(--mark);margin:0">${PLACES[C.k].n}</p><p>${br(C.line, 10)}</p><span class="by"><span>${n.n}</span><span>${C.when}</span></span></div>${steps()}</div>`); if (my !== seq) return; drop(); unsheet(); UI.innerHTML = ''; dropRoom(); covered = true; audio.play('van');
  const P = new Play(C, k, { done: result }); await P.load(); if (my !== seq) { P.close(); return; } cur = P; P.open(); covered = false; P.frame(1 / 60); await wait(Math.max(60, 1500 - (performance.now() - t0))); if (my === seq) { P.t0 = 0; raise(); }
}
const keepAll = (P) => { const got = []; P.f.pets.forEach((q, i) => { if (q.st !== 'done') return; const nw = !S.pets[q.d.id]; addPet(q.d, P.C.k); if (P.shots[i] && !pic(q.d.id, 'before')) setPic(q.d.id, 'before', P.shots[i]); if (nw) got.push(q.d.id); }); save(); return got; };
function pauseSheet() {
  sheet(`<div class="paper slip rise"><i class="tape"></i><h2>暫停</h2><div class="col"><button class="btn" data-p="on">繼續</button><button class="btn sub" data-p="re">重來</button><button class="btn sub" data-p="out">回公布欄</button></div><div style="margin-top:14px">${toggles()}</div></div>`); sheetOn = 'pause';
}
SHEET.addEventListener('click', (e) => {
  if (e.target === SHEET && sheetOn === 'pause') return resume(); if (e.target === SHEET && (sheetOn === 'set' || sheetOn === 'wipe')) return history.back(); const b = e.target.closest('button'); if (!b) return; const p = b.dataset.p;
  if (b.dataset.set) { S.set[b.dataset.set] = !S.set[b.dataset.set]; save(); audio.unlock(); audio.set(S.set.music, S.set.sfx); b.setAttribute('aria-checked', S.set[b.dataset.set]); audio.play('tap'); return; } if (!p) return; audio.play(p === 'out' || p === 'no' ? 'back' : 'tap');
  if (p === 'on') resume(); else if (p === 're') { const k = cur.key; cur.gone = true; keepLeft(); drop(); history.pushState({ d: (st().d || 0) + 1, live: 1 }, '', `#play/${k}`); route(); } else if (p === 'out') { cur.gone = true; keepLeft(); history.back(); } else if (p === 'ask') nav.push('#settings', { ask: 1 }); else if (p === 'no') history.back(); else if (p === 'wipe') { wipe(); dropRoom(); history.go(-(st().d || 0)); if (!st().d) route('hard'); toast('重新開始'); } else if (p === 'doc') { const id = b.dataset.id; nav.swap(`#care/${id}`); } else if (p === 'bye') nav.home(); else if (p === 'list') { cur.gone = true; history.go(-2); }
});
const resume = () => { history.pushState({ d: (st().d || 0) + 1, live: 1 }, '', location.hash); route(); }, keepLeft = () => { const g = keepAll(cur); if (g.length) toast(`${g.map((i) => S.pets[i].name).join('、')}先帶回去了`); };
const toggles = () => [['music', 'music', '音樂'], ['sfx', 'volume-2', '音效']].map(([k, i, t]) => `<div class="row"><span>${icon(i, 21)}${t}</span><button class="sw" role="switch" aria-label="${t}" aria-checked="${S.set[k]}" data-set="${k}"></button></div>`).join('');
function result(P) {
  P.over = true; const s = P.f.stars().map(Number), old = S.cases[P.C.k], n = NPC[P.C.by]; if (P.key === 'night') S.night = P.C.night; else S.cases[P.C.k] = { done: 1, st: s.map((v, i) => Math.max(v, old?.st?.[i] || 0)) }; const got = keepAll(P), ids = P.f.pets.map((q) => q.d.id), next = got[0] || ids.find((i) => S.pets[i].s === 'caught'); P.pause(true); P.paused = false; P.done = true;
  sheet(`<div class="paper res rise"><p class="q">${br(P.C.thx, 12)}</p><p class="by">${n.n}</p><div class="pics">${P.f.pets.map((q, i) => { const u = P.shots[i] || pic(q.d.id, 'before'); return `<div class="pol">${u ? `<img src="${u}" alt="${q.d.n}">` : icon(q.sp, 40)}</div>`; }).join('')}</div><ul class="goals">${GOAL.map((t, i) => `<li class="${s[i] ? 'on' : ''}">${icon('star', 21)}${t}</li>`).join('')}</ul><div class="two">${next ? `<button class="btn sub" data-p="bye">回家</button><button class="btn w" data-p="doc" data-id="${next}">帶去醫院</button>` : '<button class="btn sub" data-p="bye">回家</button><button class="btn w" data-p="list">公布欄</button>'}</div></div>`); sheetOn = 'res'; s.forEach((v, i) => v && audio.play('star', { n: i, at: 0.45 + i * 0.3 })); audio.music('home');
}

// ── 相簿 ──
function album() {
  const L = homed(); audio.ambient(''); audio.music('home'); UI.innerHTML = `<div class="board album fade">${L.length ? `<div class="grid">${L.map((p) => `<button class="shot" data-id="${p.id}"><img src="${pic(p.id, 'home') || pic(p.id, 'after') || ''}" alt=""><b>${esc(p.name)}</b></button>`).join('')}</div>` : '<div class="none">還沒有貓狗找到家<button class="btn" data-a="cases">出門</button></div>'}</div>${bar('相簿')}`; UI.querySelector('.board').onclick = (e) => { const b = e.target.closest('[data-id]'); if (b) { audio.play('page'); nav.push(`#album/${b.dataset.id}`); } };
}
async function one(id) {
  const p = S.pets[id], d = petOf(id), my = seq; UI.innerHTML = `<div class="board solo fade" style="display:grid;align-content:center;gap:18px"><canvas class="keep" role="img" aria-label="${esc(p.name)}的紀念卡"></canvas><div class="two" style="width:min(420px,100%);margin:0 auto"><button class="btn sub" data-a="see">去看牠</button><button class="btn" data-a="save">${icon(navigator.canShare ? 'share-2' : 'download', 20)}${navigator.canShare ? '分享' : '儲存'}</button></div></div>${bar(esc(p.name))}`; audio.ambient(''); const cv = UI.querySelector('canvas'); await fonts(`${p.name}${d.letter}${who(d)}浪浪回家遇見牠的那天找家時候現在，。`); if (my !== seq) return;
  await keepsake(cv, { met: !!pic(id, 'before'), before: pic(id, 'before') || pic(id, 'after'), after: pic(id, 'home') || pic(id, 'after'), name: p.name, letter: d.letter, who: who(d) }); UI.querySelector('[data-a=see]').onclick = () => { audio.play('tap'); nav.push(`#care/${id}`); };
  UI.querySelector('[data-a=save]').onclick = () => cv.toBlob(async (b) => { const f = new File([b], `${p.name}.png`, { type: 'image/png' }); if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch { /* 取消分享 */ } return; } const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('存好了'); });
}
// ── 設定 ──
function settings() { sheet(`<div class="paper slip rise"><i class="tape m"></i><h2>設定</h2><div style="margin-top:16px">${toggles()}</div>${S.order.length ? `<button class="txt" data-p="ask">${icon('trash-2', 19)}全部重來</button>` : ''}</div>`); sheetOn = 'set'; }
function wipeSheet() { sheet('<div class="paper slip rise"><i class="tape"></i><h2>全部重來？</h2><p style="margin-top:12px">貓狗、相簿和星星都會清掉，救不回來。</p><div class="col"><button class="btn" data-p="no">不要</button><button class="btn sub" data-p="wipe" style="color:var(--red)">清掉重來</button></div></div>'); sheetOn = 'wipe'; }

document.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a; if (a === 'back') { audio.play('back'); if (st().d) history.back(); else nav.swap('#home'); } else if (a === 'home') { audio.play('back'); nav.home(); } else if (a === 'cases') { audio.play('tap'); nav.swap('#cases'); } else if (a === 'pause') { audio.play('back'); history.back(); } });
addEventListener('keydown', (e) => { if (e.target.closest?.('input')) return; if (e.key === 'Escape' || (e.code === 'KeyP' && cur instanceof Play)) { if (cur instanceof Play) { if (cur.over) return; if (st().pause) resume(); else history.back(); } else if (st().d) history.back(); } });
for (const n of ['pointerdown', 'keydown']) addEventListener(n, () => audio.unlock(), { capture: true });
document.addEventListener('visibilitychange', () => { audio.hush(document.hidden); if (document.hidden && cur instanceof Play && cur.f && !cur.over) { keepAll(cur); if (st().live) history.back(); } }); document.addEventListener('contextmenu', (e) => e.preventDefault()); addEventListener('resize', () => fitHome()); document.addEventListener('gesturestart', (e) => e.preventDefault());

// ── 開始 ──
import { Vector3 } from 'three'; const V = new Vector3(); let last = performance.now();
function loop(t) { requestAnimationFrame(loop); const ms = t - last; last = t; if (!cur?.frame || covered || gfx.r.getContext().isContextLost()) return; pace(ms); cur.frame(Math.min(0.05, ms / 1000)); }
(async () => {
  initGfx($('#c')); audio.set(S.set.music, S.set.sfx); document.fonts.addEventListener('loadingdone', () => { clearTimeout(repaintSigns.t); repaintSigns.t = setTimeout(repaintSigns, 120); }); await loadPics();
  // 重新整理：留在原本的地方；現場不能中途接續，回到公布欄
  const h = location.hash; if (!history.state) { history.replaceState({ d: 0 }, '', '#home'); const [n, a] = h.slice(1).split('/'); if (n === 'play') history.pushState({ d: 1 }, '', '#cases'); else if (n && n !== 'home' && (n !== 'care' || S.pets[a])) history.pushState({ d: 1 }, '', h); } else if (h.startsWith('#play') && history.state.d) { const s = history.state, n = s.live ? 2 : 1; await new Promise((f) => { addEventListener('popstate', () => f(), { once: true }); history.go(-n); setTimeout(f, 600); }); }
  requestAnimationFrame(loop); route(); if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
window.__g = { get cur() { return cur; }, get room() { return room; }, S, nav, gfx };

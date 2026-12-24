// 帶回來之後：安撫 → 結紮 → 拍照 → 貼公告 → 挑家庭 → 新家
import * as THREE from 'three';
import { clinic, studio, newHome, PAPERS, SCARF } from './rooms.js';
import { NAMES, SOFT, FAIL } from './data.js';
import { audio } from './audio.js';
import { icon } from './icons.js';
import { gfx, warm } from './gfx.js';
import { FONT } from './kit.js';
import { S, save, petOf, pic, setPic } from './store.js';
import { $, br, el, esc, jpg, wait, headshot, poster, load } from './ui.js';
import { clamp, hash, rng } from './util.js';

const V3 = THREE.Vector3, _v = new V3(), ZONE = { top: '頭頂', chin: '下巴', back: '背', belly: '肚子', tail: '尾巴' }, HATE = { cat: ['belly', 'tail'], dog: ['tail'] };
export const fonts = (t) => Promise.race([wait(2600), Promise.all([FONT.mark, FONT.hand].map((f) => document.fonts.load(`40px ${f}`, t).catch(() => {})))]);
const VOICE = { kit: 1.32, slim: 1.1, cat: 1, fat: 0.82, pup: 1.5, dog: 1, big: 0.78 };
export const adText = (p) => petOf(p.id).ads[p.ad || 0];
export const who = (d) => d.ask[0][0];

export class Care {
  constructor(id, nav) { this.id = id; this.p = S.pets[id]; this.d = petOf(id); this.tip = this.d.sex === 'm' ? 'L' : 'R'; this.nav = nav; this.t = 0; }
  async load() { const { d, tip } = this, s = this.p.s; if (s === 'caught') this.R = await clinic(d); else if (s === 'fixed') this.R = await studio(d, tip); else if (s === 'home') this.R = await newHome(d, tip); else await fonts(d.ads.join('') + this.p.name + d.age + d.tags.join('') + '男女生公斤，、已結紮電話0123456789'); if (this.R) await warm(this.R.scene, this.R.cam); return this; }
  open() {
    this.ui = $('#ui'); this.sig = new AbortController(); const s = this.p.s; this.ui.innerHTML = `<div class="top"><button class="ic" data-a="home" aria-label="回家">${icon('house')}</button></div>`; addEventListener('resize', () => this.fit(), { signal: this.sig.signal }); audio.ambient('room'); audio.music('care');
    ({ caught: () => this.calm(), fixed: () => this.photo(), shot: () => this.ad(), posted: () => this.pick(), home: () => this.home() })[s]();
  }
  close() { this.dead = true; this.sig?.abort(); audio.purr(0); this.R?.dispose(); if (this.ui) this.ui.innerHTML = ''; }
  frame(dt) { if (!this.R || this.dead) return; this.t += dt; this.step?.(dt); this.R.update(dt); this.R.render(); }
  cry(v = 0.7, at = 0) { const { sp, body } = this.d; audio.play(sp === 'cat' ? 'mew' : 'whine', { v, p: VOICE[body] || 1, at }); }
  // 畫面主角要放在沒有被紙張蓋住的地方
  fit() { const R = this.R, b = this.ui.querySelector('.deck,.letter')?.getBoundingClientRect(); if (!R) return; const top = 58; if (!b) R.rect = [0, top, gfx.w, gfx.h - top - 20]; else if (b.width > gfx.w * 0.62) R.rect = [0, top, gfx.w, Math.max(120, b.top - top)]; else R.rect = [52, 10, b.left - 60, gfx.h - 20]; this.onfit?.(); }
  deck(h, cls = '') { this.ui.querySelector('.deck')?.remove(); const e = el(`<section class="deck rise ${cls}">${h}</section>`); this.ui.append(e); this.fit(); return e; }

  // ── 診療台：摸摸牠 ──
  calm() {
    const { R, d } = this, r = rng(`${this.id}fav`), fav = this.fav = r.pick(d.sp === 'cat' ? ['top', 'chin', 'back'] : ['chin', 'back', 'belly']), D = this.deck('<p class="q">牠有點緊張，先摸摸牠</p><div class="calm" role="progressbar" aria-label="放鬆程度"><i></i></div>'), Q = $('.q', D), bar = $('.calm', D), fill = $('i', bar), palm = el('<div class="palm show"></div>'); this.ui.append(palm);
    let v = 0, rub = 0, zone = '', heat = 0, sulk = 0, oops = 0, found = 0, last = null, done = false, beat = 0; const b = () => R.p.m.bones, at = (i, dx = 0, dy = 0, dz = 0) => { _v.set(dx, dy, dz); b()[i].getWorldQuaternion(new THREE.Quaternion()); return R.screen(b()[i].getWorldPosition(new V3()).add(_v)); }, px = () => { const a = R.screen(new V3(0, 0.826, 0)), c = R.screen(new V3(0, 1.826, 0)); return Math.hypot(a.x - c.x, a.y - c.y); };
    const hit = (x, y) => { const s = px(), k = this.R.big ? 1.5 : d.body === 'kit' || d.body === 'pup' ? 0.85 : 1, f = R.p.m.group.rotation.y, fx = Math.sin(f), fz = Math.cos(f), P = [['top', at(4, 0, 0.085 * k)], ['chin', at(4, fx * 0.07 * k, -0.075 * k, fz * 0.07 * k)], ['back', at(2, 0, 0.09 * k)], ['back', at(1, 0, 0.1 * k)], ['back', at(0, 0, 0.09 * k)], ['belly', at(1, 0, -0.07 * k)], ['belly', at(2, 0, -0.1 * k)], ['tail', at(10)], ['tail', at(12)]]; let best = 1e9, z = ''; for (const [n, q] of P) { const l = Math.hypot(q.x - x, q.y - y); if (l < best) { best = l; z = n; } } return best < s * 0.17 * k ? z : ''; };
    const sg = { signal: this.sig.signal }, c = $('#c'); const mv = (e) => { if (!last || done || this.waiting) return; const l = Math.hypot(e.clientX - last.x, e.clientY - last.y), z = hit(e.clientX, e.clientY); last = { x: e.clientX, y: e.clientY }; if (!z || l < 0.5) return; zone = z; rub = Math.min(1, rub + l / Math.min(px(), 420) * 5); palm.classList.remove('show'); };
    c.addEventListener('pointerdown', (e) => { last = { x: e.clientX, y: e.clientY }; }, sg); addEventListener('pointermove', mv, sg); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { last = null; }, sg);
    this.onfit = () => { const q = at(3); palm.style.left = `${q.x}px`; palm.style.top = `${q.y}px`; }; setTimeout(() => this.onfit?.(), 60);
    this.step = (dt) => {
      const p = R.p; if (done) return; rub = Math.max(0, rub - dt * 1.1); sulk = Math.max(0, sulk - dt); const bad = HATE[d.sp].includes(zone) && zone !== fav, good = zone === fav; heat = rub > 0.08 ? Math.min(1, heat + dt * 4) : Math.max(0, heat - dt * 3);
      oops = bad && heat > 0.3 ? oops + dt : 0; if (heat > 0.3 && zone && !sulk && !(bad && oops < 0.24)) { if (bad) { v = Math.max(0, v - 0.22); sulk = 1.1; heat = rub = 0; bar.classList.add('bad'); setTimeout(() => bar.classList.remove('bad'), 600); audio.play(d.sp === 'cat' ? 'hissy' : 'whine', { p: VOICE[d.body] }); Q.textContent = `${ZONE[zone]}不行`; } else { v = Math.min(1, v + dt * (good ? 0.3 : 0.13)); beat -= dt * (good ? 1 : 0.4); if (beat < 0) { beat = 0.55; if (good) { R.hearts(p.m.headPos(new V3()).add(new V3(0, 0.16, 0.05)), 1, 0.08); audio.play('heart', { v: 0.5 }); } } if (good && !found && heat > 0.8) { found = 1; Q.textContent = `牠最喜歡被摸${ZONE[fav]}`; } else if (!good && !found && v > 0.4) Q.textContent = '換個地方摸摸看'; } }
      fill.style.transform = `scaleX(${v})`; bar.setAttribute('aria-valuenow', Math.round(v * 100)); p.pose = v > 0.55 && !sulk ? 'loaf' : 'crouch'; p.c.alert = sulk ? 1 : clamp(0.55 - v); p.c.happy = sulk ? 0 : clamp(heat * (good ? 1 : 0.45) * (0.3 + v)); p.c.ear = sulk ? -1 : 0; p.c.look = heat > 0.4 && good ? null : 'cam'; p.c.wag = d.sp === 'dog' ? v : 0; p.c.tilt = heat > 0.4 && good ? 0.16 : 0; audio.purr(d.sp === 'cat' ? heat * v * 0.9 : 0);
      if (v >= 1) { done = true; audio.purr(d.sp === 'cat' ? 0.5 : 0); audio.play('win'); p.pose = 'loaf'; p.c.happy = 1; p.c.alert = 0; R.hearts(p.m.headPos(new V3()).add(new V3(0, 0.16, 0.05)), 4, 0.1); palm.remove(); const D2 = this.deck('<p class="q">牠準備好了</p><button class="btn" data-a="doc">交給醫生</button>'); $('[data-a=doc]', D2).onclick = () => this.surgery(); }
    };
    this.cry(0.6, 0.4);
  }
  async surgery() {
    const { R, d, p } = this, live = () => !this.dead; if (this.waiting) return; this.waiting = true; this.step = null; audio.play('page'); audio.purr(0); await this.nav.blink(() => { this.deck('<p class="q">在外面等一下</p>'); R.wait(); }); if (!live()) return; for (let i = 0; i < 3; i++) { audio.play('tap', { v: 0.5 }); await wait(1000); } if (!live()) return; R.ok(); audio.play('star', { n: 1 }); $('.q', this.ui).textContent = '手術很順利'; await wait(1500); if (!live()) return;
    p.s = 'fixed'; p.fav = ZONE[this.fav]; save(); await this.nav.blink(() => { R.after(this.tip); this.card(); }); audio.play('stamp', { at: 0.5 }); this.cry(0.5, 1.3);
  }
  card() {
    const { p, d } = this, D = this.deck(`<div class="book"><span class="stampz">已結紮</span><div class="nm"><input maxlength="6" value="${esc(p.name)}" aria-label="名字" autocomplete="off" spellcheck="false" enterkeyhint="done"><button class="ic" data-n aria-label="換一個名字">${icon('dices')}</button></div><dl class="facts"><div><dt>${d.sex === 'm' ? '男生' : '女生'}</dt><dd>${d.age}</dd></div><div><dt>體重</dt><dd>${d.kg} 公斤</dd></div><div><dt>最喜歡</dt><dd>被摸${p.fav || '頭頂'}</dd></div></dl></div><p>耳朵剪了一個小角，是已經結紮的記號。</p><button class="btn" data-a="next">去拍照</button>`), I = $('input', D), set = (t) => { p.name = t.trim() || d.n; save(); };
    I.oninput = () => set(I.value); I.onblur = () => { I.value = p.name; }; I.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') I.blur(); }; $('[data-n]', D).onclick = () => { const used = Object.values(S.pets).map((q) => q.name); let n; do n = NAMES[Math.random() * NAMES.length | 0]; while (used.includes(n) && Math.random() < 0.95); I.value = n; set(n); audio.play('page'); }; $('[data-a=next]', D).onclick = () => { audio.play('tap'); this.nav.redo(); };
  }

  // ── 攝影角 ──
  photo() {
    const { R, p, d } = this; let bg = p.bg ?? hash(this.id) % PAPERS.length, sc = p.sc ?? (hash(this.id) >> 3) % SCARF.length; R.paper(PAPERS[bg]); R.wear(SCARF[sc]); const F = el('<div class="finder fade"><i></i><i></i><i></i><i></i></div>'); this.ui.append(F);
    const dots = (a, k, cur) => a.map((c, i) => `<button class="dot${k === 'bg' ? ' sq' : ''}" data-${k}="${i}" style="background:${c}" aria-label="${k === 'bg' ? '背景' : '領巾'} ${i + 1}" aria-pressed="${i === cur}"></button>`).join('');
    const D = this.deck(`<div class="sws">${dots(PAPERS, 'bg', bg)}</div><div class="sws">${dots(SCARF, 'sc', sc)}</div><div class="cam"><button class="ic" data-call aria-label="用玩具叫牠">${icon('bell', 24)}</button><button class="shut" aria-label="拍照"></button><span style="width:46px"></span></div>`);
    this.onfit = () => { const [x, y, w, h] = R.rect, s = Math.min(w - 36, h - 24, 520), v = R.view; v.k = s / (v.w * Math.min(w / v.w, h / v.h)); F.style.cssText = `left:${x + (w - s) / 2}px;top:${y + (h - s) / 2}px;width:${s}px;height:${s}px`; this.sq = s; }; this.fit(); D.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || this.held) return; if (b.dataset.bg) { bg = p.bg = +b.dataset.bg; R.paper(PAPERS[bg]); audio.play('page'); } else if (b.dataset.sc) { sc = p.sc = +b.dataset.sc; R.wear(SCARF[sc]); audio.play('cloth'); } else if ('call' in b.dataset) { audio.play('squeak'); R.call(); return; } else return this.click(F, D); for (const q of D.querySelectorAll('[data-bg]')) q.setAttribute('aria-pressed', +q.dataset.bg === bg); for (const q of D.querySelectorAll('[data-sc]')) q.setAttribute('aria-pressed', +q.dataset.sc === sc); });
    void d;
  }
  click(F, D) {
    const { R, p } = this, b = F.getBoundingClientRect(), o = R.snapIt(720, [b.left, b.top, b.width, b.height]), u = jpg(o.cv, 0.88); audio.play('snap'); this.held = true; this.ui.append(el('<div class="flash"></div>')); F.hidden = D.hidden = true; const s = Math.round(Math.min(gfx.w * 0.76, gfx.h * 0.5, 420)), V = el(`<div class="pv rise"><img src="${u}" width="${s}" height="${s}" alt="剛拍的照片"><p>${o.t}</p></div>`); V.style.top = `${gfx.h > gfx.w ? Math.max(76, gfx.h * 0.13) : Math.max(16, (gfx.h - s - 90) / 2)}px`; this.ui.append(V);
    const B = el('<section class="deck rise"><div class="two"><button class="btn sub" data-r>再拍</button><button class="btn w" data-ok>就這張</button></div></section>'); this.ui.append(B); $('[data-r]', B).onclick = () => { audio.play('back'); V.remove(); B.remove(); F.hidden = D.hidden = false; this.held = false; this.fit(); }; $('[data-ok]', B).onclick = () => { setPic(this.id, 'after', u); p.shot = o.t; p.s = 'shot'; save(); audio.play('tap'); this.nav.redo(); };
  }

  // ── 公告 ──
  async ad() {
    const { p, d } = this, W = el(`<div class="wall"><span class="sp"></span><div class="poster fade"><i class="tape"></i><i class="tape m"></i><canvas role="img" aria-label="${esc(p.name)}的認養公告"></canvas><div class="tabs">${'<span class="tab">我想養牠</span>'.repeat(7)}</div></div><div class="ads" role="radiogroup" aria-label="公告上寫什麼">${d.ads.map((t, i) => `<button class="ad" data-i="${i}" aria-pressed="${i === (p.ad || 0)}">${t}</button>`).join('')}</div><button class="btn" data-go>貼出去</button><span class="sp"></span></div>`); this.ui.prepend(W); const cv = $('canvas', W), img = pic(this.id, 'after') && await load(pic(this.id, 'after')).catch(() => null); if (this.dead) return; const draw = () => poster(cv, { img, ad: d.ads[p.ad || 0], name: p.name, d }); draw();
    W.addEventListener('click', async (e) => { const b = e.target.closest('button'); if (!b || this.sent) return; if (b.dataset.i) { p.ad = +b.dataset.i; save(); audio.play('pen'); draw(); for (const q of W.querySelectorAll('.ad')) q.setAttribute('aria-pressed', q === b); return; } this.sent = true; b.disabled = true; $('.ads', W).style.visibility = b.style.visibility = 'hidden'; p.s = 'posted'; save(); audio.play('tape'); const T = [...W.querySelectorAll('.tab')]; for (const i of [2, 5, 3]) { await wait(520); if (this.dead) return; audio.play('tear'); T[i].classList.add('torn'); } await wait(700); if (!this.dead) this.nav.redo(true); });
  }
  // ── 三個人想帶牠回家 ──
  pick() {
    const { p, d } = this, r = rng(`${this.id}ask`), order = r.shuffle([0, 1, 2]), why = (i) => d.ask[i][3] || (i === 1 ? SOFT : FAIL)[0], W = el(`<div class="wall who"><h1 class="hand" style="font-size:27px;font-weight:400;text-align:center">誰適合${esc(p.name)}？</h1><div class="apps">${order.map((i) => { const [n, t, look] = d.ask[i], no = p.tries.includes(i); return `<article class="app rise${no ? ' no' : ''}" data-i="${i}"><img src="${headshot(look)}" alt="" width="74" height="74"><b>${n}</b><p>${t}</p>${no ? `<p class="why">${why(i)}</p>` : `<button class="btn meet" aria-label="把${esc(p.name)}交給${n}">交給這位</button>`}</article>`; }).join('')}</div></div>`); this.ui.prepend(W); audio.play('bell');
    W.addEventListener('click', async (e) => { const b = e.target.closest('.meet'); if (!b || this.busy) return; this.busy = true; const A = b.closest('.app'), i = +A.dataset.i; audio.play('tap'); if (i === 0) { p.s = 'home'; p.done = Date.now(); save(); audio.play('home'); for (const q of W.querySelectorAll('.app')) if (q !== A) q.classList.add('no'); b.disabled = true; await wait(700); if (!this.dead) this.nav.redo(); return; } b.disabled = true; b.textContent = '試養中'; await wait(1100); if (this.dead) return; p.tries.push(i); save(); audio.play('sad'); this.cry(0.5, 0.3); b.remove(); A.classList.add('no'); A.append(el(`<p class="why">${why(i)}</p>`)); A.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); this.busy = false; });
  }
  // ── 新家 ──
  home() {
    const { R, p, d } = this, first = !pic(this.id, 'home'), L = el(`<section class="letter"><div class="paper"><p>${d.letter}</p><p class="by" style="font-size:18px">${who(d)}</p><button class="btn" data-ok>收進相簿</button></div></section>`); this.ui.append(L); this.fit(); $('[data-ok]', L).onclick = () => { audio.play('page'); this.keep(); this.nav.album(this.id); }; let t = 0; audio.music('home'); if (first) audio.play('win', { at: 0.4 }); this.step = (dt) => { t += dt; if (first && t > 1 && !this.kept) this.keep(); }; this.cry(0.6, 1);
  }
  keep() { if (this.kept || pic(this.id, 'home')) return; this.kept = true; setPic(this.id, 'home', jpg(this.R.snapIt(720, 720), 0.88)); }
}

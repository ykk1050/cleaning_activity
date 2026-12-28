'use strict';
/* 반짝반짝 정리 대작전: 게임 엔진 */
const VERSION = 'v1.040';
const CREATOR = `Created by gamtudyssam using AI · ${VERSION}`;
const SAVE_KEY = 'tidyQuestSave1';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const app = $('#app');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const icon = e => (e[0] === '@' ? ICONS[e.slice(1)] : esc(e));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const starText = n => '★'.repeat(n) + '☆'.repeat(3 - n);

/* ---------- 저장 (막혀 있어도 게임은 계속) ---------- */
function loadSave() {
  const d = { best: {}, boss: 0, mute: false, music: true, intro: false, deco: {}, dex: {}, rush: { best: 0 }, closet: { best: 0 } };
  try { const j = JSON.parse(localStorage.getItem(SAVE_KEY)); if (j && typeof j === 'object') return Object.assign(d, j); } catch (e) { /* 저장 불가 */ }
  return d;
}
let save = loadSave();
function store() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* 저장 불가 */ } }
const starsOf = id => (save.best[id] ? save.best[id].stars : 0);
const totalStars = () => MISSIONS.reduce((s, m) => s + starsOf(m.id), 0);
const clearedCount = () => MISSIONS.filter(m => starsOf(m.id) > 0).length;
const allCleared = () => clearedCount() === MISSIONS.length;

/* ---------- 소리 (코드로 만든 효과음, 첫 터치에 켬) ---------- */
const SFX = {
  ctx: null,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    try { const AC = window.AudioContext || window.webkitAudioContext; if (AC) this.ctx = new AC(); } catch (e) { this.ctx = null; }
  },
  tone(f, t = 0.12, type = 'sine', v = 0.16, when = 0) {
    if (save.mute || !this.ctx) return;
    try {
      const c = this.ctx, o = c.createOscillator(), g = c.createGain(), s = c.currentTime + when;
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, s);
      g.gain.exponentialRampToValueAtTime(v, s + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, s + t);
      o.connect(g); g.connect(c.destination); o.start(s); o.stop(s + t + 0.03);
    } catch (e) { /* 소리 없이 진행 */ }
  },
  // 효과음 파일(sounds/*.mp3): 불러오기 전이거나 안 되면 위의 코드 소리로 대신해요
  bufs: {},
  VOL: { tap: 0.5, pick: 0.4, prep: 0.5, ok: 0.5, bad: 0.45, win: 0.7, hit: 0.5 },
  load() {
    if (this.loaded || !this.ctx) return; this.loaded = true;
    Object.keys(this.VOL).forEach(n => {
      try {
        fetch('sounds/' + n + '.mp3').then(r => r.arrayBuffer()).then(ab => new Promise((ok, no) => { const p = this.ctx.decodeAudioData(ab, ok, no); if (p && p.then) p.then(ok, no); }))
          .then(b => { this.bufs[n] = b; }).catch(() => {});
      } catch (e) { /* 코드 소리로 대신 */ }
    });
  },
  play(n, rate = 1) {
    const b = this.bufs[n];
    if (save.mute || !this.ctx || !b) return false;
    try {
      const c = this.ctx, src = c.createBufferSource(), g = c.createGain();
      src.buffer = b; src.playbackRate.value = rate; g.gain.value = this.VOL[n];
      src.connect(g); g.connect(c.destination); src.start();
      return true;
    } catch (e) { return false; }
  },
  tap() { this.play('tap') || this.tone(440, 0.05, 'triangle', 0.1); },
  pick() { this.play('pick') || this.tone(560, 0.06, 'triangle', 0.12); },
  prep() { this.play('prep') || (this.tone(720, 0.06, 'square', 0.07), this.tone(960, 0.09, 'square', 0.07, 0.06)); },
  ok(c = 1) { if (this.play('ok', 1 + Math.min(c, 10) * 0.045)) return; const b = 520 + Math.min(c, 10) * 36; this.tone(b, 0.1, 'triangle'); this.tone(b * 1.5, 0.18, 'triangle', 0.16, 0.08); },
  bad() { this.play('bad') || (this.tone(190, 0.2, 'sawtooth', 0.08), this.tone(150, 0.22, 'sawtooth', 0.08, 0.1)); },
  win() { this.play('win') || [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.26, 'triangle', 0.18, i * 0.13)); },
  lose() { [392, 330, 262].forEach((f, i) => this.tone(f, 0.28, 'triangle', 0.14, i * 0.16)); },
  hit() { this.play('hit') || (this.tone(130, 0.18, 'square', 0.1), this.tone(880, 0.1, 'triangle', 0.12, 0.05)); }
};

/* ---------- 배경음악: 코드로 만든 잔잔한 반복 곡 (소리 파일 없음) ---------- */
const BGM = {
  timer: null, next: 0, step: 0, dest: null,
  CH: [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]], BASS: [48, 45, 41, 43],
  MEL: [[76, 0, 79, 0, 76, 0, 74, 72], [69, 0, 72, 0, 76, 0, 0, 74], [72, 0, 76, 0, 77, 0, 76, 72], [74, 0, 71, 0, 74, 0, 67, 0]],
  hz: m => 440 * Math.pow(2, (m - 69) / 12),
  note(m, t, dur, type, v) {
    const c = SFX.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = this.hz(m);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.dest); o.start(t); o.stop(t + dur + 0.05);
  },
  wanted() { return !!SFX.ctx && !save.mute && save.music !== false && !document.hidden; },
  start() {
    if (this.timer || !this.wanted()) return;
    try {
      if (!this.dest) { this.dest = SFX.ctx.createGain(); this.dest.gain.value = 0.9; this.dest.connect(SFX.ctx.destination); }
      this.next = SFX.ctx.currentTime + 0.3; this.step = 0;
      this.timer = setInterval(() => this.tick(), 300); this.tick();
    } catch (e) { this.timer = null; }
  },
  stop() { if (this.timer) { clearInterval(this.timer); this.timer = null; } },
  tick() {
    if (!this.wanted()) { this.stop(); return; }
    const c = SFX.ctx, eighth = 60 / 92 / 2;
    while (this.next < c.currentTime + 1.2) {
      const i = this.step++ % 32, bar = i >> 3, k = i & 7, t = this.next, ch = this.CH[bar];
      if (k === 0 || k === 4) this.note(this.BASS[bar], t, eighth * 3.6, 'triangle', 0.05);
      this.note(ch[[0, 1, 2, 1, 0, 1, 2, 1][k]] + 12, t, eighth * 1.8, 'sine', 0.02);
      const m = this.MEL[bar][k]; if (m) this.note(m, t, eighth * 2.6, 'triangle', 0.032);
      this.next += eighth;
    }
  }
};
// 탭을 가리면 소리를 멈추고, 돌아오면 이어서 틀어요
document.addEventListener('visibilitychange', () => {
  if (!SFX.ctx) return;
  if (document.hidden) { BGM.stop(); SFX.ctx.suspend().catch(() => {}); } else { SFX.ctx.resume().catch(() => {}); BGM.start(); }
});
document.addEventListener('pointerdown', () => { SFX.init(); SFX.load(); BGM.start(); }, true);

/* ---------- 화면 맞춤: 가로 1280×720, 세로 720×1100 기준 ---------- */
function fit() {
  const W = window.innerWidth, H = window.innerHeight, port = H > W;
  const u = port ? Math.min(W / 720, H / 1100) : Math.min(W / 1280, H / 720);
  document.documentElement.style.fontSize = (u * 16).toFixed(3) + 'px';
  document.body.classList.toggle('portrait', port);
}
window.addEventListener('resize', fit);
window.addEventListener('orientationchange', () => setTimeout(fit, 200));
fit();
['gesturestart', 'contextmenu', 'dblclick'].forEach(ev => document.addEventListener(ev, e => e.preventDefault()));

/* ---------- 화면 전환 ---------- */
let token = 0;
let cur = null; // 진행 중인 미션
function screen(cls, html) {
  token++; closeOverlay(); cancelDrag();
  app.innerHTML = `<section class="screen ${cls}">${html}</section>`;
  return app.firstElementChild;
}
function later(ms, fn) { const t = token; setTimeout(() => { if (t === token) fn(); }, ms); }
const footHtml = () => `<footer class="foot"><span>${CREATOR}</span><a href="credits.html" target="_blank" rel="noopener">출처와 라이선스</a></footer>`;

/* ---------- 겹침 창: 설정·일시정지·확인 ---------- */
function closeOverlay() { const o = $('#ov'); if (o) o.remove(); }
function openMenu(ctx) {
  closeOverlay();
  const o = document.createElement('div');
  o.className = 'overlay'; o.id = 'ov';
  const snd = () => (save.mute ? '🔇 소리 꺼짐' : '🔊 소리 켜짐');
  const mus = () => (save.music === false ? '🎵 배경음악 꺼짐' : '🎵 배경음악 켜짐');
  o.innerHTML = `<div class="modal">
    <h2>${ctx === 'play' ? '⏸ 잠깐 멈춤' : '⚙ 설정'}</h2>
    ${ctx === 'play' ? `<button class="btn" data-a="close">▶ 계속하기</button>
      <button class="btn alt" data-a="retry">↻ 처음부터 다시</button>
      <button class="btn alt" data-a="hub">🏠 방으로 나가기</button>` : ''}
    <button class="btn alt" data-a="snd">${snd()}</button>
    <button class="btn alt" data-a="mus">${mus()}</button>
    ${ctx === 'hub' ? '<button class="btn alt" data-a="title">처음 화면으로</button>' : ''}
    ${ctx !== 'play' ? '<button class="btn warn" data-a="reset">🗑️ 기록 지우기</button><button class="btn" data-a="close">닫기</button>' : ''}
    ${footHtml()}
  </div>`;
  document.body.appendChild(o);
  o.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    const a = b.dataset.a; SFX.tap();
    if (a === 'close') closeOverlay();
    else if (a === 'snd') { save.mute = !save.mute; store(); b.textContent = snd(); if (save.mute) BGM.stop(); else BGM.start(); SFX.tap(); }
    else if (a === 'mus') { save.music = save.music === false; store(); b.textContent = mus(); if (save.music === false) BGM.stop(); else BGM.start(); SFX.tap(); }
    else if (a === 'retry') { if (cur) startMission(cur.m, true); }
    else if (a === 'hub') showHub();
    else if (a === 'title') showTitle();
    else if (a === 'reset') confirmBox('기록을 모두 지울까요?<br><small>모은 별, 꾸미기 보상, 도감, 타임어택·옷장 기록이 사라져요.</small>', () => {
      save = { best: {}, boss: 0, mute: save.mute, music: save.music, intro: false, deco: {}, dex: {}, rush: { best: 0 }, closet: { best: 0 } }; store(); showTitle();
    }, () => openMenu(ctx));
  });
}
function confirmBox(msg, yes, no) {
  closeOverlay();
  const o = document.createElement('div');
  o.className = 'overlay'; o.id = 'ov';
  o.innerHTML = `<div class="modal"><p class="cmsg">${msg}</p><div class="row"><button class="btn alt" data-a="n">아니요</button><button class="btn warn" data-a="y">네, 지울게요</button></div></div>`;
  document.body.appendChild(o);
  o.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    SFX.tap(); closeOverlay();
    if (b.dataset.a === 'y') yes(); else if (no) no();
  });
}

/* ---------- 시작 화면 ---------- */
function showTitle() {
  cur = null;
  screen('title', `
    <div class="deco" aria-hidden="true"><i>🧦</i><i>📚</i><i>🧸</i><i>👕</i><i>🥫</i><i>✏️</i></div>
    <div class="title-wrap">
      <div class="logo"><span>✨ 반짝반짝 ✨</span><b>정리 대작전</b></div>
      <p class="sub">엉망이 된 방을 정리하고 <b>먼지 대왕</b>을 물리쳐요!</p>
      <button class="btn big" id="start">▶ 시작하기</button>
      <button class="btn alt" id="opt">⚙ 설정</button>
    </div>
    ${footHtml()}`);
  $('#start').onclick = () => { SFX.tap(); if (save.intro) showHub(); else showStory(0); };
  $('#opt').onclick = () => { SFX.tap(); openMenu('title'); };
}

const STORY = [
  ['😴', '어느 날 아침, 눈을 떠 보니…', '방이 엉망진창이 되어 있었어요!'],
  ['dust', '「크하하! 나는 먼지 대왕!」', '「어질러진 방은 모두 내 세상이다!」'],
  ['🧹', '정리 비법을 익혀 방을 구해요!', '미션 6개를 모두 해내면 먼지 대왕과 겨룰 수 있어요.']
];
function showStory(i) {
  const s = STORY[i];
  screen('story', `<div class="story-card">
    <div class="st-e">${s[0] === 'dust' ? '<div class="king small"><i></i><i></i><u></u></div>' : s[0]}</div>
    <h2>${s[1]}</h2><p>${s[2]}</p>
    <button class="btn big" id="nx">${i < STORY.length - 1 ? '다음 ▶' : '정리 시작!'}</button>
  </div>`);
  $('#nx').onclick = () => {
    SFX.tap();
    if (i < STORY.length - 1) showStory(i + 1);
    else { save.intro = true; store(); showHub(); }
  };
}

/* ---------- 방(쿼터뷰) 그리기 ---------- */
const ISO = { S: 38, OX: 380, OY: 250 };
function P(x, y, z = 0) { return [ISO.OX + (x - y) * 0.866 * ISO.S, ISO.OY + (x + y) * 0.5 * ISO.S - z * ISO.S]; }
const pts = a => a.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16), ch = [n >> 16, (n >> 8) & 255, n & 255];
  return 'rgb(' + ch.map(v => Math.max(0, Math.min(255, Math.round(f >= 1 ? v + (255 - v) * (f - 1) : v * f)))).join(',') + ')';
}
const poly = (a, fill, extra = '') => `<polygon points="${pts(a)}" fill="${fill}" ${extra}/>`;
function box(x, y, z, w, d, h, c) {
  return poly([P(x, y + d, z + h), P(x + w, y + d, z + h), P(x + w, y + d, z), P(x, y + d, z)], c) +
    poly([P(x + w, y, z + h), P(x + w, y + d, z + h), P(x + w, y + d, z), P(x + w, y, z)], shade(c, 0.8)) +
    poly([P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)], shade(c, 1.3));
}
function ln(a, b, st = 'rgba(0,0,0,.22)', w = 2) { return `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="${st}" stroke-width="${w}" stroke-linecap="round"/>`; }
function emo(x, y, z, ch, size = 30, extra = '') { const p = P(x, y, z); return `<text x="${p[0].toFixed(1)}" y="${p[1].toFixed(1)}" font-size="${size}" text-anchor="middle" dy=".35em" ${extra}>${ch}</text>`; }

function roomSvg() {
  const done = id => starsOf(id) > 0;
  const total = totalStars(), cc = clearedCount();
  const has = n => rewardOn({ n });
  const dc = decoNow();
  let s = '';
  // 벽과 바닥
  s += poly([P(0, 0, 0), P(0, 10, 0), P(0, 10, 6), P(0, 0, 6)], dc.wall.wall2);
  s += poly([P(0, 0, 0), P(10, 0, 0), P(10, 0, 6), P(0, 0, 6)], dc.wall.wall);
  s += poly([P(0, 0), P(10, 0), P(10, 10), P(0, 10)], '#e8c08c');
  for (let i = 2; i < 10; i += 2) s += ln(P(i, 0), P(i, 10), 'rgba(140,90,40,.18)', 1.500);
  s += ln(P(0, 0, 0), P(0, 0, 6), 'rgba(140,90,40,.25)', 2);
  // 창문 (왼쪽 벽): 청소를 끝내면 활짝 열려요
  const wOpen = done('clean');
  s += poly([P(0, 4.2, 2.700), P(0, 7.700, 2.700), P(0, 7.700, 5.300), P(0, 4.2, 5.300)], '#fff', 'stroke="#c98a55" stroke-width="4" stroke-linejoin="round"');
  s += poly([P(0, 4.400, 2.900), P(0, 7.500, 2.900), P(0, 7.500, 5.100), P(0, 4.400, 5.100)], wOpen ? '#9fdcff' : '#b8c0c4');
  s += ln(P(0, 5.950, 2.900), P(0, 5.950, 5.100), '#c98a55', 3);
  s += wOpen ? emo(0, 6.800, 4.5, '☀️', 26) + emo(0, 5.100, 3.600, '☁️', 24) : emo(0, 5.950, 4, '🕸️', 30, 'opacity=".7"');
  // 보상: 그림 액자(오른쪽 벽), 가랜드
  if (has(6)) s += poly([P(4.900, 0, 3.5), P(6.700, 0, 3.5), P(6.700, 0, 5.2), P(4.900, 0, 5.2)], '#fff', 'stroke="#8f6be8" stroke-width="4" stroke-linejoin="round"') + emo(5.800, 0, 4.350, '🌈', 30);
  if (has(15)) { const col = ['#f27ba6', '#ffd24a', '#3bb8a5', '#6c8cf5', '#e8974a']; for (let i = 0; i < 9; i++) { const p = P(0.800 + i * 1.050, 0, 5.700 - Math.sin(i / 8 * Math.PI) * 0.35); s += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="7" fill="${col[i % 5]}"/>`; } }
  if (!wOpen) s += emo(0.5, 0.4, 5.5, '🕸️', 34, 'opacity=".75"');
  // 깔개
  const rc = P(5.600, 5.5);
  s += `<ellipse cx="${rc[0]}" cy="${rc[1]}" rx="104" ry="60" fill="${dc.rug.rg[0]}"/><ellipse cx="${rc[0]}" cy="${rc[1]}" rx="78" ry="45" fill="${dc.rug.rg[1]}"/>`;
  // 옷장
  s += box(0.4, 0.2, 0, 3, 1.700, 5, '#e9a85c');
  s += ln(P(1.900, 1.900, 0.15), P(1.900, 1.900, 4.850), 'rgba(120,70,20,.5)', 2.5);
  [1.650, 2.150].forEach(x => { const p = P(x, 1.900, 2.5); s += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4" fill="#8a5a22"/>`; });
  // 책상과 책장
  s += box(4.400, 0.2, 0, 3.2, 1.900, 1.900, '#c98a55');
  s += ln(P(4.400, 2.1, 1.300), P(7.600, 2.1, 1.300), 'rgba(90,50,10,.35)', 2);
  s += box(7.900, 0.2, 0, 1.800, 1.5, 4.400, '#7ecfc0');
  [1.1, 2.2, 3.300].forEach(z => { s += ln(P(7.900, 1.700, z), P(9.700, 1.700, z), 'rgba(20,90,80,.45)', 2.5); });
  if (done('desk')) {
    const bc = ['#e8635a', '#6c8cf5', '#ffd24a', '#8f6be8', '#6dbb72', '#f27ba6'];
    [1.1, 2.2, 3.300].forEach((z, r) => { for (let i = 0; i < 6; i++) { const x = 8.050 + i * 0.26; s += poly([P(x, 1.700, z + 0.08), P(x + 0.2, 1.700, z + 0.08), P(x + 0.2, 1.700, z + 0.850), P(x, 1.700, z + 0.850)], bc[(i + r) % 6]); } });
    s += emo(6.900, 1.1, 2.300, '✏️', 22);
  }
  if (has(3)) s += emo(4.900, 0.900, 2.400, '🌵', 30);
  if (has(18)) s += emo(8.800, 0.900, 4.900, '🏆', 34);
  // 우산꽂이
  s += box(9.2, 2.400, 0, 0.6, 0.6, 1.1, '#8aa4ff');
  if (done('room')) s += emo(9.5, 2.700, 1.600, '🌂', 28);
  // 침대
  s += box(0.2, 3.400, 0, 2.700, 4.800, 0.9, '#8bc98b');
  s += box(0.25, 3.450, 0.9, 2.600, 4.700, 0.35, '#ffffff');
  s += box(0.6, 3.700, 1.250, 1.900, 1, 0.28, '#fff3b0');
  if (done('room')) s += box(0.25, 5.2, 1.250, 2.600, 2.950, 0.14, '#ffb86b');
  else s += poly([P(0.5, 5, 1.300), P(2.700, 5.600, 1.650), P(3.300, 7.900, 0.7), P(1.5, 8.300, 1.300), P(0.3, 6.900, 1.5)], '#ffb86b', 'stroke="#e8974a" stroke-width="2" stroke-linejoin="round"');
  // 태블릿 (침대 위)
  s += box(1.1, 6.2, 1.450, 0.9, 0.650, 0.07, '#3a3f55');
  s += emo(1.550, 6.5, done('digital') ? 2.1 : 2.2, done('digital') ? '✨' : '💢', 22);
  // 장난감 상자
  s += box(3.600, 8.2, 0, 1.700, 1.2, 0.9, '#f48fb1');
  if (done('room')) s += emo(4.450, 8.800, 1.250, '🧸', 28);
  // 분리배출 통
  s += box(7.400, 8.600, 0, 0.8, 0.8, 1.1, '#9aa3ad') + box(8.300, 8.600, 0, 0.8, 0.8, 1.1, '#ff9f43') + box(9.2, 8.600, 0, 0.8, 0.8, 1.1, '#5b8def');
  if (done('trash')) s += emo(8.700, 9.400, 0.650, '♻️', 22);
  // 어질러진 물건: 미션을 끝내면 사라져요
  const mess = {
    room: [[6.2, 4.400, '☔️'], [4.5, 6.600, '⚽️'], [6.900, 6.2, '🧸'], [5.1, 4.2, '🧦'], [7.2, 4.800, '📦']],
    closet: [[1.5, 2.600, '👕'], [2.700, 3, '👖'], [3.600, 2.400, '🧥'], [3.900, 3.600, '🧣']],
    desk: [[5, 2.700, '📚'], [6.2, 3.1, '📄'], [7.300, 2.800, '✏️'], [8.5, 2.5, '🎨']],
    trash: [[8.600, 7.5, '🥫'], [7.5, 7.700, '🍌'], [9.300, 7.300, '📰'], [6.600, 8.700, '🥤']]
  };
  Object.keys(mess).forEach(id => { if (!done(id)) mess[id].forEach((m, i) => { s += emo(m[0], m[1], 0.3, m[2], 30, `transform="rotate(${(i * 47) % 60 - 30} ${P(m[0], m[1], 0.3).map(v => v.toFixed(0)).join(' ')})"`); }); });
  if (!done('clean')) [[3.5, 5.2], [5.800, 7.5], [8.2, 4.2], [2.2, 9], [6.5, 1.5 + 1.2]].forEach(d => { const p = P(d[0], d[1], 0.15); s += `<g class="bunny"><ellipse cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" rx="20" ry="13" fill="#9c958c"/><circle cx="${(p[0] - 6).toFixed(1)}" cy="${(p[1] - 2).toFixed(1)}" r="2.5" fill="#333"/><circle cx="${(p[0] + 6).toFixed(1)}" cy="${(p[1] - 2).toFixed(1)}" r="2.5" fill="#333"/></g>`; });
  // 보상: 고양이, 풍선
  if (has(9)) s += emo(5.600, 5.5, 0.5, '🐈', 40);
  if (has(12)) s += emo(9.300, 5.5, 3.2, '🎈', 40);
  // 먼지 낀 정도: 정리할수록 맑아져요
  s += poly([P(0, 0, 6), P(10, 0, 6), P(10, 0, 0), P(10, 10, 0), P(0, 10, 0), P(0, 10, 6)], '#5b4a2e', `opacity="${(0.26 * (1 - cc / MISSIONS.length)).toFixed(3)}" pointer-events="none"`);
  if (save.boss > 0) [[2, 2, 4], [7, 4, 2], [4, 8, 1], [9, 8, 3], [5, 1, 5]].forEach(q => { s += emo(q[0], q[1], q[2], '✨', 24, 'class="twinkle"'); });
  // 누를 곳(말풍선)
  const spots = { room: P(5.600, 5.5, 1.1), closet: P(1.900, 1.900, 3.2), desk: P(7.2, 2, 3.300), digital: P(1.550, 6.5, 1.900), clean: P(0, 5.950, 4.400), trash: P(8.700, 9, 1.700) };
  MISSIONS.forEach(m => {
    const p = spots[m.id], st = starsOf(m.id);
    s += `<g class="hot${st ? ' done' : ''}" data-m="${m.id}" transform="translate(${p[0].toFixed(1)},${p[1].toFixed(1)})" role="button" aria-label="${esc(m.title)}">
      <circle r="46" fill="rgba(255,255,255,.01)"/>
      <g class="bub"><rect x="-58" y="-66" width="116" height="50" rx="16"/><path d="M-8 -17h16l-8 11z"/>
      <text class="bt" y="-45" text-anchor="middle">${m.icon} ${esc(m.short)}</text><text class="bs" y="-25" text-anchor="middle">${starText(st)}</text></g></g>`;
  });
  if (allCleared() && !save.boss) {
    const p = P(5, 2.600, 3.5);
    s += `<g class="hot bosshot" data-m="boss" transform="translate(${p[0].toFixed(1)},${p[1].toFixed(1)})" role="button" aria-label="먼지 대왕과 결전">
      <circle r="52" fill="#8d857c"/><circle cx="-16" cy="-6" r="9" fill="#fff"/><circle cx="16" cy="-6" r="9" fill="#fff"/><circle cx="-14" cy="-4" r="4" fill="#222"/><circle cx="18" cy="-4" r="4" fill="#222"/>
      <path d="M-28 -22l18 8M28 -22l-18 8" stroke="#222" stroke-width="4" stroke-linecap="round"/><path d="M-14 20q14 -12 28 0" fill="none" stroke="#222" stroke-width="4" stroke-linecap="round"/>
      <text y="-62" text-anchor="middle" font-size="28">👑</text></g>`;
  }
  return `<svg class="room" viewBox="0 0 760 660" preserveAspectRatio="xMidYMid meet">${s}</svg>`;
}

/* ---------- 방(허브) 화면 ---------- */
function decoPanel() {
  const dc = decoNow(), total = totalStars();
  const sw = (o, k, col, sel) => { const lk = !deOpen(o); return `<button class="sw${sel ? ' sel' : ''}${lk ? ' lock' : ''}" data-k="${k}" data-id="${o.id}" data-lock="${deLock(o)}" style="--c:${col}" aria-label="${esc(o.name)}${lk ? ' 잠김' : ''}"><span>${lk ? '🔒' : o.e}</span><small>${lk ? deLock(o) : esc(o.name)}</small></button>`; };
  return `<div class="p-head"><h1>🎨 방 꾸미기</h1></div>
    <p class="p-hint">마음에 드는 것을 눌러 방을 꾸며요!</p>
    <div class="dsec"><h3>벽지</h3><div class="dgrid">${WALLS.map(o => sw(o, 'wall', o.wall, o === dc.wall)).join('')}</div></div>
    <div class="dsec"><h3>깔개</h3><div class="dgrid">${RUGS.map(o => sw(o, 'rug', o.rg[0], o === dc.rug)).join('')}</div></div>
    <div class="dsec"><h3>소품 (눌러서 켜고 끄기)</h3><div class="dgrid">${REWARDS.map(r => { const lk = total < r.n, on = !lk && !dc.off.includes(r.n); return `<button class="sw prop${on ? ' sel' : ''}${lk ? ' lock' : ''}" data-k="prop" data-id="${r.n}" data-lock="★${r.n}" style="--c:#fff3c4" aria-label="${esc(r.name)}${lk ? ' 잠김' : on ? ' 켜짐' : ' 꺼짐'}"><span>${lk ? '🔒' : r.e}</span><small>${lk ? '★' + r.n : esc(r.name)}</small></button>`; }).join('')}</div></div>
    <button class="btn big" id="ddone">✔ 다 꾸몄어요</button>`;
}
function showHub(decoMode) {
  cur = null;
  const total = totalStars(), max = MISSIONS.length * 3, pct = Math.round(total / max * 100);
  const bossOpen = allCleared();
  const next = REWARDS.find(r => r.n > total);
  screen('hub', `
    <div class="hub-room">${R3.ok() ? R3.kit.VIEW_HTML + '<div class="r3d-bubble hide" id="bubble"></div>' : roomSvg()}</div>
    <aside class="panel${decoMode ? ' deco' : ''}">${decoMode ? decoPanel() : `
      <div class="p-head"><h1>✨ 나의 방</h1><div class="hb"><button class="ibtn" id="dec" aria-label="방 꾸미기">🎨</button><button class="ibtn" id="opt" aria-label="설정">⚙</button></div></div>
      <div class="gauge" aria-label="반짝 지수 ${pct}%"><i style="width:${pct}%"></i><span>반짝 지수 ${pct}% · ★ ${total}/${max}</span></div>
      <p class="p-hint">${bossOpen ? (save.boss ? '🏅 먼지 대왕을 물리쳤어요! 별 3개에 도전해 봐요.' : '👑 먼지 대왕이 나타났어요! 결전에 나서요!') : '방에서 이름표를 누르거나 아래에서 미션을 골라요.'}</p>
      <div class="mlist">
        ${MISSIONS.map(m => `<button class="mbtn${starsOf(m.id) ? ' done' : ''}" data-m="${m.id}"><span class="me">${m.icon}</span><span class="mt">${esc(m.title)}</span><span class="ms">${starText(starsOf(m.id))}</span></button>`).join('')}
        <button class="mbtn boss${bossOpen ? '' : ' locked'}" data-m="boss"><span class="me">${bossOpen ? '👑' : '🔒'}</span><span class="mt">${bossOpen ? '먼지 대왕과 결전!' : '먼지 대왕 (미션 6개를 모두 끝내면 열려요)'}</span><span class="ms">${save.boss ? '🏅' : ''}</span></button>
        <div class="mrow"><button class="mbtn extra" data-m="closetplay"><span class="me">👕</span><span class="mt">나의 옷장<small>${save.closet && save.closet.best ? '최고 ' + save.closet.best : '정리하기'}</small></span></button><button class="mbtn extra" data-m="rush"><span class="me">⏱️</span><span class="mt">타임어택<small>${save.rush && save.rush.best ? '최고 ' + save.rush.best : '도전!'}</small></span></button><button class="mbtn extra" data-m="dex"><span class="me">📖</span><span class="mt">정리 도감<small>${DEX.count()}/${DEX.catalog().length}</small></span></button></div>
      </div>
      <div class="rewards" aria-label="꾸미기 보상">${REWARDS.map(r => `<span class="rw${total >= r.n ? ' on' : ''}" title="${esc(r.name)}">${total >= r.n ? r.e : '🎁'}<small>★${r.n}</small></span>`).join('')}</div>
      <p class="p-next">${next ? `별을 ${next.n - total}개 더 모으면 「${esc(next.name)}」이(가) 생겨요!` : '꾸미기 보상을 모두 모았어요! 🎉'}</p>`}
    </aside>`);
  if (decoMode) {
    $('.panel').addEventListener('click', e => {
      const b = e.target.closest('[data-k]'); if (!b) { if (e.target.closest('#ddone')) { SFX.tap(); showHub(); } return; }
      if (b.classList.contains('lock')) { SFX.bad(); const h = $('.p-hint'); h.textContent = '🔒 아직 잠겨 있어요! (' + b.dataset.lock + ')'; h.classList.remove('flash'); void h.offsetWidth; h.classList.add('flash'); return; }
      const dc = decoNow(), k = b.dataset.k; SFX.pick();
      if (k === 'prop') { const n = +b.dataset.id, i = dc.off.indexOf(n); if (i >= 0) dc.off.splice(i, 1); else dc.off.push(n); }
      else save.deco[k] = b.dataset.id;
      store(); showHub(true);
    });
  } else {
    $('#dec').onclick = () => { SFX.tap(); showHub(true); };
    $('#opt').onclick = () => { SFX.tap(); openMenu('hub'); };
  }
  const open = id => {
    if (id === 'boss') { if (bossOpen) showBossIntro(); else { const h = $('.p-hint'); h.textContent = '🔒 미션 6개를 모두 끝내면 먼지 대왕과 겨룰 수 있어요!'; h.classList.remove('flash'); void h.offsetWidth; h.classList.add('flash'); } return; }
    if (id === 'rush') return showRushIntro();
    if (id === 'closetplay') return showClosetIntro();
    if (id === 'dex') return DEX.show();
    showIntro(MISSIONS.find(m => m.id === id));
  };
  const go = e => { const t = e.target.closest('[data-m]'); if (!t) return; SFX.tap(); open(t.dataset.m); };
  if (R3.ok()) R3.hub(open); else $('.room').addEventListener('click', go);
  if (!decoMode) $('.mlist').addEventListener('click', go);
}


/* ---------- 미션 안내 ---------- */
function showIntro(m) {
  screen('intro', `<div class="card-big">
    <div class="ib-head"><span class="ib-e">${m.icon}</span><div><h2>${esc(m.title)}</h2><p>정리 비법을 읽고 시작해요!</p></div></div>
    <ul class="rules">${m.rules.map(r => `<li>${esc(r)}</li>`).join('')}</ul>
    <div class="row"><button class="btn alt" id="back">← 방으로</button><button class="btn big" id="go">시작!</button></div>
  </div>`);
  $('#back').onclick = () => { SFX.tap(); showHub(); };
  $('#go').onclick = () => { SFX.tap(); startMission(m); };
}
function startMission(m) {
  if (m.id === 'rush') return startRush();
  if (m.id === 'closetplay') return startCloset();
  DEX.reset();
  if (m.quiz) m.qz = shuffle(m.quiz).slice(0, 3);
  if (m.id === 'boss') return startBoss();
  if (m.type === 'rush') return startRush(); // 타임어택의 「처음부터 다시」
  if (m.id === 'digital') return startTablet(m);
  if (R3.ok()) { if (m.type === 'clean') R3.clean(m); else R3.sort(m); }
  else if (m.type === 'clean') startClean(m); else startSort(m);
}

function hudHtml(title, sub) {
  return `<header class="hud"><button class="ibtn" id="pause" aria-label="일시정지">⏸</button>
    <div class="hud-t"><b>${esc(title)}</b><span id="sub">${esc(sub)}</span></div>
    <div class="hud-s"><span id="combo" class="combo"></span><span class="pill">⭐ <b id="score">0</b></span><span class="pill" id="left"></span></div></header>
    <div class="tip" id="tip"></div>`;
}
function setTip(kind, text) {
  const t = $('#tip'); if (!t) return;
  t.className = 'tip ' + kind; t.textContent = text;
  void t.offsetWidth; t.classList.add('pop');
}
function updHud(st, leftText) {
  const sc = $('#score'); if (sc) sc.textContent = st.score;
  const c = $('#combo'); if (c) { c.textContent = st.combo >= 2 ? `🔥 ${st.combo}번 연속!` : ''; if (st.combo >= 2) { c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); } }
  const l = $('#left'); if (l && leftText != null) l.textContent = leftText;
}
function addScore(st) { st.combo++; st.maxCombo = Math.max(st.maxCombo, st.combo); st.score += 100 + Math.min(st.combo - 1, 10) * 10; }
function addMiss(st) { st.combo = 0; st.mistakes++; }
function floatText(el, text) {
  const r = el.getBoundingClientRect(), f = document.createElement('div');
  f.className = 'float'; f.textContent = text;
  f.style.left = (r.left + r.width / 2) + 'px'; f.style.top = r.top + 'px';
  document.body.appendChild(f); setTimeout(() => f.remove(), 900);
}

/* ---------- 끌어 놓기 정리 미션 ---------- */
let drag = null;
function cancelDrag() { if (drag) { if (drag.ghost) drag.ghost.remove(); if (drag.card) drag.card.classList.remove('lifting'); drag = null; } $$('.zone.over').forEach(z => z.classList.remove('over')); }
function zoneAt(x, y) { return $$('.zone').find(z => { const r = z.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; }); }
window.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  if (!drag.moved) {
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 10) return;
    drag.moved = true;
    drag.ghost = drag.card.cloneNode(true);
    drag.ghost.className = 'card ghost';
    document.body.appendChild(drag.ghost);
    drag.card.classList.add('lifting'); SFX.pick();
  }
  e.preventDefault();
  drag.ghost.style.left = e.clientX + 'px'; drag.ghost.style.top = e.clientY + 'px';
  const z = zoneAt(e.clientX, e.clientY);
  $$('.zone.over').forEach(o => { if (o !== z) o.classList.remove('over'); });
  if (z) z.classList.add('over');
}, { passive: false });
function endDrag(e, cancelled) {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag, z = d.moved && !cancelled ? zoneAt(e.clientX, e.clientY) : null;
  cancelDrag();
  if (cancelled) return;
  if (d.moved) { if (z) d.onDrop(d.i, z.dataset.z); } else d.onTap(d.i);
}
window.addEventListener('pointerup', e => endDrag(e, false));
window.addEventListener('pointercancel', e => endDrag(e, true));

function startSort(m) {
  const st = { m, ri: 0, score: 0, combo: 0, maxCombo: 0, mistakes: 0 };
  cur = { m, st };
  sortRound(st);
}
function nextRound(st) { if (st.m.rounds[st.ri].type === 'fold') foldRound(st); else sortRound(st); }
function sortRound(st) {
  const m = st.m, rush = st.rush || null, r = rush ? rush.round : resolveRound(m.rounds[st.ri]);
  const items = shuffle((rush ? rush.items : drawItems(r)).map(o => Object.assign({}, o, { key: o.n, ready: !o.prep, done: false })));
  let left = items.length, sel = null;
  screen(rush ? 'sort rush' : 'sort', (rush ? rush.head : hudHtml(m.title, r.name)) + `
    <div class="tray" id="tray">${items.map((it, i) => `<button class="card" data-i="${i}"><span class="ce">${icon(it.e)}</span><span class="cn">${esc(it.n)}</span>${it.prep ? `<span class="cp">👆 ${esc(it.prep.label)}</span>` : ''}</button>`).join('')}</div>
    <div class="zones" id="zones" style="--n:${r.zones.length};--pc:${r.zones.length <= 4 ? 2 : 3}">${r.zones.map(z => `<button class="zone" data-z="${z.id}" style="--zc:${z.c}"><span class="ze">${icon(z.e)}</span><b>${esc(z.name)}</b><small>${esc(z.desc)}</small><span class="zin"></span></button>`).join('')}</div>`);
  const tray = $('#tray');
  const cardOf = i => tray.querySelector(`.card[data-i="${i}"]`);
  const leftText = () => `남은 물건 ${left}`;
  const hud = () => (rush ? rush.hud() : updHud(st, leftText()));
  setTip('', rush ? rush.tip : r.guide); hud();
  $('#pause').onclick = () => { SFX.tap(); openMenu('play'); };

  function select(i) {
    sel = i;
    $$('.card', tray).forEach(c => c.classList.toggle('sel', +c.dataset.i === sel));
    $('#zones').classList.toggle('ready', sel != null);
  }
  function onTap(i) {
    const it = items[i], card = cardOf(i); if (!it || it.done || !card) return;
    if (!it.ready) {
      it.ready = true; it.e = it.prep.e || it.e; it.n = it.prep.n || it.n;
      card.innerHTML = `<span class="ce">${icon(it.e)}</span><span class="cn">${esc(it.n)}</span><span class="cp okp">✔ 손질 끝!</span>`;
      card.classList.remove('prepped'); void card.offsetWidth; card.classList.add('prepped');
      SFX.prep(); setTip('ok', '👍 ' + it.prep.done + ' 이제 알맞은 곳에 놓아요.');
      if (rush) rush.step();
      select(i); return;
    }
    SFX.pick(); select(sel === i ? null : i);
  }
  function miss(card, text) {
    if (rush) rush.miss(text.replace('❌ ', '')); else { addMiss(st); hud(); SFX.bad(); setTip('bad', text); }
    if (card) { card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake'); }
  }
  function onDrop(i, zid) {
    const it = items[i], card = cardOf(i); if (!it || it.done) return;
    const zEl = $(`.zone[data-z="${zid}"]`);
    if (!it.ready) return miss(card, `잠깐! 버리거나 넣기 전에 먼저 물건을 톡 눌러서 「${it.prep.label}」를 해요.`);
    if (zid !== it.to) { const zc = r.zones.find(z => z.id === it.to); return miss(card, `❌ 다시 생각해 봐요! 힌트: ${it.hint || zc.desc}`); }
    it.done = true; left--; DEX.add(m.id, it.key);
    if (rush) { if (card) card.classList.add('gone'); return rush.done(it.tip); }
    addScore(st);
    if (card) { card.classList.add('gone'); setTimeout(() => card.remove(), 240); }
    if (zEl) {
      zEl.querySelector('.zin').insertAdjacentHTML('beforeend', `<i>${icon(it.e)}</i>`);
      zEl.classList.remove('bump'); void zEl.offsetWidth; zEl.classList.add('bump');
      floatText(zEl, '+' + (100 + Math.min(st.combo - 1, 10) * 10));
    }
    SFX.ok(st.combo); setTip('ok', '⭕ ' + it.tip); select(null); hud();
    if (left === 0) later(1300, () => {
      if (st.ri < m.rounds.length - 1) { st.ri++; nextRound(st); }
      else finish(m, st);
    });
  }
  tray.addEventListener('pointerdown', e => {
    const c = e.target.closest('.card'); if (!c || drag || c.classList.contains('gone')) return;
    drag = { card: c, i: +c.dataset.i, x: e.clientX, y: e.clientY, id: e.pointerId, moved: false, ghost: null, onDrop, onTap };
  });
  $('#zones').addEventListener('click', e => {
    const z = e.target.closest('.zone'); if (!z) return;
    if (sel == null) { setTip('', '먼저 위에서 물건을 고르거나, 물건을 끌어다 놓아요.'); return; }
    onDrop(sel, z.dataset.z);
  });
  if (rush) rush.solve = () => { if (!items[0].ready) onTap(0); onDrop(0, items[0].to); };
}

/* ---------- 청소 미션: 순서 맞추기 → 먼지 문지르기 → 환기 퀴즈 ---------- */
function startClean(m, opt) { // opt: 타임어택(같은 세 단계를 하고, 끝나면 opt.done)
  const st = { m, score: 0, combo: 0, maxCombo: 0, mistakes: 0, rush: opt || null };
  if (!opt) cur = { m, st };
  cleanOrder(st);
}
const cleanHead = (st, sub) => (st.rush ? st.rush.head : hudHtml(st.m.title, sub));
const cleanHud = (st, t) => (st.rush ? st.rush.hud() : updHud(st, t));
const cleanScore = (st, sec) => { if (st.rush) st.rush.step(sec); else addScore(st); }; // 타임어택은 다 끝낸 뒤 한 번만 점수
const cleanMiss = st => { if (st.rush) st.rush.miss(); else { addMiss(st); SFX.bad(); } };
const cleanLost = st => (st.rush ? ' (-5초)' : '');
function cleanOrder(st) {
  const m = st.m, cards = shuffle(m.order.map((o, i) => ({ o, i })));
  let next = 0;
  screen(st.rush ? 'clean rush' : 'clean', cleanHead(st, '1단계 · 청소 순서 맞추기') + `<div class="stage order">
    <div class="slots">${m.order.map((o, i) => `<div class="slot" data-s="${i}"><em>${i + 1}</em><span></span></div>`).join('')}</div>
    <div class="ocards">${cards.map(c => `<button class="ocard" data-k="${c.i}"><span class="ce">${c.o.e}</span><span class="cn">${esc(c.o.n)}</span></button>`).join('')}</div></div>`);
  setTip('', '청소는 어떤 순서로 할까요? 먼저 할 일부터 차례대로 눌러요!'); cleanHud(st, `순서 0/${m.order.length}`);
  $('#pause').onclick = () => { SFX.tap(); openMenu('play'); };
  $('.ocards').addEventListener('click', e => {
    const b = e.target.closest('.ocard'); if (!b || b.disabled) return;
    const k = +b.dataset.k;
    if (k !== next) {
      cleanMiss(st); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
      setTip('bad', (next === 0 ? '❌ 청소를 시작할 때는 먼저 창문부터 열어요!' : `❌ 아직이에요! ${next + 1}번째로 할 일을 찾아요.`) + cleanLost(st));
      cleanHud(st, `순서 ${next}/${m.order.length}`); return;
    }
    cleanScore(st, 2); SFX.ok(st.combo); b.disabled = true; b.classList.add('used');
    const slot = $(`.slot[data-s="${k}"]`); slot.classList.add('fill'); slot.querySelector('span').innerHTML = `${m.order[k].e}<br>${esc(m.order[k].n)}`;
    next++; cleanHud(st, `순서 ${next}/${m.order.length}`);
    setTip('ok', '⭕ 좋아요! ' + m.order[k].n);
    if (next === m.order.length) { setTip('ok', '⭕ 환기 → 물건 정리 → 먼지 떨기 → 쓸고 닦기 → 도구 정리! 완벽해요.'); later(1500, () => cleanScrub(st)); }
  });
}
function cleanScrub(st) {
  const m = st.m, N = 10;
  let left = N;
  let dusts = '';
  for (let i = 0; i < N; i++) {
    const col = i % 5, row = Math.floor(i / 5);
    dusts += `<i class="dust" data-hp="6" style="left:${(4 + col * 18.5 + Math.random() * 6).toFixed(1)}%;top:${(8 + row * 44 + Math.random() * 14).toFixed(1)}%"><b></b><b></b></i>`;
  }
  screen(st.rush ? 'clean rush' : 'clean', cleanHead(st, '2단계 · 먼지 닦기') + `<div class="stage floor" id="floor">${dusts}</div>`);
  setTip('', '손가락으로 먼지를 쓱쓱 문질러요! (톡톡 눌러도 돼요)'); cleanHud(st, `먼지 ${left}`);
  $('#pause').onclick = () => { SFX.tap(); openMenu('play'); };
  const floor = $('#floor');
  let lastT = 0, down = false;
  function hit(el, n) {
    if (!el || !el.classList || !el.classList.contains('dust') || el.dataset.gone) return;
    const hp = +el.dataset.hp - n; el.dataset.hp = hp;
    el.style.opacity = Math.max(0.25, hp / 6); el.style.transform = `scale(${0.6 + Math.max(0, hp) / 15})`;
    if (hp <= 0) {
      el.dataset.gone = '1'; el.classList.add('poof'); setTimeout(() => el.remove(), 250);
      left--; cleanScore(st, 2); SFX.ok(st.combo); cleanHud(st, `먼지 ${left}`);
      if (left === 0) { setTip('ok', '✨ 반짝반짝! 먼지를 모두 닦았어요.'); later(1200, () => cleanQuiz(st, 0)); }
    } else SFX.tone(300 + Math.random() * 200, 0.04, 'triangle', 0.05);
  }
  const at = e => { const el = document.elementFromPoint(e.clientX, e.clientY); return el && el.closest ? el.closest('.dust') : null; };
  floor.addEventListener('pointerdown', e => { down = true; hit(at(e), 2); });
  floor.addEventListener('pointermove', e => {
    if (!down && e.pointerType !== 'touch') return;
    const now = Date.now(); if (now - lastT < 45) return; lastT = now;
    hit(at(e), 1);
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => floor.addEventListener(ev, () => { down = false; }));
}
function cleanQuiz(st, qi) {
  const m = st.m, q = (m.qz || m.quiz)[qi];
  let answered = false;
  screen(st.rush ? 'clean rush' : 'clean', cleanHead(st, '3단계 · 환기 퀴즈') + `<div class="stage quiz">
    <div class="qcard"><span class="qe">🌬️</span><h3>${esc(q.q)}</h3></div>
    <div class="qans">${q.a.map((a, i) => `<button class="btn alt qa" data-i="${i}">${esc(a)}</button>`).join('')}</div></div>`);
  setTip('', '알맞은 답을 골라요.'); cleanHud(st, `문제 ${qi + 1}/${(m.qz || m.quiz).length}`);
  $('#pause').onclick = () => { SFX.tap(); openMenu('play'); };
  $('.qans').addEventListener('click', e => {
    const b = e.target.closest('.qa'); if (!b || answered || b.disabled) return;
    if (+b.dataset.i !== q.ok) { cleanMiss(st); b.disabled = true; b.classList.add('wrong'); setTip('bad', '❌ 다시 골라 봐요!' + cleanLost(st)); cleanHud(st); return; }
    answered = true; cleanScore(st, 4); SFX.ok(st.combo); b.classList.add('right'); setTip('ok', '⭕ ' + q.tip); cleanHud(st);
    later(1500, () => { if (qi < (m.qz || m.quiz).length - 1) cleanQuiz(st, qi + 1); else if (st.rush) st.rush.done('청소 순서를 모두 지켰어요!'); else finish(m, st); });
  });
}

/* ---------- 결과 ---------- */
function finish(m, st) {
  const stars = st.mistakes <= 1 ? 3 : st.mistakes <= 4 ? 2 : 1;
  const before = totalStars(), wasAll = allCleared();
  const b = save.best[m.id];
  const isBest = !b || st.score > b.score;
  save.best[m.id] = { stars: Math.max(stars, b ? b.stars : 0), score: Math.max(st.score, b ? b.score : 0) };
  store();
  const after = totalStars();
  const got = REWARDS.filter(r => r.n > before && r.n <= after);
  const gotDeco = WALLS.concat(RUGS).filter(o => o.n > before && o.n <= after);
  const bossNew = !wasAll && allCleared();
  SFX.win();
  screen('result', `<div class="card-big res">
    <h2>${stars === 3 ? '완벽해요! 🎉' : stars === 2 ? '잘했어요! 👏' : '해냈어요! 😊'}</h2>
    <div class="bigstars">${[0, 1, 2].map(i => `<span class="${i < stars ? 'on' : ''}" style="animation-delay:${i * 0.22}s">★</span>`).join('')}</div>
    <p class="r-line">점수 <b>${st.score}</b>${isBest ? ' <em>최고 기록!</em>' : ` · 최고 ${save.best[m.id].score}`} · 실수 ${st.mistakes}번 · 가장 긴 연속 ${st.maxCombo}번</p>
    ${got.map(r => `<p class="r-gift">🎁 새 꾸미기 보상: ${r.e} ${esc(r.name)}!</p>`).join('')}
    ${gotDeco.map(o => `<p class="r-gift">🎨 새 ${WALLS.includes(o) ? '벽지' : '깔개'}: ${o.e} ${esc(o.name)}! (나의 방 → 🎨)</p>`).join('')}
    ${DEX.freshHtml()}
    ${bossNew ? '<p class="r-gift boss">👑 방이 깨끗해지자 먼지 대왕이 나타났어요!</p>' : ''}
    <h3>오늘 익힌 정리 비법</h3>
    <ul class="rules small">${m.rules.map(r => `<li>${esc(r)}</li>`).join('')}</ul>
    <div class="row"><button class="btn alt" id="again">↻ 다시 하기</button><button class="btn big" id="home">🏠 방으로</button></div>
  </div>`);
  confetti();
  $('#again').onclick = () => { SFX.tap(); startMission(m); };
  $('#home').onclick = () => { SFX.tap(); showHub(); };
}
function confetti() {
  const box = document.createElement('div'); box.className = 'confetti';
  const col = ['#f27ba6', '#ffd24a', '#3bb8a5', '#6c8cf5', '#e8974a', '#8f6be8'];
  for (let i = 0; i < 28; i++) box.insertAdjacentHTML('beforeend', `<i style="left:${Math.random() * 100}%;background:${col[i % 6]};animation-delay:${(Math.random() * 0.6).toFixed(2)}s;animation-duration:${(1.6 + Math.random()).toFixed(2)}s"></i>`);
  const s = app.firstElementChild; if (s) s.appendChild(box);
  setTimeout(() => box.remove(), 3200);
}

/* ---------- 먼지 대왕 결전 (○× 문제) ---------- */
const BOSS = { id: 'boss', title: '먼지 대왕과 결전', type: 'boss' };
function showBossIntro() {
  screen('intro', `<div class="card-big">
    <div class="ib-head"><div class="king small"><i></i><i></i><u></u></div><div><h2>먼지 대왕과 결전!</h2><p>「내 문제를 맞힐 수 있을까? 크하하!」</p></div></div>
    <ul class="rules"><li>문장이 맞으면 ○, 틀리면 ×를 눌러요.</li><li>맞힐 때마다 먼지 대왕의 힘이 줄어요.</li><li>틀리면 하트가 하나 줄어요. 하트 3개가 모두 사라지면 다시 도전!</li></ul>
    <div class="row"><button class="btn alt" id="back">← 방으로</button><button class="btn big" id="go">결전 시작!</button></div>
  </div>`);
  $('#back').onclick = () => { SFX.tap(); showHub(); };
  $('#go').onclick = () => { SFX.tap(); startBoss(); };
}
function startBoss() {
  if (R3.ok()) return R3.boss();
  const st = { hp: 8, max: 8, hearts: 3, qs: bossQuestions(), qi: 0, score: 0 };
  cur = { m: BOSS, st };
  bossQ(st);
}
function bossQ(st) {
  const q = st.qs[st.qi % st.qs.length];
  let answered = false;
  screen('boss', `<header class="hud"><button class="ibtn" id="pause" aria-label="일시정지">⏸</button>
      <div class="hud-t"><b>먼지 대왕과 결전</b><span>맞으면 ○, 틀리면 ×</span></div>
      <div class="hud-s"><span class="pill hearts">${'❤️'.repeat(st.hearts)}${'🤍'.repeat(3 - st.hearts)}</span></div></header>
    <div class="boss-top"><div class="king" id="king"><i></i><i></i><u></u></div>
      <div class="hpbar" aria-label="먼지 대왕의 힘"><i style="width:${st.hp / st.max * 100}%"></i><span>먼지 대왕의 힘 ${st.hp}/${st.max}</span></div></div>
    <div class="qcard"><h3>${esc(q.q)}</h3><p id="ex" class="ex"></p></div>
    <div class="ox"><button class="oxb o" data-a="1" aria-label="맞아요">○</button><button class="oxb x" data-a="0" aria-label="틀려요">×</button></div>
    <button class="btn big hide" id="nx">다음 ▶</button>`);
  $('#pause').onclick = () => { SFX.tap(); openMenu('play'); };
  $('.ox').addEventListener('click', e => {
    const b = e.target.closest('.oxb'); if (!b || answered) return;
    answered = true;
    const right = (b.dataset.a === '1') === q.a, ex = $('#ex'), king = $('#king');
    if (right) { bossRight(q); st.hp--; st.score += 100; SFX.hit(); king.classList.add('hurt'); ex.className = 'ex ok'; ex.textContent = '⭕ 맞혔어요! ' + q.tip; }
    else { st.hearts--; SFX.bad(); king.classList.add('laugh'); ex.className = 'ex bad'; ex.textContent = `❌ 아쉬워요! 답은 ${q.a ? '○' : '×'}. ${q.tip}`; }
    $('.hpbar i').style.width = (st.hp / st.max * 100) + '%'; $('.hpbar span').textContent = `먼지 대왕의 힘 ${st.hp}/${st.max}`;
    $('.hearts').textContent = '❤️'.repeat(st.hearts) + '🤍'.repeat(3 - st.hearts);
    $$('.oxb').forEach(o => { o.disabled = true; });
    b.classList.add(right ? 'right' : 'wrong');
    const nx = $('#nx'); nx.classList.remove('hide');
    nx.textContent = st.hp <= 0 || st.hearts <= 0 ? '결과 보기 ▶' : '다음 ▶';
    nx.onclick = () => { SFX.tap(); st.qi++; if (st.hp <= 0) bossEnd(st, true); else if (st.hearts <= 0) bossEnd(st, false); else bossQ(st); };
  });
}
function bossEnd(st, win) {
  const oldBoss = save.boss;
  if (win) { save.boss = Math.max(save.boss, st.hearts); store(); SFX.win(); } else SFX.lose();
  const newDeco = win ? WALLS.concat(RUGS).filter(o => o.boss && o.boss > oldBoss && o.boss <= save.boss) : [];
  screen('result', `<div class="card-big res">
    <h2>${win ? '먼지 대왕을 물리쳤어요! 🏅' : '앗, 조금만 더!'}</h2>
    <div class="st-e">${win ? '🏆' : '<div class="king small"><i></i><i></i><u></u></div>'}</div>
    <p class="r-line">${win ? `남은 하트 ${'❤️'.repeat(st.hearts)} · 이제 여러분은 <b>정리왕</b>이에요!` : '「크하하! 정리 비법을 더 익히고 오너라!」 미션을 다시 하면서 비법을 살펴봐요.'}</p>
    ${newDeco.map(o => `<p class="r-gift">🎨 새 ${WALLS.includes(o) ? '벽지' : '깔개'}: ${o.e} ${esc(o.name)}! (나의 방 → 🎨)</p>`).join('')}
    ${win ? '<p class="r-gift">먼지 대왕: 「으악, 이렇게 깨끗한 방에서는 살 수 없어…!」</p><p>오늘 배운 정리 비법을 우리 집, 우리 교실에서도 실천해 봐요.</p>' : ''}
    <div class="row"><button class="btn alt" id="again">↻ 다시 도전</button><button class="btn big" id="home">🏠 방으로</button></div>
  </div>`);
  if (win) confetti();
  $('#again').onclick = () => { SFX.tap(); startBoss(); };
  $('#home').onclick = () => { SFX.tap(); showHub(); };
}

showTitle();

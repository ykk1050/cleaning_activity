'use strict';
/* 디지털 대청소: 진짜 태블릿처럼 화면을 만져서 정리해요.
   앱은 꾹 눌러 들어 올린 뒤 폴더나 「삭제」로 끌고, 사진은 갤러리에서 골라 앨범에 넣거나 지워요.
   화면 모양과 아이콘은 모두 직접 만들었어요(실제 회사의 상표나 아이콘은 쓰지 않아요). */
(function () {
  const HOLD = 380; // 꾹 누르기로 치는 시간(1000분의 1초)
  const BG = ['#4a90d9', '#f27ba6', '#3bb8a5', '#8f6be8', '#e8974a', '#6c8cf5', '#6dbb72', '#e8635a'];
  const FOLD = ['study', 'hobby', 'life'];
  const isApp = o => /앱$/.test(o.n);
  const short = n => n.replace(/ 앱$/, '');
  let S = null;

  window.startTablet = function (m, opt) { // opt: 타임어택(앱·사진 몇 개를 똑같은 손동작으로)
    if (g) clearTimeout(g.timer); g = null; skip = false;
    const st = { m, ri: 0, score: 0, combo: 0, maxCombo: 0, mistakes: 0 }, r = m.rounds[0];
    let items = drawItems(r);
    const rare = DEX.RARE.find(o => o.m === m.id);
    if (opt) items = opt.items;
    else if (rare && Math.random() < 0.15) items = items.map(o => (o.to === 'keep' && /사진$/.test(o.n) && !/친구/.test(o.n) ? rare : o));
    items = shuffle(items).map((o, i) => ({ o, i, app: isApp(o), done: false, bg: BG[i % BG.length] }));
    // 똑같은 사진은 석 장이 따로 보여요. 두 장을 지우고 한 장만 남겨요
    const shots = [];
    items.filter(x => !x.app).forEach(x => { for (let k = 0; k < (/똑같은/.test(x.o.n) ? 3 : 1); k++) shots.push({ it: x, id: 's' + x.i + '_' + k, gone: false, album: false }); });
    S = { opt, m, st, r, items, shots: shuffle(shots), page: 'home', tab: 'all', sel: null, view: null, used: 98, over: false };
    if (!opt) cur = { m, st };
    screen(opt ? 'tablet rush' : 'tablet', (opt ? opt.head : hudHtml(m.title, m.rounds[0].name)) + `<div class="tb"><div class="tb-in" id="tb"></div></div>`);
    $('#pause').onclick = () => { SFX.tap(); openMenu('play'); };
    const el = $('#tb');
    el.addEventListener('contextmenu', e => e.preventDefault());
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', cancel);
    el.addEventListener('click', click);
    draw(); hud();
    setTip('', opt ? opt.tip : '태블릿이 꽉 찼어요! 앱을 꾹 눌러 들어 올린 다음, 폴더나 「삭제」로 끌어 놓아요.');
  };
  const left = () => S.items.filter(x => !x.done).length;
  const leftText = () => `남은 것 ${left()}`;
  const zone = id => S.r.zones.find(z => z.id === id);
  const hud = () => (S.opt ? S.opt.hud() : updHud(S.st, leftText()));

  /* ---------- 그리기 ---------- */
  const appHtml = x => `<div class="tb-app" data-app="${x.i}"><span class="tb-ic" style="background:${x.bg}">${icon(x.o.e)}</span><small>${esc(short(x.o.n))}</small></div>`;
  function draw() {
    const photos = S.items.some(x => !x.app && !x.done), home = S.page === 'home';
    $('#tb').className = 'tb-in ' + S.page + (S.sel ? ' picking' : '');
    $('#tb').innerHTML = `<div class="tb-status"><b>10:30</b><span>📶 🔋 82%</span></div>
      ${home ? homeHtml(photos) : galleryHtml()}
      <div class="tb-nav"><button data-nav="recent" aria-label="최근 화면">|||</button><button data-nav="home" aria-label="홈">◯</button><button data-nav="back" aria-label="뒤로">〈</button></div>
      <div id="tbDlg"></div>`;
  }
  function homeHtml(photos) {
    const full = S.used > 85;
    return `<div class="tb-drop"><div class="tb-del" data-drop="del">🗑️ 삭제</div></div>
      <div class="tb-widget${full ? ' full' : ''}"><b>저장 공간 ${S.used}%</b><i><u style="width:${S.used}%"></u></i><small>${full ? '⚠️ 공간이 거의 없어요' : '👍 넉넉해졌어요'}</small></div>
      <div class="tb-grid">${FOLD.map(id => { const z = zone(id), l = S.items.filter(x => x.done && x.o.to === id); return `<div class="tb-app folder" data-drop="${id}"><span class="tb-ic" style="--fc:${z.c}">${l.slice(0, 4).map(x => `<em style="background:${x.bg}">${icon(x.o.e)}</em>`).join('') || '<q>비어 있음</q>'}</span><small>${esc(z.name.replace(' 폴더', ''))}</small></div>`; }).join('')}
      ${S.items.filter(x => x.app && !x.done).map(appHtml).join('')}</div>
      <div class="tb-dock"><button data-etc="전화">📞</button><button data-etc="인터넷">🌐</button><button data-open="gallery" class="gal">🖼️${photos ? '<sup>!</sup>' : ''}<small>갤러리</small></button><button data-etc="카메라">📷</button></div>`;
  }
  function shotHtml(s, big) {
    const o = s.it.o, blur = /흐린/.test(o.n) && o.to === 'del';
    return `<span class="tb-ph${blur ? ' blur' : ''}" style="background:linear-gradient(${s.it.bg},#fff3d6)">${icon(o.e)}</span>${/영상/.test(o.n) ? '<i class="tb-play">▶ 3:20</i>' : ''}${big ? '' : `<small>${esc(o.n)}</small>`}`;
  }
  function galleryHtml() {
    const all = S.shots.filter(s => !s.gone), list = S.tab === 'album' ? all.filter(s => s.album) : all;
    if (S.view) {
      return `<div class="tb-gbar"><button data-nav="back">←</button><b>${esc(S.view.it.o.n)}</b></div><div class="tb-view">${shotHtml(S.view, true)}</div>${S.view.album ? '<div class="tb-acts"><p>✔ 추억 앨범에 있어요</p></div>' : acts()}`;
    }
    return `<div class="tb-gbar"><button data-nav="back">←</button><b>${S.sel ? `${S.sel.length}개 선택함` : '갤러리'}</b><span><button data-tab="all" class="${S.tab === 'all' ? 'on' : ''}">사진</button><button data-tab="album" class="${S.tab === 'album' ? 'on' : ''}">추억 앨범</button></span></div>
      <div class="tb-shots">${list.map(s => `<div class="tb-shot${S.sel && S.sel.includes(s.id) ? ' sel' : ''}" data-shot="${s.id}">${shotHtml(s)}${S.sel ? `<b class="ck">${S.sel.includes(s.id) ? '✔' : ''}</b>` : s.album ? '<b class="ck al">📔</b>' : ''}</div>`).join('') || '<p class="tb-none">아직 비어 있어요.</p>'}</div>
      ${S.sel && S.sel.length ? acts() : ''}`;
  }
  const acts = () => '<div class="tb-acts"><button data-act="keep">📔<small>앨범에 추가</small></button><button data-act="del">🗑️<small>삭제</small></button></div>';
  function dialog(text, yes, fn) {
    $('#tbDlg').innerHTML = `<div class="tb-dlg"><div><p>${text}</p><span><button data-dlg="no">취소</button><button data-dlg="yes">${yes}</button></span></div></div>`;
    S.dlg = fn;
  }

  /* ---------- 판정 ---------- */
  function good(x) {
    x.done = true; DEX.add(S.m.id, x.o.n);
    if (S.opt) {
      if (x.o.to === 'del') S.used -= 11;
      if (left() === 0) { S.over = true; return S.opt.done(x.o.tip); }
      S.opt.step(5); SFX.ok(); hud(); return setTip('ok', '⭕ ' + x.o.tip);
    }
    addScore(S.st); SFX.ok(S.st.combo); hud(); setTip('ok', '⭕ ' + x.o.tip);
    if (x.o.to === 'del') S.used -= 11;
    if (left() === 0) { S.over = true; later(1700, () => { S = null; finish(cur.m, cur.st); }); setTip('ok', '⭕ 태블릿이 깔끔하고 가벼워졌어요!'); }
  }
  function bad(x, text) { if (S.opt) return S.opt.miss(`${text || ''} 힌트: ${x.o.hint || zone(x.o.to).desc}`); addMiss(S.st); SFX.bad(); hud(); setTip('bad', `❌ ${text || '다시 생각해 봐요!'} 힌트: ${x.o.hint || zone(x.o.to).desc}`); }
  function dropApp(x, to) {
    if (to === 'del') {
      return dialog(`「${esc(short(x.o.n))}」 앱을 삭제할까요?`, '삭제', () => { if (x.o.to === 'del') good(x); else bad(x, '이 앱은 지우면 안 돼요.'); draw(); });
    }
    if (x.o.to === to) good(x); else bad(x, x.o.to === 'del' ? '이 앱은 모아 둘 필요가 없어요.' : `${zone(to).name}에는 어울리지 않아요.`);
    draw();
  }
  function shotAct(ids, act) {
    const l = S.shots.filter(s => ids.includes(s.id) && !s.gone && !s.album); if (!l.length) return;
    dialog(act === 'del' ? `${l.length}개를 휴지통으로 옮길까요?` : `${l.length}개를 「추억 앨범」에 넣을까요?`, act === 'del' ? '삭제' : '추가', () => {
      [...new Set(l.map(s => s.it))].forEach(x => {
        const mine = l.filter(s => s.it === x), alive = S.shots.filter(s => s.it === x && !s.gone);
        if (x.o.to !== act) return bad(x, act === 'del' ? '이건 지우면 안 돼요.' : '이건 간직할 필요가 없어요.');
        if (alive.length > 1 && mine.length === alive.length) return bad(x, '모두 지우면 안 돼요. 한 장은 남겨요.');
        if (alive.length === 1 && x.done) return bad(x, '마지막 한 장은 남겨 두어요.');
        mine.forEach(s => { if (act === 'del') s.gone = true; else s.album = true; });
        const rest = alive.length - mine.length;
        if (/똑같은/.test(x.o.n) && rest > 1) { setTip('ok', '👍 똑같은 사진이 아직 더 있어요. 한 장만 남겨요.'); SFX.pick(); return; }
        good(x);
      });
      S.sel = null; S.view = null; draw();
    });
  }

  /* ---------- 손가락 ---------- */
  let g = null, skip = false;
  const drops = () => $$('#tb [data-drop]');
  function down(e) {
    skip = false; if (g || !S || S.over || S.dlg) return;
    const app = e.target.closest('[data-app]'), shot = e.target.closest('[data-shot]'); if (!app && !shot) return;
    const el = app || shot;
    g = { id: e.pointerId, el, x: e.clientX, y: e.clientY, app: app ? S.items[+app.dataset.app] : null, shot: shot && shot.dataset.shot, on: false };
    g.timer = setTimeout(() => {
      if (!g || !g.el.isConnected) return; g.on = true; skip = true; SFX.pick(); try { if (navigator.vibrate) navigator.vibrate(20); } catch (x) { /* 무시 */ }
      if (g.shot) { const id = g.shot; g = null; S.sel = S.sel || []; if (!S.sel.includes(id)) S.sel.push(id); draw(); return setTip('', '고를 사진을 더 누른 다음, 아래에서 「앨범에 추가」나 「삭제」를 눌러요.'); }
      try { $('#tb').setPointerCapture(g.id); } catch (x) { /* 무시 */ }
      $('#tb').classList.add('dragging'); g.ghost = g.el.cloneNode(true); g.ghost.classList.add('tb-ghost'); $('#tb').appendChild(g.ghost); g.el.classList.add('lift'); follow(g.x, g.y);
      setTip('', `「${g.app.o.n}」${R3.kit ? R3.kit.eul(g.app.o.n) : '을(를)'} 들었어요. 폴더나 위쪽 「삭제」로 끌어다 놓아요.`);
    }, HOLD);
  }
  function follow(x, y) {
    const r = $('#tb').getBoundingClientRect(); g.ghost.style.left = (x - r.left) + 'px'; g.ghost.style.top = (y - r.top) + 'px';
    g.over = drops().find(d => { const q = d.getBoundingClientRect(); return x >= q.left - 8 && x <= q.right + 8 && y >= q.top - 8 && y <= q.bottom + 8; }) || null;
    drops().forEach(d => d.classList.toggle('over', d === g.over));
  }
  function move(e) {
    if (!g || e.pointerId !== g.id) return;
    if (!g.on) { if (Math.hypot(e.clientX - g.x, e.clientY - g.y) > 14) { clearTimeout(g.timer); if (g.app) setTip('', '👆 앱을 움직이지 말고 꾹 누르고 있으면 들어 올려져요!'); g = null; skip = true; } return; }
    follow(e.clientX, e.clientY);
  }
  function up(e) {
    if (!g || e.pointerId !== g.id) return; clearTimeout(g.timer);
    const q = g; g = null; if (!q.on) return;
    drop(q); if (q.over) dropApp(q.app, q.over.dataset.drop);
  }
  function drop(q) { if (q.ghost) q.ghost.remove(); q.el.classList.remove('lift'); $('#tb').classList.remove('dragging'); drops().forEach(d => d.classList.remove('over')); }
  function cancel(e) { if (!g || e.pointerId !== g.id) return; clearTimeout(g.timer); if (g.on) drop(g); g = null; }
  function click(e) {
    if (!S || S.over) return; if (skip) { skip = false; return; }
    const t = e.target, hit = k => { const b = t.closest(`[data-${k}]`); return b && b.dataset[k]; };
    const d = hit('dlg'); if (d) { const f = S.dlg; S.dlg = null; $('#tbDlg').innerHTML = ''; SFX.tap(); if (d === 'yes' && f) f(); return; }
    if (S.dlg) return;
    const nav = hit('nav'), tab = hit('tab'), act = hit('act'), shot = hit('shot'), app = hit('app'), fold = hit('drop'), etc = hit('etc');
    if (nav) { SFX.tap(); if (nav === 'back' && S.view) S.view = null; else if (nav === 'back' && S.sel) S.sel = null; else { S.page = nav === 'recent' && S.page === 'home' ? 'gallery' : 'home'; S.view = S.sel = null; } return draw(); }
    if (hit('open')) { SFX.tap(); S.page = 'gallery'; S.tab = 'all'; draw(); return setTip('', '사진을 꾹 눌러 고른 다음, 앨범에 넣거나 지워요. 톡 누르면 크게 볼 수 있어요.'); }
    if (tab) { SFX.tap(); S.tab = tab; S.sel = null; return draw(); }
    if (act) return shotAct(S.view ? [S.view.id] : S.sel || [], act);
    if (shot) { SFX.tap(); const s = S.shots.find(x => x.id === shot); if (S.sel) { S.sel = S.sel.includes(shot) ? S.sel.filter(x => x !== shot) : S.sel.concat(shot); if (!S.sel.length) S.sel = null; } else S.view = s; return draw(); }
    if (app) { SFX.tap(); const x = S.items[+app]; return setTip('', `ⓘ 「${x.o.n}」 · ${x.o.to === 'del' ? '오랫동안 쓰지 않았거나 필요 없는 앱' : '요즘도 자주 쓰는 앱'} · 꾹 누르면 옮길 수 있어요.`); }
    if (fold && fold !== 'del') { SFX.tap(); const z = zone(fold), l = S.items.filter(x => x.done && x.o.to === fold); return setTip('', `📁 ${z.name}: ${l.length ? l.map(x => short(x.o.n)).join(', ') : '아직 비어 있어요'} (${z.desc})`); }
    if (etc) { SFX.tap(); setTip('', `${etc} 앱은 그대로 두어요. 오늘은 정리하는 날!`); }
  }

  // 점검용: 사람 대신 끝까지
  window.TABLET = {
    get state() { return S; },
    async auto(onStep) {
      const sleep = ms => new Promise(r => setTimeout(r, ms)), yes = () => { const b = $('#tb [data-dlg="yes"]'); if (b) b.click(); };
      for (const x of S.items.filter(v => v.app)) { dropApp(x, x.o.to); if (onStep) onStep(); await sleep(30); skip = false; yes(); await sleep(30); }
      $('#tb [data-open]').click(); if (onStep) onStep();
      for (const x of S.items.filter(v => !v.app)) { const ids = S.shots.filter(s => s.it === x).map(s => s.id); shotAct(/똑같은/.test(x.o.n) ? ids.slice(1) : ids, x.o.to); await sleep(30); yes(); await sleep(30); }
    }
  };
})();

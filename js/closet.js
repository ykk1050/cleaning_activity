/* 나만의 옷장: 내 옷장을 직접 정리하고(①), 점검받고(②), 가족의 의뢰를 들어주고(③), 디지털 옷장으로 모아 봐요(④).
   정리 기준과 옷은 「옷장 정리의 달인」 미션의 것을 그대로 씁니다. 입체 방에서는 캐릭터가 직접 옷을 넣고 찾아요. 입체가 안 되는 기기는 평면 화면으로 해요. */
(function () {
  const CM = { id: 'closetplay', title: '나만의 옷장', type: 'closetplay' };
  const AREAS = ['top', 'hang', 'fold', 'box', 'guard'];
  const WHO = ['엄마', '아빠', '동생', '할머니'];
  // 잘못 두었을 때 생기는 일
  const oops = (it, at) => {
    if (it.to === 'guard') return '방충제·제습제는 전용 자리에 두어야 옷장 전체를 지켜요.';
    if (at === 'guard') return '방충제·제습제 자리에는 옷을 두지 않아요.';
    if (it.to === 'top') return '계절이 지난 옷이 좋은 자리를 차지해서 지금 입는 옷을 꺼내기 불편해요.';
    if (at === 'top') return '지금 입는 옷이 높은 곳에 있어서 꺼낼 때마다 의자가 필요해요.';
    if (it.to === 'hang') return at === 'fold' ? '접힌 자국과 구김이 생겼어요.' : '좁은 칸에 눌려서 모양이 망가졌어요.';
    if (at === 'hang') return it.to === 'box' ? '작은 옷은 걸면 자꾸 떨어지고 짝을 잃어요.' : '옷걸이에 걸었더니 늘어나거나, 걸 필요 없는 옷이 자리를 차지해요.';
    if (it.to === 'box') return '작은 옷이 다른 옷 사이에 섞여서 찾기 어려워요.';
    return '큰 옷이 칸막이 상자에 구겨져 들어갔어요.';
  };
  // 옷 돌보기 의뢰: 답이 하나로 정해지는 상황만 골랐어요
  const CARE = {
    '얼룩 묻은 티셔츠': '밥 먹다가 티셔츠에 얼룩이 생겼어. 어떻게 하지?',
    '국물 튄 셔츠': '셔츠에 국물이 튀었어!',
    '땀이 밴 운동복': '운동하고 왔더니 운동복이 땀에 푹 젖었어.',
    '무릎이 해어진 바지': '바지 무릎이 해어졌어. 아직 더 입고 싶은데.',
    '찢어진 점퍼': '점퍼가 살짝 찢어졌어.',
    '단추가 떨어진 셔츠': '셔츠 단추가 떨어져 버렸어.',
    '작아진 깨끗한 티셔츠': '티셔츠가 작아졌어. 멀쩡한데 버려야 할까?',
    '작아진 청바지': '청바지가 작아졌는데 아직 깨끗해.',
    '커져서 못 입는 아빠의 셔츠': '커져서 못 입는 아빠의 셔츠가 있어. 버리긴 아까운데 어쩌지?'
  };
  const KEEP = [
    { e: '👕', n: '빨아서 뽀송한 티셔츠', to: 'keep', say: '빨래가 잘 말랐고 해어진 곳도 없어. 이제 어떻게 할까?', tip: '깨끗하고 멀쩡한 옷은 잘 개어 보관해요.' },
    { e: '👖', n: '깨끗한 새 바지', to: 'keep', say: '깨끗하고 몸에 잘 맞는 바지야. 내일 또 입을 거야.', tip: '깨끗하고 잘 맞는 옷은 손이 닿기 쉬운 곳에 보관해요.' }
  ];
  const CHOICES = [{ id: 'wash', e: '🧼', n: '세탁하기' }, { id: 'mend', e: '🧵', n: '수선하기' }, { id: 'reuse', e: '💡', n: '다르게 활용하기' }, { id: 'keep', e: '🗄️', n: '그대로 보관하기' }];
  let run = null;
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const mission = () => MISSIONS.find(m => m.id === 'closet');

  function newRun() {
    const r = resolveRound(mission().rounds[0]);
    const zones = r.zones.map(z => Object.assign({}, z)).concat([{ id: 'guard', e: '🛡️', name: '방충·제습 자리', desc: '벌레와 곰팡이를 막는 것', c: '#8f6be8' }]);
    const guard = mission().rounds[1].items.filter(o => o.to === 'in').map(o => Object.assign({}, o, { to: 'guard', hint: '' }));
    const items = shuffle(drawItems(r).concat(guard)).map((o, i) => Object.assign({}, o, { i, at: null }));
    return { season: r.season, zones, items, score: 0, combo: 0, maxCombo: 0, mistakes: 0, checks: 0, firstOk: 0, reqs: null, qi: 0, over: false };
  }
  const zoneOf = (R, id) => R.zones.find(z => z.id === id);
  const seasonText = R => (R.season === 'summer' ? '☀️ 지금은 여름' : '❄️ 지금은 겨울');
  function hud(R, sub) {
    return hudHtml(CM.title, `${seasonText(R)} · ${sub}`);
  }
  function bindPause(R) { $('#pause').onclick = () => { SFX.tap(); openMenu('play'); }; updHud(R); const l = $('#left'); if (l) l.remove(); }
  function zoneHtml(R, z, inner) {
    return `<div class="zone cl-zone cl-${z.id}" data-z="${z.id}" style="--zc:${z.c}" role="button" tabindex="0"><div class="cl-zh"><span>${icon(z.e)}</span><b>${esc(z.name)}</b><small>${esc(z.desc)}</small></div>${inner}</div>`;
  }

  const three = () => typeof R3 !== 'undefined' && R3.ok();

  /* ----- 입체 방 ----- */
  function room(R, ri, free) {
    R.m = mission(); R.ri = ri; R.free = free;
    R3.sortRound(R);
  }
  function panel(html, cls) {
    let p = $('#clPanel');
    if (!p) { p = document.createElement('div'); p.id = 'clPanel'; $('.screen').appendChild(p); }
    p.className = 'cl-over ' + (cls || ''); p.innerHTML = html; return p;
  }
  const walkUi = on => ['#stick', '#act'].forEach(q => { const el = $(q); if (el) el.classList.toggle('hide', !on); });
  function place3(R) {
    const round = { name: `${seasonText(R)} · ① 내 옷장 정리하기`, season: R.season, zones: R.zones };
    room(R, 0, { kind: 'place', round, items: R.items, tip: '내 옷장이에요! 옷을 주워서 지금 어디에 두면 편할지 골라 넣어요.', done: () => check3(R) });
    R.solve = solve3(R);
  }
  function solve3(R) {
    return wrongFirst => {
      R.items.filter(it => !it.at).forEach((it, k) => {
        const to = wrongFirst && k === 0 ? (it.to === 'hang' ? 'fold' : 'hang') : it.to, d = R3.debug;
        d.take(d.items.findIndex(x => x.o === it)); d.scrub(); d.put(to);
      });
    };
  }
  function check3(R) {
    const bad = R.items.filter(it => it.at !== it.to);
    score(R, bad);
    walkUi(false);
    panel(report(R, bad), 'report');
    setTip(bad.length ? 'bad' : 'ok', bad.length ? '왜 불편해지는지 읽어 봐요. 고쳐도 되고, 그대로 두고 지내 볼 수도 있어요.' : '⭕ 잘 정리했어요!');
    if (bad.length) $('#fix').onclick = () => { SFX.tap(); $('#clPanel').remove(); walkUi(true); R3.sortApi.takeBack(bad); R.solve = solve3(R); setTip('', '바닥에 다시 꺼냈어요. 알맞은 곳에 넣어 봐요.'); };
    $('#req').onclick = () => { SFX.tap(); makeRequests(R); R.qi = 0; find3(R); };
    R.solve = () => $('#req').click();
  }
  function find3(R) {
    const finds = R.reqs.filter(q => q.kind === 'find');
    let n = 0, tried = false, waiting = false;
    walkUi(true); panel('', 'say');
    const sub = $('#sub'); if (sub) sub.textContent = `${seasonText(R)} · ② 가족의 물건 찾기`;
    const ask = () => {
      const q = finds[n]; tried = false; waiting = false;
      panel(`<div class="cl-say"><span class="ce">${icon(q.it.e)}</span><p><b>${q.who}</b> 「${esc(q.it.n)}」 어디 있지? 찾아 줄래? <small>(${n + 1}/${finds.length})</small></p></div>`, 'say');
      setTip('', '내가 어디에 두었는지 기억해서 그 가구를 눌러요!');
    };
    const answer = id => {
      if (waiting) return;
      const q = finds[n];
      if (id !== q.it.at) { tried = true; addMiss(R); SFX.bad(); R3.sortApi.shake(); setTip('bad', '여기에는 없어요. 다시 생각해 봐요!'); updHud(R); return; }
      waiting = true; R3.sortApi.reveal(q.it);
      const right = q.it.at === q.it.to;
      if (!tried) R.score += right ? 150 : 80;
      SFX.ok(n + 1); updHud(R); setTip(right ? 'ok' : 'bad', right ? '⭕ 바로 꺼냈어요! ' + q.it.tip : `찾긴 했는데… ${oops(q.it, q.it.at)}`);
      later(right ? 2000 : 3200, () => { R3.sortApi.hide(q.it); n++; if (n < finds.length) ask(); else care3(R); });
    };
    R3.sortApi.find(answer);
    ask();
    R.solve = () => answer(finds[n].it.at);
  }
  function care3(R) {
    const list = R.reqs.filter(q => q.kind === 'care');
    const items = list.map(q => Object.assign({}, q.it, { to: q.it.to === 'keep' ? 'in' : q.it.to, who: q.who }));
    const base = mission().rounds[1];
    const zones = base.zones.map(z => (z.id === 'in' ? Object.assign({}, z, { name: '옷장 안', desc: '깨끗한 옷 보관' }) : z));
    const round = { name: `${seasonText(R)} · ③ 가족의 옷 돌보기`, season: R.season, zones };
    room(R, 1, { kind: 'care', round, items, tip: '가족의 옷을 주워서 어떻게 할지 알맞은 곳으로 보내요.', picked: o => setTip('', `${o.who}: 「${o.say || CARE[o.n]}」`), done: () => result(R) });
    R.solve = () => { const d = R3.debug, i = d.items.findIndex(x => !x.done); if (i >= 0) { d.take(i); d.scrub(); d.put(d.items[i].o.to); } };
  }

  function score(R, bad) {
    R.checks++;
    if (R.checks === 1) { // 점수와 도감은 처음 정리한 것으로 매겨요
      R.firstOk = R.items.length - bad.length; R.score += R.firstOk * 100;
      R.items.filter(it => it.at === it.to && it.to !== 'guard').forEach(it => DEX.add('closet', it.n));
    }
    if (bad.length) SFX.bad(); else SFX.win();
    updHud(R);
  }
  const report = (R, bad) => `<div class="cl-report">
        <h2>${bad.length ? `고치면 좋은 곳 ${bad.length}군데` : '완벽한 옷장이에요! 🎉'}</h2>
        <ul>${bad.map(it => `<li><span class="ce">${icon(it.e)}</span><div><b>${esc(it.n)}</b> : ${esc(zoneOf(R, it.at).name)} → <em>${esc(zoneOf(R, it.to).name)}</em><br>${esc(oops(it, it.at))}</div></li>`).join('') || '<li><span class="ce">✨</span><div>모든 옷이 알맞은 자리에 있어요. 어디에 두었는지 잘 기억해 두세요!</div></li>'}</ul>
      </div>
      <div class="row cl-row">${bad.length ? '<button class="btn alt" id="fix">✋ 다시 꺼내 고치기</button>' : ''}<button class="btn big" id="req">가족의 의뢰 받기 ▶</button></div>`;

  /* ① 내 옷장 정리하기 (평면) */
  function place(R) {
    let sel = null;
    const rest = R.items.filter(it => !it.at);
    screen('closetplay', hud(R, '① 내 옷장 정리하기') + `
      <div class="cl-tray">${rest.map(it => `<button class="card" data-i="${it.i}"><span class="ce">${icon(it.e)}</span><span class="cn">${esc(it.n)}</span></button>`).join('') || '<p class="cl-done">모두 넣었어요! 마음에 안 들면 옷을 눌러 다시 꺼낼 수 있어요.</p>'}</div>
      <div class="cl-closet">${AREAS.map(id => zoneHtml(R, zoneOf(R, id), `<div class="cl-in">${R.items.filter(it => it.at === id).map(it => `<button class="cl-got" data-i="${it.i}" aria-label="${esc(it.n)} 꺼내기">${icon(it.e)}<small>${esc(it.n)}</small></button>`).join('')}</div>`)).join('')}</div>
      <button class="btn big cl-go" id="chk"${rest.length ? ' disabled' : ''}>${rest.length ? `남은 물건 ${rest.length}개` : '다 넣었어요! 점검받기'}</button>`);
    bindPause(R);
    setTip('', '내 옷장이에요! 옷을 끌어다 놓거나, 옷을 고른 뒤 칸을 눌러요. 지금 어디에 두어야 편할까요?');
    const put = (i, zid) => { const it = R.items[i]; if (!it || it.at || !AREAS.includes(zid)) return; it.at = zid; SFX.pick(); place(R); };
    const select = i => { sel = sel === i ? null : i; SFX.tap(); $$('.cl-tray .card').forEach(c => c.classList.toggle('sel', +c.dataset.i === sel)); };
    $('.cl-tray').addEventListener('pointerdown', e => {
      const c = e.target.closest('.card'); if (!c || drag) return;
      drag = { card: c, i: +c.dataset.i, x: e.clientX, y: e.clientY, id: e.pointerId, moved: false, ghost: null, onDrop: put, onTap: select };
    });
    $('.cl-closet').addEventListener('click', e => {
      const got = e.target.closest('.cl-got');
      if (got) { R.items[+got.dataset.i].at = null; SFX.tap(); place(R); return; }
      const z = e.target.closest('.cl-zone'); if (!z) return;
      if (sel == null) { setTip('', '먼저 위에서 옷을 골라요.'); return; }
      put(sel, z.dataset.z);
    });
    $('#chk').onclick = () => { SFX.tap(); check(R); };
    R.solve = wrongFirst => {
      R.items.filter(it => !it.at).forEach((it, k) => { it.at = wrongFirst && k === 0 ? (it.to === 'hang' ? 'fold' : 'hang') : it.to; });
      place(R); $('#chk').click();
    };
  }

  /* ② 점검받기 */
  function check(R) {
    const bad = R.items.filter(it => it.at !== it.to);
    score(R, bad);
    screen('closetplay', hud(R, '② 점검받기') + report(R, bad));
    bindPause(R);
    setTip(bad.length ? 'bad' : 'ok', bad.length ? '왜 불편해지는지 읽어 봐요. 고쳐도 되고, 그대로 두고 지내 볼 수도 있어요.' : '⭕ 잘 정리했어요!');
    if (bad.length) $('#fix').onclick = () => { SFX.tap(); bad.forEach(it => { it.at = null; }); place(R); };
    $('#req').onclick = () => { SFX.tap(); makeRequests(R); request(R); };
    R.solve = () => $('#req').click();
  }

  /* ③ 가족의 의뢰: 물건 찾기 3번 + 옷 돌보기 3번 */
  function makeRequests(R) {
    const now = R.items.filter(it => it.to !== 'top' && it.to !== 'guard'); // 지금 쓸 옷만 찾아 달라고 해요
    const finds = shuffle(now).slice(0, 3).map(it => ({ kind: 'find', it, who: pick(WHO) }));
    const r2 = mission().rounds[1];
    const pool = drawItems(r2).filter(o => CARE[o.n]).map(o => Object.assign({ say: CARE[o.n] }, o));
    const care = shuffle(shuffle(pool).slice(0, 2).concat(pick(KEEP))).concat().map(o => ({ kind: 'care', it: o, who: pick(WHO) }));
    R.reqs = []; for (let i = 0; i < 3; i++) R.reqs.push(finds[i], care[i]);
    R.qi = 0;
  }
  function request(R) {
    const q = R.reqs[R.qi];
    if (!q) return result(R);
    let tried = false, done = false;
    const find = q.kind === 'find';
    const say = find ? `「${q.it.n}」 어디 있지? 찾아 줄래?` : q.it.say;
    screen('closetplay', hud(R, `③ 가족의 의뢰 ${R.qi + 1}/${R.reqs.length}`) + `
      <div class="cl-say"><span class="ce">${icon(q.it.e)}</span><p><b>${q.who}</b> ${esc(say)}</p></div>
      ${find ? `<div class="cl-closet closed">${AREAS.map(id => zoneHtml(R, zoneOf(R, id), '<div class="cl-in">🚪</div>')).join('')}</div>`
        : `<div class="cl-choices">${CHOICES.map(c => `<button class="btn alt" data-c="${c.id}"><span>${c.e}</span>${c.n}</button>`).join('')}</div>`}
      <button class="btn big cl-go hide" id="nx">다음 ▶</button>`);
    bindPause(R);
    setTip('', find ? '내가 어디에 두었는지 기억해서 그 칸을 눌러요!' : '어떻게 하면 좋을지 골라요.');
    const finish1 = (kind, text) => { done = true; setTip(kind, text); updHud(R); const nx = $('#nx'); nx.classList.remove('hide'); nx.onclick = () => { SFX.tap(); R.qi++; request(R); }; };
    const answer = id => {
      if (done) return;
      const good = find ? q.it.at : q.it.to, el = find ? $(`.cl-zone[data-z="${id}"]`) : $(`[data-c="${id}"]`);
      if (id !== good) {
        tried = true; addMiss(R); SFX.bad(); el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
        setTip('bad', find ? '여기에는 없어요. 다시 생각해 봐요!' : '❌ 다시 생각해 봐요!'); return;
      }
      el.classList.add('right'); SFX.ok(R.qi + 1);
      if (!find) {
        if (!tried) R.score += 150;
        DEX.add('closet', q.it.n); return finish1('ok', '⭕ ' + q.it.tip);
      }
      el.querySelector('.cl-in').innerHTML = `<span class="cl-found">${icon(q.it.e)}</span>`;
      const right = q.it.at === q.it.to;
      if (!tried) R.score += right ? 150 : 80;
      finish1(right ? 'ok' : 'bad', right ? '⭕ 바로 꺼냈어요! ' + q.it.tip : `찾긴 했는데… ${oops(q.it, q.it.at)}`);
    };
    if (find) $('.cl-closet').addEventListener('click', e => { const z = e.target.closest('.cl-zone'); if (z) answer(z.dataset.z); });
    else $('.cl-choices').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) answer(b.dataset.c); });
    R.solve = () => { answer(find ? q.it.at : q.it.to); $('#nx').click(); };
  }

  /* ④ 디지털 옷장 + 결과 */
  function result(R) {
    R.over = true;
    const best = (save.closet && save.closet.best) || 0, isBest = R.score > best;
    save.closet = { best: Math.max(best, R.score) }; store(); SFX.win();
    const groups = [['지금 걸어 두는 옷', 'hang'], ['개어 두는 옷', 'fold'], ['속옷·양말', 'box'], ['계절이 지난 옷', 'top']];
    screen('result', `<div class="card-big res cl-res">
      <h2>📱 나의 디지털 옷장</h2>
      <p>내가 가진 옷을 모아 보면 무엇이 있는지 쉽게 알 수 있어요.</p>
      <div class="cl-digital">${groups.map(g => { const l = R.items.filter(it => it.to === g[1]); return `<div><b>${g[0]} <em>${l.length}</em></b><p>${l.map(it => `<span title="${esc(it.n)}">${icon(it.e)}<small>${esc(it.n)}</small></span>`).join('')}</p></div>`; }).join('')}</div>
      <p class="r-line">점수 <b>${R.score}</b>${isBest ? ' <em>최고 기록!</em>' : ` · 최고 ${best}`} · 처음에 알맞게 둔 것 ${R.firstOk}/${R.items.length}</p>
      ${DEX.freshHtml()}
      <div class="row"><button class="btn alt" id="home">🏠 방으로</button><button class="btn big" id="again">↻ 다시 정리하기</button></div>
    </div>`);
    if (isBest) confetti();
    $('#again').onclick = () => { SFX.tap(); startCloset(); };
    $('#home').onclick = () => { SFX.tap(); showHub(); };
  }

  window.startCloset = function () {
    DEX.reset();
    run = newRun(); cur = { m: CM, st: run };
    if (three()) place3(run); else place(run);
  };
  window.showClosetIntro = function () {
    screen('intro', `<div class="card-big">
      <div class="ib-head"><span class="ib-e">👕</span><div><h2>나만의 옷장</h2><p>내 옷장은 내가 정리해요!</p></div></div>
      <ul class="rules"><li>① 옷을 원하는 칸에 넣어 정리해요. 판마다 계절이 달라져요.</li><li>② 점검을 받고, 왜 불편해지는지 알아봐요.</li><li>③ 가족이 옷을 찾거나 도움을 청해요. 내가 어디에 두었는지 기억해야 해요.</li><li>④ 내가 가진 옷을 디지털 옷장으로 모아 봐요.</li></ul>
      <div class="row"><button class="btn alt" id="back">← 방으로</button><button class="btn big" id="go">옷장 열기!</button></div>
    </div>`);
    $('#back').onclick = () => { SFX.tap(); showHub(); };
    $('#go').onclick = () => { SFX.tap(); startCloset(); };
  };
  // 점검용: 사람 대신 끝까지 (첫 옷은 일부러 틀리게 두어 점검·의뢰의 '불편' 경로도 지나가요)
  window.CLOSET = {
    get run() { return run; },
    async auto(wrong, onStep) {
      const sleep = ms => new Promise(r => setTimeout(r, ms)), R = run;
      for (let k = 0; k < 150 && run === R && !R.over; k++) { if (onStep) onStep(); R.solve(wrong !== false); await sleep(k < 2 ? 1500 : 250); }
    }
  };
})();

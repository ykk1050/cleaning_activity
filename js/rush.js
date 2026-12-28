/* 대청소 타임어택: 모든 미션의 짧은 과제가 섞여 나와요. 맞히면 시간이 늘고, 틀리면 줄어요.
   입체 방(rush3d.js)에서 하고, 입체가 안 되는 기기는 평면 화면으로 해요. */
(function () {
  const START = 90, PENALTY = 5;
  const RUSH_M = { id: 'rush', title: '대청소 타임어택', type: 'rush' };
  const DESK = { sort: 10, ox: 3, order: 1, quiz: 2, scrub: 2, fold: 2 }; // 나오는 비율
  let run = null;
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const live = R => run === R && !R.over && cur && cur.st === R;

  function head() {
    return hudHtml(RUSH_M.title, '빠르고 정확하게!') + `<div class="rush-time"><i id="rbar"></i><span id="rsec"></span></div>`;
  }
  function paint(R) {
    const bar = $('#rbar'); if (!bar) return;
    bar.style.width = (R.time / START * 100) + '%'; bar.classList.toggle('low', R.time <= 15);
    $('#rsec').textContent = `⏱ ${Math.ceil(R.time)}초`;
  }
  const three = () => !!(window.Rush3D && typeof R3 !== 'undefined' && R3.ok());
  function frame(R, body) {
    const bindPause = () => { $('#pause').onclick = () => { SFX.tap(); openMenu('play'); }; };
    if (three()) Rush3D.frame(head(), body, bindPause);
    else { screen('rush', head() + `<div class="rush-body">${body}</div>`); bindPause(); }
    updHud(R, `맞힌 것 ${R.done}`); paint(R);
  }

  // 맞힘·틀림 처리. 뒤로 갈수록 얻는 시간이 줄어서 언젠가는 끝나요.
  function right(R, tip, secs) {
    if (!live(R) || R.lock) return;
    R.lock = true; addScore(R); R.done++; SFX.ok(R.combo); if (three()) Rush3D.mood(true);
    const plus = Math.max(1, (secs || 3) - Math.floor(R.done / 12));
    R.time = Math.min(START, R.time + plus);
    updHud(R, `맞힌 것 ${R.done}`); paint(R); setTip('ok', `⭕ +${plus}초! ${tip || ''}`); R.wait = 0.9;
  }
  function wrong(R, tip) {
    if (!live(R) || R.lock) return;
    addMiss(R); SFX.bad(); if (three()) Rush3D.mood(false); R.time = Math.max(0, R.time - PENALTY);
    updHud(R); paint(R); setTip('bad', `❌ -${PENALTY}초! ${tip || ''}`);
  }

  /* ---------- 과제들 ---------- */
  function taskSort(R) {
    const rounds = [];
    MISSIONS.filter(m => m.type === 'sort' && m.id !== 'digital').forEach(m => m.rounds.forEach((r, ri) => { if (r.type !== 'fold') rounds.push({ m, r, ri }); }));
    let m, r, ri, it, rare = false, i = 0;
    do {
      if (Math.random() < 0.1) {
        const x = pick(DEX.RARE.filter(o => o.m !== 'digital')); m = MISSIONS.find(v => v.id === x.m); ri = x.ri; r = resolveRound(m.rounds[x.ri]); it = x; rare = true;
      } else {
        const c = pick(rounds); m = c.m; ri = c.ri; r = resolveRound(c.r); it = pick(drawItems(r)); rare = false;
      }
    } while (R.recent.includes(it.n) && ++i < 8);
    R.recent.push(it.n); if (R.recent.length > 12) R.recent.shift();
    const good = r.zones.find(z => z.id === it.to);
    const zones = shuffle([good].concat(shuffle(r.zones.filter(z => z !== good)).slice(0, 2)));
    const ctx = r.season ? `${r.season === 'summer' ? '☀️ 지금은 여름' : '❄️ 지금은 겨울'}` : r.today ? `${r.todayE || '📅'} 오늘은 ${r.today}` : '';
    let ready = !it.prep;
    const question = `<p class="rush-q">${rare ? '⭐ 드문 물건! ' : ''}${m.icon} 어디에 둘까요?${ctx ? ` <em>${esc(ctx)}</em>` : ''}</p>`;
    if (three()) {
      frame(R, '');
      const ask = `${rare ? '⭐ 드문 물건! ' : ''}${ctx ? ctx + ' · ' : ''}물건을 들고 알맞은 곳으로 옮겨요!${ready ? '' : ' (든 다음 한 번 더 눌러 손질)'}`;
      let view = null;
      const prep3 = () => { if (ready || R.lock) return; ready = true; SFX.prep(); view.prepped(); setTip('ok', '👍 ' + it.prep.done); };
      const choose3 = id => {
        if (R.lock) return;
        if (!ready) return wrong(R, `들고 있는 물건을 눌러 「${it.prep.label}」 먼저!`);
        if (id !== it.to) { view.nope(id); return wrong(R, it.hint || good.desc); }
        view.fly(id); DEX.add(m.id, it.n); right(R, it.tip, 6); // 걸어서 옮기는 시간만큼 더 줘요
      };
      view = Rush3D.sort({ mid: m.id, ri, it, zones, onPrep: prep3, onChoose: choose3 });
      setTip('', ask); R.at = id => view.screen(id); R.goal = it;
      R.solve = () => { prep3(); choose3(it.to); };
      return;
    }
    const cardHtml = () => `<span class="ce">${icon(ready && it.prep ? it.prep.e || it.e : it.e)}</span><span class="cn">${esc(ready && it.prep ? it.prep.n || it.n : it.n)}</span>${ready ? '' : `<span class="cp">👆 ${esc(it.prep.label)}</span>`}`;
    frame(R, question + `
      <button class="card rush-card${rare ? ' rare' : ''}" id="rcard">${cardHtml()}</button>
      <div class="rush-zones">${zones.map(z => `<button class="zone" data-z="${z.id}" style="--zc:${z.c}"><span class="ze">${icon(z.e)}</span><b>${esc(z.name)}</b><small>${esc(z.desc)}</small></button>`).join('')}</div>`);
    setTip('', ready ? '알맞은 곳을 눌러요!' : '먼저 물건을 눌러 손질해요!');
    const prep = () => { if (ready || R.lock) return; ready = true; SFX.prep(); $('#rcard').innerHTML = cardHtml(); setTip('ok', '👍 ' + it.prep.done); };
    const choose = id => {
      if (R.lock) return;
      if (!ready) return wrong(R, `먼저 물건을 눌러 「${it.prep.label}」를 해요.`);
      if (id !== it.to) return wrong(R, it.hint || good.desc);
      DEX.add(m.id, it.n); right(R, it.tip, 3);
    };
    $('#rcard').onclick = prep;
    $('.rush-zones').addEventListener('click', e => { const b = e.target.closest('[data-z]'); if (b) choose(b.dataset.z); });
    R.solve = () => { prep(); choose(it.to); };
  }

  function taskOx(R) {
    const q = pick(BOSS_Q);
    frame(R, `<p class="rush-q">○× 퀴즈</p><div class="qcard"><h3>${esc(q.q)}</h3></div>
      <div class="ox"><button class="oxb o" data-a="1" aria-label="맞아요">○</button><button class="oxb x" data-a="0" aria-label="틀려요">×</button></div>`);
    setTip('', '맞으면 ○, 틀리면 ×!');
    // 둘 중 하나라 다시 고르게 하면 답이 뻔해져서, 틀려도 다음 문제로 넘어가요
    const choose = a => { if (R.lock) return; if (a === q.a) right(R, q.tip, 3); else { wrong(R, q.tip); R.lock = true; R.wait = 1.8; } };
    $('.ox').addEventListener('click', e => { const b = e.target.closest('.oxb'); if (b) choose(b.dataset.a === '1'); });
    R.solve = () => choose(q.a);
  }

  function choiceTask(R, title, question, opts, ok, tip) {
    frame(R, `<p class="rush-q">${title}</p><div class="qcard"><h3>${esc(question)}</h3></div>
      <div class="qans">${opts.map((a, i) => `<button class="btn alt qa" data-i="${i}">${esc(a)}</button>`).join('')}</div>`);
    setTip('', '알맞은 답을 골라요!');
    const choose = i => {
      if (R.lock) return;
      if (i === ok) return right(R, tip, 3);
      const b = $(`.qa[data-i="${i}"]`); if (b.disabled) return; b.disabled = true; b.classList.add('wrong'); wrong(R);
    };
    $('.qans').addEventListener('click', e => { const b = e.target.closest('.qa'); if (b) choose(+b.dataset.i); });
    R.solve = () => choose(ok);
  }
  function taskOrder(R) {
    const o = MISSIONS.find(m => m.id === 'clean').order, i = Math.floor(Math.random() * (o.length - 1)), next = o[i + 1];
    const opts = shuffle([next].concat(shuffle(o.filter((v, k) => k !== i && k !== i + 1)).slice(0, 2)));
    choiceTask(R, '🧹 청소 순서', `「${o[i].n}」 바로 다음에 할 일은?`, opts.map(v => v.n), opts.indexOf(next), next.n + '!');
  }
  function taskQuiz(R) {
    const q = pick(MISSIONS.find(m => m.id === 'clean').quiz);
    choiceTask(R, '🌬️ 청소 퀴즈', q.q, q.a, q.ok, q.tip);
  }

  function taskScrub(R) {
    if (three()) {
      frame(R, '');
      const view = Rush3D.scrub(() => right(R, '반짝반짝!', 4));
      setTip('', '🧽 바닥 얼룩을 손가락으로 쓱쓱 문질러요! (톡톡 눌러도 돼요)');
      R.solve = () => view.solve();
      R.spot = () => view.screen();
      return;
    }
    let left = 4, down = false, last = 0;
    const dust = Array.from({ length: left }, (v, i) => `<i class="dust" data-hp="4" style="left:${(8 + i * 23 + Math.random() * 5).toFixed(1)}%;top:${(15 + Math.random() * 45).toFixed(1)}%"><b></b><b></b></i>`).join('');
    frame(R, `<p class="rush-q">🧽 먼지를 닦아요!</p><div class="stage floor rush-floor" id="floor">${dust}</div>`);
    setTip('', '손가락으로 쓱쓱 문질러요! (톡톡 눌러도 돼요)');
    const floor = $('#floor');
    function hit(el, n) {
      if (R.lock || !el || !el.classList.contains('dust') || el.dataset.gone) return;
      const hp = +el.dataset.hp - n; el.dataset.hp = hp;
      el.style.opacity = Math.max(0.25, hp / 4); el.style.transform = `scale(${0.6 + Math.max(0, hp) / 10})`;
      if (hp > 0) return SFX.tone(300 + Math.random() * 200, 0.04, 'triangle', 0.05);
      el.dataset.gone = '1'; el.classList.add('poof'); setTimeout(() => el.remove(), 250);
      if (--left === 0) right(R, '반짝반짝!', 4);
    }
    const at = e => { const el = document.elementFromPoint(e.clientX, e.clientY); return el && el.closest ? el.closest('.dust') : null; };
    floor.addEventListener('pointerdown', e => { down = true; hit(at(e), 2); });
    floor.addEventListener('pointermove', e => { if (!down) return; const now = Date.now(); if (now - last < 45) return; last = now; hit(at(e), 1); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(v => floor.addEventListener(v, () => { down = false; }));
    R.solve = () => $$('.dust', floor).forEach(d => hit(d, 4));
  }

  function taskFold(R) {
    R.folding = true;
    foldRound({ get score() { return R.score; }, set score(v) { R.score = v; }, m: RUSH_M, ri: 0 }, {
      head: head(),
      done: () => { if (!live(R)) return; R.folding = false; right(R, '반듯하게 갰어요!', 10); }
    });
    updHud(R, `맞힌 것 ${R.done}`); paint(R);
    R.solve = () => window.FOLD.auto();
  }

  const TASKS = { sort: taskSort, ox: taskOx, order: taskOrder, quiz: taskQuiz, scrub: taskScrub, fold: taskFold };
  function next(R) {
    const bag = [];
    Object.keys(DESK).forEach(k => {
      if (k !== 'sort' && (k === R.last || R.n < 2)) return; // 처음 두 번은 물건 정리, 같은 놀이는 연달아 안 나와요
      for (let i = 0; i < DESK[k]; i++) bag.push(k);
    });
    const k = R.force || pick(bag);
    R.last = k; R.n++; R.lock = false; R.folding = false; R.wait = 0;
    TASKS[k](R);
  }

  function end(R) {
    R.over = true;
    const best = (save.rush && save.rush.best) || 0, isBest = R.score > best;
    save.rush = { best: Math.max(best, R.score) }; store(); SFX.win();
    screen('result', `<div class="card-big res">
      <h2>${isBest ? '새 기록! 🎉' : '시간 끝! ⏱'}</h2>
      <p class="r-line">점수 <b>${R.score}</b>${isBest ? ' <em>최고 기록!</em>' : ` · 최고 ${best}`}</p>
      <p class="r-line">맞힌 것 ${R.done}개 · 실수 ${R.mistakes}번 · 가장 긴 연속 ${R.maxCombo}번</p>
      ${DEX.freshHtml()}
      <div class="row"><button class="btn alt" id="home">🏠 방으로</button><button class="btn alt" id="book">📖 도감</button><button class="btn big" id="again">↻ 한 판 더!</button></div>
    </div>`);
    if (isBest) confetti();
    $('#again').onclick = () => { SFX.tap(); startRush(); };
    $('#book').onclick = () => { SFX.tap(); DEX.show(); };
    $('#home').onclick = () => { SFX.tap(); showHub(); };
  }

  // 시간은 여기 한 곳에서만 흘러요: 일시정지 창이 떠 있거나 화면이 가려지면 멈추고, 화면을 나가면 끝나요
  function clock(R) {
    let t0 = performance.now();
    const id = setInterval(() => {
      const now = performance.now(), dt = Math.min(0.3, (now - t0) / 1000); t0 = now;
      if (!live(R)) return clearInterval(id);
      if (document.hidden || $('#ov')) return;
      if (R.wait > 0) { R.wait -= dt; if (R.wait <= 0 && R.time > 0) next(R); return; } // 답을 읽는 동안은 시간을 세지 않아요
      R.time = Math.max(0, R.time - dt); paint(R);
      if (R.time <= 0) { clearInterval(id); end(R); }
    }, 100);
  }

  window.startRush = function () {
    DEX.reset();
    run = { time: START, score: 0, combo: 0, maxCombo: 0, mistakes: 0, done: 0, n: 0, last: '', recent: [], lock: false, wait: 0, over: false };
    cur = { m: RUSH_M, st: run };
    next(run); clock(run);
  };
  window.showRushIntro = function () {
    const best = (save.rush && save.rush.best) || 0;
    screen('intro', `<div class="card-big">
      <div class="ib-head"><span class="ib-e">⏱️</span><div><h2>대청소 타임어택</h2><p>${best ? `내 최고 기록 ${best}점` : '모든 미션이 섞여 나와요!'}</p></div></div>
      <ul class="rules"><li>물건 정리, ○× 퀴즈, 얼룩 닦기, 옷 개기가 무작위로 나와요.</li><li>맞히면 시간이 늘고, 틀리면 ${PENALTY}초가 줄어요.</li><li>시작 시간은 ${START}초예요. 뒤로 갈수록 늘어나는 시간이 줄어요.</li><li>⭐ 드문 물건을 만나면 도감에 모아 보세요.</li></ul>
      <div class="row"><button class="btn alt" id="back">← 방으로</button><button class="btn big" id="go">시작!</button></div>
    </div>`);
    $('#back').onclick = () => { SFX.tap(); showHub(); };
    $('#go').onclick = () => { SFX.tap(); startRush(); };
  };
  // 점검용
  window.RUSH = {
    get run() { return run; },
    force(k) { run.force = k; },
    async auto(n) {
      const sleep = ms => new Promise(r => setTimeout(r, ms)), R = run;
      let tries = 0;
      while (live(R) && R.done < n && tries++ < 400) { if (!R.lock && !(R.wait > 0)) await R.solve(); await sleep(200); }
      if (live(R)) { R.wait = 0; R.time = 0.05; }
      await sleep(400);
    }
  };
})();

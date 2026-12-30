/* 대청소 타임어택: 모든 미션의 짧은 과제가 섞여 나와요. 맞히면 시간이 늘고, 틀리면 줄어요.
   입체 방(rush3d.js)에서 하고, 입체가 안 되는 기기는 평면 화면으로 해요. */
(function () {
  const START = 90, PENALTY = 5;
  const RUSH_M = { id: 'rush', title: '대청소 타임어택', type: 'rush' };
  const DESK = { sort: 10, ox: 3, tablet: 2, clean: 2, fold: 2 }; // 나오는 비율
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

  /* ---------- 과제들 ----------
     물건 정리·태블릿·청소·옷 개기는 미션 화면을 그대로 불러 써요. 손질과 손동작을 줄이지 않아요. */
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  function remember(R, n) { R.recent.push(n); if (R.recent.length > 12) R.recent.shift(); }
  // 미션 화면이 타임어택에 알려 주는 것들
  function hooks(R, o) {
    const n = R.n, now = () => live(R) && R.n === n; // 지난 과제가 늦게 보내는 알림은 버려요
    return Object.assign({
      st: R, head: head(),
      hud() { if (now()) { updHud(R, `맞힌 것 ${R.done}`); paint(R); } },
      // 손질·청소 한 단계를 마칠 때마다 시간을 더해서, 과정이 길어도 손해가 없게 해요
      step(sec) { if (now()) { R.time = Math.min(START, R.time + Math.max(1, (sec || 5) - Math.floor(R.done / 12))); paint(R); } }, // 뒤로 갈수록 줄어요
      miss(text) { if (now()) wrong(R, text); }
    }, o);
  }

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
    remember(R, it.n);
    const h = hooks(R, {
      round: r, items: [it], look: rare && three() ? { make: Rush3D.rareLook(it.n) } : null,
      tip: `${rare ? '⭐ 드문 물건! ' : ''}${m.icon} 「${it.n}」 — ${it.prep ? '손질하고 ' : ''}알맞은 곳에 두어요!`,
      done: tip => right(R, tip, 6)
    });
    const st = { m, ri, combo: 0, rush: h };
    if (three()) {
      R3.sortRound(st);
      const d = R3.debug;
      R.solve = () => { if (!d.held) { d.take(0); d.scrub(); } d.put(it.to); };
    } else { sortRound(st); R.solve = () => h.solve(); }
    h.hud(); R.goal = it;
  }

  function taskTablet(R) {
    const m = MISSIONS.find(v => v.id === 'digital'), pool = m.rounds[0].items.concat(DEX.RARE.filter(o => o.m === m.id));
    // 앱 두 개와 사진·영상 두 개를 한 번에 정리해요
    const two = app => shuffle(pool.filter(o => /앱$/.test(o.n) === app)).sort((a, b) => R.recent.includes(a.n) - R.recent.includes(b.n)).slice(0, 2);
    const items = two(true).concat(two(false)); items.forEach(o => remember(R, o.n));
    const h = hooks(R, {
      items, tip: '📱 앱은 꾹 눌러 폴더나 「삭제」로 끌고, 사진·영상은 갤러리에서 골라 앨범에 넣거나 지워요!',
      done: tip => right(R, tip, 6)
    });
    startTablet(m, h); R.goal = items[0];
    R.solve = () => window.TABLET.auto();
  }

  function taskClean(R) {
    const m = MISSIONS.find(v => v.id === 'clean'), h = hooks(R, { done: tip => right(R, tip, 10) });
    R.cleaned = R.n;
    if (three()) {
      R3.clean(m, h);
      const d = R3.debug;
      R.solve = async () => { for (let g = 0; g < 500 && live(R) && !R.lock && R3.debug === d; g++) { const s = d.next(); await sleep(s === 'wait' || s === 'quiz' ? 300 : 120); } };
    } else {
      startClean(m, h);
      R.solve = async () => {
        for (let k = 0; k < m.order.length; k++) { const b = $(`.ocard[data-k="${k}"]`); if (b) b.click(); await sleep(60); }
        await sleep(1700);
        for (const d of $$('.dust')) { for (let k = 0; k < 3; k++) d.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: d.getBoundingClientRect().left + d.offsetWidth / 2, clientY: d.getBoundingClientRect().top + d.offsetHeight / 2 })); }
        await sleep(1500);
        for (const q of (m.qz || m.quiz)) { const b = $(`.qa[data-i="${q.ok}"]`); if (b) b.click(); await sleep(1700); }
      };
    }
    h.hud();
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

  function taskFold(R) {
    R.folding = true;
    foldRound({ get score() { return R.score; }, set score(v) { R.score = v; }, m: RUSH_M, ri: 0 }, {
      head: head(),
      done: () => { if (!live(R)) return; R.folding = false; right(R, '반듯하게 갰어요!', 10); }
    });
    updHud(R, `맞힌 것 ${R.done}`); paint(R);
    R.solve = () => window.FOLD.auto();
  }

  const TASKS = { sort: taskSort, ox: taskOx, tablet: taskTablet, clean: taskClean, fold: taskFold };
  function next(R) {
    const bag = [];
    Object.keys(DESK).forEach(k => {
      if (k !== 'sort' && (k === R.last || R.n < 2)) return; // 처음 두 번은 물건 정리, 같은 놀이는 연달아 안 나와요
      if (k === 'clean' && R.cleaned && R.n - R.cleaned < 8) return; // 긴 청소는 가끔만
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
      <ul class="rules"><li>물건 정리, 태블릿 정리, 청소, 옷 개기, ○× 퀴즈가 무작위로 나와요.</li><li>손질도 청소도 미션에서 하던 그대로 해요.</li><li>맞히거나 한 단계를 마치면 시간이 늘고, 틀리면 ${PENALTY}초가 줄어요.</li><li>시작 시간은 ${START}초예요. 뒤로 갈수록 늘어나는 시간이 줄어요.</li><li>⭐ 드문 물건을 만나면 도감에 모아 보세요.</li></ul>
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

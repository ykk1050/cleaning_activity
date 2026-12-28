/* 전용 점검 봇: 게임 페이지에서 불러 window.tidyBot() 을 실행하면
   모든 미션과 먼지 대왕 결전을 끝까지 해 보고, 화면 밖으로 넘친 곳을 찾아 알려 줍니다.
   입체(3D) 화면은 R3.debug 손잡이로, 2D 대체 화면은 화면 요소를 눌러서 진행합니다.
   (게임에는 포함되지 않는 점검용 파일) */
window.tidyBot = async function () {
  const log = [], sleep = ms => new Promise(r => setTimeout(r, ms));
  const q = s => document.querySelector(s);
  const until = async (fn, ms) => { const t = Date.now(); while (Date.now() - t < ms) { if (fn()) return true; await sleep(150); } return false; };
  const over = () => [...document.querySelectorAll('#app *')].filter(e => {
    if (e.closest('.confetti,.deco,svg,.r3d-view,.hide,.tb-drop,.tb-shots,.card-big.res')) return false;
    const r = e.getBoundingClientRect();
    return r.width > 0 && (r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.left < -1 || r.top < -1);
  }).slice(0, 3).map(e => e.className || e.tagName).join('|');
  const small = () => [...document.querySelectorAll('#app button, #app a')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.width < 43.5 || r.height < 43.5); }).slice(0, 3).map(e => (e.className || e.tagName) + ':' + Math.round(e.getBoundingClientRect().height)).join('|');
  const check = name => { const o = over(); if (o) log.push('넘침 ' + name + ': ' + o); const s = small(); if (s) log.push('작은 버튼 ' + name + ': ' + s); };
  const ptr = (el, type, target) => { const r = el.getBoundingClientRect(); (target || el).dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 7, pointerType: 'touch', clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 })); };
  const tap = el => { ptr(el, 'pointerdown'); ptr(el, 'pointerup', window); };
  // 2D 화면은 이번 판에 뽑힌 물건(여분·계절에 따라 바뀜)을 알아야 해요
  let drawn = []; const draw0 = window.drawItems; window.drawItems = r => (drawn = draw0(r));
  showTitle(); check('title');
  for (const m of MISSIONS) {
    showHub(); check('hub');
    showIntro(m); check('intro ' + m.id); q('#go').click();
    await until(() => q('.tablet') || q('.r3d') || q('.card') || q('.result'), 4000); await sleep(300);
    if (q('.tablet')) { check('tablet home'); await TABLET.auto(() => check('tablet')); await until(() => q('.result'), 5000); }
    else if (q('.r3d') && m.type === 'clean') {
      check('clean3d');
      for (let g = 0; g < 500 && !q('.result'); g++) { const s = R3.debug.next(); if (s === 'quiz') check('clean3d quiz'); await sleep(s === 'wait' || s === 'quiz' ? 300 : 120); }
      await until(() => q('.result'), 9000);
    } else if (q('.r3d')) {
      for (let ri = 0; ri < m.rounds.length; ri++) {
        if (m.rounds[ri].type === 'fold') { await until(() => window.FOLD && FOLD.active, 6000); check(m.id + ' fold'); await FOLD.auto(); await until(() => q('.result'), 9000); break; }
        const d = R3.debug; check(m.id + ' 3d ' + ri);
        for (let i = 0; i < d.items.length; i++) { d.take(i); if (i === 0) { await sleep(150); check(m.id + ' 3d held'); } d.scrub(); d.put(d.items[i].o.to); await sleep(60); }
        await until(() => q('.result') || R3.debug !== d, 9000);
      }
    } else if (m.type === 'sort') {
      for (let ri = 0; ri < m.rounds.length; ri++) {
        if (m.rounds[ri].type === 'fold') { await until(() => window.FOLD && FOLD.active, 6000); check(m.id + ' fold'); await FOLD.auto(); await until(() => q('.result'), 9000); break; }
        check(m.id + ' ' + ri);
        const r = m.rounds[ri];
        for (let guard = 0; guard < 60; guard++) {
          const c = q('.card:not(.gone)'); if (!c) break;
          const name = c.querySelector('.cn').textContent;
          const it = drawn.find(x => x.n === name || (x.prep && x.prep.n === name));
          if (c.querySelector('.cp:not(.okp)')) { tap(c); await sleep(40); }
          if (!c.classList.contains('sel')) { tap(c); await sleep(40); }
          q(`.zone[data-z="${it.to}"]`).click(); await sleep(300);
        }
        check(m.id + ' ' + ri + ' end');
        await sleep(1500);
      }
    } else {
      check('clean order');
      for (let k = 0; k < m.order.length; k++) { q(`.ocard[data-k="${k}"]`).click(); await sleep(80); }
      await sleep(1700); check('clean scrub');
      for (let g = 0; g < 80 && q('.dust'); g++) { const d = q('.dust:not([data-gone])'); if (!d) break; ptr(d, 'pointerdown'); await sleep(30); }
      await sleep(1500);
      for (const z of (m.qz || m.quiz)) { check('clean quiz'); q(`.qa[data-i="${z.ok}"]`).click(); await sleep(1700); }
    }
    if (!q('.result')) { log.push('결과 화면이 안 나옴: ' + m.id); continue; }
    check('result ' + m.id);
  }
  // 도감은 위의 미션만으로도 채워져야 해요 (입체 화면 포함)
  if (DEX.count() < 20) log.push('도감이 잘 안 쌓임: ' + DEX.count());
  // 타임어택: 과제 종류마다 한 번씩, 그다음 끝까지
  showHub(); showRushIntro(); check('rush intro'); q('#go').click();
  for (const k of ['ox', 'order', 'quiz', 'scrub', 'fold', 'sort']) {
    const R = RUSH.run; RUSH.force(k); R.wait = 0.01; await until(() => R.last === k && !R.wait || R.wait <= 0, 3000); await sleep(300);
    check('rush ' + k); const b = R.done; await R.solve(); await sleep(200); if (R.done !== b + 1) log.push('타임어택 과제 실패: ' + k); RUSH.force(null);
  }
  await RUSH.auto(10); if (!q('.result')) log.push('타임어택 결과 화면이 안 나옴'); else check('rush result');
  DEX.show(); check('dex');
  // 나만의 옷장: 첫 옷을 일부러 틀리게 두고 끝까지
  showHub(); showClosetIntro(); check('closet intro'); q('#go').click(); check('closet place');
  await CLOSET.auto(true, () => check('closet play')); await sleep(200); if (!q('.cl-digital')) log.push('나만의 옷장 결과 화면이 안 나옴'); else check('closet result');
  showHub(); check('hub cleared');
  showBossIntro(); check('boss intro'); q('#go').click();
  for (let g = 0; g < 30 && !q('.result'); g++) {
    check('boss');
    const t = q('.qcard h3').textContent, z = BOSS_Q.find(x => x.q === t);
    q(`.oxb[data-a="${z.a ? 1 : 0}"]`).click(); await sleep(60); check('boss answered'); q('#nx').click(); await sleep(60);
    if (R3.debug && R3.debug.kind === 'boss' && R3.debug.st.hp <= 0) { await until(() => q('.result'), 6000); break; }
  }
  if (!q('.result')) log.push('보스 결과 화면이 안 나옴'); else check('boss result');
  showHub(); check('hub final');
  return { size: innerWidth + 'x' + innerHeight, mode: R3.ok() ? '3D' : '2D', stars: totalStars(), boss: save.boss, problems: [...new Set(log)] };
};

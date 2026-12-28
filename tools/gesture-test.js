/* 손동작 점검: 작업대(떼기·따르기·헹구기·접기·돌리기)를 사람처럼 포인터로 끌어서 한 단계씩 해 봐요.
   작업대 안내 손이 가리키는 길(info().path)을 그대로 따라가요. 판정 함수를 직접 부르지 않아요.
   사용: 정리 미션을 연 뒤 이 파일을 불러오고 `await gestureTest()` 를 실행해요. */
window.gestureTest = async function (only) {
  const sleep = ms => new Promise(r => setTimeout(r, ms)), out = [], d = R3.debug, view = document.querySelector('.r3d-view');
  const ev = (t, x, y) => view.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 9, pointerType: 'touch', clientX: x, clientY: y, buttons: 1 }));
  async function work(name) {
    const log = []; let tries = 0, lastI = -1;
    while (d.bench && tries < 40) {
      const q = d.bench.info(); if (!q || q.busy) { await sleep(60); continue; }
      if (q.i !== lastI) { if (lastI >= 0) log.push(tries); lastI = q.i; tries = 0; await sleep(500); continue; }
      tries++; const a = q.path[0], b = q.path[1] || a, me = d.bench;
      ev('pointerdown', a.x, a.y);
      for (let k = 1; k <= 14; k++) { ev('pointermove', a.x + (b.x - a.x) * k / 14, a.y + (b.y - a.y) * k / 14); await sleep(16); }
      if (q.mode === 'hold') for (let k = 0; k < 60 && d.bench === me; k++) { const z = me.info(); if (!z || z.i !== q.i || z.busy) break; await sleep(80); }
      ev('pointerup', b.x, b.y); await sleep(120);
    }
    out.push(`${name}: ${d.bench ? `실패 (단계 ${lastI + 1}: ${d.bench.info().text} ${Math.round(d.bench.info().v * 100)}%)` : '완료'} [${log.concat(tries).join(',')}]`);
    if (d.bench) d.bench.auto();
  }
  for (let i = 0; i < d.items.length; i++) {
    const it = d.items[i]; if (it.done || (only && !only.includes(it.o.n))) continue;
    d.take(i); await sleep(60);
    if (d.bench) await work(it.o.n); else d.scrub();
    d.start(it.o.to === 'guard' ? 'top' : it.o.to); await sleep(60);
    if (d.bench) await work(it.o.n + ' 넣기');
    await sleep(700);
  }
  return out;
};
/* 화면 사진용: 지금 열린 작업대에서 앞 단계는 사람처럼 끝내고, step번째 단계는 frac만큼만 하고 손을 댄 채 멈춰요. */
window.gesturePeek = async function (step, frac) {
  const sleep = ms => new Promise(r => setTimeout(r, ms)), view = document.querySelector('.r3d-view');
  const ev = (t, x, y) => view.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 9, pointerType: 'touch', clientX: x, clientY: y, buttons: 1 }));
  for (let n = 0; n < 60; n++) {
    const b = R3.debug.bench; if (!b) return 'closed'; const q = b.info();
    if (q.busy) { await sleep(60); n--; continue; }
    const last = q.i >= step && q.path.length > 1, f = last ? frac : 1, a = q.path[0], c = q.path[1] || a;
    await sleep(450); const p = b.info(); if (p.busy || p.i !== q.i) continue; void p;
    ev('pointerdown', a.x, a.y); for (let k = 1; k <= 12; k++) { ev('pointermove', a.x + (c.x - a.x) * f * k / 12, a.y + (c.y - a.y) * f * k / 12); await sleep(16); }
    if (last) { await sleep(q.mode === 'hold' ? 700 : 100); return b.info(); }
    if (q.mode === 'hold') for (let k = 0; k < 60 && b.info() && b.info().i === q.i && !b.info().busy; k++) await sleep(80);
    ev('pointerup', c.x, c.y); await sleep(100);
  }
};

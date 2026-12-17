/* 손질 동작 점검: 현재 열린 정리 미션(3D)의 손질 물건을 사람처럼 문지르기·흔들기·톡톡·꾹·끌기로 하나씩 해 봐요.
   사용: 정리 미션을 연 뒤 이 파일을 불러오고 `await gestureTest()` 를 실행해요. */
window.gestureTest = async function () {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const view = document.querySelector('.r3d-view'), d = R3.debug, out = [];
  const ev = (el, t, x, y) => el.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 9, pointerType: 'touch', clientX: x, clientY: y, buttons: 1 }));
  for (let i = 0; i < d.items.length; i++) {
    const it = d.items[i]; if (!it.o.prep || it.done) continue;
    if (d.held) break;
    d.take(i); await sleep(500);
    let info = d.prepInfo(); if (!info) { out.push(it.o.n + ': 손질 시작 안 됨'); continue; }
    const t = info.t, c = { x: info.x, y: info.y }, M = info.min;
    if (t === 'pull' || t === 'drop') {
      for (const el of [...document.querySelectorAll('.r3d-chip')]) {
        const r = el.getBoundingClientRect(), x0 = r.left + r.width / 2, y0 = r.top + r.height / 2;
        const tx = t === 'pull' ? c.x + (x0 >= c.x ? 1 : -1) * M * 0.5 : c.x, ty = t === 'pull' ? c.y : c.y;
        ev(el, 'pointerdown', x0, y0);
        for (let k = 1; k <= 12; k++) { ev(el, 'pointermove', x0 + (tx - x0) * k / 12, y0 + (ty - y0) * k / 12); await sleep(16); }
        ev(el, 'pointerup', tx, ty); await sleep(80);
      }
    } else if (t === 'wipe') {
      ev(view, 'pointerdown', c.x, c.y);
      for (let k = 0; k < 160 && d.prepInfo(); k++) { ev(view, 'pointermove', c.x + Math.sin(k * 0.9) * M * 0.12, c.y + Math.cos(k * 0.5) * M * 0.05); await sleep(12); }
      ev(view, 'pointerup', c.x, c.y);
    } else if (t === 'shake') {
      ev(view, 'pointerdown', c.x, c.y);
      for (let k = 0; k < 120 && d.prepInfo(); k++) { ev(view, 'pointermove', c.x + (Math.floor(k / 4) % 2 ? 1 : -1) * M * 0.14 * ((k % 4) / 3 - 0.5) * 2 + (Math.floor(k / 4) % 2 ? 1 : -1) * M * 0.0, c.y); await sleep(14); }
      ev(view, 'pointerup', c.x, c.y);
    } else if (t === 'tap') {
      for (let k = 0; k < 12 && d.prepInfo(); k++) { ev(view, 'pointerdown', c.x, c.y); ev(view, 'pointerup', c.x, c.y); await sleep(60); }
    } else if (t === 'press') {
      ev(view, 'pointerdown', c.x, c.y);
      await sleep(700); const mid = d.prepInfo();
      ev(view, 'pointerup', c.x, c.y); await sleep(700); const back = d.prepInfo();
      out.push('  (누르는 중 ' + Math.round((mid ? mid.v : 1) * 100) + '% → 떼고 0.7초 뒤 ' + Math.round((back ? back.v : 1) * 100) + '%)');
      ev(view, 'pointerdown', c.x, c.y);
      for (let k = 0; k < 60 && d.prepInfo(); k++) await sleep(100);
      ev(view, 'pointerup', c.x, c.y);
    } else if (t === 'hold') {
      ev(view, 'pointerdown', c.x, c.y);
      for (let k = 0; k < 60 && d.prepInfo(); k++) await sleep(100);
      ev(view, 'pointerup', c.x, c.y);
    }
    await sleep(200);
    const left = d.prepInfo();
    out.push(`${it.o.n} [${t}]: ${left ? '실패(진행 ' + Math.round(left.v * 100) + '%)' : '완료'}`);
    if (left) d.scrub();
    d.put(it.o.to); await sleep(900);
  }
  return out;
};

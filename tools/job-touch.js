/* 의뢰 터치 점검: 내부 손잡이 대신 화면을 누르고 끄는 신호만으로 청소 일을 해 봐요.
   window.jobTouch(의뢰 번호, true, 방 번호) → 일부러 나쁜 순서(먼저 쓸고 나중에 먼지 떨기)로. (게임에는 포함되지 않는 점검용 파일) */
window.jobTouch = async function (idx, badOrder, area = 0) {
  const log = [], sleep = ms => new Promise(r => setTimeout(r, ms)), until = async (f, ms = 7000) => { const t = Date.now(); while (Date.now() - t < ms) { if (f()) return true; await sleep(60); } return false; };
  const J = area ? Object.assign({}, JOBS[idx], { areas: [JOBS[idx].areas[area]] }) : JOBS[idx]; JOB.start(J); await sleep(500);
  const d = R3.debug, X = d.ext, C = X.C, view = document.querySelector('#view');
  const ev = (t, c) => view.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 5, pointerType: 'touch', clientX: c.x, clientY: c.y }));
  const tap = (x, y, z) => { const c = X.screen(x, y, z), e = document.elementFromPoint(c.x, c.y); if (e && e !== view && !view.contains(e)) log.push('가려진 자리: ' + (e.id || e.className)); ev('pointerdown', c); ev('pointerup', c); };
  const go = async (name, f, done) => { for (let k = 0; k < 4; k++) { f(); if (await until(done, 3500)) return k && log.push(name + ': ' + (k + 1) + '번 만에 됨'); } log.push('안 됨: ' + name); };
  const R = { duster: -5.65, broom: -4.9, mop: -4.15 }, tool = k => go(k + ' 들기', () => tap(R[k], 0.7, 1.95), () => X.tool === k), back = k => go(k + ' 걸기', () => tap(R[k], 0.7, 1.95), () => X.tool !== k);
  const items = async () => { for (const it of d.items) { if (it.done) continue; await go('줍기 ' + it.name, () => tap(it.g.position.x, 0.4, it.g.position.z), () => d.held || it.done); const w = d.held; if (!w) continue; d.scrub(); const z = d.zones.find(q => q.id === w.o.to); await go('놓기 ' + w.name, () => tap(z.P.x, z.P.ly * 0.35, z.P.z), () => { if (d.bench) d.scrub(); return w.done; }); await sleep(150); } };
  const win = async () => { const w = J.areas[0].win; if (w != null) await go('창문', () => tap(w, 2.1, -5), () => /✔/.test(document.querySelector('#sub').textContent)); };
  const dust = async () => { if (!X.dust.length) return; await tool('duster'); for (const s of X.dust) await go('먼지', () => { const h = s.hits; if (s.hits === h) tap(s.x, s.y + 0.1, s.z); }, () => s.gone || false).then(async () => { for (let k = 0; k < 6 && !s.gone; k++) { tap(s.x, s.y + 0.1, s.z); await sleep(350); } }); };
  const sweep = async () => { await tool('broom'); for (let g = 0; g < 12; g++) { const q = X.piles.find(p => !p.gone); if (!q) break; await go('쓸기', () => tap(q.x, 0.1, q.z), () => q.gone); } };
  const mop = async () => { if (!X.stains.length) return; await tool('mop'); for (const q of X.stains) { await go('얼룩', () => tap(q.x, 0, q.z), () => Math.hypot(d.me.g.position.x - q.x, d.me.g.position.z - q.z) < 2.3); await sleep(200); ev('pointerdown', X.screen(q.x, 0, q.z)); for (let i = 0; i < 60 && !q.gone; i++) { ev('pointermove', X.screen(q.x + Math.sin(i) * 0.4, 0, q.z)); await sleep(16); } ev('pointerup', X.screen(q.x, 0, q.z)); if (!q.gone) log.push('얼룩이 안 닦임'); } };
  if (badOrder) { await sweep(); await dust(); await items(); await win(); await sweep(); await mop(); } else { await win(); await items(); await dust(); await sweep(); await mop(); }
  if (X.tool) await back(X.tool);
  await until(() => document.querySelector('.result') || document.querySelector('#quiz .qa') || R3.debug !== d, 9000);
  return { job: JOBS[idx].id, pct: X.pct, stars: (JOB.rec(JOBS[idx].id) || {}).stars, notes: [...document.querySelectorAll('.jb-res .rules li')].map(e => e.textContent), log };
};

/* 길 찾기 점검: 모든 의뢰 방에서 여러 자리에서 출발해 모든 가구·도구까지 걸어갈 수 있는지 봐요. (게임에는 포함되지 않는 점검용 파일) */
window.jobReach = async function () {
  const bad = [], S = ms => new Promise(r => setTimeout(r, ms)); let n = 0;
  for (const j of JOBS) for (let a = 0; a < j.areas.length; a++) {
    const one = Object.assign({}, j, { areas: [j.areas[a]] }); JOB.start(one); await S(300);
    const d = R3.debug, X = d.ext, C = X.C, p = d.me.g.position, W = C.W, free = [];
    for (let x = -5.6; x <= 5.6; x += 0.7) for (let z = -4.6; z <= 4.6; z += 0.7) if (!C.blocked(x, z)) free.push([x, z]);
    const goals = d.zones.map(z => [z.id, z.P.x, z.P.z, () => Math.max(0, Math.abs(p.x - z.P.x) - z.P.w / 2) + Math.max(0, Math.abs(p.z - z.P.z) - z.P.d / 2) < 1.1]).concat([['도구', -4.9, 1.9, () => Math.hypot(p.x + 4.9, p.z - 1.9) < 1.9]], d.items.map(i => [i.name, i.g.position.x, i.g.position.z, () => Math.hypot(p.x - i.g.position.x, p.z - i.g.position.z) < 1]), X.piles.map(q => ['먼지', q.x, q.z, () => Math.hypot(p.x - q.x, p.z - q.z) < 0.6]), X.targets().filter(t => t.x != null && (t.text !== '🪟 창문 열기' || j.areas[a].win != null)).map(t => ['누를 곳 ' + (t.text || '얼룩'), t.x, t.z, t.near]), X.stains.map(q => ['얼룩', q.x, q.z, () => Math.hypot(p.x - q.x, p.z - q.z) < 2]));
    for (const g of goals) for (let k = 0; k < 14; k++) {
      const s = free[(k * 37 + n * 11) % free.length]; n++; p.x = s[0]; p.z = s[1]; let ok = false;
      W.goTo(g[1], g[2], g[3], () => { ok = true; });
      for (let t = 0; t < 400 && !ok && W.goal; t++) W.update(0.033);
      if (!ok) bad.push(`${j.id}${a} ${s.map(v => v.toFixed(1))} → ${g[0]} (멈춘 곳 ${p.x.toFixed(2)},${p.z.toFixed(2)})`);
    }
  }
  return { walks: n, bad };
};

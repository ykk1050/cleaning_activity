'use strict';
/* 의뢰 방: 줍기·손질·놓기(r3d-core.js의 sortRound) 위에 창문 열기, 먼지 떨기, 쓸기, 닦기, 도구 정리를 얹어요.
   순서는 막지 않아요. 대신 순서에 따른 결과가 방에 그대로 나타나요. */
(() => {
  if (!window.THREE) return;
  const { T, mat, mesh, box, cyl, ball, disc, G, label, blob, shell, hero } = R3.kit;
  const M = R3.models, F = M.F, PI = Math.PI;
  const RACK = { x: -4.9, z: 1.9, w: 2.4, d: 0.7 }, TX = { duster: -0.75, broom: 0, mop: 0.75 };
  const NAME = { duster: '먼지떨이', broom: '빗자루', mop: '걸레' };
  const SPOTS = [[-2.0, -0.9], [0.3, -0.5], [1.5, 0.9], [-0.7, 1.9], [1.0, 2.6], [-2.6, 0.6], [3.3, 1.0], [-1.2, -2.1], [1.3, -2.2], [2.9, 3.0], [-1.0, 3.7], [0.5, 1.2], [3.5, -0.3]];
  const SIDE = [-2.9, 4.2]; // 의뢰인이 서 있는 곳: 지나다니는 길을 막지 않는 방 앞쪽

  R3.jobRoom = A => {
    const props = (A.props || []).map(p => ({ k: p[0], x: p[1], z: p[2], w: 2.6, d: 1.2 }));
    return {
      start: A.start || [-0.4, 0.4], spawn: A.guests ? SPOTS.filter(q => q[1] < 2.3) : SPOTS,
      solids: [RACK, { x: SIDE[0], z: SIDE[1], w: 0.5, d: 0.4 }].concat(props),
      room(scene) {
        shell(scene, Object.assign({ win: false }, A.room));
        props.forEach(p => { const g = G(); g.position.set(p.x, 0, p.z); blob(g, 1.6); F[p.k](g); scene.add(g); });
      }
    };
  };

  function leaves() {
    const g = G();
    [[0, 0, '#d98a3a'], [0.22, 0.1, '#c9602f'], [-0.2, 0.12, '#e0b03c'], [0.05, -0.2, '#b9772f'], [-0.12, -0.1, '#c9602f'], [0.2, -0.12, '#e0b03c'], [0, 0.22, '#d98a3a']].forEach((q, i) => { const m = box(g, 0.24, 0.02, 0.16, q[2], q[0], 0.03 + i * 0.022, q[1]); m.rotation.y = i * 1.3; m.rotation.z = (i % 3 - 1) * 0.25; });
    return g;
  }

  R3.jobAttach = (C, job, A, st, onNext) => {
    const { V, scene, W, hits, hitMat, items } = C, me = W.me, p = me.g.position, L = st.log;
    const pd = (x, z) => Math.hypot(p.x - x, p.z - z);
    const add = (geo, x, y, z, t, parent) => { t.kind = 'ext'; const h = mesh(geo, hitMat, x, y, z, parent || scene); h.userData = t; hits.push(h); return h; };
    const tagAt = (t, c, x, y, z, sub) => { const l = label(t, c, sub); l.position.set(x, y, z); scene.add(l); return l; };
    let tool = null, airy = A.win == null, swept = 0, scrub = null, busy = false, closing = false, lastSub = '', client = null;

    /* 말풍선: 내 말과 의뢰인의 말을 저마다의 머리 위에 띄워요 */
    const say0 = V.say, mine = V.anchor; let who = null;
    V.anchor = () => (who ? who.g.position.clone().setY(3.35) : mine());
    V.say = (t, s) => { who = null; say0(t, s); };
    const talk = (t, s = 4, person = client) => { who = person; say0(t, s); person.hop = 0.4; };

    /* 의뢰인과 (도서관에서는) 찾아온 이웃들 */
    const people = [];
    const stand = (j, x, z) => { const h = hero(j.look); h.g.scale.setScalar(1.2); h.g.position.set(x, 0, z); scene.add(h.g); h.job = j; h.hop = 0; people.push(h); return h; };
    client = stand(job, SIDE[0], SIDE[1]);
    tagAt(job.who, '#e8974a', SIDE[0], 2.35, SIDE[1]);
    const tClient = { x: SIDE[0], z: SIDE[1], near: () => pd(SIDE[0], SIDE[1]) < 1.5, on: () => !closing, ready: () => true, text: '💬 ' + job.who + '에게 묻기', act: () => { W.goal = null; W.face(SIDE[0], SIDE[1]); SFX.tap(); talk(advice()); } };
    add(new T.BoxGeometry(1.1, 2.4, 1.0), SIDE[0], 1.2, SIDE[1], tClient);
    if (A.guests) JOBS.filter(j => !j.big).forEach((j, i) => { const g = stand(j, -1.5 + i * 1.08, 4.55); g.g.scale.setScalar(1.05); g.g.rotation.y = 0; });

    /* 창문 */
    const wx = A.win;
    let panes = null;
    if (wx != null) {
      box(scene, 2.2, 1.6, 0.08, '#c98a55', wx, 2.1, -5.12); box(scene, 2.0, 1.4, 0.1, '#9fdcff', wx, 2.1, -5.11); ball(scene, 0.17, '#ffd24a', wx + 0.45, 2.45, -5.06).scale.z = 0.2;
      const pm = mat('#aeb6ba', false, 0.96); panes = [box(scene, 1.0, 1.4, 0.06, pm, wx - 0.5, 2.1, -5.03), box(scene, 1.0, 1.4, 0.06, pm, wx + 0.5, 2.1, -5.03)];
      tagAt('창문', '#4a90d9', wx, 2.95, -5.0);
    }
    const tWin = { x: wx || 0, z: -3.4, near: () => pd(wx, -4.0) < 2.0, on: () => !airy, ready: () => true, text: '🪟 창문 열기', act: openWindow };
    if (panes) add(new T.BoxGeometry(2.2, 1.6, 0.5), wx, 2.3, -5.0, tWin);
    function openWindow() {
      if (airy) return; airy = true; W.goal = null; W.face(wx, -9); SFX.pick(); addScore(st);
      V.tween(0.7, t => { panes[0].position.x = wx - 0.5 - t * 0.98; panes[1].position.x = wx + 0.5 + t * 0.98; }, () => { V.say('아, 시원한 바람!', 2); SFX.ok(st.combo); });
      setTip('ok', '⭕ 창문을 활짝! 청소하는 동안 먼지가 밖으로 나가요.'); refresh();
    }

    /* 도구 걸이: 걸린 도구를 누르면 들고, 다시 누르면 제자리에 걸어요 */
    const rack = G(); rack.position.set(RACK.x, 0, RACK.z); blob(rack, 1.4); scene.add(rack);
    box(rack, 2.4, 0.12, 0.7, '#5bb3a3', 0, 0.06, 0); box(rack, 2.4, 0.75, 0.08, '#7ecfc0', 0, 0.45, -0.3); [-1.16, 1.16].forEach(x => box(rack, 0.08, 1.5, 0.1, '#5bb3a3', x, 0.75, -0.3)); box(rack, 2.4, 0.1, 0.14, '#5bb3a3', 0, 1.45, -0.28);
    tagAt('청소 도구', '#3bb8a5', RACK.x, 1.95, RACK.z - 0.2);
    const kinds = ['duster', 'broom', 'mop'].filter(k => (k === 'duster' ? A.dust.length : k === 'mop' ? A.stains.length : 1));
    const T3 = {}, home = k => { const g = T3[k]; if (g.parent) g.parent.remove(g); rack.add(g); g.position.set(TX[k], k === 'duster' ? 0.35 : 0.12, 0.05); g.rotation.set(-0.12, 0, 0); g.scale.setScalar(0.9); };
    const nearRack = () => Math.hypot(Math.max(Math.abs(p.x - RACK.x) - RACK.w / 2, 0), Math.max(Math.abs(p.z - RACK.z) - RACK.d / 2, 0)) < 1.0;
    kinds.forEach(k => {
      T3[k] = M[k](); home(k);
      const t = { x: RACK.x + TX[k], z: RACK.z, near: nearRack, on: () => !closing, ready: () => (tool ? tool === k && !left3(k) : want() === k), get text() { return tool === k ? '📥 ' + NAME[k] + ' 걸어 두기' : '✋ ' + NAME[k] + ' 들기'; }, act: () => (tool === k ? putTool() : take(k)), first: false };
      add(new T.BoxGeometry(0.74, 1.9, 0.9), RACK.x + TX[k], 0.95, RACK.z, t); T3[k].t = t;
    });
    const inHand = k => { const g = T3[k]; if (g.parent) g.parent.remove(g); me.body.add(g); if (k === 'duster') { g.position.set(0.5, 0.75, 0.3); g.rotation.set(0.6, 0, 0); } else { g.position.set(0.52, 0, 0.42); g.rotation.set(-0.25, 0, 0); } g.scale.setScalar(0.85); W.arms = 2; };
    const onBack = k => { const g = T3[k]; g.position.set(0, 0.5, -0.38); g.rotation.set(0, 0, -0.35); g.scale.setScalar(0.6); };
    function take(k) {
      W.goal = null; if (tool) home(tool); tool = k; inHand(k); SFX.pick(); rings();
      setTip('', { duster: '먼지떨이를 들었어요. 먼지가 쌓인 곳을 톡톡 여러 번 눌러요.', broom: A.leaves ? '빗자루를 들었어요. 낙엽 더미를 누르거나 그 위를 지나가면 쓸려요.' : '빗자루를 들었어요. 먼지 뭉치를 누르거나 그 위를 지나가면 쓸려요.', mop: '걸레를 들었어요. 얼룩에 다가가 손가락으로 쓱쓱 문질러요.' }[k]); refresh();
    }
    function putTool() { if (!tool) return; W.goal = null; home(tool); setTip('ok', `⭕ ${NAME[tool]} 제자리에!`); tool = null; W.arms = 0; SFX.ok(1); rings(); refresh(); check(); }

    /* 먼지: 창문을 닫고 떨면 콜록콜록, 바닥을 쓴 뒤에 떨면 다시 떨어져요 */
    const DN = 3, dust = A.dust.map(d => {
      const g = M.cloud(); g.position.set(d[0], d[1], d[2]); scene.add(g);
      const ring = mesh(new T.RingGeometry(0.5, 0.66, 28), new T.MeshBasicMaterial({ color: '#e8974a', transparent: true, opacity: 0.9, depthWrite: false, depthTest: false }), d[0], d[1] + 0.3, d[2], scene); ring.visible = false; ring.renderOrder = 8;
      const s = { g, ring, x: d[0], y: d[1], z: d[2], hits: 0, gone: false, first: true, near: () => pd(d[0], d[2]) < 2.7, on: () => !s.gone && (tool === 'duster' || !tool), ready: () => tool === 'duster', get text() { return `🪶 톡톡 털기 ${s.hits}/${DN}`; }, act: () => tap(s) };
      add(new T.SphereGeometry(0.6, 8, 6), d[0], d[1] + 0.2, d[2], s); return s;
    });
    function tap(s) {
      if (s.gone || busy) return; W.goal = null;
      if (tool !== 'duster') return needTool('duster');
      if (!airy && !L.air) { L.air = 1; addMiss(st); talk('콜록콜록! 창문을 안 열었더니 먼지가 못 나가.', 3.5); }
      busy = true; W.frozen = true; W.face(s.x, s.z); SFX.prep(); s.hits++;
      V.tween(0.15, t => { T3.duster.rotation.z = Math.sin(t * 20) * 0.6; s.g.scale.setScalar(Math.max(0.05, 1 - (s.hits - 1 + t) / DN * 0.9)); }, () => {
        busy = false; W.frozen = false; T3.duster.rotation.z = 0; V.burst(new T.Vector3(s.x, s.y + 0.2, s.z), '#b9b2a8', s.hits < DN ? 6 : 16, 0.4);
        if (s.hits < DN) return SFX.tap();
        s.gone = true; scene.remove(s.g); s.ring.visible = false; addScore(st); SFX.ok(st.combo);
        const q = floorNear(s.x, s.z); pileAt(q[0], q[1]);
        if (swept && !piles.some(x => !x.gone && x.old)) { L.redo = 1; setTip('bad', '이런, 쓸어 둔 바닥에 먼지가 다시 떨어졌어요. 높은 곳부터 했다면 한 번이면 됐을 텐데!'); }
        else setTip('ok', '⭕ 탈탈! 먼지가 바닥으로 떨어졌어요. 바닥은 나중에 쓸면 돼요.');
        refresh(); check();
      });
    }
    // 가구 앞 바닥에서 걸어갈 수 있는 자리를 찾아요
    const floorNear = (x, z) => { for (let d = 0.9; d < 4; d += 0.3) for (const dx of [0.4, -0.4, 1.0, -1.0, 0]) { const a = Math.max(-5.2, Math.min(5.2, x + dx)), b = Math.min(4.2, z + d); if (!C.blocked(a, b)) return [a, b]; } return [0, 1]; };
    function rings() { dust.forEach(s => { s.ring.visible = !s.gone && tool === 'duster'; }); }

    /* 바닥: 물건을 치워야 그 밑의 먼지가 보여요 */
    const piles = [], stains = [];
    function pileAt(x, z, old) {
      const g = A.leaves ? leaves() : M.pile(); g.position.set(x, 0, z); g.rotation.y = Math.random() * 6; scene.add(g);
      const q = { g, x, z, old, gone: false, near: () => pd(x, z) < 1.3, on: () => !q.gone && (tool === 'broom' || !tool), ready: () => tool === 'broom', get first() { return tool === 'broom'; }, text: '🧹 쓸기', act: () => sweep(q) };
      add(new T.SphereGeometry(0.6, 8, 6), x, 0.15, z, q); piles.push(q); return q;
    }
    A.piles.forEach(q => pileAt(q[0], q[1], true));
    const under = items.slice(0, 2).map(it => ({ it, x: it.g.position.x + 0.25, z: it.g.position.z + 0.2, out: false }));
    function sweep(q) {
      if (q.gone) return; W.goal = null; if (tool !== 'broom') return needTool('broom');
      q.gone = true; swept++; W.face(q.x, q.z); addScore(st); SFX.ok(st.combo); V.burst(new T.Vector3(q.x, 0.2, q.z), A.leaves ? '#d98a3a' : '#d8d2c8', 10, 0.6);
      V.tween(0.3, t => { T3.broom.rotation.z = Math.sin(t * 16) * 0.4; q.g.scale.setScalar(Math.max(0.01, 1 - t)); }, () => { scene.remove(q.g); T3.broom.rotation.z = 0; });
      const n = piles.filter(x => !x.gone).length;
      setTip('ok', n ? `⭕ 쓱! 보이는 ${A.leaves ? '낙엽' : '먼지'} ${n}군데 남았어요.` : under.some(u => !u.out) ? '⭕ 보이는 곳은 다 쓸었어요. 물건 밑에도 남아 있을지 몰라요.' : '⭕ 바닥을 다 쓸었어요!'); refresh(); check();
    }
    const RUB = 3.6;
    A.stains.forEach(d => {
      const mt = mat('#7a5c3e', false, 0.55).clone(), g = disc(scene, 0.5, mt, d[0], 0.014, d[1]); g.scale.set(1.2, 0.8, 1); g.rotation.z = Math.random() * 3;
      const q = { g, mt, x: d[0], z: d[1], prog: 0, gone: false, near: () => pd(d[0], d[1]) < 1.8, on: () => !q.gone && !tool, ready: () => false, text: '', act: () => needTool('mop') };
      add(new T.SphereGeometry(0.5, 8, 6), d[0], 0.05, d[1], q); stains.push(q);
    });
    function endScrub() { if (!scrub) return; scrub = null; W.frozen = false; inHand('mop'); }
    function wiped(q) {
      if (q.gone) return; q.gone = true; scene.remove(q.g); addScore(st); SFX.ok(st.combo); V.burst(new T.Vector3(q.x, 0.2, q.z), '#bfe9ff', 14, 0.6); endScrub();
      const n = stains.filter(x => !x.gone).length; setTip('ok', n ? `⭕ 반짝! 얼룩 ${n}군데 남았어요.` : '⭕ 얼룩을 다 닦았어요!'); refresh(); check();
    }
    function needTool(k) { W.goal = null; SFX.tone(220, 0.08, 'triangle', 0.08); setTip('', `${NAME[k]}가 필요해요. 왼쪽 「청소 도구」에서 들고 와요.`); }

    /* 얼마나 깨끗해졌는지 */
    const dirtyFloor = () => piles.filter(q => !q.gone).length + under.filter(u => !u.out).length;
    const left3 = k => (k === 'duster' ? dust.filter(s => !s.gone).length : k === 'broom' ? dirtyFloor() : stains.filter(q => !q.gone).length);
    const want = () => (left3('duster') ? 'duster' : piles.some(q => !q.gone) ? 'broom' : left3('mop') ? 'mop' : null);
    const workLeft = () => C.left + left3('duster') + left3('broom') + left3('mop') + (airy ? 0 : 1);
    const total = () => items.length + dust.length + piles.length + under.filter(u => !u.out).length + stains.length + (wx != null ? 1 : 0) + 1;
    const pct = () => Math.floor((total() - workLeft() - (workLeft() || tool ? 1 : 0)) / total() * 100);
    const endBtn = document.createElement('button'); endBtn.className = 'btn alt jobend'; endBtn.textContent = '여기까지 하기'; endBtn.style.display = 'none';
    $('.hud-s').appendChild(endBtn); endBtn.onclick = () => { if (closing || scrub || busy || C.busy || C.held) return; SFX.tap(); wrap(); };
    function refresh() {
      const n = [wx != null ? '🪟' + (airy ? '✔' : '✖') : '', `📦 ${items.length - C.left}/${items.length}`, dust.length ? `🪶 ${dust.length - left3('duster')}/${dust.length}` : '', `${A.leaves ? '🍂' : '🧹'} ${piles.filter(q => q.gone).length}/${piles.length + under.filter(u => !u.out).length}`, stains.length ? `🧽 ${stains.length - left3('mop')}/${stains.length}` : ''].filter(Boolean).map(v => v.replace(/ /g, '\u00a0')).join('  ');
      if (n !== lastSub) { lastSub = n; const s = $('#sub'); if (s) { s.textContent = n; s.classList.add('jobsub'); } }
      endBtn.style.display = pct() >= 80 && pct() < 100 && !closing ? '' : 'none'; C.hud();
    }
    function advice() {
      if (!airy) return '창문부터 열면 먼지가 밖으로 나가서 좋아!';
      if (C.left) return ['물건은 쓰는 곳 가까이에 두면 돼.', '들고 있으면 어디에 어울리는지 이름표에 나와.', `아직 바닥에 물건이 ${C.left}개 있어.`][Math.floor(Math.random() * 3)];
      if (left3('duster')) return '가구 위에 먼지가 남아 있어. 바닥을 쓸기 전에 떨어 줘.';
      if (left3('broom')) return A.leaves ? '낙엽만 쓸면 되겠다!' : '이제 바닥을 쓸 차례 같아.';
      if (left3('mop')) return '얼룩은 걸레로 문질러야 지워져.';
      return '도구만 제자리에 걸면 끝이야!';
    }
    let hinted = false;
    function check() {
      if (closing || workLeft()) return;
      if (tool) { if (!hinted) { hinted = true; setTip('ok', '거의 다 됐어요! 다 쓴 도구를 「청소 도구」에 걸어 두면 끝나요.'); } return; }
      wrap();
    }
    function wrap() {
      closing = true; L.left = Math.max(L.left, 100 - pct()); if (tool) home(tool); tool = null; W.arms = 0; C.end(); endBtn.style.display = 'none'; W.hop = 0.5; SFX.win();
      setTip('ok', L.left ? '여기까지 정리하고 의뢰를 마쳐요.' : '🎉 ' + (A.leaves ? '마당이' : '방이') + ' 몰라보게 달라졌어요!');
      later(700, () => { people.forEach(h => { h.hop = 0.5; }); talk(L.left > 5 ? '이만큼이나 했네. 고마워!' : (st.ri < job.areas.length - 1 ? '창고가 이렇게 넓었군요! 이제 열람실로 갑시다.' : job.thanks), 4); });
      later(1400, () => { shot.b = V.snap([me.g].concat(people.map(h => h.g))); });
      later(4300, () => (job.ask && st.ri === job.areas.length - 1 ? quiz(0) : onNext()));
    }

    /* 도서관 문을 열며: 이웃들이 배운 것을 하나씩 물어봐요 */
    function quiz(i) {
      if (i >= job.ask.length) return onNext();
      const [id, q] = job.ask[i], z = BOSS_Q.find(x => x.q === q), j = JOB.by(id), el = $('#quiz'); let done = false;
      setTip('', `도서관을 열며 · 이웃들의 물음 ${i + 1}/${job.ask.length}`); el.classList.remove('hide');  $("#bubble").classList.add("hide");
      el.innerHTML = `<div class="qcard">${JOB.face(j)}<h3>${esc(j.who)}: 「${esc(q)} 맞나요?」</h3><p class="ex" id="ex"></p></div><div class="row"><button class="btn alt qa" data-a="1">⭕ 맞아요</button><button class="btn alt qa" data-a="0">❌ 아니에요</button></div>`;
      el.onclick = e => {
        const b = e.target.closest('.qa'); if (!b || done) return; done = true;
        const ok = (b.dataset.a === '1') === z.a, ex = $('#ex'); if (ok) { addScore(st); SFX.ok(st.combo); } else { addMiss(st); SFX.bad(); } C.hud();
        b.classList.add(ok ? 'right' : 'wrong'); ex.className = 'ex ' + (ok ? 'ok' : 'bad'); ex.textContent = (ok ? '맞아요! ' : '아쉬워요. ') + z.tip;
        const nx = document.createElement('button'); nx.className = 'btn big'; nx.id = 'nx'; nx.textContent = i < job.ask.length - 1 ? '다음 ▶' : '도서관 문 열기 ▶'; b.parentNode.replaceChildren(nx); nx.onclick = () => { SFX.tap(); quiz(i + 1); };
      };
    }

    const targets = () => [tWin, ...dust, ...piles, ...kinds.map(k => T3[k].t), tClient];
    const X = {
      left: () => `✨ ${pct()}%`,
      canPick: () => !(scrub || busy || closing),
      picked(it) {
        if (tool) onBack(tool);
        const u = under.find(q => q.it === it); if (u && !u.out) { u.out = true; pileAt(u.x, u.z, true); refresh(); }
        if (it.o.say && !it.told) { it.told = true; talk(it.o.say, 5, people.find(h => it.o.from && h.job.id === it.o.from) || client); }
      },
      placed() { if (tool) { inHand(tool); rings(); } refresh(); check(); },
      findNear: () => (busy || closing || scrub ? null : targets().filter(t => t.on() && t.ready() && t.near()).sort((a, b) => (b.first ? 1 : 0) - (a.first ? 1 : 0))[0] || null),
      down(e) {
        if (busy || closing || scrub) return true;
        if (tool !== 'mop') return false;
        V.pick(e, []); const f = V.floorPoint(); if (!f) return false;
        const q = stains.filter(x => !x.gone && Math.hypot(f.x - x.x, f.z - x.z) < 0.9)[0]; if (!q) return false;
        if (piles.some(x => !x.gone)) { setTip('bad', '먼지가 남은 채로 닦으면 젖은 먼지가 뭉쳐요. 빗자루로 먼저 쓸어요!'); SFX.tone(200, 0.08, 'triangle', 0.08); return true; }
        SFX.tap(); if (pd(q.x, q.z) >= 2.3) { W.goTo(q.x, q.z, () => pd(q.x, q.z) < 2.0); return true; }
        try { V.holder.setPointerCapture(e.pointerId); } catch (x) { /* 무시 */ }
        scrub = { q, last: f }; W.frozen = true; W.goal = null; W.face(q.x, q.z); scene.add(T3.mop); T3.mop.scale.setScalar(1); T3.mop.rotation.set(0.3, 0, 0); T3.mop.position.set(f.x, 0, f.z); return true;
      },
      move(e) {
        if (!scrub) return; V.pick(e, []); const f = V.floorPoint(), q = scrub.q; if (!f) return;
        T3.mop.position.set(f.x, 0, f.z); T3.mop.rotation.z = Math.sin(V.time * 24) * 0.3;
        if (Math.hypot(f.x - q.x, f.z - q.z) < 1.0) {
          const d = Math.min(0.6, Math.hypot(f.x - scrub.last.x, f.z - scrub.last.z)), a = Math.floor(q.prog * 2); q.prog += d; q.mt.opacity = Math.max(0, 0.55 * (1 - q.prog / RUB));
          if (Math.floor(q.prog * 2) > a) { SFX.prep(); V.burst(new T.Vector3(f.x, 0.1, f.z), '#bfe9ff', 4, 0.3); }
          if (q.prog >= RUB) return wiped(q);
        }
        scrub.last = f;
      },
      up: endScrub,
      step(dt) {
        const t = V.time;
        people.forEach((h, i) => {
          if (h.hop > 0) h.hop -= dt;
          h.body.position.y = h.hop > 0 ? Math.sin(h.hop / 0.5 * PI) * 0.3 : Math.sin(t * 2 + i) * 0.015;
          if (h === client) { const a = (pd(SIDE[0], SIDE[1]) < 2.2 ? Math.atan2(p.x - SIDE[0], p.z - SIDE[1]) : 0.35) - h.g.rotation.y; h.g.rotation.y += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 4); }
        });
        dust.forEach(s => { if (s.ring.visible) { s.ring.quaternion.copy(V.camera.quaternion); s.ring.material.opacity = 0.5 + Math.sin(t * 6) * 0.4; } });
        if (airy && wx != null && Math.random() < dt * 3) V.burst(new T.Vector3(wx - 0.7 + Math.random() * 1.4, 1.6 + Math.random(), -4.9), '#ffffff', 1, 0.2);
        if (tool === 'broom' && !C.held && !busy && !closing) { T3.broom.rotation.z = W.moving ? Math.sin(t * 12) * 0.25 : 0; const q = piles.find(x => !x.gone && pd(x.x, x.z) < 0.6); if (q && W.moving) { const g = W.goal; sweep(q); W.goal = g; } }
      },
      /* 점검 봇용: 남은 일을 하나씩 해요 */
      get closing() { return closing; }, get pct() { return pct(); }, kinds, dust, piles, stains, items, get tool() { return tool; },
      targets, take, putTool, openWindow, tap, sweep, wiped, C,
      screen(x, y, z) { const r = V.holder.getBoundingClientRect(), c = V.px(new T.Vector3(x, y, z)); return { x: r.left + c.x, y: r.top + c.y }; },
      goto(x, z) { p.set(x, 0, z); },
      next() {
        if (closing || busy) return 'wait';
        if (!airy) { openWindow(); return 'window'; }
        const d = dust.find(s => !s.gone); if (d) { if (tool !== 'duster') take('duster'); else tap(d); return 'dust'; }
        const q = piles.find(x => !x.gone); if (q) { if (tool !== 'broom') take('broom'); else sweep(q); return 'sweep'; }
        const s = stains.find(x => !x.gone); if (s) { if (tool !== 'mop') take('mop'); else wiped(s); return 'mop'; }
        if (tool) { putTool(); return 'rack'; } return 'idle';
      }
    };
    const shot = {}; st.shots.push(shot); refresh();
    shot.a = V.snap([me.g].concat(people.map(h => h.g)));
    setTip('', A.leaves ? '마당에서는 창문을 열지 않아도 돼요. 물건을 줍고, 낙엽도 쓸어요!' : '무엇부터 할지 직접 정해요. 막히면 의뢰인에게 물어봐요!');
    later(500, () => talk(A.hello || job.hello, 5));
    return X;
  };
})();

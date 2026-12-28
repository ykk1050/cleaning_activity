'use strict';
/* 입체 화면 나머지: 청소 미션, 나의 방(허브), 먼지 대왕 결전 */
(() => {
  if (!window.THREE) return;
  const { T, mat, mesh, box, cyl, ball, cone, arc, disc, G, label, emojiSprite, face, blob, shell, hero, dustBunny, makeView, makeWalker, VIEW_HTML, PLAY_HTML } = R3.kit;
  const M = R3.models, F = M.F, PI = Math.PI;
  const rectDist = (p, s) => Math.hypot(Math.max(Math.abs(p.x - s.x) - s.w / 2, 0), Math.max(Math.abs(p.z - s.z) - s.d / 2, 0));
  const inRect = (x, z, s, pad) => Math.abs(x - s.x) < s.w / 2 + pad && Math.abs(z - s.z) < s.d / 2 + pad;
  const wall = (x, z) => x < -5.75 || x > 5.75 || z < -4.8 || z > 4.7;
  function put(scene, s, build) { const g = G(); g.position.set(s.x, 0, s.z); blob(g, Math.max(s.w, s.d) * 0.62); build(g); scene.add(g); return g; }

  /* ================= 청소 미션 ================= */
  function duster() { const g = G(); cyl(g, 0.035, 0.035, 0.7, '#c98a55', 0, 0.35, 0, 8); [0, 1, 2, 3].forEach(i => ball(g, 0.15 - i * 0.012, i % 2 ? '#ffd24a' : '#f27ba6', 0, 0.75 + i * 0.13, 0).scale.y = 0.7); return g; }
  function broom() { const g = G(); cyl(g, 0.035, 0.035, 1.5, '#c98a55', 0, 0.95, 0, 8); box(g, 0.5, 0.12, 0.14, '#e8635a', 0, 0.26, 0); box(g, 0.48, 0.26, 0.1, '#ffd24a', 0, 0.1, 0); return g; }
  function mop() { const g = G(); cyl(g, 0.035, 0.035, 1.5, '#9aa3ad', 0, 0.95, 0, 8); box(g, 0.6, 0.08, 0.22, '#4a90d9', 0, 0.2, 0); box(g, 0.62, 0.1, 0.26, '#ffffff', 0, 0.08, 0); return g; }
  function cabinet(g) {
    box(g, 1.6, 2.3, 0.08, '#7ecfc0', 0, 1.15, -0.45); [-0.76, 0.76].forEach(x => box(g, 0.08, 2.3, 1.0, '#7ecfc0', x, 1.15, 0));
    box(g, 1.6, 0.08, 1.0, '#5bb3a3', 0, 2.3, 0); box(g, 1.6, 0.1, 1.0, '#5bb3a3', 0, 0.05, 0);
    cyl(g, 0.3, 0.24, 0.4, '#6c8cf5', 0.42, 0.3, 0.2, 14);
  }
  function pile() { const g = G(); ball(g, 0.3, '#9c958c', 0, 0.08, 0).scale.y = 0.35; ball(g, 0.16, '#aaa39a', 0.2, 0.08, 0.1).scale.y = 0.5; ball(g, 0.14, '#8d857c', -0.18, 0.07, -0.1).scale.y = 0.5; return g; }
  function cloud() { const g = G(); [[0, 0, 0, .26], [.3, -.03, .05, .2], [-.3, -.03, 0, .21], [.05, .12, -.05, .18]].forEach(p => ball(g, p[3], '#a39c93', p[0], p[1] + 0.16, p[2]).scale.y = 0.65); return g; }

  function clean(m, opt) { // opt: 타임어택(다섯 단계를 똑같이 하고, 끝나면 opt.done)
    const st = opt ? opt.st : { m, score: 0, combo: 0, maxCombo: 0, mistakes: 0 };
    if (!opt) cur = { m, st };
    screen(opt ? 'r3d rush walking' : 'r3d', VIEW_HTML + (opt ? opt.head : hudHtml(m.title, '입체 방 청소')) + PLAY_HTML + '<div class="r3d-quiz hide" id="quiz"></div>');
    const V = makeView($('#view'), { clear: '#e6d9c2', light: 1.65 }), scene = V.scene;
    shell(scene, { win: false });
    // 창문: 닫혀 있다가 열면 양쪽으로 밀려요
    box(scene, 2.2, 1.6, 0.08, '#c98a55', 1.65, 2.1, -5.12); box(scene, 2.0, 1.4, 0.1, '#9fdcff', 1.65, 2.1, -5.11);
    ball(scene, 0.17, '#ffd24a', 2.1, 2.45, -5.06).scale.z = 0.2;
    const pm = mat('#aeb6ba', false, 0.96), paneL = box(scene, 1.0, 1.4, 0.06, pm, 1.15, 2.1, -5.03), paneR = box(scene, 1.0, 1.4, 0.06, pm, 2.15, 2.1, -5.03);
    box(scene, 0.07, 1.4, 0.08, '#c98a55', 1.65, 2.1, -4.99);

    const S = {
      bed: { x: -4.5, z: -3.1, w: 2.8, d: 3.7 }, desk: { x: -0.9, z: -4.35, w: 2.6, d: 1.2 }, shelf: { x: 4.3, z: -4.45, w: 2.0, d: 1.0 },
      toy: { x: 4.6, z: 3.4, w: 2.0, d: 1.3 }, cab: { x: 5.1, z: -1.4, w: 1.6, d: 1.0 }
    };
    put(scene, S.bed, F.bed); put(scene, S.desk, F.desk); put(scene, S.shelf, F.lowShelf); put(scene, S.toy, F.toy);
    const cabG = put(scene, S.cab, cabinet);
    const flat = M.blanket(true); flat.scale.set(3.1, 1, 3.3); flat.position.set(-4.5, 0.82, -2.55); scene.add(flat);
    const solids = Object.keys(S).map(k => S[k]);
    const blocked = (x, z) => wall(x, z) || solids.some(s => inRect(x, z, s, 0.32));
    const W = makeWalker(V, { blocked, x: 0, z: 1.6 }), me = W.me, p = me.g.position;
    const pd = (x, z) => Math.hypot(p.x - x, p.z - z);
    V.anchor = () => p.clone().setY(held ? 4.3 : 2.8);

    const hits = [], hitMat = new T.MeshBasicMaterial({ visible: false });
    const hit = (geo, x, y, z, t, parent) => { const h = mesh(geo, hitMat, x, y, z, parent || scene); h.userData = t; hits.push(h); return h; };
    const tagAt = (text, c, x, y, z) => { const l = label(text, c); l.position.set(x, y, z); scene.add(l); return l; };

    let step = 0, held = null, tool = null, busy = false, ended = false, breeze = false, nearLabel = '', toysLeft = 3, spotsLeft = 3;
    const hud = () => (opt ? opt.hud() : updHud(st, `순서 ${step}/5`));
    // 타임어택의 청소는 단계마다 시간만 더하고, 점수는 다 끝냈을 때 한 번 받아요
    const score = sec => { if (opt) opt.step(sec); else addScore(st); };
    const miss = () => { if (opt) opt.miss(); else { addMiss(st); SFX.bad(); } };
    const lost = () => (opt ? ' (-5초)' : '');
    function need(k) {
      if (busy || ended) return false;
      if (k === step) return true;
      if (k < step) { V.say('그건 이미 했어!', 1.4); return false; }
      miss(); W.shake = 0.7; W.goal = null; hud(); V.say('음… 아직이야!');
      setTip('bad', step === 0 ? '❌ 청소를 시작할 때는 먼저 창문부터 열어요!' + lost() : `❌ 아직이에요! ${step + 1}번째로 할 일을 찾아요.` + lost());
      return false;
    }
    function next(msg) { step++; hud(); setTip('ok', msg); }

    /* 0. 창문 열어 환기 + 환기 퀴즈 */
    tagAt('창문', '#4a90d9', 1.65, 2.95, -5.0);
    const tWin = { x: 1.65, z: -4.6, near: () => pd(1.65, -4.7) < 1.5, on: () => step === 0, text: '🪟 창문 열기', act: openWindow };
    hit(new T.BoxGeometry(2.4, 2.6, 0.6), 1.65, 2.0, -5.0, tWin);
    function openWindow() {
      if (!need(0)) return;
      busy = true; W.frozen = true; W.face(1.65, -9); SFX.pick();
      V.tween(0.8, t => { paneL.position.x = 1.15 - t * 0.98; paneR.position.x = 2.15 + t * 0.98; V.hemi.intensity = 1.65 + 0.45 * t; }, () => {
        V.setClear('#fff0d2'); breeze = true; score(3); SFX.ok(st.combo); hud(); V.say('아, 시원한 바람!', 2);
        later(900, () => quiz(0));
      });
    }
    function quiz(qi) {
      const q = (m.qz || m.quiz)[qi], el = $('#quiz'); let done = false;
      el.classList.remove('hide');
      el.innerHTML = `<div class="qcard"><h3>🌬️ ${esc(q.q)}</h3></div><div class="qans">${q.a.map((a, i) => `<button class="btn alt qa" data-i="${i}">${esc(a)}</button>`).join('')}</div>`;
      setTip('', `환기 퀴즈 ${qi + 1}/${(m.qz || m.quiz).length} · 알맞은 답을 골라요.`);
      el.onclick = e => {
        const b = e.target.closest('.qa'); if (!b || done || b.disabled) return;
        if (+b.dataset.i !== q.ok) { miss(); b.disabled = true; b.classList.add('wrong'); setTip('bad', '❌ 다시 골라 봐요!' + lost()); hud(); return; }
        done = true; score(4); SFX.ok(st.combo); b.classList.add('right'); setTip('ok', '⭕ ' + q.tip); hud();
        later(1400, () => {
          if (qi < (m.qz || m.quiz).length - 1) return quiz(qi + 1);
          el.classList.add('hide'); el.innerHTML = ''; busy = false; W.frozen = false;
          next('바람이 솔솔! 이제 무엇을 할 차례일까요?');
        });
      };
    }

    /* 1. 물건 정리 */
    tagAt('장난감 상자', '#f27ba6', S.toy.x, 1.75, S.toy.z);
    const toySlots = [[-0.55, 0.62, 0.05], [0.05, 0.55, -0.12], [0.6, 0.74, 0.08]];
    const toys = [['곰 인형', M.bear, -1.6, 0.4], ['퍼즐 조각', M.puzzle, 1.9, 1.0], ['축구공', () => M.soccer(true), -0.3, 3.0]].map((d, i) => {
      const g = G(), model = d[1](); g.add(model); const sh = blob(g, 0.42); g.scale.setScalar(1.35); g.position.set(d[2], 0, d[3]); scene.add(g);
      const mark = label('!', '#e8974a', null, 0.85); mark.position.y = 1.1; g.add(mark);
      const t = { name: d[0], g, model, sh, mark, done: false, i, x: d[2], z: d[3], near: () => pd(d[2], d[3]) < 1.05, on: () => !t.done && !held, text: '✋ 줍기: ' + d[0], act: () => pickToy(t) };
      t.hit = hit(new T.SphereGeometry(0.62, 8, 6), 0, 0.35, 0, t, g);
      return t;
    });
    function pickToy(t) {
      if (t.done || held || !need(1)) return;
      held = t; W.goal = null; W.arms = 1; t.mark.visible = false; t.sh.visible = false; t.hit.visible = false; SFX.pick();
      setTip('', `「${t.name}」을 들었어요. 제자리는 어디일까요?`);
    }
    const tBox = { x: S.toy.x, z: S.toy.z, near: () => rectDist(p, S.toy) < 0.95, on: () => !!held, text: '📥 놓기: 장난감 상자', act: putToy };
    hit(new T.BoxGeometry(2.3, 2.0, 1.6), S.toy.x, 1.0, S.toy.z, tBox);
    function putToy() {
      const t = held; if (!t) return;
      held = null; W.arms = 0; t.done = true; toysLeft--; score(4); hud();
      const from = t.g.position.clone(), s = toySlots[t.i], to = new T.Vector3(S.toy.x + s[0], s[1], S.toy.z + s[2]);
      t.model.rotation.set(0, 0, 0);
      V.tween(0.55, k => { t.g.position.lerpVectors(from, to, k); t.g.position.y += Math.sin(k * PI) * 1.3; t.g.scale.setScalar(1.35 - 0.2 * k); },
        () => { V.burst(to.clone().setY(to.y + 0.5), '#f27ba6', 14); SFX.ok(st.combo); W.hop = 0.5; });
      if (toysLeft === 0) next('물건 정리 끝! 이제 무엇을 할 차례일까요?'); else setTip('ok', `⭕ 제자리에 쏙! 남은 물건 ${toysLeft}개`);
    }

    /* 2. 먼지 떨기 */
    const dusterG = duster(); dusterG.position.set(-2.7, 0, -3.4); dusterG.rotation.z = 0.5; scene.add(dusterG);
    const dusterL = tagAt('먼지떨이', '#e8974a', -2.9, 1.25, -3.4);
    const tDuster = { x: -2.7, z: -3.2, near: () => pd(-2.7, -3.3) < 1.2, on: () => step <= 2 && tool !== 'duster', text: '✋ 먼지떨이 들기', act: takeDuster };
    hit(new T.SphereGeometry(0.75, 8, 6), -2.9, 0.5, -3.4, tDuster);
    const DN = 4; // 먼지 한 곳을 톡톡 털어야 하는 횟수
    const spots = [[S.desk, -1.5, 1.3, -4.3, [-1.5, -2.9]], [S.shelf, 4.8, 2.06, -4.65, [4.8, -3.3]], [S.bed, -4.5, 1.37, -4.94, [-2.65, -4.6]]].map(d => {
      const g = cloud(); g.position.set(d[1], d[2], d[3]); scene.add(g);
      const ring = mesh(new T.RingGeometry(0.5, 0.66, 28), new T.MeshBasicMaterial({ color: '#e8974a', transparent: true, opacity: 0.9, depthWrite: false, depthTest: false }), d[1], d[2] + 0.5, d[3], scene);
      ring.visible = false; ring.renderOrder = 8;
      const s = { g, ring, gone: false, x: d[1], y: d[2], z: d[3], stand: d[4], hits: 0, near: () => (rectDist(p, d[0]) < 1.0 && Math.abs(p.x - d[1]) < 1.6) || pd(d[1], d[3]) < 2.2, on: () => tool === 'duster' && !s.gone, get text() { return '🪶 톡톡 털기 ' + s.hits + '/' + DN; }, act: () => dust(s) };
      hit(new T.SphereGeometry(0.75, 8, 6), d[1], d[2] + 0.2, d[3], s);
      return s;
    });
    function takeDuster() {
      if (tool === 'duster' || !need(2)) return;
      tool = 'duster'; W.arms = 2; SFX.pick(); dusterL.visible = false;
      me.body.add(dusterG); dusterG.position.set(0.5, 0.75, 0.3); dusterG.rotation.set(0.6, 0, 0); dusterG.scale.setScalar(0.85);
      spots.forEach(s => { s.ring.visible = !s.gone; });
      setTip('', '먼지떨이를 들었어요! 먼지가 쌓인 곳 3군데를 찾아 톡톡 여러 번 두드려 털어요. (높은 곳부터!)');
    }
    // 다 쓴 먼지떨이는 바로 도구함에 갖다 놓아요
    let dusterBack = false;
    const tBack = { x: S.cab.x, z: S.cab.z, near: () => rectDist(p, S.cab) < 0.95, on: () => dusterBack, text: '📥 먼지떨이 갖다 놓기', act: putDuster };
    hit(new T.BoxGeometry(2.0, 2.7, 1.4), S.cab.x, 1.3, S.cab.z, tBack);
    function putDuster() {
      if (!dusterBack) return;
      dusterBack = false; tool = null; W.arms = 0; W.goal = null; W.face(S.cab.x, S.cab.z);
      me.body.remove(dusterG); cabG.add(dusterG); dusterG.position.set(-0.45, 0.1, -0.15); dusterG.rotation.set(0, 0, 0.4); dusterG.scale.setScalar(0.95);
      score(3); SFX.ok(st.combo); W.hop = 0.5; V.burst(new T.Vector3(S.cab.x, 1.2, S.cab.z + 0.4), '#f27ba6', 14);
      next('먼지떨이를 제자리에 두었어요! 이제 무엇을 할 차례일까요?');
    }
    function dust(s) {
      if (s.gone || tool !== 'duster' || busy) return;
      busy = true; W.frozen = true; W.face(s.x, s.z); SFX.prep();
      const k0 = s.hits / DN; s.hits++; const k1 = s.hits / DN;
      V.tween(0.15, t => { dusterG.rotation.z = Math.sin(t * 20) * 0.6; s.g.scale.setScalar(1 - (k0 + (k1 - k0) * t) * 0.9); }, () => {
        dusterG.rotation.z = 0; busy = false; W.frozen = false;
        V.burst(new T.Vector3(s.x, s.y + 0.2, s.z), '#b9b2a8', s.hits < DN ? 6 : 16, 0.4);
        if (s.hits < DN) { SFX.tap(); return setTip('ok', `톡톡! 먼지가 점점 줄어요 (${s.hits}/${DN})`); }
        s.gone = true; scene.remove(s.g); s.ring.visible = false;
        score(5); SFX.ok(st.combo); hud(); spotsLeft--;
        [-0.5, 0.5].forEach(dx => addPile(Math.max(-5.2, Math.min(5.2, p.x + dx)), Math.min(4.2, p.z + 0.5 + Math.abs(dx) * 0.6)));
        if (spotsLeft > 0) return setTip('ok', `⭕ 탈탈! 먼지가 바닥으로 떨어졌어요. 남은 곳 ${spotsLeft}군데`);
        dusterBack = true; setTip('ok', '⭕ 먼지를 다 떨었어요! 다 쓴 먼지떨이는 청소 도구함에 갖다 놓아요.'); V.say('먼지떨이 제자리로!', 2);
      });
    }

    /* 3. 바닥 쓸고 걸레로 닦기: 먼지 뭉치는 눌러서 쓸고, 얼룩은 화면을 문질러서 닦아요 */
    const piles = [], stains = [], pileTargets = [], RUB = 5;
    function addPile(x, z) {
      const g = pile(); g.position.set(x, 0, z); g.rotation.y = Math.random() * 6; scene.add(g);
      const q = { g, x, z, gone: false };
      const t = { x, z, near: () => pd(x, z) < 1.3, on: () => tool === 'broom' && !q.gone, text: '🧹 쓸기', act: () => sweepOne(q) };
      hit(new T.SphereGeometry(0.75, 8, 6), x, 0.2, z, t); pileTargets.push(t); piles.push(q);
    }
    [[-3.0, 2.0], [2.8, -1.6], [0.6, -0.7], [-2.0, 4.0], [2.6, 2.0]].forEach(q => addPile(q[0], q[1]));
    [[-1.0, -2.3], [1.4, 3.7], [-3.6, 0.2], [3.9, 0.3]].forEach(q => {
      const mt = mat('#7a5c3e', false, 0.55).clone(); // 재료를 함께 쓰면 하나만 닦아도 다 같이 흐려져요
      const g = disc(scene, 0.5, mt, q[0], 0.014, q[1]); g.scale.set(1.2, 0.8, 1); g.rotation.z = Math.random() * 3;
      stains.push({ g, mt, x: q[0], z: q[1], gone: false, prog: 0 });
    });
    const broomG = broom(), mopG = mop();
    broomG.position.set(-5.75, 0, 1.3); broomG.rotation.z = -0.22; mopG.position.set(-5.75, 0, 2.0); mopG.rotation.z = -0.22; scene.add(broomG, mopG);
    const broomL = tagAt('빗자루·걸레', '#e8635a', -5.4, 2.0, 1.65);
    const tBroom = { x: -5.3, z: 1.65, near: () => pd(-5.5, 1.65) < 1.4, on: () => step <= 3 && !tool, text: '✋ 빗자루 들기', act: takeBroom };
    hit(new T.BoxGeometry(1.2, 2.2, 1.6), -5.5, 1.1, 1.65, tBroom);
    const inHand = g => { me.body.add(g); g.position.set(0.52, 0, 0.42); g.rotation.set(-0.25, 0, 0); g.scale.setScalar(0.85); };
    const onBack = (g, x) => { me.body.add(g); g.position.set(x, 0.55, -0.36); g.rotation.set(0, 0, x > 0 ? -0.35 : 0.35); g.scale.setScalar(0.6); };
    function takeBroom() {
      if (tool || !need(3)) return;
      tool = 'broom'; W.arms = 2; SFX.pick(); broomL.visible = false; inHand(broomG); onBack(mopG, 0.22);
      setTip('', '빗자루를 들었어요! 바닥의 먼지 뭉치를 눌러서 쓱 쓸어요. 멀면 걸어가요.');
    }
    function sweepOne(q) {
      if (q.gone || tool !== 'broom') return;
      q.gone = true; W.face(q.x, q.z); SFX.ok(st.combo); score(2); hud();
      V.burst(new T.Vector3(q.x, 0.2, q.z), '#d8d2c8', 10, 0.6);
      V.tween(0.3, t => { broomG.rotation.z = Math.sin(t * 16) * 0.4; q.g.scale.setScalar(Math.max(0.01, 1 - t)); }, () => { scene.remove(q.g); broomG.rotation.z = 0; });
      const left = piles.filter(x => !x.gone).length;
      if (left === 0) later(350, startMop); else setTip('ok', `⭕ 쓱! 남은 먼지 뭉치 ${left}군데`);
    }
    function startMop() {
      tool = 'mop'; onBack(broomG, -0.24); inHand(mopG); SFX.prep();
      setTip('ok', '⭕ 다 쓸었어요! 걸레를 들었어요. 얼룩을 손가락(마우스)으로 쓱쓱 문질러 닦아요.');
    }
    let scrub = null;
    function beginScrub(q) {
      scrub = { q, last: null, acc: 0 }; W.frozen = true; W.goal = null; W.face(q.x, q.z);
      scene.add(mopG); mopG.scale.setScalar(1); mopG.rotation.set(0.3, 0, 0); mopG.position.set(q.x, 0, q.z);
    }
    function endScrub() { if (!scrub) return; scrub = null; W.frozen = false; inHand(mopG); }
    function rubMove(e) {
      if (!scrub) return;
      V.pick(e, []); const f = V.floorPoint(); if (!f) return;
      const q = scrub.q;
      mopG.position.set(f.x, 0, f.z); mopG.rotation.z = Math.sin(V.time * 24) * 0.3;
      if (scrub.last && Math.hypot(f.x - q.x, f.z - q.z) < 1.0) {
        const d = Math.min(0.6, Math.hypot(f.x - scrub.last.x, f.z - scrub.last.z));
        q.prog += d; scrub.acc += d;
        q.mt.opacity = Math.max(0, 1 - q.prog / RUB); q.g.scale.set(1.2 * (1 - q.prog / RUB * 0.3), 0.8 * (1 - q.prog / RUB * 0.3), 1);
        if (scrub.acc > 0.5) { scrub.acc = 0; SFX.prep(); V.burst(new T.Vector3(f.x, 0.1, f.z), '#bfe9ff', 4, 0.3); }
        if (q.prog >= RUB) cleanStain(q);
      }
      scrub && (scrub.last = f);
    }
    function cleanStain(q) {
      if (q.gone) return;
      q.gone = true; scene.remove(q.g); score(4); SFX.ok(st.combo); hud(); V.burst(new T.Vector3(q.x, 0.2, q.z), '#bfe9ff', 14, 0.6);
      endScrub();
      const left = stains.filter(x => !x.gone).length;
      if (left > 0) return setTip('ok', `⭕ 반짝! 남은 얼룩 ${left}군데`);
      tool = null; W.arms = 0; onBack(mopG, 0.22);
      next('바닥이 반짝반짝! 마지막으로 할 일은 무엇일까요?');
    }

    /* 4. 청소 도구 정리 */
    tagAt('청소 도구함', '#3bb8a5', S.cab.x, 2.45, S.cab.z);
    const tCab = { x: S.cab.x, z: S.cab.z, near: () => rectDist(p, S.cab) < 0.95, on: () => !held && tool !== 'duster', text: '📥 도구 정리하기', act: stow };
    hit(new T.BoxGeometry(1.9, 2.6, 1.3), S.cab.x, 1.3, S.cab.z, tCab);
    function stow() {
      if (!need(4)) return;
      ended = true; W.frozen = true; W.face(S.cab.x, S.cab.z); SFX.pick();
      [[broomG, -0.1, 0.12], [mopG, 0.1, -0.12]].forEach((d, i) => {
        d[0].parent.remove(d[0]); cabG.add(d[0]); d[0].position.set(d[1], 0.1, -0.15 + i * 0.08); d[0].rotation.set(0, 0, d[2]); d[0].scale.setScalar(0.01);
        V.tween(0.4 + i * 0.15, t => d[0].scale.setScalar(Math.max(0.01, t * 0.95)));
      });
      score(4); step = 5; hud(); SFX.ok(st.combo); W.hop = 0.5;
      V.burst(new T.Vector3(S.cab.x, 1.6, S.cab.z + 0.4), '#3bb8a5', 20);
      setTip('ok', '⭕ 환기 → 물건 정리 → 먼지 떨기 → 쓸고 닦기 → 도구 정리! 완벽해요.');
      if (opt) return opt.done('청소 순서를 모두 지켰어요!');
      later(900, () => V.say('청소 끝! 방이 반짝반짝해!', 3));
      later(3200, () => finish(m, st));
    }

    const targets = [tWin, ...toys, tBox, tBack, tDuster, ...spots, tBroom, tCab];
    const findNear = () => (busy || ended ? null : targets.concat(pileTargets).find(t => t.on() && t.near()) || null);
    const act = () => { const t = findNear(); if (t) t.act(); };
    const actBtn = $('#act'); actBtn.onclick = act; W.onAct = act;
    W.bindStick($('#stick'), $('#knob'));
    hud(); setTip('', '청소는 순서가 중요해요! 조이스틱이나 누르기로 움직여서, 가장 먼저 할 일부터 찾아 눌러요.');
    $('#pause').onclick = () => { SFX.tap(); openMenu('play'); };

    V.holder.addEventListener('pointermove', e => { if (scrub) rubMove(e); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => V.holder.addEventListener(ev, endScrub));
    V.holder.addEventListener('pointerdown', e => {
      if (busy || ended) return;
      if (tool === 'mop') {
        V.pick(e, []); const f = V.floorPoint();
        const q = f && stains.filter(x => !x.gone && Math.hypot(f.x - x.x, f.z - x.z) < 1.0).sort((a, b) => Math.hypot(f.x - a.x, f.z - a.z) - Math.hypot(f.x - b.x, f.z - b.z))[0];
        if (q) {
          SFX.tap();
          if (pd(q.x, q.z) < 2.3) { try { V.holder.setPointerCapture(e.pointerId); } catch (x) { /* 무시 */ } beginScrub(q); rubMove(e); }
          else { setTip('', '얼룩 가까이로 걸어가요. 도착하면 문질러요!'); W.goTo(q.x, q.z, () => pd(q.x, q.z) < 2.0); }
          return;
        }
      }
      const t = V.pick(e, hits).find(u => u.on());
      if (t) { SFX.tap(); if (t.near()) return t.act(); W.goTo(t.x, t.z, t.near, t.act); return; }
      const q = V.floorPoint(); if (q) W.goTo(q.x, q.z);
    });
    V.onStep = dt => {
      const time = V.time;
      W.update(dt);
      if (held) held.g.position.set(p.x, me.body.position.y * 1.2 + 2.45, p.z);
      toys.forEach(t => { if (!t.done && t !== held) t.mark.position.y = 1.1 + Math.sin(time * 4 + t.i) * 0.12; });
      spots.forEach(s => { if (s.ring.visible) { s.ring.quaternion.copy(V.camera.quaternion); s.ring.material.opacity = 0.5 + Math.sin(time * 6) * 0.4; } });
      if ((tool === 'broom' || tool === 'mop') && !scrub) (tool === 'broom' ? broomG : mopG).rotation.z = W.moving ? Math.sin(time * 12) * 0.25 : 0;
      if (tool === 'broom') piles.forEach((q, i) => { if (!q.gone) q.g.position.y = Math.abs(Math.sin(time * 4 + i)) * 0.08; });
      if (breeze && Math.random() < dt * 5) V.burst(new T.Vector3(0.9 + Math.random() * 1.5, 1.6 + Math.random() * 1.0, -4.9), '#ffffff', 1, 0.2);
      const t = findNear(), lb = ended ? '🎉 청소 끝!' : t ? t.text : tool === 'broom' ? '먼지 뭉치를 눌러서 쓸어요' : tool === 'mop' ? '얼룩을 쓱쓱 문질러요' : dusterBack ? '청소 도구함으로 가요' : tool === 'duster' ? '먼지를 톡톡 두드려요' : held ? '장난감 상자로 가요' : '할 일을 찾아 다가가요';
      actBtn.style.display = t ? '' : 'none';
      if (lb !== nearLabel) { nearLabel = lb; actBtn.textContent = lb; actBtn.disabled = !t; }
    };

    // 점검 봇용: 다음에 할 일을 하나씩 해요
    R3.debug = {
      kind: 'clean', get step() { return step; }, get busy() { return busy; },
      stainScreen() { const q = stains.find(x => !x.gone); if (!q) return null; const r = V.holder.getBoundingClientRect(), c = V.px(new T.Vector3(q.x, 0, q.z)); return { x: r.left + c.x, y: r.top + c.y, near: pd(q.x, q.z), prog: q.prog }; },
      get mopping() { return tool === 'mop'; },
      next() {
        const qa = document.querySelector('#quiz .qa'); if (qa) { const cq = (m.qz || m.quiz).find(q => document.querySelector('#quiz h3').textContent.includes(q.q)); const b = document.querySelector(`#quiz .qa[data-i="${cq.ok}"]`); if (!b.classList.contains('right')) b.click(); return 'quiz'; }
        if (busy || ended) return 'wait';
        if (step === 0) { openWindow(); return 'window'; }
        if (step === 1) { const t = toys.find(x => !x.done); if (!held) pickToy(t); else putToy(); return 'toy'; }
        if (step === 2) { if (dusterBack) putDuster(); else if (tool !== 'duster') takeDuster(); else { const s = spots.find(x => !x.gone); p.set(s.stand[0], 0, s.stand[1]); dust(s); } return 'dust'; }
        if (step === 3) { if (!tool) takeBroom(); else if (tool === 'broom') { const q = piles.find(x => !x.gone); if (q) sweepOne(q); } else { const q = stains.find(x => !x.gone); if (q) cleanStain(q); } return 'floor'; }
        if (step === 4) { stow(); return 'stow'; }
        return 'done';
      }
    };
  }

  /* ================= 나의 방(허브) ================= */
  function cactus() { const g = G(); cyl(g, 0.16, 0.12, 0.2, '#e8974a', 0, 0.1, 0, 12); cyl(g, 0.1, 0.1, 0.42, '#6dbb72', 0, 0.4, 0, 10); ball(g, 0.1, '#6dbb72', 0, 0.61, 0); cyl(g, 0.055, 0.055, 0.2, '#6dbb72', 0.16, 0.42, 0, 8); ball(g, 0.06, '#f27ba6', 0, 0.72, 0); return g; }
  function cat() {
    const g = G(), c = '#f2a65a';
    ball(g, 0.3, c, 0, 0.28, 0).scale.set(1, 0.9, 1.25); ball(g, 0.23, c, 0, 0.58, 0.28);
    [-1, 1].forEach(s => { cone(g, 0.08, 0.16, c, s * 0.13, 0.82, 0.26, 4); ball(g, 0.035, '#222', s * 0.09, 0.62, 0.48); });
    ball(g, 0.03, '#f27ba6', 0, 0.55, 0.5); cyl(g, 0.045, 0.03, 0.5, c, 0.1, 0.4, -0.38, 8).rotation.x = -0.6;
    return g;
  }
  function trophy() { const g = G(); box(g, 0.34, 0.1, 0.34, '#8a5a22', 0, 0.05, 0); cyl(g, 0.05, 0.08, 0.2, '#ffc93c', 0, 0.2, 0, 10); cyl(g, 0.22, 0.1, 0.3, '#ffc93c', 0, 0.45, 0, 14); [-1, 1].forEach(s => { arc(g, 0.1, 0.025, '#ffc93c', s * 0.22, 0.47, 0).rotation.z = s * -PI / 2; }); return g; }
  function kingModel() {
    const g = G(), b = G(); g.add(b); blob(g, 1.2);
    ball(b, 1.1, '#8d857c', 0, 1.15, 0);
    for (let i = 0; i < 9; i++) { const a = PI * (0.82 + i / 8 * 1.36); ball(b, 0.42, i % 2 ? '#9c958c' : '#7d756c', Math.cos(a) * 0.95, 1.1 + Math.sin(i * 2.3) * 0.5, Math.sin(a) * 0.95); }
    [-1, 1].forEach(s => { ball(b, 0.22, '#ffffff', s * 0.4, 1.45, 0.95); ball(b, 0.1, '#222', s * 0.38, 1.43, 1.14); box(b, 0.5, 0.09, 0.06, '#222', s * 0.4, 1.74, 1.02).rotation.z = s * -0.4; });
    const mouth = arc(b, 0.3, 0.05, '#222', 0, 0.85, 1.02);
    cyl(b, 0.5, 0.42, 0.3, '#ffd24a', 0, 2.3, 0, 16); for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; cone(b, 0.12, 0.3, '#ffd24a', Math.cos(a) * 0.42, 2.58, Math.sin(a) * 0.42, 6); }
    ball(b, 0.09, '#e8635a', 0, 2.3, 0.5);
    return { g, b, mouth };
  }

  function hub(open) {
    const done = id => starsOf(id) > 0, total = totalStars(), prog = clearedCount() / MISSIONS.length;
    const dim = c => '#' + new T.Color(c).lerp(new T.Color('#b5a58c'), (1 - prog) * 0.6).getHexString();
    const V = makeView($('#view'), { fitL: [0.96, -0.96], fitP: [0.96, -0.96], topPad: 10, light: 1.45 + 0.65 * prog, clear: dim('#fff0d2') }), scene = V.scene;
    const dc = decoNow();
    shell(scene, { wall: dc.wall.wall, wall2: dc.wall.wall2, base: dc.wall.base, rug: dc.rug.rg });
    if (!done('clean')) box(scene, 1.8, 1.3, 0.06, mat('#aeb6ba', false, 0.96), 1.65, 2.1, -5.04);
    const S = {
      bed: { x: -4.5, z: -3.1, w: 2.8, d: 3.7 }, desk: { x: -0.9, z: -4.35, w: 2.6, d: 1.2 }, shelf: { x: 4.3, z: -4.45, w: 2.0, d: 1.0 },
      toy: { x: 4.6, z: 3.3, w: 2.0, d: 1.3 }, umb: { x: 5.4, z: -1.6, w: 0.9, d: 0.9 }, ward: { x: -5.2, z: 2.7, w: 1.9, d: 1.1 }, bins: { x: -0.9, z: 4.25, w: 3.0, d: 0.9 }
    };
    put(scene, S.bed, F.bed); put(scene, S.desk, F.desk); put(scene, S.shelf, F.lowShelf); put(scene, S.toy, F.toy); put(scene, S.umb, F.umb);
    put(scene, S.ward, g => F.wardrobe(g, 1.9, 2.5));
    put(scene, S.bins, g => ['#9aa3ad', '#ff9f43', '#5b8def'].forEach((c, i) => M.openBox(g, 0.85, 0.9, 0.8, c, 0, -1 + i, 0)));
    const add = (model, x, y, z, s = 1.2, ry = 0) => { model.position.set(x, y, z); model.scale.multiplyScalar(s); model.rotation.y = ry; scene.add(model); return model; };
    // 어질러진 모습: 미션을 끝내면 정리된 모습으로 바뀌어요
    if (done('room')) {
      const b = M.blanket(true); b.scale.set(3.1, 1, 3.3); add(b, -4.5, 0.82, -2.55, 1); add(M.bear(), 4.6, 0.55, 3.2, 1.1); add(M.stoodUmbrella(), 5.4, 0.06, -1.6, 1.1);
    } else {
      add(M.blanket(false), -4.4, 0.8, -2.4, 2.2); add(M.umbrella(false), 1.7, 0, -0.5); add(M.soccer(false), -1.0, 0, 1.5); add(M.bear(), 1.0, 0, 1.6, 1.2, 0.5); add(M.socks(), -0.5, 0, -0.7); add(M.emptyBox(), 2.3, 0, 0.9, 1.1, 0.4);
    }
    if (!done('closet')) { add(M.lay('tee', '#ffd24a'), -3.5, 0, 1.9, 1.2, 0.4); add(M.lay('jeans', '#4a6fb5'), -3.8, 0, 3.5, 1.2, -0.5); add(M.lay('jacket', '#e8635a'), -2.9, 0, 4.2, 1.1, 1.2); }
    if (done('desk')) [['#e8635a', '동화책'], ['#6c8cf5', '위인전'], ['#ffd24a', '수학'], ['#6dbb72', '과학만화']].forEach((c, i) => add(M.bookUp(c[0], 0.14, c[1]), 3.7 + i * 0.2, 0.08, -4.3, 0.9));
    else { add(M.book('#e8635a'), -2.2, 0, -2.9, 1.2, 0.5); add(M.sheet(), -0.2, 0, -3.0, 1.2, -0.3); add(M.book('#6dbb72'), 0.7, 0, -3.2, 1.2, 1.0); }
    if (!done('trash')) { add(M.can(false), 1.3, 0, 3.7, 1.2); add(M.banana(), -2.9, 0, 3.4, 1.2); add(M.can(true), 0.9, 0, 4.4, 1.2); }
    box(scene, 0.75, 0.06, 0.55, '#3a3f55', -4.5, 0.99, -1.2); box(scene, 0.65, 0.01, 0.45, done('digital') ? '#9fdcff' : '#e8635a', -4.5, 1.022, -1.2);
    // 꾸미기 보상
    if (rewardOn({ n: 3 })) add(cactus(), -1.9, 1.29, -4.4, 1.1);
    if (rewardOn({ n: 6 })) face(scene, '🌈', 0.9, 0.7, -6.06, 2.2, 0.2).rotation.y = PI / 2;
    const pet = rewardOn({ n: 9 }) ? add(cat(), 1.3, 0, -1.4, 1.2, -0.5) : null;
    if (rewardOn({ n: 12 })) [['#e8635a', 0], ['#ffd24a', 0.5], ['#6c8cf5', -0.45]].forEach((d, i) => { ball(scene, 0.36, d[0], -2.7 + d[1], 2.5 + i * 0.3, -4.7).scale.y = 1.15; box(scene, 0.015, 2.0 + i * 0.3, 0.015, '#888', -2.7 + d[1] * 0.6, 1.2 + i * 0.15, -4.7).rotation.z = d[1] * 0.28; });
    if (rewardOn({ n: 15 })) for (let i = 0; i < 12; i++) cone(scene, 0.17, 0.32, ['#f27ba6', '#ffd24a', '#3bb8a5', '#6c8cf5', '#e8974a'][i % 5], -5.4 + i * 0.98, 3.05 - Math.sin(i / 11 * PI) * 0.25, -5.1, 4).rotation.x = PI;
    if (rewardOn({ n: 18 })) add(trophy(), 4.9, 2.04, -4.65, 1.2);

    const solids = Object.keys(S).map(k => S[k]);
    const blocked = (x, z) => wall(x, z) || solids.some(s => inRect(x, z, s, 0.32));
    const W = makeWalker(V, { blocked, x: 0.3, z: 2.2 }), p = W.me.g.position;
    const bunnies = done('clean') ? [] : [0, 1, 2].map(k => { const g = dustBunny(); g.position.set(-2.5 + k * 2.4, 0, 2.6 - k * 1.6); scene.add(g); return { g, tx: g.position.x, tz: g.position.z, wait: k }; });

    const hits = [], hitMat = new T.MeshBasicMaterial({ visible: false });
    const SPOT = {
      room: { at: [0.3, 1.5, 0.6], pt: [0.3, 0.6] }, closet: { at: [-5.2, 2.75, 2.7], s: S.ward }, desk: { at: [-0.9, 2.3, -4.35], s: S.desk },
      digital: { at: [-4.5, 1.6, -1.2], s: S.bed }, clean: { at: [1.65, 2.95, -5.0], pt: [1.65, -4.6] }, trash: { at: [-0.9, 1.2, 4.25], s: S.bins }
    };
    const marks = MISSIONS.map((m, i) => {
      const d = SPOT[m.id], n = starsOf(m.id);
      const l = label(`${m.icon} ${m.short}`, n ? '#3bb8a5' : '#8f6be8', starText(n)); l.position.set(...d.at); scene.add(l);
      const t = { id: m.id, l, y: d.at[1], bob: !n, i, x: d.s ? d.s.x : d.pt[0], z: d.s ? d.s.z : d.pt[1], near: () => (d.s ? rectDist(p, d.s) < 1.0 : Math.hypot(p.x - d.pt[0], p.z - d.pt[1]) < 0.9) };
      const h = mesh(new T.SphereGeometry(1.0, 8, 6), hitMat, d.at[0], d.at[1] + 0.3, d.at[2], scene); h.userData = t; hits.push(h);
      if (d.s) { const h2 = mesh(new T.BoxGeometry(d.s.w, 2.2, d.s.d), hitMat, d.s.x, 1.1, d.s.z, scene); h2.userData = t; hits.push(h2); }
      return t;
    });
    let king = null;
    if (allCleared() && !save.boss) {
      king = kingModel(); king.g.position.set(2.6, 0, -1.6); king.g.scale.setScalar(0.75); scene.add(king.g);
      const l = label('👑 먼지 대왕', '#e8635a', '결전에 나서요!'); l.position.set(2.6, 2.3, -1.6); scene.add(l);
      const t = { id: 'boss', l, y: 2.3, bob: true, i: 7, x: 2.6, z: -1.6, near: () => Math.hypot(p.x - 2.6, p.z + 1.6) < 2.0 };
      const h = mesh(new T.SphereGeometry(1.3, 8, 6), hitMat, 2.6, 1.2, -1.6, scene); h.userData = t; hits.push(h); marks.push(t);
    }
    V.holder.addEventListener('pointerdown', e => {
      const t = V.pick(e, hits)[0];
      if (t) { SFX.tap(); if (t.near()) return open(t.id); W.goTo(t.x, t.z, t.near, () => open(t.id)); return; }
      const q = V.floorPoint(); if (q) W.goTo(q.x, q.z);
    });
    let spark = 0;
    V.onStep = dt => {
      const time = V.time;
      W.update(dt);
      marks.forEach(t => { if (t.bob) t.l.position.y = t.y + Math.sin(time * 3 + t.i) * 0.1; });
      if (king) { king.b.position.y = Math.sin(time * 2.4) * 0.12; king.g.rotation.y = Math.atan2(p.x - 2.6, p.z + 1.6); }
      if (pet) pet.rotation.y = Math.atan2(p.x - 1.3, p.z + 1.4);
      bunnies.forEach(b => {
        b.wait -= dt;
        const dx = b.tx - b.g.position.x, dz = b.tz - b.g.position.z, d = Math.hypot(dx, dz);
        if (d > 0.1) { b.g.position.x += dx / d * dt * 1.3; b.g.position.z += dz / d * dt * 1.3; b.g.position.y = Math.abs(Math.sin(time * 9)) * 0.18; b.g.rotation.y = Math.atan2(dx, dz); }
        else if (b.wait < 0) { b.wait = 1 + Math.random() * 2; const x = -4 + Math.random() * 8, z = -2 + Math.random() * 6; if (!blocked(x, z)) { b.tx = x; b.tz = z; } }
      });
      if (save.boss) { spark -= dt; if (spark < 0) { spark = 0.5; V.burst(new T.Vector3(-5 + Math.random() * 10, 0.3 + Math.random() * 2, -4 + Math.random() * 8), '#ffd24a', 2, 0.5); } }
    };
    R3.debug = { kind: 'hub', marks, go: id => open(id) };
  }

  /* ================= 먼지 대왕 결전 ================= */
  function boss() {
    const st = { hp: 8, max: 8, hearts: 3, qs: bossQuestions(), qi: 0, score: 0 };
    cur = { m: BOSS, st };
    const hearts = () => '❤️'.repeat(st.hearts) + '🤍'.repeat(3 - st.hearts);
    screen('duel', `<div class="duel-view">${VIEW_HTML}<div class="r3d-bubble hide" id="bubble"></div></div>
      <div class="duel-side">
        <header class="hud"><button class="ibtn" id="pause" aria-label="일시정지">⏸</button>
          <div class="hud-t"><b>먼지 대왕과 결전</b><span>맞으면 ○, 틀리면 ×</span></div>
          <div class="hud-s"><span class="pill hearts">${hearts()}</span></div></header>
        <div class="hpbar" aria-label="먼지 대왕의 힘"><i style="width:100%"></i><span></span></div>
        <div class="qcard"><h3 id="qq"></h3><p id="ex" class="ex"></p></div>
        <div class="ox"><button class="oxb o" data-a="1" aria-label="맞아요">○</button><button class="oxb x" data-a="0" aria-label="틀려요">×</button></div>
        <button class="btn big hide" id="nx">다음 ▶</button>
      </div>`);
    const V = makeView($('#view'), { fitL: [0.94, -0.94], fitP: [0.94, -0.94], topPad: 10, light: 1.7, clear: '#d9cdb8', home: [0, 1.3, 0],
      corners: [[-4.2, 0, -2.6], [4.2, 0, -2.6], [-4.2, 0, 2.6], [4.2, 0, 2.6], [-4.2, 4.4, -2.6], [4.2, 4.4, -2.6]] }), scene = V.scene;
    shell(scene, { win: -3.5 });
    [[-4.5, 2.5], [4.6, -3.2], [0.5, 3.4], [-2.8, -3.6]].forEach(q => { const g = pile(); g.position.set(q[0], 0, q[1]); g.scale.setScalar(1.6); scene.add(g); });
    const K = kingModel(), KP = new T.Vector3(2.0, 0, -0.9); K.g.position.copy(KP); K.g.rotation.y = -0.95; scene.add(K.g);
    const me = hero(), HP = new T.Vector3(-2.4, 0, 1.0); me.g.scale.setScalar(1.25); me.g.position.copy(HP); me.g.rotation.y = 1.15; scene.add(me.g);
    V.anchor = () => KP.clone().setY(3.4 * kScale + 0.6);
    let kScale = 1, hurt = 0, laugh = 0, shake = 0, cheer = 0, answered = false, ending = false;
    const sizeOf = () => 0.5 + 0.5 * st.hp / st.max;
    const bar = () => { $('.hpbar i').style.width = (st.hp / st.max * 100) + '%'; $('.hpbar span').textContent = `먼지 대왕의 힘 ${st.hp}/${st.max}`; $('.hearts').textContent = hearts(); };
    function ask() {
      const q = st.qs[st.qi % st.qs.length]; answered = false;
      $('#qq').textContent = q.q; const ex = $('#ex'); ex.className = 'ex'; ex.textContent = '';
      $$('.oxb').forEach(o => { o.disabled = false; o.classList.remove('right', 'wrong'); });
      $('#nx').classList.add('hide'); bar();
    }
    function shot(from, to, color, r, done) {
      const b = ball(scene, r, color, from.x, from.y, from.z);
      V.tween(0.45, t => { b.position.lerpVectors(from, to, t); b.position.y += Math.sin(t * PI) * 1.2; }, () => { scene.remove(b); b.geometry.dispose(); V.burst(to, color, 16); done(); });
    }
    $('#pause').onclick = () => { SFX.tap(); openMenu('play'); };
    $('.ox').addEventListener('click', e => {
      const b = e.target.closest('.oxb'); if (!b || answered) return;
      answered = true;
      const q = st.qs[st.qi % st.qs.length], right = (b.dataset.a === '1') === q.a, ex = $('#ex');
      $$('.oxb').forEach(o => { o.disabled = true; }); b.classList.add(right ? 'right' : 'wrong');
      if (right) {
        bossRight(q); st.hp--; st.score += 100; SFX.pick(); cheer = 0.5;
        ex.className = 'ex ok'; ex.textContent = '⭕ 맞혔어요! ' + q.tip;
        shot(HP.clone().setY(1.8), KP.clone().setY(1.3 * kScale), '#6cc5ff', 0.26, () => { SFX.hit(); hurt = 0.6; V.say(st.hp > 0 ? '으악! 깨끗해진다!' : '으아아악…!', 1.6); });
      } else {
        st.hearts--; SFX.bad(); laugh = 1.2; V.say('크하하! 틀렸다!', 1.6);
        ex.className = 'ex bad'; ex.textContent = `❌ 아쉬워요! 답은 ${q.a ? '○' : '×'}. ${q.tip}`;
        shot(KP.clone().setY(1.5 * kScale), HP.clone().setY(1.3), '#8d857c', 0.3, () => { shake = 0.7; });
      }
      bar();
      const nx = $('#nx'); nx.classList.remove('hide');
      nx.textContent = st.hp <= 0 || st.hearts <= 0 ? '결과 보기 ▶' : '다음 ▶';
    });
    $('#nx').onclick = () => {
      if (ending || !answered) return;
      SFX.tap(); st.qi++;
      if (st.hp <= 0) {
        ending = true; $('#nx').classList.add('hide');
        V.tween(0.9, t => { K.g.scale.setScalar(Math.max(0.01, kScale * (1 - t))); K.g.rotation.y += 0.4; }, () => { V.burst(KP.clone().setY(1), '#ffd24a', 40); SFX.ok(8); });
        later(1500, () => bossEnd(st, true));
      } else if (st.hearts <= 0) bossEnd(st, false);
      else ask();
    };
    V.onStep = dt => {
      const time = V.time;
      if (!ending) { kScale += (sizeOf() - kScale) * Math.min(1, dt * 5); K.g.scale.setScalar(kScale); }
      K.b.position.y = Math.sin(time * 2.4) * 0.12 + (laugh > 0 ? Math.abs(Math.sin(time * 16)) * 0.35 : 0);
      K.b.rotation.z = hurt > 0 ? Math.sin(hurt * 40) * 0.25 : 0; K.mouth.rotation.z = hurt > 0 ? PI : 0; K.mouth.position.y = hurt > 0 ? 0.6 : 0.85;
      if (hurt > 0) hurt -= dt; if (laugh > 0) laugh -= dt;
      me.body.position.y = cheer > 0 ? Math.sin((0.5 - cheer) * PI * 2) * 0.35 : Math.sin(time * 2.2) * 0.015; if (cheer > 0) cheer -= dt;
      me.arms[1].rotation.x = cheer > 0 ? -2.6 : 0;
      if (shake > 0) { shake -= dt; me.head.rotation.y = Math.sin(shake * 28) * 0.55; me.g.position.x = HP.x + Math.sin(shake * 40) * 0.08; } else { me.head.rotation.y = 0; me.g.position.x = HP.x; }
    };
    ask();
    R3.debug = { kind: 'boss', st };
  }

  R3.clean = clean; R3.hub = hub; R3.boss = boss;
})();

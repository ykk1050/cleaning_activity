/* 타임어택의 입체 화면: ○× 퀴즈를 방 위에 띄우고, 드문 물건의 모양을 만들어요.
   물건 정리·태블릿·청소·옷 개기는 미션 화면을 그대로 써요(rush.js). */
window.Rush3D = (function () {
  let S = null; // 지금 쓰는 방

  // 타임어택에만 나오는 드문 물건의 모양
  const K = () => R3.kit;
  const RARE_LOOK = {
    '생일 선물 로봇': () => { const { G, box, ball } = K(), g = G(); box(g, 0.34, 0.34, 0.24, '#8fa3b8', 0, 0.34, 0); box(g, 0.26, 0.22, 0.22, '#c6d3e0', 0, 0.63, 0); [-0.06, 0.06].forEach(x => ball(g, 0.035, '#e8635a', x, 0.65, 0.12)); [-0.1, 0.1].forEach(x => box(g, 0.1, 0.18, 0.14, '#5b6b7d', x, 0.09, 0)); [-0.23, 0.23].forEach(x => box(g, 0.08, 0.28, 0.1, '#5b6b7d', x, 0.36, 0)); ball(g, 0.04, '#ffd24a', 0, 0.82, 0); return g; },
    '깨끗이 씻은 빈 병': () => { const { G, cyl } = K(), g = G(); cyl(g, 0.17, 0.17, 0.5, '#9fdcc8', 0, 0.25, 0); cyl(g, 0.07, 0.17, 0.14, '#9fdcc8', 0, 0.57, 0); cyl(g, 0.075, 0.075, 0.1, '#e8974a', 0, 0.69, 0); return g; },
    '단이 뜯어진 치마': () => { const { G, cyl, box } = K(), g = G(); cyl(g, 0.17, 0.42, 0.5, '#f27ba6', 0, 0.3, 0, 14); cyl(g, 0.18, 0.18, 0.08, '#c14f77', 0, 0.58, 0); box(g, 0.2, 0.04, 0.02, '#ffffff', 0.12, 0.09, 0.4).rotation.z = 0.35; return g; },
    '크고 무거운 지도책': () => { const { G, box, ball } = K(), g = G(); box(g, 0.72, 0.2, 0.54, '#3f7a4a', 0, 0.1, 0); box(g, 0.68, 0.14, 0.5, '#fff7e8', 0.03, 0.1, 0.02); box(g, 0.72, 0.03, 0.54, '#3f7a4a', 0, 0.2, 0); ball(g, 0.14, '#4a90d9', 0, 0.22, 0).scale.y = 0.2; return g; },
    '상 받은 날 사진': () => { const { G, box, ball } = K(), g = G(); box(g, 0.62, 0.48, 0.05, '#c98a55', 0, 0.3, 0); box(g, 0.52, 0.38, 0.02, '#bfe9ff', 0, 0.3, 0.035); ball(g, 0.08, '#ffd6b0', 0, 0.34, 0.05).scale.z = 0.3; box(g, 0.2, 0.14, 0.02, '#ffd24a', 0, 0.19, 0.05); return g; },
    '깨진 도자기 컵': () => { const { G, cyl, box, torus } = K(), g = G(); cyl(g, 0.24, 0.2, 0.34, '#f1ecdc', -0.08, 0.17, 0, 14); torus(g, 0.11, 0.035, '#f1ecdc', -0.34, 0.19, 0); box(g, 0.18, 0.05, 0.14, '#f1ecdc', 0.3, 0.03, 0.18).rotation.y = 0.6; box(g, 0.12, 0.05, 0.1, '#f1ecdc', 0.36, 0.03, -0.12).rotation.y = -0.4; box(g, 0.02, 0.2, 0.02, '#6b5a45', -0.02, 0.22, 0.23).rotation.z = 0.5; return g; }
  };

  function make() {
    const { T, G, shell, makeView, makeWalker } = R3.kit;
    const holder = document.getElementById('view');
    const V = makeView(holder, { dir: [0, 0.68, 1], home: [0, 0.8, 0], corners: [[-5.3, 0, -3.2], [5.3, 0, -3.2], [-5.3, 0, 3.2], [5.3, 0, 3.2], [-5.3, 3.9, -2.4], [5.3, 3.9, -2.4]], fitL: [0.46, -0.98], fitP: [0.45, -0.72] });
    shell(V.scene, { rug: null, win: 5.0 });
    const W = makeWalker(V, { x: -3.2, z: 1.8, speed: 7.5, blocked: (x, z) => x < -5.4 || x > 5.4 || z < -0.75 || z > 3.4 }), me = W.me;
    V.anchor = () => me.g.position.clone().setY(3);
    const s = { V, W, me, holder, dyn: G(), hits: [], down: null, rub: null, hitMat: new T.MeshBasicMaterial({ visible: false }) };
    V.scene.add(s.dyn);
    W.bindStick(document.getElementById('stick'), document.getElementById('knob'));
    const act = document.getElementById('act'); act.onclick = () => { if (s.act) s.act(); }; W.onAct = act.onclick;
    V.onStep = dt => { W.update(dt); if (s.tick) s.tick(dt); };
    holder.addEventListener('pointerdown', e => { if (s.down) s.down(e); });
    holder.addEventListener('pointermove', e => { if (s.rub) s.rub(e); });
    ['pointerup', 'pointercancel'].forEach(n => holder.addEventListener(n, () => { if (s.up) s.up(); }));
    return s;
  }
  function clear(s) {
    s.down = s.rub = s.up = s.tick = s.act = null; s.hits = []; s.W.goal = null; s.W.arms = 0; s.W.frozen = true; s.W.move.x = s.W.move.y = 0; document.querySelector('.screen').classList.remove('walking');
    s.dyn.traverse(o => {
      if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose();
      if (o.material && o.material.map) { o.material.map.dispose(); o.material.dispose(); }
    });
    s.V.scene.remove(s.dyn); s.dyn = R3.kit.G(); s.V.scene.add(s.dyn);
  }
  const alive = () => S && !S.V.dead && S.holder.isConnected;

  return {
    // 화면이 없으면(처음, 옷 개기를 다녀온 뒤) 새로 만들고, 있으면 놓인 것만 치워요
    frame(headHtml, body, onBuild) {
      if (!alive()) {
        screen('r3d rush', R3.kit.VIEW_HTML + headHtml + R3.kit.PLAY_HTML + '<div class="rush3-panel" id="rpanel"></div>');
        S = make(); S.W.frozen = true; onBuild();
      } else clear(S);
      document.getElementById('rpanel').innerHTML = body;
    },
    mood(good) { if (alive()) { if (good) S.W.hop = 0.5; else S.W.shake = 0.7; } },
    get view() { return alive() ? S.V : null; },
    // 드문 물건의 모양 (미션 방에는 없는 것들)
    rareLook: n => RARE_LOOK[n]
  };
})();

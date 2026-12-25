/* 타임어택의 입체 화면: 방 하나를 계속 두고, 과제마다 놓인 것만 바꿔요.
   물건 정리는 가구를 눌러 보내고, 먼지는 문질러 닦고, 퀴즈는 방 위에 글판을 띄워요. */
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
    const { T, mat, mesh, G, shell, hero, makeView } = R3.kit;
    const holder = document.getElementById('view');
    const V = makeView(holder, { dir: [0, 0.68, 1], home: [0, 0.8, 0], corners: [[-5.3, 0, -3.2], [5.3, 0, -3.2], [-5.3, 0, 3.2], [5.3, 0, 3.2], [-5.3, 3.9, -2.4], [5.3, 3.9, -2.4]], fitL: [0.46, -0.98], fitP: [0.45, -0.72] });
    shell(V.scene, { rug: null, win: 5.0 });
    const me = hero(); me.g.position.set(-4.6, 0, 1.6); me.g.rotation.y = 0.5; V.scene.add(me.g);
    const s = { V, me, holder, dyn: G(), hits: [], hop: 0, shake: 0, down: null, rub: null, hitMat: new T.MeshBasicMaterial({ visible: false }) };
    V.scene.add(s.dyn);
    V.onStep = dt => {
      if (s.hop > 0) { s.hop -= dt; me.body.position.y = Math.max(0, Math.sin((0.5 - s.hop) * Math.PI * 2)) * 0.45; } else me.body.position.y = Math.sin(V.time * 2.2) * 0.015;
      if (s.shake > 0) { s.shake -= dt; me.head.rotation.y = Math.sin(s.shake * 28) * 0.55; } else me.head.rotation.y = 0;
    };
    holder.addEventListener('pointerdown', e => { if (s.down) s.down(e); });
    holder.addEventListener('pointermove', e => { if (s.rub) s.rub(e); });
    ['pointerup', 'pointercancel'].forEach(n => holder.addEventListener(n, () => { if (s.up) s.up(); }));
    return s;
  }
  function clear(s) {
    s.down = s.rub = s.up = null; s.hits = [];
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
        screen('r3d rush', R3.kit.VIEW_HTML + headHtml + '<div class="rush3-panel" id="rpanel"></div>');
        S = make(); onBuild();
      } else clear(S);
      document.getElementById('rpanel').innerHTML = body;
    },
    mood(good) { if (alive()) { if (good) S.hop = 0.5; else S.shake = 0.7; } },
    get view() { return alive() ? S.V : null; },

    /* 물건 하나를 세 가구 가운데 알맞은 곳으로 */
    sort({ mid, ri, it, zones, onPrep, onChoose }) {
      const { T, mesh, G, label, emojiSprite, blob } = R3.kit, s = S, V = s.V, scene = R3.SCENES[mid][ri];
      const places = zones.map((z, i) => {
        const P = scene.places[z.id], x = (i - 1) * 3.6, g = G(); g.position.set(x, 0, -1.9); blob(g, Math.max(P.w, P.d) * 0.55); P.build(g);
        g.scale.setScalar(Math.min(1, 2.7 / P.w)); s.dyn.add(g);
        const l = label(z.name, z.c, z.desc); l.position.set(x, 3.15, -1.5); l.scale.multiplyScalar(0.9); s.dyn.add(l);
        const hit = mesh(new T.BoxGeometry(3.3, 4.2, 1.8), s.hitMat, x, 2.1, -1.9, s.dyn); hit.userData = { z }; s.hits.push(hit);
        return { z, x, g };
      });
      const look = scene.look[it.n] || (RARE_LOOK[it.n] && { make: RARE_LOOK[it.n] }), g = G(); g.position.set(0, 0, 1.7); s.dyn.add(g); blob(g, 0.6);
      let model = look ? look.make() : emojiSprite(it.e, 1.2);
      if (!look) model.position.y = 0.6;
      g.add(model); g.scale.setScalar(Math.min(1.9, ((look && look.size) || 1.35) * 1.35));
      const hit = mesh(new T.SphereGeometry(0.75, 8, 6), s.hitMat, 0, 0.4, 0, g); hit.userData = { item: true }; s.hits.push(hit);
      let tag = null;
      const name = (text, sub) => { if (tag) s.dyn.remove(tag); tag = label(text, '#3b2f2f', sub); tag.position.set(0, 0.25, 2.9); s.dyn.add(tag); };
      const gone = { v: false };
      name(it.n, it.prep ? '👆 ' + it.prep.label : null);
      s.down = e => {
        if (gone.v) return;
        const u = V.pick(e, s.hits)[0]; if (!u) return;
        if (u.item) onPrep(); else onChoose(u.z.id);
      };
      return {
        prepped() {
          if (look && look.after) { g.remove(model); model = look.after(); g.add(model); }
          name((it.prep && it.prep.n) || it.n); V.burst(g.position.clone().setY(0.8), '#ffd24a', 16); s.hop = 0.4;
        },
        fly(id) {
          const p = places.find(q => q.z.id === id); gone.v = true; s.dyn.remove(tag);
          const from = g.position.clone(), to = new T.Vector3(p.x, 1.3, -1.2), s0 = g.scale.x;
          V.tween(0.45, t => { g.position.lerpVectors(from, to, t); g.position.y += Math.sin(t * Math.PI) * 1.6; g.scale.setScalar(s0 * (1 - t * 0.35)); }, () => V.burst(to, p.z.c, 16));
        },
        nope(id) { const p = places.find(q => q.z.id === id); V.tween(0.4, t => { p.g.position.x = p.x + Math.sin(t * 22) * 0.18 * (1 - t); }); }
      };
    },

    /* 바닥 얼룩 4개를 문질러 닦기 */
    scrub(onDone) {
      const { T, mat, disc, G } = R3.kit, s = S, V = s.V;
      let left = 4, last = null, down = false;
      const spots = [[-2.6, 0.2], [0.1, 1.6], [2.8, 0], [0.9, -1.2]].map(q => {
        const mt = mat('#7a5c3e', false, 0.7).clone(); mt.transparent = true;
        const g = disc(s.dyn, 0.75, mt, q[0], 0.02, q[1]); g.scale.set(1.2, 0.85, 1);
        return { g, mt, x: q[0], z: q[1], hp: 1 };
      });
      const wipe = (q, n) => {
        if (q.hp <= 0) return;
        q.hp -= n; q.mt.opacity = Math.max(0, 0.7 * q.hp); SFX.tone(300 + Math.random() * 250, 0.04, 'triangle', 0.05);
        if (q.hp > 0) return;
        s.dyn.remove(q.g); V.burst(new T.Vector3(q.x, 0.2, q.z), '#bfe9ff', 14, 0.7);
        if (--left === 0) onDone();
      };
      const at = f => spots.find(q => q.hp > 0 && Math.hypot(f.x - q.x, f.z - q.z) < 1.2);
      const floor = e => { V.pick(e, []); return V.floorPoint(); };
      s.down = e => { down = true; last = floor(e); const q = last && at(last); if (q) wipe(q, 0.34); };
      s.rub = e => {
        if (!down) return; const f = floor(e); if (!f || !last) return;
        const q = at(f), d = Math.min(0.6, f.distanceTo(last)); last = f;
        if (q && d > 0.02) { wipe(q, d / 3); if (Math.random() < 0.15) V.burst(new T.Vector3(f.x, 0.1, f.z), '#bfe9ff', 2, 0.3); }
      };
      s.up = () => { down = false; };
      return { solve() { spots.forEach(q => wipe(q, 9)); }, screen() { const q = spots.find(x => x.hp > 0); if (!q) return null; const r = V.holder.getBoundingClientRect(), p = V.px(new T.Vector3(q.x, 0, q.z)); return { x: r.left + p.x, y: r.top + p.y, left }; } };
    }
  };
})();

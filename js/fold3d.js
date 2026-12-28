/* 옷 개기의 입체 화면: 탁자 위에 옷을 펼쳐 놓고, 접는 선을 축으로 천이 실제로 넘어가요.
   접는 계산은 fold.js 것을 그대로 쓰고, 여기서는 그리기와 손가락 위치 바꾸기만 해요. */
(function () {
  // 도화지 100칸 = 탁자 위 10
  const wx = u => (u - 50) * 0.1;
  const SLOT_X = [-3.1, 0, 3.1], BOX_Z = 2.9, PIECE_Z = -1.3, GAP = 0.07;

  // 천 그리기 도구: 옷 개기 화면과 정리 미션의 작업대(prep3d.js)가 함께 써요
  let kit = null;
  function tools() {
    if (kit) return kit;
    const { T, mat, box, G } = R3.kit;
  const lineMat = new T.LineBasicMaterial({ color: '#5a4632', transparent: true, opacity: 0.55 });
  const flat = (pts, y, color, side) => {
    const sh = new T.Shape(pts.map(p => new T.Vector2(wx(p[0]), -wx(p[1]))));
    const geo = new T.ShapeGeometry(sh); geo.rotateX(-Math.PI / 2);
    const m = new T.Mesh(geo, mat(color, false)); if (side === 'back') m.material = backMat(color);
    m.position.y = y; return m;
  };
  const backs = {};
  const backMat = c => backs[c] || (backs[c] = new T.MeshLambertMaterial({ color: c, side: T.BackSide }));
  const outline = (pts, y) => new T.LineLoop(new T.BufferGeometry().setFromPoints(pts.map(p => new T.Vector3(wx(p[0]), y, wx(p[1])))), lineMat);

  // 천 조각들을 쌓은 순서대로. 몸판은 위·아래 면을, 무늬는 앞면 쪽에만 그려요
  function cloth(layers, g, base) {
    const grp = G(), level = {}; let n = base || 0;
    layers.forEach(l => {
      if (!(l.sid in level)) level[l.sid] = n++;
      const y = 0.04 + level[l.sid] * GAP;
      if (l.kind === 'body') {
        grp.add(flat(l.pts, y + 0.012, g.c)); grp.add(flat(l.pts, y - 0.012, g.c, 'back'));
        grp.add(outline(l.pts, y + 0.016)); grp.add(outline(l.pts, y - 0.016));
      } else if (l.flip) grp.add(flat(l.pts, y - 0.022, g.d, 'back'));
      else { grp.add(flat(l.pts, y + 0.022, g.d)); grp.add(outline(l.pts, y + 0.026)); }
    });
    grp.userData.levels = n - (base || 0);
    return grp;
  }
    // 접는 중인 옷: 접는 선을 축으로 천을 p(0~1)만큼 넘겨요. s가 없으면 접힌 그대로
    function folding(layers, g, s, p) {
      const { split } = FOLDLAB, dyn = G(); if (!s) { dyn.add(cloth(layers, g, 0)); return dyn; }
      const ang = p * Math.PI, parts = split(layers, s), still = cloth(parts.stay, g, 0), mv = cloth(parts.moved, g, still.userData.levels); dyn.add(still);
      const k = s.ax === 'v' ? 0 : 1, low = s.mv === 'L' || s.mv === 'T', top = 0.04 + new Set(layers.map(l => l.sid)).size * GAP;
      const pivot = G(), at = wx(s.at); pivot.position.set(k ? 0 : at, top, k ? at : 0); mv.position.set(k ? 0 : -at, -top, k ? -at : 0); pivot.add(mv); dyn.add(pivot);
      if (k === 0) pivot.rotation.z = low ? -ang : ang; else pivot.rotation.x = low ? ang : -ang;
      if (s.all) pivot.position.y += Math.sin(ang) * 3.6;
      else for (let t = -5.2; t <= 5.2; t += 0.55) box(dyn, k ? 0.32 : 0.09, 0.02, k ? 0.09 : 0.32, '#e8635a', k ? t : at, top + 0.02, k ? at : t);
      dyn.userData.top = top; return dyn;
    }
    // 다 갠 옷 그대로(같은 모양·같은 비율)를 가운데로 옮기고 폭이 w가 되게 똑같은 비율로 줄여요
    function piece(layers, g, w) {
      const b = FOLDLAB.bounds(layers), o = G(), c = cloth(layers, g, 0), k = Math.min(1, w / (Math.max(b.w, b.h * 0.8) * 0.1));
      c.position.set(-wx((b.x0 + b.x1) / 2), 0, -wx((b.y0 + b.y1) / 2)); const q = G(); q.add(c); q.scale.setScalar(k); o.add(q); o.userData.h = b.h * 0.1 * k; return o;
    }
    // 상자에 비스듬히 세운 모습
    function standing(layers, g, w) { const p = piece(layers, g, w), o = G(), t = 1.05; p.rotation.x = t; p.position.set(0, p.userData.h / 2 * Math.sin(t), 0); o.add(p); return o; }
    return (kit = { cloth, folding, piece, standing });
  }

  window.Fold3D = function (stage, st) {
    const { T, mat, box, G, makeView, emojiSprite } = R3.kit;
    const { F, garment, rs, hOf, GARMENTS } = st;
    stage.classList.add('three');
    const V = makeView(stage, { dir: [0, 1, 0.5], home: [0, 0, 0], clear: '#f4e6c9', light: 2.0, corners: [[-5.6, 0, -5.4], [5.6, 0, -5.4], [-5.6, 0, 5.2], [5.6, 0, 5.2], [-5.6, 1.6, 4.4], [5.6, 1.6, 4.4]], fitL: [0.96, -0.96], fitP: [0.9, -0.9] });
    const scene = V.scene;
    // 탁자
    box(scene, 11.2, 0.3, 10.8, '#e7c08a', 0, -0.17, -0.1);
    for (let x = -4.5; x <= 4.6; x += 1.5) box(scene, 0.03, 0.005, 10.8, '#d8ad74', x, -0.015, -0.1);

    let dyn = null, textures = [];
    const { cloth, folding, standing } = tools();
    const pieceOf = (layers, id) => standing(layers, GARMENTS[id], 2.5);
    const stored = {};

    let piece = null, handle = null, spin = null;
    function clear() { if (dyn) { scene.remove(dyn); dyn.traverse(o => { if (o.geometry) o.geometry.dispose(); }); } textures.forEach(t => t.dispose()); textures = []; dyn = G(); scene.add(dyn); piece = handle = spin = null; }

    function draw() {
      if (!F.layers || V.dead) return;
      clear();
      const g = garment();
      if (F.mode === 'fold') {
        const s = rs(F.layers, g.steps[F.si]), fg = folding(F.layers, g, s, F.prog), top = fg.userData.top; dyn.add(fg);
        // 손잡이
        if (F.prog < 0.02 && !F.busy) {
          const h = hOf(F.layers, s), r = s.flip ? 0.75 : 0.5;
          handle = G(); handle.position.set(wx(h.pos[0]), top + 0.1, wx(h.pos[1]));
          const disc = new T.Mesh(new T.CylinderGeometry(r, r, 0.12, 24), mat('#ffd24a')); handle.add(disc);
          const ring = new T.Mesh(new T.TorusGeometry(r, 0.07, 8, 28), mat('#e8974a')); ring.rotation.x = Math.PI / 2; ring.position.y = 0.07; handle.add(ring);
          if (h.flip) { const sp = emojiSprite('🔄', 1.1); sp.position.y = 0.55; handle.add(sp); }
          else { const a = new T.Mesh(new T.ConeGeometry(r * 0.55, r * 1.1, 3), mat('#7a4a10')); a.rotation.set(0, Math.atan2(h.dir[0], h.dir[1]), 0); a.rotateX(Math.PI / 2); a.position.y = 0.16; a.scale.z = 0.35; handle.add(a); }
          dyn.add(handle);
        }
      } else {
        // 칸막이 상자
        box(dyn, 9.6, 0.14, 2.6, '#a88a5a', 0, 0.07, BOX_Z);
        [[9.6, 0.2, 0, -1.3], [9.6, 0.2, 0, 1.3]].forEach(q => box(dyn, q[0], 0.7, q[1], '#c9a46e', q[2], 0.45, BOX_Z + q[3]));
        [-4.75, -1.55, 1.55, 4.75].forEach(x => box(dyn, 0.16, 0.9, 2.6, '#b9925c', x, 0.55, BOX_Z));
        SLOT_X.forEach((x, i) => {
          if (F.slots[i]) { const p = pieceOf(stored[i], F.slots[i]); p.position.set(x, 0.15, BOX_Z + 0.2); dyn.add(p); }
          else box(dyn, 2.7, 0.03, 2.2, '#fff6df', x, 0.16, BOX_Z);
        });
        if (F.piece) {
          piece = pieceOf(F.layers, F.ids[F.gi]);
          piece.position.set(F.piece.x, F.drag ? 0.9 : 0.02, F.piece.y); dyn.add(piece);
        }
      }
    }

    const floor = e => { V.pick(e, []); const f = V.floorPoint(); return f || new T.Vector3(); };
    const units = e => { const f = floor(e); return [f.x * 10 + 50, f.z * 10 + 50]; };
    const screenOf = (x, y, z) => { const r = V.holder.getBoundingClientRect(), p = V.px(new T.Vector3(x, y, z)); return { x: r.left + p.x, y: r.top + p.y }; };
    V.onStep = () => { if (handle) handle.scale.setScalar(1 + Math.sin(performance.now() / 220) * 0.1); };
    return {
      draw, units,
      home: () => ({ x: 0, y: PIECE_Z }),
      point: e => { const f = floor(e); return { x: f.x, y: f.z }; },
      hitPiece: (p, pc) => Math.abs(p.x - pc.x) < 2.0 && Math.abs(p.y - pc.y) < 2.2,
      slotOf: p => (p.y > BOX_Z - 2.2 ? SLOT_X.reduce((best, x, i) => (Math.abs(p.x - x) < 1.6 ? i : best), -1) : -1),
      remember(i) { stored[i] = F.layers; },
      handleScreen(h) {
        const a = screenOf(wx(h.pos[0]), 0, wx(h.pos[1])), b = screenOf(wx(h.pos[0] + h.dir[0] * h.dist), 0, wx(h.pos[1] + h.dir[1] * h.dist));
        const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        return { x: a.x, y: a.y, dir: h.dist ? [(b.x - a.x) / d, (b.y - a.y) / d] : h.dir, dist: h.dist ? d : 0, S: 1 };
      }
    };
  };
  window.Fold3D.folding = (...a) => tools().folding(...a);
  window.Fold3D.piece = (...a) => tools().piece(...a);
})();

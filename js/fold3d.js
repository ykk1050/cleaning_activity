/* 옷 개기의 입체 화면: 탁자 위에 옷을 펼쳐 놓고, 접는 선을 축으로 천이 실제로 넘어가요.
   접는 계산은 fold.js 것을 그대로 쓰고, 여기서는 그리기와 손가락 위치 바꾸기만 해요. */
(function () {
  // 도화지 100칸 = 탁자 위 10
  const wx = u => (u - 50) * 0.1;
  const SLOT_X = [-3.1, 0, 3.1], BOX_Z = 2.9, PIECE_Z = -2.2, GAP = 0.07;

  window.Fold3D = function (stage, st) {
    const { T, mat, box, G, makeView, emojiSprite } = R3.kit;
    const { F, garment, split, rs, hOf, bounds, drawFront, GARMENTS } = st;
    stage.classList.add('three');
    const V = makeView(stage, { dir: [0, 1, 0.5], home: [0, 0, 0], clear: '#f4e6c9', light: 2.0, corners: [[-5.6, 0, -5.4], [5.6, 0, -5.4], [-5.6, 0, 5.2], [5.6, 0, 5.2], [-5.6, 1.6, 4.4], [5.6, 1.6, 4.4]], fitL: [0.96, -0.96], fitP: [0.9, -0.9] });
    const scene = V.scene;
    // 탁자
    box(scene, 11.2, 0.3, 10.8, '#e7c08a', 0, -0.17, -0.1);
    for (let x = -4.5; x <= 4.6; x += 1.5) box(scene, 0.03, 0.005, 10.8, '#d8ad74', x, -0.015, -0.1);

    let dyn = null, textures = [];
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
    // 갠 옷: 앞모습이 보이게 세운 판
    function panel(id, w, h) {
      const g = GARMENTS[id], c = document.createElement('canvas'), k = 256 / Math.max(w, h);
      c.width = Math.max(32, Math.round(w * k)); c.height = Math.max(32, Math.round(h * k));
      drawFront(c.getContext('2d'), id, 0, 0, c.width, c.height);
      const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; textures.push(tex);
      const side = mat(g.c), face = new T.MeshBasicMaterial({ map: tex });
      const m = new T.Mesh(new T.BoxGeometry(w, h, 0.34), [side, side, side, side, face, side]);
      const o = G(); m.position.y = h / 2; o.add(m); o.rotation.x = -0.45;
      return o;
    }
    const pieceSize = () => { const b = bounds(F.layers); const k = Math.min(1, 26 / Math.max(b.w, b.h) * 1.15); return { w: Math.max(1.5, b.w * 0.1 * k), h: Math.max(1.3, b.h * 0.1 * k) }; };
    const stored = {};

    let piece = null, handle = null, spin = null;
    function clear() { if (dyn) { scene.remove(dyn); dyn.traverse(o => { if (o.geometry) o.geometry.dispose(); }); } textures.forEach(t => t.dispose()); textures = []; dyn = G(); scene.add(dyn); piece = handle = spin = null; }

    function draw() {
      if (!F.layers || V.dead) return;
      clear();
      const g = garment();
      if (F.mode === 'fold') {
        const s = rs(F.layers, g.steps[F.si]), ang = F.prog * Math.PI;
        const parts = split(F.layers, s), still = cloth(parts.stay, g, 0), mv = cloth(parts.moved, g, still.userData.levels);
        dyn.add(still);
        // 접는 선을 축으로 천을 넘겨요
        const k = s.ax === 'v' ? 0 : 1, low = s.mv === 'L' || s.mv === 'T', sids = new Set(F.layers.map(l => l.sid)).size;
        const top = 0.04 + sids * GAP;
        const pivot = G(), at = wx(s.at); pivot.position.set(k ? 0 : at, top, k ? at : 0); mv.position.set(k ? 0 : -at, -top, k ? -at : 0); pivot.add(mv); dyn.add(pivot);
        if (k === 0) pivot.rotation.z = low ? -ang : ang; else pivot.rotation.x = low ? ang : -ang;
        if (s.all) pivot.position.y += Math.sin(ang) * 3.6;
        // 접는 선과 손잡이
        if (!s.flip) for (let t = -5.2; t <= 5.2; t += 0.55) box(dyn, k ? 0.32 : 0.09, 0.02, k ? 0.09 : 0.32, '#e8635a', k ? t : at, top + 0.02, k ? at : t);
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
          if (F.slots[i]) { const sz = stored[i]; const p = panel(F.slots[i], Math.min(2.5, sz.w), sz.h); p.position.set(x, 0.15, BOX_Z + 0.2); dyn.add(p); }
          else box(dyn, 2.7, 0.03, 2.2, '#fff6df', x, 0.16, BOX_Z);
        });
        if (F.piece) {
          const sz = pieceSize(); piece = panel(F.ids[F.gi], sz.w, sz.h);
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
      remember(i) { const sz = pieceSize(); stored[i] = sz; },
      handleScreen(h) {
        const a = screenOf(wx(h.pos[0]), 0, wx(h.pos[1])), b = screenOf(wx(h.pos[0] + h.dir[0] * h.dist), 0, wx(h.pos[1] + h.dir[1] * h.dist));
        const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        return { x: a.x, y: a.y, dir: h.dist ? [(b.x - a.x) / d, (b.y - a.y) / d] : h.dir, dist: h.dist ? d : 0, S: 1 };
      }
    };
  };
})();

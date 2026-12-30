'use strict';
/* 입체(3D) 공통 틀: 모양 만들기, 화면(카메라·그리기), 걸어 다니는 캐릭터, 줍고·손질하고·놓는 정리 미션.
   three.js 를 불러오지 못하거나 WebGL 이 안 되면 game.js 가 2D 방식으로 대신합니다. */
const R3 = (() => {
  const T = window.THREE;
  let supported = null;
  function ok() {
    if (supported === null) {
      supported = false;
      try { const c = document.createElement('canvas'); supported = !!(T && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (e) { supported = false; }
    }
    return supported;
  }

  /* ---------- 기본 모양 ---------- */
  const mats = {};
  function mat(c, two, op) {
    const k = c + '|' + (two ? 2 : 1) + '|' + (op || 1);
    if (!mats[k]) {
      const o = { color: c };
      if (two) o.side = T.DoubleSide;
      if (op) { o.transparent = true; o.opacity = op; }
      mats[k] = new T.MeshLambertMaterial(o);
    }
    return mats[k];
  }
  function mesh(geo, c, x = 0, y = 0, z = 0, parent) {
    const m = new T.Mesh(geo, typeof c === 'string' ? mat(c) : c);
    m.position.set(x, y, z); if (parent) parent.add(m); return m;
  }
  const box = (p, w, h, d, c, x, y, z) => mesh(new T.BoxGeometry(w, h, d), c, x, y, z, p);
  const cyl = (p, rt, rb, h, c, x, y, z, seg = 16) => mesh(new T.CylinderGeometry(rt, rb, h, seg), c, x, y, z, p);
  const tube = (p, rt, rb, h, c, x, y, z, seg = 18) => mesh(new T.CylinderGeometry(rt, rb, h, seg, 1, true), mat(c, true), x, y, z, p);
  const ball = (p, r, c, x, y, z) => mesh(new T.SphereGeometry(r, 16, 12), c, x, y, z, p);
  const dome = (p, r, c, x, y, z) => mesh(new T.SphereGeometry(r, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), typeof c === 'string' ? mat(c, true) : c, x, y, z, p);
  const cone = (p, r, h, c, x, y, z, seg = 12) => mesh(new T.ConeGeometry(r, h, seg), c, x, y, z, p);
  const torus = (p, r, t, c, x, y, z) => mesh(new T.TorusGeometry(r, t, 8, 24), c, x, y, z, p);
  const arc = (p, r, t, c, x, y, z) => mesh(new T.TorusGeometry(r, t, 8, 16, Math.PI), c, x, y, z, p);
  const disc = (p, r, c, x, y, z) => { const m = mesh(new T.CircleGeometry(r, 28), c, x, y, z, p); m.rotation.x = -Math.PI / 2; return m; };
  const G = () => new T.Group();

  /* ---------- 글자·그림 딱지 ---------- */
  const FONT = '"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic","Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
  function wrap(text, n) {
    const out = []; let line = '';
    String(text).split(' ').forEach(w => {
      if (line && (line + ' ' + w).length > n) { out.push(line); line = w; } else line = line ? line + ' ' + w : w;
    });
    if (line) out.push(line);
    return out.slice(0, 3);
  }
  function tex(c) { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }
  // 이름표: 흰 바탕에 테두리 색, 아래에 작은 설명(여러 줄)을 붙일 수 있어요. 아래쪽이 기준점.
  function label(text, color, sub, scale = 1) {
    const c = document.createElement('canvas'), x = c.getContext('2d');
    const f1 = 'bold 44px ' + FONT, f2 = 'bold 29px ' + FONT, lines = sub ? wrap(sub, 11) : [];
    x.font = f1; let w = x.measureText(text).width;
    x.font = f2; lines.forEach(l => { w = Math.max(w, x.measureText(l).width); });
    w = Math.ceil(w) + 48; const h = 76 + lines.length * 35 + (lines.length ? 6 : 0);
    c.width = w; c.height = h;
    const r = 30; x.beginPath();
    x.moveTo(r, 4); x.arcTo(w - 4, 4, w - 4, h - 4, r); x.arcTo(w - 4, h - 4, 4, h - 4, r); x.arcTo(4, h - 4, 4, 4, r); x.arcTo(4, 4, w - 4, 4, r); x.closePath();
    x.fillStyle = '#fff'; x.fill(); x.lineWidth = 7; x.strokeStyle = color; x.stroke();
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = f1; x.fillStyle = '#3b2f2f'; x.fillText(text, w / 2, 40);
    x.font = f2; x.fillStyle = '#6b5b4b'; lines.forEach((l, i) => x.fillText(l, w / 2, 88 + i * 35));
    const s = new T.Sprite(new T.SpriteMaterial({ map: tex(c), depthTest: false, transparent: true }));
    s.scale.set(w / 76 * 0.55 * scale, h / 76 * 0.55 * scale, 1); s.center.set(0.5, 0); s.renderOrder = 10;
    return s;
  }
  function emojiCanvas(e, bg) {
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 128;
    if (bg) { x.fillStyle = bg; x.beginPath(); x.moveTo(24, 4); x.arcTo(124, 4, 124, 124, 22); x.arcTo(124, 124, 4, 124, 22); x.arcTo(4, 124, 4, 4, 22); x.arcTo(4, 4, 124, 4, 22); x.closePath(); x.fill(); }
    x.font = '84px ' + FONT; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(e, 64, 70);
    return c;
  }
  function emojiSprite(e, s = 1) {
    const sp = new T.Sprite(new T.SpriteMaterial({ map: tex(emojiCanvas(e)), depthTest: false, transparent: true }));
    sp.scale.set(s, s, 1); sp.renderOrder = 9; return sp;
  }
  // 물건 겉면에 붙이는 그림(이모지)
  function face(p, e, w, h, x, y, z, bg) {
    return mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex(emojiCanvas(e, bg)), transparent: true }), x, y, z, p);
  }
  let shadowMat = null;
  function blob(parent, r) {
    if (!shadowMat) shadowMat = new T.MeshBasicMaterial({ color: 0x3a2410, transparent: true, opacity: 0.2, depthWrite: false });
    const m = mesh(new T.CircleGeometry(r, 20), shadowMat, 0, 0.012, 0, parent); m.rotation.x = -Math.PI / 2; return m;
  }

  /* ---------- 방 껍데기(바닥·벽) ---------- */
  function shell(scene, o = {}) {
    const fl = o.floor || '#e3b77f';
    box(scene, 12.4, 0.3, 10.4, fl, 0, -0.16, 0);
    if (o.line !== null) for (let i = -5; i <= 5; i += 1.25) box(scene, 0.03, 0.004, 10.4, o.line || '#c99a62', i, 0.0, 0);
    if (o.outdoor) {
      // 낮은 울타리와 나무
      for (let x = -5.9; x <= 6; x += 0.85) box(scene, 0.5, 1.5, 0.12, '#f3e6cf', x, 0.75, -5.25);
      box(scene, 12.4, 0.14, 0.16, '#d9c3a0', 0, 1.05, -5.25); box(scene, 12.4, 0.14, 0.16, '#d9c3a0', 0, 0.45, -5.25);
      for (let z = -4.9; z <= 5; z += 0.85) box(scene, 0.12, 1.5, 0.5, '#efe0c6', -6.25, 0.75, z);
      [[-4.6, -6.6], [-0.4, -6.9], [4.4, -6.5]].forEach(p => { cyl(scene, 0.22, 0.28, 2.2, '#9a6b3c', p[0], 1.1, p[1], 8); ball(scene, 1.25, '#7cc47a', p[0], 2.9, p[1]); ball(scene, 0.9, '#8fd28c', p[0] + 0.8, 2.5, p[1] + 0.2); });
      return;
    }
    box(scene, 12.4, 3.4, 0.3, o.wall || '#ffe0ae', 0, 1.7, -5.3);
    box(scene, 0.3, 3.4, 10.7, o.wall2 || '#ffebc9', -6.3, 1.7, -0.15);
    const bs = o.base || '#d89a58';
    box(scene, 12.4, 0.2, 0.34, bs, 0, 0.1, -5.28); box(scene, 0.34, 0.2, 10.7, bs, -6.28, 0.1, -0.15);
    if (o.win !== false) {
      const wx = o.win == null ? 1.65 : o.win;
      box(scene, 2.0, 1.5, 0.08, '#c98a55', wx, 2.1, -5.12); box(scene, 1.8, 1.3, 0.1, '#9fdcff', wx, 2.1, -5.11);
      box(scene, 0.07, 1.3, 0.12, '#c98a55', wx, 2.1, -5.1); box(scene, 1.8, 0.07, 0.12, '#c98a55', wx, 2.1, -5.1);
      ball(scene, 0.17, '#ffd24a', wx + 0.45, 2.45, -5.06).scale.z = 0.2;
    }
    if (o.rug !== null) {
      const rg = o.rug || ['#ffc9d6', '#ffe3ea'];
      const a = disc(scene, 2.4, rg[0], 0.3, 0.006, 0.6); a.scale.y = 0.72;
      const b = disc(scene, 1.75, rg[1], 0.3, 0.009, 0.6); b.scale.y = 0.72;
    }
  }

  /* ---------- 캐릭터 ---------- */
  function hero(o = {}) { // o: 의뢰인처럼 다른 사람으로 꾸밀 때의 색과 머리 모양
    const skin = o.skin || '#ffd6b0', hair = o.hair || '#5a3a22', top = o.top || '#ffd24a', trim = o.trim || '#e8974a', pants = o.pants || '#3f5fa8';
    const g = G(), body = G(); g.add(body); blob(g, 0.45);
    const legs = [-0.17, 0.17].map(x => { const l = G(); l.position.set(x, 0.5, 0); box(l, 0.22, 0.42, 0.24, pants, 0, -0.21, 0); box(l, 0.25, 0.14, 0.34, '#ffffff', 0, -0.43, 0.05); body.add(l); return l; });
    cyl(body, 0.3, 0.36, 0.62, top, 0, 0.8, 0, 14); box(body, 0.3, 0.06, 0.02, trim, 0, 0.82, 0.34);
    const arms = [-0.42, 0.42].map(x => { const a = G(); a.position.set(x, 1.02, 0); box(a, 0.16, 0.42, 0.18, top, 0, -0.18, 0); ball(a, 0.1, skin, 0, -0.44, 0); body.add(a); return a; });
    const head = G(); head.position.y = 1.5; body.add(head);
    ball(head, 0.4, skin, 0, 0, 0);
    ball(head, 0.43, hair, 0, 0.1, -0.07).scale.set(1, 0.92, 0.95);
    ball(head, 0.18, hair, -0.17, 0.3, 0.22).scale.y = 0.6; ball(head, 0.18, hair, 0.14, 0.31, 0.22).scale.y = 0.6;
    ball(head, 0.055, '#222', -0.14, 0.0, 0.37); ball(head, 0.055, '#222', 0.14, 0.0, 0.37);
    ball(head, 0.06, '#ff9d9d', -0.25, -0.11, 0.31).scale.z = 0.4; ball(head, 0.06, '#ff9d9d', 0.25, -0.11, 0.31).scale.z = 0.4;
    arc(head, 0.08, 0.018, '#b4524a', 0, -0.13, 0.37).rotation.z = Math.PI;
    if (o.style === 'long') { ball(head, 0.36, hair, 0, -0.22, -0.2).scale.set(1.1, 1.3, 0.6); }
    if (o.style === 'bun') ball(head, 0.2, hair, 0, 0.52, -0.12);
    if (o.style === 'tail') [-1, 1].forEach(s => ball(head, 0.16, hair, s * 0.46, -0.08, -0.08).scale.y = 1.6);
    if (o.beard) ball(head, 0.24, hair, 0, -0.24, 0.17).scale.set(1.1, 0.6, 0.9);
    if (o.glasses) [-1, 1].forEach(s => torus(head, 0.1, 0.016, '#333', s * 0.14, 0, 0.4));
    if (o.apron) box(body, 0.44, 0.5, 0.03, o.apron, 0, 0.74, 0.35);
    return { g, body, head, arms, legs };
  }
  function dustBunny() {
    const g = G(); ball(g, 0.26, '#9c958c', 0, 0.26, 0);
    [[-.18, .36, 0], [.2, .34, -.05], [0, .46, -.1]].forEach(p => ball(g, 0.11, '#aaa39a', ...p));
    [-0.09, 0.09].forEach(x => { ball(g, 0.065, '#fff', x, 0.31, 0.22); ball(g, 0.033, '#222', x, 0.31, 0.28); });
    return g;
  }

  /* ---------- 화면: 그리기 도구 하나를 모든 입체 화면이 함께 써요 ---------- */
  let renderer = null, canvas = null, runId = 0, sparkGeo = null;
  const ROOM_CORNERS = [[-6.3, 0, -5.3], [6.2, 0, -5.3], [-6.3, 0, 5.1], [6.2, 0, 5.1], [-6.3, 3.3, -5.3], [6.2, 3.3, -5.3], [-6.3, 2.6, 5.1]];
  function setup() {
    if (!renderer) {
      canvas = document.createElement('canvas'); canvas.className = 'r3d-cv';
      renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      canvas.addEventListener('webglcontextlost', e => e.preventDefault());
      sparkGeo = new T.SphereGeometry(0.08, 8, 6); sparkGeo.userData.keep = true;
    }
  }
  // 의뢰인 얼굴 사진: 방에 서 있는 모형 그대로 찍어서 편지와 방의 모습이 같아요
  function portrait(look) {
    try {
      setup(); renderer.setSize(200, 200, false); renderer.setClearColor('#fff0d2');
      const s = new T.Scene(), c = new T.PerspectiveCamera(26, 1, 0.1, 20), h = hero(look);
      s.add(new T.HemisphereLight('#ffffff', '#c9a27a', 2.1)); const d = new T.DirectionalLight('#fff4dd', 1.4); d.position.set(3, 5, 7); s.add(d);
      h.g.rotation.y = 0.3; s.add(h.g); c.position.set(0, 1.6, 4.1); c.lookAt(0, 1.38, 0); renderer.render(s, c);
      const q = document.createElement('canvas'); q.width = q.height = 200; q.getContext('2d').drawImage(canvas, 0, 0, 200, 200);
      s.traverse(o => { if (o.geometry) o.geometry.dispose(); });
      return q.toDataURL('image/jpeg', 0.85);
    } catch (e) { return ''; }
  }
  function makeView(holder, opt = {}) {
    setup();
    const my = ++runId;
    holder.appendChild(canvas);
    renderer.setClearColor(opt.clear || '#fff0d2');
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 16 / 9, 0.5, 200);
    const hemi = new T.HemisphereLight('#ffffff', opt.ground || '#c9a27a', opt.light || 2.1); scene.add(hemi);
    const sun = new T.DirectionalLight('#fff4dd', 1.4); sun.position.set(5, 9, 7); scene.add(sun);
    const camDir = new T.Vector3(...(opt.dir || [0.14, 0.95, 0.86])).normalize();
    const home = new T.Vector3(...(opt.home || [0, 0.6, 0])), target = home.clone();
    const corners = (opt.corners || ROOM_CORNERS).map(c => new T.Vector3(...c));
    const fitL = opt.fitL || [0.72, -0.98], fitP = opt.fitP || [0.62, -0.58];
    const tweens = [], sparks = [];
    const baseView = { dir: camDir, home, corners, fitL, fitP };
    let bubbleT = 0, stage = null; // stage: 손질 작업대를 가까이에서 볼 때의 카메라
    const V = {
      scene, camera, holder, hemi, W: 0, H: 0, time: 0, base: 30, dead: false,
      onStep: null, onDispose: [], focus: null, follow: null, anchor: null,
      setClear(c) { renderer.setClearColor(c); },
      tween(dur, fn, done) { let t = 0; tweens.push(dt => { t = Math.min(1, t + dt / dur); fn(t); if (t < 1) return false; if (done) done(); return true; }); },
      burst(pos, color, n = 14, up = 1) {
        for (let k = 0; k < n; k++) {
          const s = mesh(sparkGeo, color, pos.x, pos.y, pos.z, scene);
          const a = Math.random() * Math.PI * 2, v = 1 + Math.random() * 2;
          sparks.push({ s, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: (2 + Math.random() * 2.5) * up, t: 0.8 });
        }
      },
      // 지금 방 모습을 사진으로 남겨요 (이름표와 숨길 것은 빼고)
      snap(hide = []) {
        const off = []; scene.traverse(q => { if (q.visible && (q.isSprite || hide.includes(q))) off.push(q); });
        off.forEach(q => { q.visible = false; });
        camera.position.copy(camDir).multiplyScalar(V.base).add(home); camera.lookAt(home); camera.updateMatrixWorld();
        renderer.render(scene, camera);
        const c = document.createElement('canvas'), wide = V.W > V.H; let url = '';
        const [fx, fy, fw, fh] = wide ? [0.13, 0.12, 0.66, 0.84] : [0, 0.2, 1, 0.45], sw = canvas.width * fw, sh = canvas.height * fh; // 방이 크게 나오게 가장자리는 잘라요
        c.width = 520; c.height = Math.round(520 * sh / sw);
        try { c.getContext('2d').drawImage(canvas, canvas.width * fx, canvas.height * fy, sw, sh, 0, 0, c.width, c.height); url = c.toDataURL('image/jpeg', 0.8); } catch (e) { url = ''; }
        off.forEach(q => { q.visible = true; });
        return url;
      },
      say(text, sec = 2.6) { const b = $('#bubble'); if (!b) return; b.textContent = text; b.classList.remove('hide'); bubbleT = sec; },
      px(v) { const q = v.clone().project(camera); return { x: (q.x + 1) / 2 * V.W, y: (1 - q.y) / 2 * V.H }; },
      // 누른 곳에서 광선을 쏘아 맞은 것들의 정보를 가까운 순서로 돌려줘요
      pick(e, hits) {
        const rc = holder.getBoundingClientRect();
        ndc.set((e.clientX - rc.left) / rc.width * 2 - 1, -(e.clientY - rc.top) / rc.height * 2 + 1);
        ray.setFromCamera(ndc, camera);
        return ray.intersectObjects(hits, false).map(h => h.object.userData);
      },
      floorPoint() { return ray.ray.intersectPlane(floorPlane, new T.Vector3()); },
      planePoint(plane) { return ray.ray.intersectPlane(plane, new T.Vector3()); },
      // 작업대로 카메라를 옮겨요 (null이면 방으로 돌아와요)
      setStage(o) {
        stage = o ? { dir: new T.Vector3(...o.dir).normalize(), home: new T.Vector3(...o.home), corners: o.corners.map(c => new T.Vector3(...c)), fitL: o.fitL, fitP: o.fitP } : null;
        resize(); const S = stage || baseView;
        if (!stage) target.copy(home);
        camera.position.copy(S.dir).multiplyScalar(V.base).add(S.home); camera.lookAt(S.home); camera.updateMatrixWorld();
      }
    };
    const ray = new T.Raycaster(), ndc = new T.Vector2(), floorPlane = new T.Plane(new T.Vector3(0, 1, 0), 0);

    function resize() {
      V.W = holder.clientWidth || innerWidth; V.H = holder.clientHeight || innerHeight;
      renderer.setSize(V.W, V.H, false); camera.aspect = V.W / V.H; camera.updateProjectionMatrix();
      const { dir: camDir, home, corners, fitL, fitP } = stage || baseView;
      const port = V.H > V.W, v = new T.Vector3(), hi = (port ? fitP : fitL)[0], lo = (port ? fitP : fitL)[1];
      camera.clearViewOffset();
      let minY = 0, maxY = 0, base;
      for (base = 8; base < 90; base += 0.4) {
        camera.position.copy(camDir).multiplyScalar(base).add(home); camera.lookAt(home); camera.updateMatrixWorld();
        let maxX = 0; minY = 9; maxY = -9;
        corners.forEach(c => { v.copy(c).project(camera); maxX = Math.max(maxX, Math.abs(v.x)); minY = Math.min(minY, v.y); maxY = Math.max(maxY, v.y); });
        if (maxX <= (port ? 1.0 : 0.98) && maxY - minY <= hi - lo) break;
      }
      V.base = base;
      const shift = (hi + lo) / 2 - (maxY + minY) / 2;
      camera.setViewOffset(V.W, V.H, 0, shift * V.H / 2, V.W, V.H);
    }
    function dispose() {
      if (V.dead) return; V.dead = true;
      V.onDispose.forEach(f => f());
      scene.traverse(o => {
        if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose();
        if (o.material && o.material.map) { o.material.map.dispose(); o.material.dispose(); }
      });
    }
    let last = performance.now();
    function loop(now) {
      if (my !== runId || !holder.isConnected) { dispose(); return; }
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (holder.clientWidth !== V.W || holder.clientHeight !== V.H) resize();
      if (!document.getElementById('ov')) {
        V.time += dt;
        if (V.onStep) V.onStep(dt);
        for (let k = tweens.length - 1; k >= 0; k--) if (tweens[k](dt)) tweens.splice(k, 1);
        for (let k = sparks.length - 1; k >= 0; k--) {
          const q = sparks[k]; q.t -= dt; q.vy -= 9 * dt;
          q.s.position.x += q.vx * dt; q.s.position.y += q.vy * dt; q.s.position.z += q.vz * dt; q.s.scale.setScalar(Math.max(0.05, q.t));
          if (q.t <= 0) { scene.remove(q.s); sparks.splice(k, 1); }
        }
        if (bubbleT > 0) {
          bubbleT -= dt; const b = $('#bubble');
          if (b) {
            if (V.anchor) {
              const p = V.px(V.anchor()), half = b.offsetWidth / 2 + 8;
              b.style.left = Math.max(half, Math.min(V.W - half, p.x)) + 'px';
              b.style.top = Math.max(b.offsetHeight + (opt.topPad || 70), p.y) + 'px';
            }
            if (bubbleT <= 0) b.classList.add('hide');
          }
        }
        // 카메라: 평소에는 캐릭터를 살짝 따라가고, 손질할 때는 가까이
        const f = V.focus;
        if (stage) { camera.position.copy(stage.dir).multiplyScalar(V.base).add(stage.home); camera.lookAt(stage.home); }
        else {
        const want = f ? f.pos() : V.follow ? new T.Vector3(home.x + V.follow.x * 0.06, home.y, home.z + V.follow.z * 0.05) : home;
        target.lerp(want, Math.min(1, dt * 4));
        camera.position.lerp(camDir.clone().multiplyScalar(f ? V.base * f.k : V.base).add(target), Math.min(1, dt * 4)); camera.lookAt(target);
        }
      }
      renderer.render(scene, camera);
      requestAnimationFrame(loop);
    }
    resize();
    camera.position.copy(camDir).multiplyScalar(V.base).add(target); camera.lookAt(target);
    requestAnimationFrame(loop);
    return V;
  }

  /* ---------- 걸어 다니는 캐릭터 (조이스틱·바닥 누르기·키보드) ---------- */
  function makeWalker(V, opt) {
    const me = hero(); me.g.scale.setScalar(1.2); me.g.position.set(opt.x || 0, 0, opt.z == null ? 1.2 : opt.z); V.scene.add(me.g);
    const W = { me, move: { x: 0, y: 0 }, keys: {}, goal: null, frozen: false, arms: 0, shake: 0, hop: 0, onAct: null, speed: opt.speed || 4.6 };
    const blocked = opt.blocked;
    let walkT = 0, stuck = 0;
    V.follow = me.g.position;
    // 길 찾기(의뢰 방): 바닥을 촘촘한 칸으로 나눠, 가구를 돌아서 목표에 가장 가까운 칸까지 가는 길을 찾아요
    const wide = (x, z) => blocked(x - 0.09, z - 0.09) || blocked(x + 0.09, z - 0.09) || blocked(x - 0.09, z + 0.09) || blocked(x + 0.09, z + 0.09); // 모서리에 걸리지 않게 조금 떨어져서 돌아요
    const clear = (ax, az, bx, bz) => { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.06); for (let i = 1; i <= n; i++) if (wide(ax + (bx - ax) * i / n, az + (bz - az) * i / n)) return false; return true; };
    function route(gx, gz) {
      const p = me.g.position, s = 0.3, N = 41, at = i => [(i % N) * s - 6, Math.floor(i / N) * s - 6], prev = new Int32Array(N * N).fill(-2);
      let start = -1, sd = 9; for (let i = 0; i < N * N; i++) { const q = at(i), d = Math.hypot(q[0] - p.x, q[1] - p.z); if (d < sd && !wide(q[0], q[1])) { sd = d; start = i; } }
      if (start < 0) return [];
      const list = [start]; prev[start] = -1; let best = start, bd = 99;
      for (let k = 0; k < list.length; k++) {
        const i = list[k], q = at(i), d = Math.hypot(q[0] - gx, q[1] - gz), cx = i % N; if (d < bd - 0.01) { bd = d; best = i; }
        [[1, 1], [-1, -1], [0, N], [0, -N]].forEach(v => { const j = i + v[1]; if (cx + v[0] < 0 || cx + v[0] >= N || j < 0 || j >= N * N || prev[j] !== -2) return; const r = at(j); if (wide(r[0], r[1])) return; prev[j] = i; list.push(j); });
      }
      const path = []; for (let i = best; i >= 0; i = prev[i]) path.unshift(at(i)); return path;
    }
    W.goTo = (x, z, at, cb) => { W.goal = { x, z, at, cb, path: opt.nav && !clear(me.g.position.x, me.g.position.z, x, z) ? route(x, z) : null }; };
    W.update = dt => {
      let vx = 0, vz = 0;
      if (!W.frozen) {
        const k = W.keys;
        vx = W.move.x + (k.ArrowRight || k.KeyD ? 1 : 0) - (k.ArrowLeft || k.KeyA ? 1 : 0);
        vz = W.move.y + (k.ArrowDown || k.KeyS ? 1 : 0) - (k.ArrowUp || k.KeyW ? 1 : 0);
        if (vx || vz) W.goal = null;
        else if (W.goal) {
          const g = W.goal, q = me.g.position; let tx = g.x, tz = g.z;
          if (g.path) {
            while (g.path.length && Math.hypot(g.path[0][0] - q.x, g.path[0][1] - q.z) < 0.16) g.path.shift();
            while (g.path.length > 1 && clear(q.x, q.z, g.path[1][0], g.path[1][1])) g.path.shift();
            if (g.path.length) { tx = g.path[0][0]; tz = g.path[0][1]; } else g.path = null;
          }
          const dx = tx - q.x, dz = tz - q.z, d = Math.hypot(dx, dz);
          if (g.at ? g.at() : d < 0.15) { W.goal = null; if (g.cb) g.cb(); }
          else if (d < 0.12) W.goal = null;
          else { vx = dx / d; vz = dz / d; }
        }
      }
      const len = Math.hypot(vx, vz), p = me.g.position;
      if (len > 0.08) {
        const sp = W.speed * Math.min(1, len) * dt, nx = vx / len * sp, nz = vz / len * sp, bx = p.x, bz = p.z;
        if (!blocked(p.x + nx, p.z)) p.x += nx;
        if (!blocked(p.x, p.z + nz)) p.z += nz;
        // 가구에 막히면 옆으로 돌아가요
        if (W.goal && Math.hypot(p.x - bx, p.z - bz) < sp * 0.35) {
          stuck += dt; const side = p.x <= W.goal.x ? 1 : -1;
          if (W.goal.path) { /* 길을 따라가는 중에는 옆걸음하지 않아요 */ }
          else if (!blocked(p.x + side * sp, p.z)) p.x += side * sp; else if (!blocked(p.x, p.z + sp)) p.z += sp;
          if (stuck > 1.2) { W.goal = null; stuck = 0; }
        } else stuck = 0;
        const want = Math.atan2(vx, vz); let diff = want - me.g.rotation.y; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        me.g.rotation.y += diff * Math.min(1, dt * 14);
        walkT += dt * 11;
      } else walkT = 0;
      const swing = Math.sin(walkT) * (walkT ? 0.7 : 0);
      me.legs[0].rotation.x = swing; me.legs[1].rotation.x = -swing;
      // arms: 0 평소, 1 머리 위로 들기, 2 오른손에 도구
      me.arms[0].rotation.x = W.arms === 1 ? -2.9 : -swing; me.arms[1].rotation.x = W.arms === 1 ? -2.9 : W.arms === 2 ? -1.1 : swing;
      me.body.position.y = walkT ? Math.abs(Math.sin(walkT)) * 0.07 : Math.sin(V.time * 2.2) * 0.015;
      if (W.hop > 0) { W.hop -= dt; me.body.position.y = Math.sin((0.5 - W.hop) * Math.PI * 2) * 0.35; }
      if (W.shake > 0) { W.shake -= dt; me.head.rotation.y = Math.sin(W.shake * 28) * 0.55; } else me.head.rotation.y = 0;
      W.moving = len > 0.08;
    };
    W.face = (x, z) => { me.g.rotation.y = Math.atan2(x - me.g.position.x, z - me.g.position.z); };
    const kd = e => {
      if (!V.holder.isConnected || document.getElementById('ov')) return;
      W.keys[e.code] = true;
      if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (W.onAct) W.onAct(); }
    };
    const ku = e => { W.keys[e.code] = false; };
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
    V.onDispose.push(() => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); });
    W.bindStick = (stick, knob) => {
      let sid = null;
      const mv = e => {
        const rc = stick.getBoundingClientRect(), R = rc.width / 2;
        let x = (e.clientX - rc.left - R) / R, y = (e.clientY - rc.top - R) / R;
        const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
        W.move.x = x; W.move.y = y; knob.style.transform = `translate(${x * R * 0.6}px,${y * R * 0.6}px)`; W.goal = null;
      };
      stick.addEventListener('pointerdown', e => { sid = e.pointerId; try { stick.setPointerCapture(sid); } catch (x) { /* 무시 */ } mv(e); });
      stick.addEventListener('pointermove', e => { if (e.pointerId === sid) mv(e); });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => stick.addEventListener(ev, () => { sid = null; W.move.x = W.move.y = 0; knob.style.transform = ''; }));
    };
    return W;
  }

  const VIEW_HTML = '<div class="r3d-view" id="view"></div>';
  const PLAY_HTML = `<div class="r3d-bubble hide" id="bubble"></div><div class="r3d-tag hide" id="tag"></div>
    <div class="r3d-prep hide" id="prep"><p id="prepText"></p><div class="r3d-bar"><i id="prepBar"></i></div></div>
    <div class="r3d-stick" id="stick"><i id="knob"></i></div>
    <button class="btn big r3d-act" id="act" disabled>물건에 다가가요</button>`;
  const SPAWN = [[-2.2, -1.5], [0.4, -2.1], [2.4, -2.2], [-2.9, 0.4], [-0.9, 0.1], [1.4, -0.3], [3.4, 0.4], [-2.4, 2.6], [-0.4, 2.2], [1.6, 2.4], [0.5, 3.9], [-3.9, 3.8], [2.9, -0.9], [3.2, 2.9], [-1.4, 3.6]];
  const eul = n => { const c = n.charCodeAt(n.length - 1); return c >= 0xac00 && c <= 0xd7a3 ? ((c - 0xac00) % 28 ? '을' : '를') : '을(를)'; };

  /* ---------- 정리 미션: 줍기 → (손질) → 알맞은 곳에 놓기 ---------- */
  const SEASON = { summer: { e: '☀️', n: '여름', c: '#e8974a' }, winter: { e: '❄️', n: '겨울', c: '#4a90d9' } };
  function sortStart(m) {
    const st = { m, ri: 0, score: 0, combo: 0, maxCombo: 0, mistakes: 0 };
    cur = { m, st };
    sortRound(st);
  }
  function sortRound(st) {
    const m = st.m, free = st.free || null; // free: 나만의 옷장(어디에나 넣기·찾기·돌보기)
    const job = st.job || null; let ext = null; // job: 의뢰. 창문·먼지·쓸기·닦기는 r3d-job.js가 ext로 얹어요 (연습 미션에서는 늘 비어 있어요)
    const rush = st.rush || null; // rush: 타임어택(물건 하나를 미션과 똑같은 과정으로)
    const r = rush ? rush.round : free ? free.round : job ? job.round : resolveRound(m.rounds[st.ri]), S = job ? job.scene : R3.SCENES[m.id][st.ri];
    R3.season = r.season; R3.roomClear = (S.view || {}).clear || '#fff0d2';
    screen(rush ? 'r3d rush walking' : 'r3d', VIEW_HTML + (rush ? rush.head : hudHtml(free ? '나만의 옷장' : m.title, r.name)) + PLAY_HTML + (job ? '<div class="r3d-quiz hide" id="quiz"></div>' : r.season ? `<div class="season-badge ${r.season}">${SEASON[r.season].e} 지금은 <b>${SEASON[r.season].n}</b></div>` : r.today ? `<div class="season-badge">${r.todayE || '📅'} 오늘은 <b>${r.today}</b></div>` : ''));
    const V = makeView($('#view'), S.view || {}), scene = V.scene;
    const ctx = { V, scene, st };
    S.room(scene, ctx);

    const hits = [], hitMat = new T.MeshBasicMaterial({ visible: false });
    const zones = r.zones.map(z => {
      const P = S.places[z.id], g = G(); g.position.set(P.x, 0, P.z); blob(g, Math.max(P.w, P.d) * 0.62); P.build(g); scene.add(g);
      const l1 = label(z.name, z.c), l2 = label(z.name, z.c, z.desc);
      [l1, l2].forEach(l => { l.position.set(P.x, P.ly - 0.25, P.z); scene.add(l); }); l2.visible = false;
      const ring = mesh(new T.RingGeometry(0.62, 0.8, 32), new T.MeshBasicMaterial({ color: z.c, transparent: true, opacity: 0.85, depthWrite: false }), P.x, 0.03, P.z, scene);
      ring.rotation.x = -Math.PI / 2; ring.scale.set(Math.max(1, P.w / 1.2), Math.max(1, P.d / 1.2), 1); ring.visible = false;
      const zone = { kind: 'zone', id: z.id, z, P, g, l1, l2, ring, n: 0 };
      const hh = job ? P.ly * 0.55 : P.ly + 0.3; // 의뢰 방은 가구가 앞뒤로 놓여서, 뒤 가구를 가리지 않게 가구 크기와 이름표만 눌려요
      const h = mesh(new T.BoxGeometry(P.w + 0.3, hh, P.d + 0.3), hitMat, P.x, hh / 2, P.z, scene);
      h.userData = zone; hits.push(h);
      if (job) { const hl = mesh(new T.BoxGeometry(1.4, 0.5, 0.1), hitMat, P.x, P.ly, P.z, scene); hl.userData = zone; hits.push(hl); }
      return zone;
    });
    function blocked(x, z) {
      if (x < -5.75 || x > 5.75 || z < -4.8 || z > 4.7) return true;
      if ((S.solids || []).some(q => Math.abs(x - q.x) < q.w / 2 + 0.32 && Math.abs(z - q.z) < q.d / 2 + 0.32)) return true;
      return zones.some(q => Math.abs(x - q.P.x) < q.P.w / 2 + 0.32 && Math.abs(z - q.P.z) < q.P.d / 2 + 0.32);
    }
    const spots = shuffle((S.spawn || SPAWN).filter(p => !blocked(p[0], p[1]) && !zones.some(q => Math.abs(p[0] - q.P.x) < q.P.w / 2 + 0.9 && Math.abs(p[1] - q.P.z) < q.P.d / 2 + 0.9)));
    const items = shuffle(rush ? rush.items.slice() : free ? free.items.slice() : job ? r.items.slice() : drawItems(r)).map((o, i) => {
      const look = S.look[o.dn || o.n] || (rush && rush.look), g = G(), model = look.make(), shadow = blob(g, 0.42), sp = spots[i % spots.length];
      model.rotation.y = Math.random() * 1.2 - 0.6; g.add(model); g.scale.setScalar(look.size || 1.35); g.position.set(sp[0], 0, sp[1]); scene.add(g);
      const mark = label(SEASON[o.season] ? SEASON[o.season].e : o.today ? '⭐' : '!', SEASON[o.season] ? SEASON[o.season].c : o.today ? '#d9a21b' : '#e8974a', null, 0.85); mark.position.y = 1.1; g.add(mark);
      const item = { kind: 'item', i, o, look, g, model, shadow, mark, ready: !o.prep, done: false, name: o.n };
      const h = mesh(new T.SphereGeometry(0.62, 8, 6), hitMat, 0, 0.35, 0, g); h.userData = item; item.hit = h; hits.push(h);
      return item;
    });
    const W = makeWalker(V, S.start ? { blocked, nav: !!job, x: S.start[0], z: S.start[1] } : { blocked }), me = W.me;
    const bunnies = S.bunnies === false || rush ? [] : [0, 1, 2].map(k => {
      const g = dustBunny(); g.position.set(-2 + k * 2.3, 0, 3 - k); scene.add(g); blob(g, 0.3);
      const h = mesh(new T.SphereGeometry(0.55, 8, 6), hitMat, 0, 0.3, 0, g);
      const b = { kind: 'bunny', g, gone: false, tx: g.position.x, tz: g.position.z, wait: k }; h.userData = b; hits.push(h); return b;
    });

    let held = null, prep = null, left = items.length, ended = false, nearLabel = '', finding = null;
    const actBtn = $('#act'), tag = $('#tag');
    const leftText = () => (ext ? ext.left() : `남은 물건 ${left}`);
    const hud = () => (rush ? rush.hud() : updHud(st, leftText()));
    hud();
    setTip('', rush ? rush.tip : free ? free.tip : (r.seasonal || r.today) ? r.guide : S.tip || '조이스틱이나 바닥 누르기로 움직여요. 물건을 줍고, 알맞은 곳에 갖다 놓아요!');
    $('#pause').onclick = () => { SFX.tap(); openMenu('play'); };
    V.anchor = () => me.g.position.clone().setY(held ? 4.3 : 2.8);

    function reach(t) {
      const p = me.g.position;
      if (t.kind === 'zone') return Math.hypot(Math.max(Math.abs(p.x - t.P.x) - t.P.w / 2, 0), Math.max(Math.abs(p.z - t.P.z) - t.P.d / 2, 0));
      return Math.hypot(p.x - t.g.position.x, p.z - t.g.position.z);
    }
    const canReach = t => reach(t) < (t.kind === 'zone' ? 0.95 : 1.05);
    function showZones(on) { zones.forEach(z => { z.ring.visible = on; z.l1.visible = !on; z.l2.visible = on; }); }

    function pickUp(it) {
      if (ext && !ext.canPick(it)) return;
      held = it; W.goal = null; W.arms = 1;
      it.mark.visible = false; it.shadow.visible = false; it.hit.visible = false;
      SFX.pick(); showZones(true);
      tag.textContent = (SEASON[it.o.season] ? SEASON[it.o.season].e + ' ' : '') + it.name; tag.classList.remove('hide');
      if (!it.ready) beginPrep(it);
      else if (free && free.picked) free.picked(it.o);
      else setTip('', `「${it.name}」${eul(it.name)} 들었어요. 어디에 두어야 할까요?`);
      if (ext) ext.picked(it);
    }
    /* ----- 손질: 동작마다 알맞은 손동작 (wipe 문지르기 · shake 흔들기 · tap 톡톡 · hold 꾹 ), 떼기·따르기·헹구기처럼 물건을 직접 만지는 손질은 작업대(prep3d.js)에서 해요 ----- */
    const GICON = { wipe: '🧽', shake: '↔️', tap: '👆' };
    const GHINT = { wipe: '손가락으로 물건 위를 쓱쓱 문질러요', shake: '손가락을 좌우로 크게 흔들어요', tap: '물건을 톡톡 여러 번 눌러요' };
    const minDim = () => Math.min(V.W, V.H);
    const itemPx = () => V.px(held.g.position.clone().setY(held.g.position.y + 0.35));
    const inItem = (e, k = 1) => { const c = itemPx(), r = V.holder.getBoundingClientRect(); return Math.hypot(e.clientX - r.left - c.x, e.clientY - r.top - c.y) < minDim() * 0.26 * k; };
    function beginPrep(it) {
      if (it.look.recipe) return openBench(R3.recipes[it.look.recipe](it), () => prepped(it));
      const g = it.look.gest || { t: 'wipe' };
      prep = { it, v: 0, g, ref: 0, dir: 0, tilt: 0 };
      W.frozen = true; W.move.x = W.move.y = 0;
      V.focus = { pos: () => me.g.position.clone().setY(1.6), k: 0.42 };
      $('#prep').classList.remove('hide'); $('#prepText').textContent = (GICON[g.t] || '✋') + ' ' + (it.look.verb || GHINT[g.t]); $('#prepBar').style.width = '0%';
      setTip('', `손질 먼저! 「${it.o.prep.label}」 — ${GHINT[g.t]}`);
    }
    /* ----- 작업대: 물건을 크게 놓고 직접 떼고, 따르고, 헹구고, 접어요 ----- */
    let bench = null;
    function openBench(spec, done, sec) { // sec: 타임어택에서 한 단계마다 더해 주는 시간
      W.frozen = true; W.goal = null; W.move.x = W.move.y = 0;
      const sc = $('.screen'); sc.classList.add('benching');
      bench = R3.bench(V, spec, () => { bench = null; sc.classList.remove('benching'); W.frozen = false; done(); }, rush && (() => rush.step(sec)));
    }
    function addPrep(amount) {
      if (!prep) return;
      prep.v = Math.max(0, Math.min(1, prep.v + amount));
      $('#prepBar').style.width = (prep.v * 100) + '%';
      const it = prep.it, t = prep.g.t;
      if (t === 'wipe') it.model.rotation.z = Math.sin(prep.v * 40) * 0.3;
      if (t === 'tap') { it.model.scale.y = 1 - 0.55 * prep.v; it.model.scale.x = it.model.scale.z = 1 + 0.18 * prep.v; }
      if (t === 'wipe' && Math.random() < amount * 14) { SFX.tone(400 + prep.v * 500, 0.05, 'triangle', 0.08); V.burst(it.g.position.clone().setY(it.g.position.y + 0.3), '#bfe9ff', 2); }
      if (prep.v >= 0.999) donePrep();
    }
    function donePrep() {
      const it = prep.it; prep = null; W.frozen = false; V.focus = null;
      $('#prep').classList.add('hide');
      it.model.scale.set(1, 1, 1); it.model.rotation.z = 0;
      if (rush) rush.step();
      prepped(it);
    }
    function prepped(it) {
      it.ready = true; it.name = it.o.prep.n || it.o.n; tag.textContent = it.name;
      if (it.look.after) { const next = it.look.after(); it.g.remove(it.model); it.model = next; it.g.add(next); }
      SFX.prep(); V.burst(it.g.position.clone().setY(it.g.position.y + 0.3), '#ffd24a', 18);
      setTip('ok', '👍 ' + it.o.prep.done + ' 이제 알맞은 곳에 놓아요.');
    }
    function prepDown(e) {
      const g = prep.g.t;
      if (g === 'wipe') { lastPrep = inItem(e) ? { x: e.clientX, y: e.clientY } : null; if (!lastPrep) V.say('물건 위를 문질러요!', 1.2); }
      else if (g === 'shake') { lastPrep = { x: e.clientX, y: e.clientY }; prep.ref = e.clientX; prep.dir = 0; }
      else if (g === 'tap') { if (inItem(e, 1.2)) { SFX.tone(300 + prep.v * 400, 0.06, 'square', 0.08); V.burst(prep.it.g.position.clone().setY(prep.it.g.position.y + 0.3), '#bfe9ff', 3); addPrep(1 / (prep.g.n || 5)); } else V.say('물건을 눌러요!', 1.2); }
    }
    function prepMove(e) {
      if (!prep) return; const g = prep.g.t;
      if (g === 'wipe' && lastPrep && inItem(e)) {
        const d = Math.hypot(e.clientX - lastPrep.x, e.clientY - lastPrep.y); lastPrep = { x: e.clientX, y: e.clientY };
        addPrep(d / (minDim() * 2.6));
      } else if (g === 'shake' && lastPrep) {
        const amp = minDim() * 0.07, x = e.clientX;
        prep.tilt = Math.max(-0.7, Math.min(0.7, (x - lastPrep.x) / minDim() * 6 + prep.tilt * 0.6));
        if (prep.dir === 0) { if (Math.abs(x - prep.ref) > amp) { prep.dir = Math.sign(x - prep.ref); prep.ref = x; } }
        else if (prep.dir > 0) { if (x > prep.ref) prep.ref = x; else if (prep.ref - x > amp) { prep.dir = -1; prep.ref = x; SFX.tone(380, 0.05, 'triangle', 0.08); V.burst(prep.it.g.position.clone().setY(prep.it.g.position.y + 0.3), '#bfe9ff', 3); addPrep(1 / (prep.g.n || 8)); } }
        else { if (x < prep.ref) prep.ref = x; else if (x - prep.ref > amp) { prep.dir = 1; prep.ref = x; SFX.tone(440, 0.05, 'triangle', 0.08); V.burst(prep.it.g.position.clone().setY(prep.it.g.position.y + 0.3), '#bfe9ff', 3); addPrep(1 / (prep.g.n || 8)); } }
        lastPrep = { x, y: e.clientY };
      }
    }
    function prepUp() { lastPrep = null; }
    function place(zone) {
      const it = held; if (!it || prep || bench) return;
      const any = free && free.kind === 'place'; // 내 옷장은 어디에 넣든 내 마음
      const right = zone.id === it.o.to || !!(it.o.also && it.o.also.includes(zone.id));
      if ((any || right) && !it.stowed) { // 넣기 전에 옷은 개고, 책은 바로 돌려요
        const stow = R3.stowJob && R3.stowJob(it, zone);
        if (stow) { W.goal = null; return openBench(stow.spec, () => { it.stowed = stow.model(); place(zone); }, 2); } // 개기·책 돌리기는 금방 끝나요
      }
      if (!any && !right) {
        const zc = r.zones.find(z => z.id === it.o.to);
        W.shake = 0.7; W.goal = null; V.say('음… 여기는 아니야!');
        if (rush) return rush.miss(`힌트: ${it.o.hint || zc.desc}`);
        addMiss(st); hud(); SFX.bad(); setTip('bad', `❌ 음… 여기는 아니야! 힌트: ${it.o.hint || zc.desc}`); return;
      }
      held = null; W.goal = null; W.arms = 0; it.done = true; left--; if (rush) DEX.add(m.id, it.o.n); else if (!any) { addScore(st); DEX.add(it.o.mid || m.id, it.o.dn || it.o.n); } else it.o.at = zone.id;
      showZones(false); tag.classList.add('hide');
      const P = zone.P, own = it.look.slot || (it.look.slotAt && it.look.slotAt[zone.id]), k = own ? 0 : zone.n++, s = own || P.slots[k % P.slots.length], lift = own ? 0 : Math.floor(k / P.slots.length) * 0.16;
      const from = it.g.position.clone(), to = new T.Vector3(P.x + s[0], s[1] + lift, P.z + s[2]);
      const gr = it.look.grow || P.grow || 1.15, s0 = it.g.scale.clone(), s1 = Array.isArray(gr) ? new T.Vector3(...gr) : new T.Vector3(gr, gr, gr);
      const sm = it.stowed || (it.look.stored && it.look.stored(zone.id)) || (P.store && P.store(it));
      if (sm) { it.g.remove(it.model); it.model = sm; it.g.add(sm); }
      it.model.rotation.set(0, 0, 0);
      V.tween(0.55, t => {
        it.g.position.lerpVectors(from, to, t); it.g.position.y += Math.sin(t * Math.PI) * 1.3;
        it.g.scale.lerpVectors(s0, s1, t);
      }, () => {
        V.burst(to.clone().setY(to.y + 0.5), zone.z.c, 16); if (any) SFX.pick(); else if (!rush) SFX.ok(st.combo); W.hop = 0.5;
        if (P.vanish) V.tween(0.25, t => it.g.scale.setScalar(Math.max(0.001, 1 - t)), () => scene.remove(it.g));
        if (S.onPlace) S.onPlace(ctx, it, zone, left, items.length);
      });
      V.say(any ? '여기에 두자!' : ['좋았어!', '반짝!', '제자리 찾았다!', '깔끔해!'][left % 4], 1.4);
      if (rush) { ended = true; W.frozen = true; return rush.done(it.o.tip); }
      setTip('ok', any ? `「${it.name}」 → ${zone.z.name}` : '⭕ ' + it.o.tip); hud();
      if (ext) return ext.placed(it);
      if (left === 0 && free) { later(900, free.done); return; }
      if (left === 0) {
        ended = true; W.frozen = true;
        bunnies.forEach(b => { if (!b.gone) { b.gone = true; V.burst(b.g.position, '#bbb', 10); scene.remove(b.g); } });
        const more = st.ri < m.rounds.length - 1;
        later(1300, () => V.say(more ? '좋아, 다음 단계로!' : (S.cheer || '우와! 반짝반짝해졌어!'), 3));
        later(3300, () => { if (more) { st.ri++; if (m.rounds[st.ri].type === 'fold') foldRound(st); else sortRound(st); } else finish(m, st); });
      }
    }
    // 먼지 뭉치를 누르면 캐릭터가 걸어가서 없애요 (가는 동안 먼지는 가만히 있어요)
    function chaseBunny(b) {
      if (b.gone) return;
      const near = () => Math.hypot(b.g.position.x - me.g.position.x, b.g.position.z - me.g.position.z) < 1.2;
      if (near()) return popBunny(b);
      SFX.tap(); W.goTo(b.g.position.x, b.g.position.z, near, () => popBunny(b)); W.goal.bunny = b; b.goal = W.goal;
    }
    function popBunny(b) {
      if (b.gone) return;
      b.gone = true; scene.remove(b.g); st.score += 50; hud(); SFX.hit();
      V.burst(b.g.position.clone().setY(0.4), '#d8d2c8', 14); V.say('먼지 뭉치를 잡았다! +50', 1.4);
    }
    function findNear() {
      let best = null, bd = 9;
      if (ext && !held) { const t = ext.findNear(); if (t && t.first) return t; best = t; if (t) bd = 1.0; }
      if (held || finding) zones.forEach(z => { const d = reach(z); if (canReach(z) && d < bd) { bd = d; best = z; } });
      else items.forEach(it => { if (it.done) return; const d = reach(it); if (canReach(it) && d < bd) { bd = d; best = it; } });
      return best;
    }
    function act() {
      if (ended || prep || bench) return;
      const t = findNear(); if (!t) return;
      if (t.kind === 'item') pickUp(t); else if (t.kind === 'ext') t.act(); else if (finding) finding(t.id); else place(t);
    }
    actBtn.onclick = act; W.onAct = act;
    W.bindStick($('#stick'), $('#knob'));

    /* ----- 화면 누르기 ----- */
    const view = V.holder; let lastPrep = null;
    view.addEventListener('pointerdown', e => {
      if (ended) return;
      if (bench) return bench.down(e);
      if (prep) { prepDown(e); return; }
      if (ext && !held && ext.down(e)) return;
      const list = V.pick(e, hits).filter(u => u.kind === 'ext' ? !held && u.on() : u.kind === 'bunny' ? !u.gone : u.kind === 'item' ? (!u.done && !held && !finding) : true);
      const t = list.find(u => u.kind === 'bunny') || list.find(u => u.kind === 'item') || list.find(u => u.kind === 'zone' && (held || finding)) || null;
      const x = ext && list.find(u => u.kind === 'ext');
      if (x && (!t || x.first)) { SFX.tap(); if (x.near()) return x.act(); return W.goTo(x.x, x.z, x.near, x.act); }
      if (t && t.kind === 'bunny') return chaseBunny(t);
      if (t) {
        SFX.tap();
        const go = () => { if (t.kind === 'item') { if (!held && !t.done) pickUp(t); } else if (finding) finding(t.id); else place(t); };
        if (canReach(t)) return go();
        W.goTo(t.kind === 'zone' ? t.P.x : t.g.position.x, t.kind === 'zone' ? t.P.z : t.g.position.z, () => canReach(t), go);
        return;
      }
      const p = V.floorPoint();
      if (p) W.goTo(p.x, p.z);
    });
    view.addEventListener('pointermove', e => { if (bench) bench.move(e); else if (prep) prepMove(e); else if (ext) ext.move(e); });
    ['pointerup', 'pointercancel'].forEach(ev => view.addEventListener(ev, e => { if (bench) bench.up(e); else { prepUp(); if (ext) ext.up(); } }));

    V.onStep = dt => {
      const time = V.time;
      if (bench) { bench.step(dt); actBtn.style.display = 'none'; return; }
      W.update(dt);
      if (prep) {
        if (prep.g.t === 'shake') { prep.it.model.rotation.z = prep.tilt; prep.tilt *= 0.9; }
      }
      if (held) {
        held.g.position.set(me.g.position.x, me.body.position.y * 1.2 + 2.45, me.g.position.z);
        if (!prep) held.model.rotation.z = Math.sin(time * 3) * 0.08;
        const p = V.px(held.g.position.clone().setY(held.g.position.y + (prep ? 1.6 : 1.25))), half = tag.offsetWidth / 2 + 6;
        tag.style.left = Math.max(half, Math.min(V.W - half, p.x)) + 'px'; tag.style.top = Math.max(tag.offsetHeight + 6, p.y) + 'px';
      }
      items.forEach(it => { if (!it.done && it !== held) { it.mark.visible = !prep; it.mark.position.y = 1.1 + Math.sin(time * 4 + it.i) * 0.12; } });
      zones.forEach(z => { if (z.ring.visible) z.ring.material.opacity = 0.45 + Math.sin(time * 6) * 0.35; });
      // 가구에 막혀 걷기를 멈춘 곳이 먼지 가까이면 거기서 없애요 (눌렀는데 아무 일도 없지 않게)
      bunnies.forEach(b => { if (b.goal && W.goal !== b.goal) { b.goal = null; if (!W.goal && !W.move.x && !W.move.y && Math.hypot(b.g.position.x - me.g.position.x, b.g.position.z - me.g.position.z) < 2.6) popBunny(b); } });
      bunnies.forEach(b => {
        if (b.gone || (W.goal && W.goal.bunny === b)) return;
        b.wait -= dt;
        const dx = b.tx - b.g.position.x, dz = b.tz - b.g.position.z, d = Math.hypot(dx, dz);
        if (d > 0.1) { b.g.position.x += dx / d * dt * 1.3; b.g.position.z += dz / d * dt * 1.3; b.g.position.y = Math.abs(Math.sin(time * 9)) * 0.18; b.g.rotation.y = Math.atan2(dx, dz); }
        else if (b.wait < 0) { b.wait = 1 + Math.random() * 2; const x = -4 + Math.random() * 8, z = -2 + Math.random() * 6; if (!blocked(x, z)) { b.tx = x; b.tz = z; } }
      });
      if (S.step) S.step(ctx, dt);
      if (ext) ext.step(dt);
      const t = prep || ended ? null : findNear();
      const lb = prep ? '' : ended ? '' : t ? (t.kind === 'ext' ? t.text : t.kind === 'item' ? `✋ 줍기: ${t.name}` : `${finding ? '🔍 찾기' : '📥 놓기'}: ${t.z.name}`) : held ? '놓을 곳으로 가요' : '물건에 다가가요';
      actBtn.style.display = t ? '' : 'none';
      if (lb !== nearLabel) { nearLabel = lb; actBtn.textContent = lb; actBtn.disabled = !t; }
    };

    // 나만의 옷장에서 쓰는 손잡이
    const home = new Map(items.map(it => [it, it.g.position.clone()]));
    R3.sortApi = {
      // 잘못 둔 것만 바닥으로 다시 꺼내요
      takeBack(list) {
        list.forEach((o, i) => {
          const it = items.find(x => x.o === o); if (!it || !it.done) return;
          const z = zones.find(q => q.id === o.at); if (z && !(it.look.slotAt && it.look.slotAt[z.id])) z.n = Math.max(0, z.n - 1); it.stowed = null;
          scene.remove(it.g); it.g.remove(it.model); it.model = it.look.make(); it.g.add(it.model);
          it.g.position.copy(home.get(it)); it.g.scale.setScalar(it.look.size || 1.35); scene.add(it.g);
          it.done = false; o.at = null; left++; it.mark.visible = true; it.shadow.visible = true; it.hit.visible = true;
        });
        hud();
      },
      // 옷장 문을 닫고(넣은 것을 감추고) 기억해서 찾기
      find(onZone) { finding = onZone; showZones(true); items.forEach(it => { if (it.done) it.g.visible = false; }); const l = $('#left'); if (l) l.remove(); },
      reveal(o) { const it = items.find(x => x.o === o); if (!it) return; it.g.visible = true; V.burst(it.g.position.clone().setY(it.g.position.y + 0.6), '#ffd24a', 20); W.hop = 0.5; },
      hide(o) { const it = items.find(x => x.o === o); if (it) it.g.visible = false; },
      shake() { W.shake = 0.7; },
      screen(id) { const z = zones.find(q => q.id === id), r = V.holder.getBoundingClientRect(), c = V.px(new T.Vector3(z.P.x, z.P.ly * 0.45, z.P.z)); return { x: r.left + c.x, y: r.top + c.y }; }
    };

    if (job) {
      ext = job.attach({ V, scene, W, me, hits, hitMat, zones, items, st, S, blocked, hud: () => updHud(st, ext ? ext.left() : ''),
        get held() { return held; }, get left() { return left; }, get busy() { return !!(prep || bench); },
        end() { ended = true; W.frozen = true; W.goal = null; }, get ended() { return ended; } });
      updHud(st, leftText());
    }

    // 점검 봇용 손잡이
    R3.debug = {
      get ext() { return ext; },
      bunny() { const b = bunnies.find(x => !x.gone); if (!b) return null; const r = V.holder.getBoundingClientRect(), c = V.px(b.g.position.clone().setY(0.3)); return { x: r.left + c.x, y: r.top + c.y, dist: Math.hypot(b.g.position.x - me.g.position.x, b.g.position.z - me.g.position.z), left: bunnies.filter(x => !x.gone).length }; },
      kind: 'sort', items, zones, me,
      take(i) { if (!held && !items[i].done) { me.g.position.set(items[i].g.position.x, 0, items[i].g.position.z); pickUp(items[i]); } },
      scrub() { if (bench) bench.auto(); while (prep) addPrep(0.2); },
      get bench() { return bench; },
      prepInfo() { if (!prep) return null; const c = itemPx(), r = V.holder.getBoundingClientRect(); return { t: prep.g.t, x: r.left + c.x, y: r.top + c.y, v: prep.v, min: minDim() }; },
      start(id) { place(zones.find(q => q.id === id)); },
      put(id) { place(zones.find(q => q.id === id)); if (bench) bench.auto(); },
      get held() { return held; }, get left() { return left; }
    };
  }

  return {
    ok, portrait, debug: null, SCENES: {}, sort: sortStart, sortRound,
    sortApi: null, bench: null, recipes: {}, stowJob: null, kit: { T, mat, mesh, box, cyl, tube, ball, dome, cone, torus, arc, disc, G, label, emojiSprite, face, blob, shell, hero, dustBunny, makeView, makeWalker, VIEW_HTML, PLAY_HTML, SPAWN, eul }
  };
})();

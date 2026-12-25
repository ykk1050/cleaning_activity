'use strict';
/* 입체 모형(물건·가구)과 미션별 장면. 모든 모형은 상자·공·원기둥 같은 기본 모양을 코드로 조립해 만들었습니다. */
(() => {
  if (!window.THREE) return;
  const { T, mat, mesh, box, cyl, tube, ball, dome, cone, torus, arc, disc, G, face, label, emojiSprite, shell } = R3.kit;
  const PI = Math.PI, SHADE = mat('#000000', false, 0.28), LIGHT = mat('#ffffff', false, 0.45);

  /* ================= 물건 모형 ================= */
  // 길쭉한 물건(x 방향으로 누운 것)을 세워요
  function stand(model, L) { const g = G(); model.rotation.z = PI / 2; model.position.set(0.07, L / 2, 0); g.add(model); return g; }

  /* ===== 더 알아보기 쉬운 모형 (v1.007) ===== */
  // 천 조각: 잘게 나눈 판을 구기고 처지게 만든 뒤 무늬 색을 칠해요
  const clothMat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  function cloth(w, d, seg, hf, cf) {
    const geo = new T.PlaneGeometry(w, d, seg, seg); geo.rotateX(-PI / 2);
    const p = geo.attributes.position, col = new Float32Array(p.count * 3), c = new T.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = hf(x, z); p.setY(i, y);
      c.set(cf(x, z, y)); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new T.BufferAttribute(col, 3)); geo.computeVertexNormals();
    return new T.Mesh(geo, clothMat);
  }
  // 구겨진 천 (이불·담요·빨랫감): 가운데가 불룩하고 주름이 있어요
  function rumpled(w, base, stripe, amp = 1) {
    const g = G(), hw = w / 2;
    const gs = (x, z, cx, cz, r) => Math.exp(-(((x - cx * w) ** 2) + ((z - cz * w) ** 2)) / (r * w * w));
    const h = (x, z) => {
      const e = Math.max(Math.abs(x), Math.abs(z)) / hw, fall = 1 - Math.pow(Math.min(1, e), 2.4) * 0.75;
      const heap = 0.3 * gs(x, z, 0.08, -0.02, 0.07) + 0.17 * gs(x, z, -0.24, 0.2, 0.035) + 0.14 * gs(x, z, 0.28, 0.22, 0.03) + 0.12 * gs(x, z, -0.05, -0.3, 0.03);
      const wave = 0.035 * Math.sin((x + z * 0.5) / w * 12 + 0.4) + 0.025 * Math.sin((x * -0.6 + z) / w * 15 + 1.7);
      return 0.06 + (heap + wave) * w * fall * amp;
    };
    const m = cloth(w, w, 28, h, (x, z, y) => {
      const s = Math.floor((x + hw * 1.2) / (w / 3.5)) % 2 === 0, tone = 0.82 + Math.min(0.36, y / w * 1.1);
      const c = new T.Color(s ? stripe : base); c.multiplyScalar(tone); return c;
    });
    g.add(m);
    if (w > 0.8) { const pl = ball(g, 0.2, '#ffffff', -0.34, 0.12, 0.34); pl.scale.set(1.15, 0.45, 0.8); pl.rotation.y = 0.5; }
    return g;
  }
  function blanket(flat) {
    if (!flat) return rumpled(0.95, '#ff9f43', '#fff1c9');
    const g = G();
    const m = cloth(0.8, 0.6, 16, (x, z) => 0.07 + 0.014 * Math.sin(x * 26) * Math.sin(z * 26), (x, z) => {
      const edge = Math.abs(x) > 0.36 || Math.abs(z) > 0.26, s = Math.floor((x + 0.4) / 0.2) % 2 === 0;
      return edge ? '#e67e22' : s ? '#ffa94d' : '#fff1c9';
    });
    g.add(m); box(g, 0.8, 0.05, 0.16, '#fff3d6', 0, 0.12, -0.2); box(g, 0.8, 0.012, 0.02, '#e67e22', 0, 0.148, -0.12);
    return g;
  }
  function crumple(c) { return rumpled(0.5, c, c, 1.1); }

  // 뾰족뾰족 깨진 달걀 껍데기
  function eggHalf(c, inner, r) {
    const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8 * 1.95; pts.push(new T.Vector2(Math.max(0.001, r * Math.sin(t)), -r * 1.18 * Math.cos(t))); }
    const geo = new T.LatheGeometry(pts, 14), pos = geo.attributes.position, n = pts.length;
    for (let s = 0; s <= 14; s++) { const k = s * n + (n - 1); pos.setY(k, pos.getY(k) + (s % 2 ? 0.045 : -0.02) * r * 4); }
    geo.computeVertexNormals();
    const m = new T.Mesh(geo, mat(c, true)); const g = G(); g.add(m); const e = new T.Mesh(geo, mat(inner, true)); e.scale.setScalar(0.94); g.add(e); return g;
  }
  function eggshell(small) {
    const g = G(), r = small ? 0.15 : 0.24, c = small ? '#efe6d2' : '#fff1d9';
    const a = eggHalf(c, '#ffe2a8', r); a.position.set(-0.16, r * 1.2, 0); a.rotation.z = 0.35; g.add(a);
    const b = eggHalf(c, '#ffe2a8', r * 0.92); b.position.set(0.24, r * 0.75, 0.1); b.rotation.set(0.3, 0, -1.3); g.add(b);
    ball(g, 0.035, c, 0.02, 0.025, -0.2).scale.set(1, 0.3, 0.8); ball(g, 0.03, c, 0.3, 0.02, -0.1).scale.set(1, 0.3, 0.8);
    if (small) [[-.12, .26, .08], [-.08, .2, -.1], [-.15, .16, .1], [.19, .1, .2]].forEach(q => ball(g, 0.018, '#8a6a45', q[0], q[1], q[2]));
    return g;
  }
  // 부채꼴 조개껍데기(가리비 모양): 가장자리가 물결 모양이고 결이 있어요
  function seashell() {
    const g = G(), fan = G(), R = 0.36, N = 9, A = 1.05;
    for (let i = 0; i < N; i++) {
      const a0 = -A + i / N * 2 * A, a1 = -A + (i + 1) / N * 2 * A, am = (a0 + a1) / 2, sh = new T.Shape();
      sh.moveTo(0, 0); sh.lineTo(Math.sin(a0) * R * 0.97, Math.cos(a0) * R * 0.97);
      sh.quadraticCurveTo(Math.sin(am) * R * 1.07, Math.cos(am) * R * 1.07, Math.sin(a1) * R * 0.97, Math.cos(a1) * R * 0.97); sh.lineTo(0, 0);
      const m = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: i % 2 ? 0.05 : 0.075, bevelEnabled: false }), mat(i % 2 ? '#f7c3ce' : '#ee9fb4'));
      fan.add(m);
    }
    ball(fan, 0.075, '#e58ba4', 0, 0, 0.03).scale.set(1.5, 1, 0.8);
    fan.rotation.x = -PI / 2 + 0.12; fan.position.set(0, 0.03, 0.2); g.add(fan);
    return g;
  }
  function oyster() {
    const g = G(); const a = ball(g, 0.3, '#b7b19c', 0, 0.1, 0); a.scale.set(1, 0.38, 0.78); a.rotation.y = 0.5;
    [[-.15, .17, .06, .11], [.1, .18, -.07, .1], [.2, .13, .1, .08], [-.05, .2, -.12, .08]].forEach(p => { ball(g, p[3], '#a39d88', p[0], p[1], p[2]).scale.set(1.2, 0.45, 0.9); });
    ball(g, 0.16, '#f0ece0', 0.05, 0.2, 0.02).scale.set(1.2, 0.2, 0.8);
    return g;
  }
  // 복숭아·살구 씨: 울퉁불퉁한 타원
  function peachPit(small) {
    const g = G(), geo = new T.IcosahedronGeometry(small ? 0.18 : 0.25, 1);
    const m = new T.Mesh(geo, new T.MeshLambertMaterial({ color: small ? '#b9824a' : '#9a6532', flatShading: true })); m.scale.set(0.75, 1, 0.6); m.position.y = small ? 0.15 : 0.2; m.rotation.z = 1.3; g.add(m);
    const ridge = box(g, 0.025, 0.014, small ? 0.26 : 0.36, '#5f3b18', 0, small ? 0.2 : 0.27, 0); ridge.rotation.y = 1.5; return g;
  }
  // 바나나 껍질: 줄기에서 세 갈래로 벗겨진 껍질
  function banana() {
    const g = G(), cur = new T.CatmullRomCurve3([[-0.34, 0, 0.06], [-0.18, 0, -0.12], [0.05, 0, -0.17], [0.26, 0, -0.1], [0.38, 0, 0.06]].map(p => new T.Vector3(p[0], 0.09, p[2])));
    const skin = new T.Mesh(new T.TubeGeometry(cur, 14, 0.085, 8), mat('#ffd93b')); skin.scale.y = 0.7; g.add(skin);
    const strip = new T.Mesh(new T.TubeGeometry(cur, 14, 0.05, 6), mat('#fff3bd')); strip.scale.y = 0.55; strip.position.y = 0.055; g.add(strip);
    const sh = new T.Shape(); sh.moveTo(0, 0);
    ball(g, 0.055, '#7a5a1a', -0.36, 0.09, 0.08); cyl(g, 0.04, 0.05, 0.12, '#8a6a22', 0.4, 0.1, 0.09, 8).rotation.z = 1.2;
    [[-.1, .17, -.14], [.12, .17, -.15], [.22, .16, -.1]].forEach(p => ball(g, 0.022, '#7a5a1a', p[0], p[1], p[2]).scale.y = 0.4);
    return g;
  }
  // 비닐봉지: 묶은 투명 봉지 속에 물건이 비쳐요
  function plasticBag(tint, inside) {
    const g = G(), c = mat(tint || '#f4f7fb', true, 0.62);
    const body = ball(g, 0.3, c, 0, 0.27, 0); body.scale.set(1, 0.95, 0.82);
    const neck = cone(g, 0.13, 0.22, c, 0, 0.6, 0, 10); neck.scale.z = 0.7;
    [-1, 1].forEach(s => { const h = arc(g, 0.1, 0.022, '#e9eef5', s * 0.07, 0.74, 0); h.rotation.z = s * 0.35; });
    if (inside) inside(g);
    else { ball(g, 0.12, '#e8974a', -0.08, 0.2, 0.05); ball(g, 0.1, '#6dbb72', 0.1, 0.17, -0.06); box(g, 0.14, 0.16, 0.1, '#4a90d9', 0.0, 0.3, 0.1); }
    [[-.25, .35, .13], [.24, .28, .12], [-.1, .1, .25]].forEach(p => ball(g, 0.03, '#ffffff', p[0], p[1], p[2]).scale.set(1, 0.5, 0.4));
    return g;
  }
  function breadBag() { return plasticBag('#fff8ea', g => { const b = ball(g, 0.2, '#d9a050', 0, 0.2, 0); b.scale.set(1.4, 0.8, 0.9); [-.12, 0, .12].forEach(x => box(g, 0.025, 0.02, 0.2, '#b97d2d', x, 0.33, 0)); }); }
  // 과자·라면 봉지: 위아래가 톱니로 눌린 봉지, 앞면에 그림
  function snackBag(color = '#ff9f43', label = '#ffd24a') {
    const g = G(), c = color;
    const body = ball(g, 0.3, c, 0, 0.13, 0); body.scale.set(0.95, 0.4, 1.25);
    [-1, 1].forEach(s => { box(g, 0.52, 0.035, 0.09, '#cfd6dc', 0, 0.1, s * 0.37); for (let i = -4; i <= 4; i++) box(g, 0.02, 0.04, 0.09, '#b9c1c8', i * 0.055, 0.105, s * 0.37); });
    const bd = ball(g, 0.13, label, 0, 0.2, 0.0); bd.scale.set(1.5, 0.2, 1.1);
    ball(g, 0.055, '#ffffff', 0.0, 0.235, 0).scale.set(1.6, 0.35, 1.2);
    ball(g, 0.04, '#e8574a', -0.12, 0.215, 0.12); ball(g, 0.04, '#6dbb72', 0.12, 0.215, -0.1);
    return g;
  }
  // 우산: 접은 우산(위가 뾰족하고 가운데가 불룩), 펼친 우산(색 번갈아 칸)
  function furled(wet) {
    const g = G(), q = G(); g.add(q);
    const pts = [[0.012, 1.18], [0.05, 1.05], [0.11, 0.88], [0.15, 0.7], [0.14, 0.55], [0.09, 0.42], [0.035, 0.34]].map(p => new T.Vector2(p[0], p[1]));
    q.add(new T.Mesh(new T.LatheGeometry(pts, 8), new T.MeshLambertMaterial({ color: '#4f7df0', flatShading: true, side: T.DoubleSide })));
    torus(q, 0.115, 0.022, '#fff', 0, 0.62, 0).rotation.x = PI / 2; box(q, 0.05, 0.05, 0.05, '#e8635a', 0.13, 0.62, 0);
    cyl(q, 0.022, 0.022, 0.38, '#8a5a22', 0, 0.2, 0, 8); arc(q, 0.075, 0.026, '#8a5a22', 0.075, 0.03, 0).rotation.z = PI;
    cyl(q, 0.03, 0.03, 0.05, '#cfd6dc', 0, 1.2, 0, 8);
    if (wet) { [[-.12, .52, .08], [.1, .74, .1], [.13, .6, -.06], [-.05, .88, .09]].forEach(p => ball(q, 0.035, '#9fe0ff', p[0], p[1], p[2]).scale.y = 1.4); }
    if (wet) { q.rotation.z = 0.22; const pud = disc(g, 0.34, mat('#8fd6ff', false, 0.65), 0.18, 0.012, 0.0); pud.scale.set(1.3, 1, 0.9); [[.5, .2], [.45, -.22]].forEach(p => ball(g, 0.04, '#9fe0ff', p[0], 0.03, p[1]).scale.y = 0.7); }
    return g;
  }
  function openUmbrella() {
    const g = G(), q = G(); g.add(q);
    cyl(q, 0.022, 0.022, 1.0, '#8a5a22', 0, 0.5, 0, 8); arc(q, 0.075, 0.026, '#8a5a22', 0.075, 0.03, 0).rotation.z = PI;
    for (let i = 0; i < 8; i++) {
      const w = new T.ConeGeometry(0.62, 0.32, 8, 1, true, i * PI / 4, PI / 4);
      const m = new T.Mesh(w, new T.MeshLambertMaterial({ color: i % 2 ? '#ffffff' : '#4f7df0', side: T.DoubleSide, flatShading: true })); m.position.y = 0.98; q.add(m);
    }
    ball(q, 0.035, '#cfd6dc', 0, 1.15, 0);
    q.rotation.z = 0.1; return g;
  }
  function umbrella(open) { return open ? openUmbrella() : furled(true); }
  function foldedUmbrella() { return furled(false); }


  // 레고 블록: 돌기가 있는 벽돌 몇 개
  function lego() {
    const g = G();
    const brick = (c, cx, cz, ry, y, nx, nz) => {
      const q = G(); q.position.set(cx, y, cz); q.rotation.y = ry; g.add(q);
      box(q, nx * 0.16, 0.14, nz * 0.16, c, 0, 0.07, 0);
      for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) cyl(q, 0.048, 0.048, 0.04, c, (i - (nx - 1) / 2) * 0.16, 0.16, (k - (nz - 1) / 2) * 0.16, 10);
    };
    brick('#e8635a', -0.12, 0.05, 0.3, 0, 2, 4); brick('#ffd24a', 0.22, -0.08, -0.5, 0, 2, 3); brick('#4a90d9', 0.02, -0.22, 0.9, 0, 2, 2); brick('#6dbb72', 0.18, 0.2, 0.1, 0, 2, 2); brick('#ffd24a', -0.12, 0.05, 0.3, 0.14, 2, 2);
    return g;
  }
  // 색연필 한 묶음
  function coloredPencils() {
    const g = G();
    ['#e8635a', '#ff9f43', '#ffd24a', '#6dbb72', '#4a90d9', '#8f6be8'].forEach((c, i) => { const q = pencil(c); q.scale.setScalar(0.88); q.rotation.y = (i - 2.5) * 0.17; q.position.set(-0.05, 0, (i - 2.5) * 0.11); g.add(q); });
    return g;
  }
  // 투명 자: 반투명 파란 자
  function rulerClear() { const g = G(); box(g, 0.9, 0.03, 0.2, mat('#aee0ff', false, 0.6), 0, 0.02, 0); for (let i = 0; i < 9; i++) box(g, 0.012, 0.01, i % 2 ? 0.06 : 0.1, '#2f6fa8', -0.4 + i * 0.1, 0.042, -0.05); return g; }
  // 지우개: 파란 종이 띠를 두른 하얀 지우개
  function eraser() {
    const g = G(); box(g, 0.42, 0.16, 0.2, '#ffffff', 0, 0.08, 0); box(g, 0.2, 0.17, 0.21, '#4a90d9', 0.0, 0.085, 0); box(g, 0.05, 0.172, 0.212, '#ffd24a', 0.0, 0.086, 0);
    box(g, 0.16, 0.04, 0.19, '#f27ba6', -0.2, 0.18, 0).rotation.z = 0.0; ball(g, 0.03, '#d8d8e2', 0.33, 0.02, 0.12).scale.y = 0.4; ball(g, 0.025, '#d8d8e2', 0.38, 0.02, 0.05).scale.y = 0.4;
    return g;
  }
  // 잼 병: 유리병 안에 빨간 잼, 금색 뚜껑과 상표
  function jar(clean) {
    const g = G(), glass = mat('#e2f4ff', false, 0.5);
    cyl(g, 0.19, 0.19, 0.32, glass, 0, 0.16, 0, 18); cyl(g, 0.165, 0.165, 0.22, '#c2273d', 0, 0.14, 0, 16); ball(g, 0.05, '#e8574a', -0.05, 0.27, 0.05).scale.y = 0.5;
    if (!clean) { cyl(g, 0.2, 0.2, 0.07, '#e8b83a', 0, 0.355, 0, 18); torus(g, 0.2, 0.012, '#c8962a', 0, 0.33, 0).rotation.x = PI / 2; cyl(g, 0.196, 0.196, 0.15, '#fff3b0', 0, 0.16, 0, 18); ball(g, 0.06, '#c2273d', 0, 0.17, 0.2).scale.set(1, 1, 0.3); }
    else { const l = cyl(g, 0.2, 0.2, 0.07, '#e8b83a', 0.45, 0.04, 0.1, 18); l.rotation.z = 0.06; }
    return g;
  }
  // 남은 밥과 반찬: 밥그릇 + 작은 반찬 접시. 젖은 상태는 물이 흥건해요
  function riceBowl(wet) {
    const g = G(), pts = [[0.001, 0], [0.13, 0.0], [0.2, 0.04], [0.3, 0.15], [0.34, 0.25], [0.31, 0.25], [0.27, 0.15], [0.17, 0.07], [0.001, 0.06]].map(p => new T.Vector2(p[0], p[1]));
    g.add(new T.Mesh(new T.LatheGeometry(pts, 18), new T.MeshLambertMaterial({ color: '#f7f9ff', side: T.DoubleSide })));
    torus(g, 0.325, 0.018, '#4a90d9', 0, 0.245, 0).rotation.x = PI / 2;
    const rice = ball(g, 0.29, '#fffdf2', 0, 0.2, 0); rice.scale.set(1, 0.5, 1);
    for (let i = 0; i < 9; i++) { const a = i * 2.4; ball(g, 0.02, '#f1ead2', Math.cos(a) * 0.14 * (0.4 + i % 3 * 0.3), 0.33 - (i % 3) * 0.03, Math.sin(a) * 0.14 * (0.4 + i % 3 * 0.3)).scale.set(1.3, 0.7, 0.8); }
    const pl = cyl(g, 0.17, 0.17, 0.03, '#ffffff', 0.5, 0.02, 0.12, 18); [[-.05, 0], [.05, .04], [.0, -.06]].forEach(q => ball(g, 0.065, '#d8433a', 0.5 + q[0], 0.07, 0.12 + q[1]).scale.set(1, 0.6, 1)); ball(g, 0.04, '#6dbb72', 0.56, 0.07, 0.2);
    if (wet) { const w = disc(g, 0.62, mat('#8fd6ff', false, 0.6), 0.1, 0.012, 0.05); w.scale.set(1.2, 1, 0.9); [[-.4, .2], [.55, -.28], [-.3, -.4]].forEach(q => ball(g, 0.045, '#9fe0ff', q[0], 0.04, q[1]).scale.y = 0.6); ball(g, 0.03, '#9fe0ff', 0.14, 0.3, 0.3).scale.y = 1.4; }
    return g;
  }

  /* ----- 방 ----- */
  // 축구공: 깎은 정이십면체(검은 오각형 12개 + 흰 육각형 20개)를 그대로 만들어요
  let soccerGeo = null;
  function makeSoccerGeo(R) {
    const t = (1 + Math.sqrt(5)) / 2;
    const V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(a => new T.Vector3(...a).normalize());
    const F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    const P = (a, b) => V[a].clone().multiplyScalar(2 / 3).add(V[b].clone().multiplyScalar(1 / 3)).normalize().multiplyScalar(R);
    const polys = [];
    F.forEach(([a, b, c]) => polys.push({ hex: true, pts: [P(a, b), P(b, a), P(b, c), P(c, b), P(c, a), P(a, c)] }));
    V.forEach((v, i) => {
      const nb = new Set(); F.forEach(f => { if (f.includes(i)) f.forEach(j => { if (j !== i) nb.add(j); }); });
      const u = new T.Vector3(0, 1, 0).cross(v).lengthSq() > 0.01 ? new T.Vector3(0, 1, 0).cross(v).normalize() : new T.Vector3(1, 0, 0).cross(v).normalize(), w = v.clone().cross(u);
      const arr = [...nb].sort((x, y) => Math.atan2(V[x].dot(w), V[x].dot(u)) - Math.atan2(V[y].dot(w), V[y].dot(u)));
      polys.push({ hex: false, pts: arr.map(j => P(i, j)) });
    });
    const pos = [], col = [], nor = [], white = new T.Color('#ffffff'), black = new T.Color('#2b2b34');
    polys.forEach(pl => {
      const c = new T.Vector3(); pl.pts.forEach(q => c.add(q)); c.normalize().multiplyScalar(R);
      const k = pl.pts.length;
      for (let i = 0; i < k; i++) {
        let q1 = pl.pts[i], q2 = pl.pts[(i + 1) % k];
        if (new T.Vector3().crossVectors(q1.clone().sub(c), q2.clone().sub(c)).dot(c) < 0) [q1, q2] = [q2, q1];
        [c, q1, q2].forEach(q => { pos.push(q.x, q.y, q.z); const n = q.clone().normalize(); nor.push(n.x, n.y, n.z); const cc = pl.hex ? white : black; col.push(cc.r, cc.g, cc.b); });
      }
    });
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    return geo;
  }
  function soccer(clean) {
    const g = G(), R = 0.34;
    soccerGeo = soccerGeo || makeSoccerGeo(R);
    const m = new T.Mesh(soccerGeo, new T.MeshLambertMaterial({ vertexColors: true }));
    m.position.y = R - 0.01; m.rotation.set(0.35, 0.5, 0.1); g.add(m);
    if (!clean) {
      [[.5, .5, .7], [-.8, .5, .3], [.9, .1, -.2], [-.2, .95, .4], [-.4, -.1, .9]].forEach((d, i) => {
        const v = new T.Vector3(...d).normalize().multiplyScalar(R - 0.005), b = ball(g, i % 2 ? 0.07 : 0.09, '#8a5a2b', v.x, R - 0.01 + v.y, v.z);
        b.scale.set(1, 1, 0.3); b.lookAt(new T.Vector3(v.x * 3, R - 0.01 + v.y * 3, v.z * 3));
      });
      [[.3, -.6, .8], [-.7, -.3, .6]].forEach(d => { const v = new T.Vector3(...d).normalize().multiplyScalar(R + 0.005); ball(g, 0.03, '#6b4423', v.x, R - 0.01 + v.y, v.z).scale.set(1, 1, 0.4); });
    }
    return g;
  }
  function bear() {
    const g = G(), c = '#c98a55';
    ball(g, 0.27, c, 0, 0.3, 0); ball(g, 0.22, c, 0, 0.7, 0);
    ball(g, 0.09, c, -0.16, 0.88, 0); ball(g, 0.09, c, 0.16, 0.88, 0);
    ball(g, 0.09, '#f3d9b5', 0, 0.65, 0.18); ball(g, 0.035, '#333', 0, 0.68, 0.27);
    ball(g, 0.035, '#222', -0.08, 0.76, 0.19); ball(g, 0.035, '#222', 0.08, 0.76, 0.19);
    ball(g, 0.11, c, -0.27, 0.38, 0.08); ball(g, 0.11, c, 0.27, 0.38, 0.08);
    ball(g, 0.13, c, -0.17, 0.11, 0.17); ball(g, 0.13, c, 0.17, 0.11, 0.17);
    return g;
  }
  function puzzle() {
    const g = G();
    [['#6dbb72', -0.18, -0.12, 0], ['#f27ba6', 0.2, 0.05, 0.5], ['#ffd24a', -0.05, 0.24, -0.4]].forEach(p => {
      const q = G(); q.position.set(p[1], 0.06, p[2]); q.rotation.y = p[3];
      box(q, 0.3, 0.1, 0.3, p[0], 0, 0, 0); cyl(q, 0.07, 0.07, 0.1, p[0], 0.18, 0, 0); cyl(q, 0.07, 0.07, 0.1, p[0], 0, 0, 0.18); g.add(q);
    });
    return g;
  }
  function pencilCase() {
    const g = G(); box(g, 0.75, 0.2, 0.34, '#f27ba6', 0, 0.11, 0); box(g, 0.77, 0.04, 0.36, '#ffffff', 0, 0.16, 0);
    cyl(g, 0.04, 0.04, 0.6, '#ffd24a', 0.05, 0.26, 0, 8).rotation.z = PI / 2;
    cone(g, 0.04, 0.12, '#3b2f2f', -0.31, 0.26, 0, 8).rotation.z = PI / 2;
    return g;
  }
  function clock() {
    const g = G(); cyl(g, 0.3, 0.3, 0.16, '#e8533f', 0, 0.34, 0, 24).rotation.x = PI / 2;
    cyl(g, 0.23, 0.23, 0.18, '#ffffff', 0, 0.34, 0, 24).rotation.x = PI / 2;
    box(g, 0.03, 0.15, 0.02, '#333', 0, 0.4, 0.1); box(g, 0.12, 0.03, 0.02, '#333', 0.05, 0.34, 0.1);
    ball(g, 0.11, '#ffc93c', -0.2, 0.62, 0); ball(g, 0.11, '#ffc93c', 0.2, 0.62, 0);
    cyl(g, 0.03, 0.03, 0.12, '#888', -0.17, 0.06, 0, 8); cyl(g, 0.03, 0.03, 0.12, '#888', 0.17, 0.06, 0, 8);
    return g;
  }
  function socks(c = '#5b8def') {
    const g = G();
    [[-0.17, -0.3], [0.19, 0.5]].forEach(([x, a]) => {
      const s = G(); s.position.set(x, 0.07, 0); s.rotation.y = a;
      box(s, 0.19, 0.11, 0.45, c, 0, 0, 0); box(s, 0.2, 0.12, 0.09, '#fff', 0, 0, -0.17); ball(s, 0.1, c, 0, 0, 0.24).scale.set(1, .65, 1); g.add(s);
    });
    return g;
  }
  function rolledSocks(c = '#5b8def') { const g = G(); [-0.14, 0.14].forEach(x => { ball(g, 0.14, c, x, 0.13, 0).scale.set(1, 0.85, 1.25); torus(g, 0.1, 0.035, '#fff', x, 0.13, 0.1); }); return g; }
  function emptyBox() {
    const g = G(); box(g, 0.6, 0.45, 0.5, '#c99a62', 0, 0.23, 0); box(g, 0.52, 0.02, 0.42, '#8f6636', 0, 0.45, 0);
    box(g, 0.6, 0.04, 0.24, '#d8ab73', 0, 0.5, -0.33).rotation.x = 0.7; box(g, 0.6, 0.04, 0.24, '#d8ab73', 0, 0.5, 0.33).rotation.x = -0.7;
    return g;
  }
  function tissueCore() {
    const g = G(); tube(g, 0.17, 0.17, 0.5, '#b98c5c', 0, 0.18, 0, 20).rotation.z = PI / 2;
    torus(g, 0.17, 0.02, '#8f6636', 0.25, 0.18, 0).rotation.y = PI / 2; torus(g, 0.17, 0.02, '#8f6636', -0.25, 0.18, 0).rotation.y = PI / 2;
    return g;
  }

  /* ----- 옷 ----- */
  // 세워서(걸린 모습) 만든 옷. 맨 위가 y=0, 아래로 늘어져요.
  function garment(kind, c, o = {}) {
    const g = G(), w = o.w || 0.62, h = o.h || 0.72, t = 0.1, f = t / 2 + 0.006;
    if (kind === 'jeans') {
      box(g, w * 0.9, 0.18, t, c, 0, -0.09, 0); box(g, w * 0.9, 0.05, t + 0.012, '#c9a15a', 0, -0.03, 0);
      [-1, 1].forEach(s => box(g, w * 0.4, h, t, c, s * w * 0.25, -0.18 - h / 2, 0));
      if (o.hole) { ball(g, 0.1, '#ffd6b0', -w * 0.25, -0.18 - h * 0.5, f).scale.z = 0.25; [-.07, .07].forEach(d => box(g, 0.2, 0.015, 0.01, '#fff', -w * 0.25, -0.18 - h * 0.5 + d, f + 0.02)); }
      return g;
    }
    if (kind === 'dress') {
      box(g, w * 0.5, 0.3, t, c, 0, -0.17, 0); [-1, 1].forEach(s => box(g, 0.07, 0.14, t, c, s * w * 0.18, -0.04, 0));
      cyl(g, w * 0.26, w * 0.66, h * 0.8, c, 0, -0.32 - h * 0.4, 0, 14).scale.z = 0.2;
      box(g, w * 0.52, 0.05, t + 0.012, '#fff', 0, -0.33, 0);
      return g;
    }
    const puffy = kind === 'padding', long = puffy || kind === 'jacket', none = kind === 'vest' || kind === 'tank';
    if (puffy) for (let i = 0; i < 4; i++) box(g, w, h / 4 - 0.025, t * 1.9, c, 0, -(i + 0.5) * h / 4, 0);
    else box(g, w, h, t, c, 0, -h / 2, 0);
    if (!none) [-1, 1].forEach(s => {
      // 소매는 어깨(몸통 윗모서리)에서 시작해 바깥으로 벌어져요. 몸통과 겹치게 붙여서 떨어지지 않아요.
      const len = long ? 0.62 : 0.3, sw = puffy ? 0.24 : 0.19, sl = G();
      sl.position.set(s * (w / 2 - sw * (long ? 0.15 : 0.35)), -0.05, 0); sl.rotation.z = s * (long ? 0.42 : 0.75);
      box(sl, sw, len, t * (puffy ? 1.7 : 0.9), c, 0, -len / 2 + 0.03, 0); g.add(sl);
    });
    if (kind === 'tank') { [-1, 1].forEach(s => box(g, 0.09, 0.14, t, c, s * w * 0.3, 0.05, 0)); }
    else box(g, 0.24, 0.06, t + 0.014, o.neck || '#ffffff', 0, -0.03, 0);
    if (long) { box(g, 0.03, h, 0.012, SHADE, 0, -h / 2, f + (puffy ? t * 0.45 : 0)); }
    if (kind === 'shirt') {
      [0.2, 0.36, 0.52].forEach((y, i) => { if (o.lost && i === 1) { box(g, 0.1, 0.02, 0.01, '#e8635a', 0, -y, f).rotation.z = 0.8; box(g, 0.1, 0.02, 0.01, '#e8635a', 0, -y, f + 0.004).rotation.z = -0.8; } else ball(g, 0.03, '#ffffff', 0, -y, f); });
      [-1, 1].forEach(s => box(g, 0.13, 0.05, 0.012, '#ffffff', s * 0.09, -0.07, f).rotation.z = s * -0.5);
    }
    if (kind === 'vest') { [0.2, 0.34, 0.48, 0.62].forEach(y => box(g, w, 0.025, 0.01, LIGHT, 0, -y, f)); cone(g, 0.11, 0.18, '#fffaf0', 0, -0.1, f - 0.02, 3).rotation.z = PI; }
    if (o.stripe) box(g, w, 0.08, 0.012, '#ffffff', 0, -0.26, f);
    if (o.stains) [[-.12, -.3, .1], [.14, -.44, .08], [.02, -.56, .06]].forEach(p => ball(g, p[2], '#8a5a2b', p[0], p[1], f).scale.z = 0.2);
    if (o.drops) [[-.18, -.2], [.16, -.34], [-.04, -.5], [.2, -.6]].forEach(p => ball(g, 0.045, '#6cc5ff', p[0], p[1], f + 0.02));
    return g;
  }
  const hOf = (kind, o) => (kind === 'jeans' ? 0.18 : kind === 'dress' ? 0.32 + ((o && o.h) || 0.72) * 0.4 : 0) + ((o && o.h) || 0.72);
  function lay(kind, c, o) { const g = G(), q = garment(kind, c, o); q.rotation.x = -PI / 2; q.position.set(0, 0.08, -hOf(kind, o) / 2); g.add(q); return g; }
  function hung(kind, c, o) {
    const g = G(); arc(g, 0.06, 0.016, '#777', 0, -0.06, 0); box(g, 0.5, 0.03, 0.03, '#777', 0, -0.13, 0);
    const q = garment(kind, c, o); q.position.y = -0.13; g.add(q); return g;
  }
  function folded(c) { const g = G(); box(g, 0.56, 0.13, 0.42, c, 0, 0.07, 0); box(g, 0.56, 0.015, 0.03, SHADE, 0, 0.14, 0.02); box(g, 0.2, 0.02, 0.07, '#ffffff', 0, 0.14, -0.15); return g; }
  function scarf() { const g = G(); torus(g, 0.25, 0.1, '#e8635a', 0, 0.1, 0).rotation.x = PI / 2; box(g, 0.2, 0.1, 0.5, '#e8635a', 0.27, 0.06, 0.3); box(g, 0.2, 0.1, 0.09, '#fff3b0', 0.27, 0.06, 0.59); return g; }
  function gloves() {
    const g = G();
    [[-0.2, -0.2], [0.2, 0.25]].forEach(([x, a]) => { const s = G(); s.position.set(x, 0.09, 0); s.rotation.y = a; ball(s, 0.17, '#6c8cf5', 0, 0, 0).scale.set(1, 0.5, 1.3); ball(s, 0.07, '#6c8cf5', 0.18, 0, 0.02).scale.y = 0.6; box(s, 0.26, 0.11, 0.14, '#ffffff', 0, 0, 0.26); g.add(s); });
    return g;
  }
  function dehumid() { const g = G(); box(g, 0.5, 0.3, 0.4, '#ffffff', 0, 0.15, 0); box(g, 0.54, 0.08, 0.44, '#4a90d9', 0, 0.34, 0); ball(g, 0.08, '#4a90d9', 0, 0.16, 0.2).scale.z = 0.3; return g; }
  function moth(up) {
    const g = G(), q = G(); g.add(q);
    box(q, 0.32, 0.46, 0.1, '#b79cf0', 0, -0.35, 0); box(q, 0.2, 0.2, 0.11, '#ffffff', 0, -0.35, 0.005); ball(q, 0.05, '#6dbb72', 0, -0.35, 0.07); arc(q, 0.07, 0.02, '#888', 0, -0.07, 0);
    if (!up) { q.rotation.x = -PI / 2; q.position.set(0, 0.06, -0.3); }
    return g;
  }

  /* ----- 책상 ----- */
  function book(c, th = 0.14) { const g = G(); box(g, 0.52, th, 0.7, c, 0, th / 2, 0); box(g, 0.5, th - 0.05, 0.66, '#fffdf5', 0.03, th / 2, 0); box(g, 0.3, 0.012, 0.14, '#fff3b0', 0, th + 0.004, -0.14); return g; }
  // 책등(제목이 있는 면)에 글씨를 그려 붙인 판. 제목은 위에서 아래로 읽고, 위쪽에 띠, 아래쪽에 출판사 표시가 있어요.
  function spineTex(c, title, th) {
    const cv = document.createElement('canvas'), W = th > 0.1 ? 72 : 44, H = 300; cv.width = W; cv.height = H;
    const x = cv.getContext('2d'), col = new T.Color(c), lum = 0.3 * col.r + 0.59 * col.g + 0.11 * col.b, ink = lum > 0.6 ? '#3b2f2f' : '#ffffff';
    x.fillStyle = c; x.fillRect(0, 0, W, H);
    x.fillStyle = 'rgba(0,0,0,0.22)'; x.fillRect(0, 10, W, 10); x.fillRect(0, 26, W, 4); x.fillRect(0, H - 30, W, 4);
    x.fillStyle = ink; x.beginPath(); x.arc(W / 2, H - 14, W * 0.13, 0, 7); x.fill();
    if (title) {
      x.save(); x.translate(W / 2, 40); x.rotate(Math.PI / 2); x.textAlign = 'left'; x.textBaseline = 'middle';
      let fs = Math.round(W * 0.5); x.font = 'bold ' + fs + 'px "Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif';
      while (x.measureText(title).width > H - 100 && fs > 12) { fs -= 2; x.font = 'bold ' + fs + 'px "Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif'; }
      x.fillStyle = ink; x.fillText(title, 0, 0); x.restore();
    }
    const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; return t;
  }
  // 책장에 꽂힌 책: 책등(제목)이 앞을 보고, 제목은 위에서 아래로, 위쪽 면은 종이 단면이 보여요
  function bookUp(c, th = 0.14, title = '') {
    const g = G(), W = 0.5, H = 0.7;
    box(g, th, H, W, c, 0, H / 2, 0);
    box(g, th - 0.05, H - 0.03, 0.012, '#fffdf5', 0, H / 2, -W / 2 + 0.002);
    box(g, th - 0.05, 0.02, W - 0.06, '#fffdf5', 0, H + 0.002, -0.02);
    box(g, th - 0.05, 0.02, W - 0.06, '#fffdf5', 0, -0.002 + 0.01, -0.02);
    const sp = new T.Mesh(new T.PlaneGeometry(th, H - 0.02), new T.MeshBasicMaterial({ map: spineTex(c, title, th) }));
    sp.position.set(0, H / 2, W / 2 + 0.002); g.add(sp);
    return g;
  }
  function notebook(c, o = {}) {
    const g = book(c, 0.07);
    if (o.band) box(g, 0.06, 0.075, 0.71, '#3b2f2f', 0.16, 0.04, 0);
    if (o.spring) for (let i = 0; i < 7; i++) torus(g, 0.04, 0.012, '#888', -0.26, 0.045, -0.3 + i * 0.1);
    return g;
  }
  function sheet(c = '#6c8cf5') { const g = G(); box(g, 0.5, 0.02, 0.68, '#ffffff', 0, 0.02, 0); box(g, 0.4, 0.012, 0.08, c, 0, 0.032, -0.24); [-0.1, 0, 0.1, 0.2].forEach(z => box(g, 0.38, 0.01, 0.02, '#b9b9c6', 0, 0.032, z)); return g; }
  function sheetUp(c = '#6c8cf5') { const g = G(); box(g, 0.5, 0.66, 0.02, '#ffffff', 0, 0.33, 0); box(g, 0.4, 0.08, 0.012, c, 0, 0.56, 0.012); [0.42, 0.32, 0.22].forEach(y => box(g, 0.38, 0.02, 0.01, '#b9b9c6', 0, y, 0.012)); return g; }
  function ency() { const g = G(); ['#8f6be8', '#e8635a', '#3bb8a5'].forEach((c, i) => { box(g, 0.66, 0.2, 0.8, c, i * 0.03 - 0.03, 0.1 + i * 0.2, 0); box(g, 0.64, 0.14, 0.76, '#fffdf5', i * 0.03, 0.1 + i * 0.2, 0); }); return g; }
  function paint() {
    const g = G(); box(g, 0.8, 0.08, 0.5, '#ffffff', 0, 0.04, 0);
    ['#e8635a', '#ffd24a', '#6dbb72', '#4a90d9', '#8f6be8', '#3b2f2f'].forEach((c, i) => cyl(g, 0.075, 0.075, 0.03, c, -0.28 + (i % 3) * 0.2, 0.095, i < 3 ? -0.11 : 0.11));
    cyl(g, 0.025, 0.025, 0.44, '#c98a55', 0.31, 0.11, 0, 8).rotation.x = PI / 2;
    return g;
  }
  function pencil(c = '#ffd24a') { const g = G(); cyl(g, 0.06, 0.06, 0.62, c, 0, 0.07, 0, 8).rotation.z = PI / 2; cone(g, 0.06, 0.16, '#f3d9b5', 0.39, 0.07, 0, 8).rotation.z = -PI / 2; cone(g, 0.025, 0.06, '#333', 0.44, 0.07, 0, 8).rotation.z = -PI / 2; cyl(g, 0.064, 0.064, 0.1, '#f27ba6', -0.36, 0.07, 0, 8).rotation.z = PI / 2; return g; }
  function pen() { const g = G(); cyl(g, 0.055, 0.055, 0.66, '#4a90d9', 0, 0.07, 0, 10).rotation.z = PI / 2; cone(g, 0.055, 0.14, '#cfd6dc', 0.4, 0.07, 0, 10).rotation.z = -PI / 2; box(g, 0.3, 0.02, 0.03, '#cfd6dc', -0.15, 0.13, 0); cyl(g, 0.06, 0.06, 0.08, '#2e69a8', -0.34, 0.07, 0, 10).rotation.z = PI / 2; return g; }
  function crayons() {
    const g = G(); box(g, 0.66, 0.14, 0.46, '#ffd24a', 0, 0.07, 0); box(g, 0.66, 0.02, 0.1, '#e8974a', 0, 0.15, 0.17);
    ['#e8635a', '#ff9f43', '#6dbb72', '#4a90d9', '#8f6be8'].forEach((c, i) => { cyl(g, 0.05, 0.05, 0.3, c, -0.24 + i * 0.12, 0.16, -0.05, 8).rotation.x = PI / 2; cone(g, 0.05, 0.1, c, -0.24 + i * 0.12, 0.16, -0.25, 8).rotation.x = -PI / 2; });
    return g;
  }
  function brush() { const g = G(); cyl(g, 0.045, 0.035, 0.6, '#c98a55', -0.05, 0.06, 0, 8).rotation.z = PI / 2; cyl(g, 0.05, 0.05, 0.12, '#cfd6dc', 0.3, 0.06, 0, 8).rotation.z = PI / 2; cone(g, 0.055, 0.22, '#3b2f2f', 0.46, 0.06, 0, 8).rotation.z = -PI / 2; return g; }
  function scissors() {
    const g = G();
    [-1, 1].forEach(s => { const q = G(); q.rotation.y = s * 0.22; box(q, 0.5, 0.03, 0.07, '#cfd6dc', 0.2, 0.04, 0); torus(q, 0.1, 0.035, '#e8635a', -0.16, 0.04, s * 0.02).rotation.x = PI / 2; g.add(q); });
    cyl(g, 0.03, 0.03, 0.06, '#666', 0, 0.05, 0, 8);
    return g;
  }
  function ruler() { const g = G(); box(g, 0.9, 0.035, 0.2, '#ffe08a', 0, 0.02, 0); for (let i = 0; i < 9; i++) box(g, 0.012, 0.01, i % 2 ? 0.06 : 0.1, '#8a6a1a', -0.4 + i * 0.1, 0.042, -0.05); return g; }
  function clip() { const g = G(); const b = cyl(g, 0.2, 0.2, 0.42, '#33333d', 0, 0.12, 0, 3); b.rotation.x = PI / 2; b.rotation.z = PI; [-1, 1].forEach(s => { arc(g, 0.13, 0.016, '#cfd6dc', 0, 0.2, s * 0.1).rotation.x = s * 0.9; }); return g; }
  function backpack() {
    const g = G(); box(g, 0.6, 0.62, 0.36, '#e8635a', 0, 0.31, 0); cyl(g, 0.3, 0.3, 0.36, '#e8635a', 0, 0.62, 0, 16).rotation.x = PI / 2;
    box(g, 0.42, 0.28, 0.1, '#ffd24a', 0, 0.24, 0.21); box(g, 0.44, 0.03, 0.02, '#b9443c', 0, 0.56, 0.19); arc(g, 0.1, 0.025, '#b9443c', 0, 0.9, 0);
    [-1, 1].forEach(s => box(g, 0.09, 0.6, 0.05, '#b9443c', s * 0.2, 0.4, -0.2));
    return g;
  }

  /* ----- 태블릿 속 ----- */
  function tile(e, bg, photo) {
    const g = G(), q = G(); g.add(q); q.rotation.x = -0.45; q.position.y = 0.05;
    box(q, 0.76, 0.76, 0.14, photo ? '#ffffff' : bg, 0, 0.38, 0);
    face(q, e, photo ? 0.6 : 0.66, photo ? 0.6 : 0.66, 0, photo ? 0.42 : 0.38, 0.074, photo ? bg : null);
    return g;
  }

  /* ----- 분리배출 ----- */
  function receipt() { const g = G(); box(g, 0.28, 0.015, 0.7, '#ffffff', 0, 0.02, 0); [-0.22, -0.12, -0.02, 0.08, 0.18].forEach(z => box(g, 0.2, 0.008, 0.025, '#9aa3ad', 0, 0.03, z)); tube(g, 0.07, 0.07, 0.28, '#ffffff', 0, 0.08, 0.37, 12).rotation.z = PI / 2; return g; }
  function bone() { const g = G(); cyl(g, 0.055, 0.055, 0.5, '#f7f0e0', 0, 0.1, 0, 8).rotation.z = PI / 2; [-1, 1].forEach(s => { ball(g, 0.09, '#f7f0e0', s * 0.27, 0.1, 0.06); ball(g, 0.09, '#f7f0e0', s * 0.27, 0.1, -0.06); }); return g; }
  function battery() { const g = G(); cyl(g, 0.11, 0.11, 0.42, '#33333d', -0.04, 0.11, 0, 12).rotation.z = PI / 2; cyl(g, 0.112, 0.112, 0.16, '#e8974a', 0.2, 0.11, 0, 12).rotation.z = PI / 2; cyl(g, 0.045, 0.045, 0.06, '#cfd6dc', 0.31, 0.11, 0, 8).rotation.z = PI / 2; return g; }
  function lamp() { const g = G(); cyl(g, 0.075, 0.075, 0.95, '#fbfbff', 0, 0.08, 0, 10).rotation.z = PI / 2; [-1, 1].forEach(s => cyl(g, 0.08, 0.08, 0.07, '#9aa3ad', s * 0.5, 0.08, 0, 10).rotation.z = PI / 2); return g; }
  function mirror(wrapped) {
    const g = G();
    if (wrapped) { box(g, 0.8, 0.14, 0.62, '#e9e6dc', 0, 0.07, 0); [-0.2, -0.08, 0.04, 0.16].forEach(z => box(g, 0.66, 0.01, 0.03, '#9aa3ad', 0, 0.145, z)); box(g, 0.1, 0.15, 0.64, '#ffd24a', -0.2, 0.072, 0); box(g, 0.1, 0.15, 0.64, '#ffd24a', 0.22, 0.072, 0); return g; }
    const f = cyl(g, 0.36, 0.36, 0.06, '#b9772f', 0, 0.03, 0, 24); f.scale.z = 1.2; const gl = cyl(g, 0.3, 0.3, 0.07, '#bfe9ff', 0, 0.034, 0, 24); gl.scale.z = 1.2;
    [[0.3, 0.5], [0.26, -0.7], [0.2, 2.2]].forEach(p => { const c = box(g, p[0], 0.012, 0.016, '#5a7a8a', 0.02, 0.075, 0); c.rotation.y = p[1]; c.position.x += Math.cos(p[1]) * p[0] / 2; c.position.z -= Math.sin(p[1]) * p[0] / 2; });
    box(g, 0.1, 0.06, 0.2, '#b9772f', 0, 0.03, 0.5); return g;
  }
  function can(crushed) {
    const g = G(), q = G(); g.add(q);
    cyl(q, 0.17, 0.17, 0.46, '#e8533f', 0, 0.25, 0, 14); cyl(q, 0.16, 0.16, 0.04, '#cfd6dc', 0, 0.5, 0, 14); cyl(q, 0.16, 0.16, 0.04, '#cfd6dc', 0, 0.02, 0, 14); ball(q, 0.07, '#ffffff', 0, 0.26, 0.15).scale.z = 0.3;
    if (crushed) { q.scale.y = 0.3; q.rotation.z = 0.12; }
    return g;
  }
  function tuna(clean) {
    const g = G(); cyl(g, 0.32, 0.32, 0.18, '#e9b949', 0, 0.09, 0, 20); cyl(g, 0.325, 0.325, 0.09, '#4a90d9', 0, 0.09, 0, 20);
    if (clean) cyl(g, 0.27, 0.27, 0.02, '#cfd6dc', 0, 0.17, 0, 20);
    else { cyl(g, 0.28, 0.28, 0.02, '#a8793a', 0, 0.175, 0, 20); const l = cyl(g, 0.3, 0.3, 0.02, '#cfd6dc', 0, 0.36, -0.26, 20); l.rotation.x = 1.1; ball(g, 0.05, '#8a5a2b', 0.1, 0.2, 0.05); ball(g, 0.04, '#8a5a2b', -0.1, 0.2, -0.04); }
    return g;
  }
  function gasCan(done) {
    const g = G(); cyl(g, 0.17, 0.17, 0.6, '#e8533f', 0, 0.3, 0, 14); cyl(g, 0.175, 0.175, 0.2, '#ffe08a', 0, 0.3, 0, 14);
    const d = dome(g, 0.17, mat('#cfd6dc'), 0, 0.6, 0); d.scale.y = 0.5; cyl(g, 0.04, 0.04, 0.1, '#888', 0, 0.72, 0, 8);
    if (!done) { cyl(g, 0.09, 0.09, 0.12, '#e8533f', 0, 0.75, 0, 10); cone(g, 0.06, 0.14, '#e8533f', 0, 0.3, 0.18, 8); }
    return g;
  }
  function carton(flat) {
    const g = G();
    if (flat) { box(g, 0.78, 0.04, 0.56, '#ffffff', 0, 0.03, 0); box(g, 0.3, 0.012, 0.56, '#4a90d9', 0.1, 0.052, 0); box(g, 0.012, 0.01, 0.56, '#b9b9c6', -0.2, 0.052, 0); return g; }
    box(g, 0.34, 0.5, 0.34, '#ffffff', 0, 0.25, 0); box(g, 0.345, 0.2, 0.345, '#4a90d9', 0, 0.26, 0);
    const r = cyl(g, 0.02, 0.24, 0.2, '#ffffff', 0, 0.6, 0, 4); r.rotation.y = PI / 4; box(g, 0.34, 0.07, 0.03, '#ffffff', 0, 0.72, 0);
    return g;
  }
  function parcel(flat) {
    const g = G();
    if (flat) { box(g, 0.95, 0.06, 0.72, '#c99a62', 0, 0.03, 0); box(g, 0.012, 0.01, 0.72, '#8f6636', -0.2, 0.065, 0); box(g, 0.012, 0.01, 0.72, '#8f6636', 0.2, 0.065, 0); return g; }
    box(g, 0.72, 0.5, 0.56, '#c99a62', 0, 0.25, 0); box(g, 0.74, 0.02, 0.12, '#f3e2a9', 0, 0.505, 0); box(g, 0.12, 0.3, 0.57, '#f3e2a9', 0, 0.36, 0);
    box(g, 0.26, 0.012, 0.18, '#ffffff', 0.2, 0.508, 0.16);
    return g;
  }
  // 기름 묻은 피자 상자: 바닥에 기름 얼룩이 번진 납작한 상자
  function pizzaBox() {
    const g = G();
    box(g, 0.86, 0.1, 0.86, '#ead7a8', 0, 0.05, 0); box(g, 0.88, 0.02, 0.88, '#d9bd84', 0, 0.105, 0);
    [[-0.18, 0.1, 0.16, 0.2], [0.2, 0.1, -0.12, 0.16], [0.05, -0.12, 0.2, 0.12], [-0.22, -0.2, -0.2, 0.14]].forEach(p => { const s = cyl(g, p[3], p[3], 0.012, '#a8641c', p[0], 0.118, p[2], 14); s.scale.z = 0.8; });
    [[0.22, 0.125, 0.18], [-0.1, 0.125, -0.22], [0.3, 0.125, -0.28]].forEach(p => cyl(g, 0.055, 0.055, 0.012, '#c8321f', p[0], p[1], p[2], 10));
    box(g, 0.5, 0.012, 0.1, '#e8574a', 0, 0.12, 0.34);
    return g;
  }
  // 양념 묻은 비닐: 붉은 양념이 말라붙은 봉지
  function sauceBag() {
    const g = plasticBag('#f4f1ea', ig => { ball(ig, 0.13, '#c8321f', -0.05, 0.18, 0.06).scale.y = 0.7; box(ig, 0.18, 0.1, 0.12, '#e9b04a', 0.08, 0.2, -0.04); });
    [[-0.22, 0.28, 0.2], [0.18, 0.18, 0.22], [0.0, 0.4, 0.16]].forEach(p => ball(g, 0.055, '#b02a1a', p[0], p[1], p[2]).scale.set(1.3, 1, 0.4));
    return g;
  }
  function bottle(kind, clean) {
    const g = G(), glass = kind === 'glass', c = glass ? mat('#5fbf8a', false, 0.8) : mat('#cdeeff', false, 0.6);
    cyl(g, 0.17, 0.17, 0.46, c, 0, 0.23, 0, 14); cyl(g, 0.07, 0.17, 0.14, c, 0, 0.53, 0, 14); cyl(g, 0.07, 0.07, 0.12, c, 0, 0.66, 0, 12);
    if (!clean) { cyl(g, 0.08, 0.08, 0.07, glass ? '#e8635a' : '#3b7dd8', 0, 0.74, 0, 12); cyl(g, 0.175, 0.175, 0.2, glass ? '#fff3b0' : '#6fcf97', 0, 0.24, 0, 14); }
    return g;
  }

  /* ================= 가구 ================= */
  function openBox(g, w, h, d, c, y = 0, x = 0, z = 0, t = 0.06) {
    box(g, w, t, d, c, x, y + t / 2, z);
    box(g, w, h, t, c, x, y + h / 2, z - d / 2 + t / 2); box(g, w, h, t, c, x, y + h / 2, z + d / 2 - t / 2);
    box(g, t, h, d, c, x - w / 2 + t / 2, y + h / 2, z); box(g, t, h, d, c, x + w / 2 - t / 2, y + h / 2, z);
  }
  function table(g, w, d, h, c, lc) {
    box(g, w, 0.14, d, c, 0, h - 0.07, 0);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(p => box(g, 0.14, h - 0.14, 0.14, lc, p[0] * (w / 2 - 0.1), (h - 0.14) / 2, p[1] * (d / 2 - 0.1)));
  }
  function bin(g, w, d, c, dark, e) {
    openBox(g, w, 1.0, d, c, 0, 0, 0, 0.07); box(g, w - 0.14, 0.72, d - 0.14, dark, 0, 0.4, 0);
    box(g, w + 0.06, 0.08, 0.1, dark, 0, 1.0, d / 2); box(g, w + 0.06, 0.08, 0.1, dark, 0, 1.0, -d / 2);
    if (e) face(g, e, 0.62, 0.62, 0, 0.52, d / 2 + 0.012, '#ffffff');
  }
  const F = {
    bed(g) {
      box(g, 2.8, 0.45, 3.7, '#b9773a', 0, 0.23, 0); box(g, 2.6, 0.3, 3.5, '#ffffff', 0, 0.6, 0.02);
      box(g, 2.8, 1.35, 0.18, '#b9773a', 0, 0.68, -1.84); box(g, 1.7, 0.22, 0.7, '#fff3b0', 0, 0.86, -1.2);
    },
    desk(g) {
      table(g, 2.6, 1.2, 1.29, '#c98a55', '#a66d3c');
      cyl(g, 0.05, 0.05, 0.7, '#3bb8a5', 0.05, 1.64, -0.4, 8); cone(g, 0.3, 0.3, '#3bb8a5', 0.05, 2.0, -0.3).rotation.x = 0.4;
    },
    toy(g) {
      box(g, 2.0, 0.55, 1.3, '#f48fb1', 0, 0.28, 0); box(g, 1.84, 0.04, 1.14, '#c2557c', 0, 0.56, 0);
      box(g, 2.0, 0.12, 1.2, '#f7a8c2', 0, 1.0, -0.78).rotation.x = 1.25;
      [-0.6, 0, 0.6].forEach(x => ball(g, 0.09, '#fff3b0', x, 0.28, 0.67));
    },
    umb(g) { tube(g, 0.42, 0.34, 0.85, '#8aa4ff', 0, 0.43, 0, 20); torus(g, 0.42, 0.04, '#5b74d6', 0, 0.86, 0).rotation.x = PI / 2; cyl(g, 0.34, 0.34, 0.04, '#5b74d6', 0, 0.02, 0); },
    basket(g, c = '#3bb8a5', d = '#26907f', f = '#2e9d8c') {
      tube(g, 0.66, 0.52, 0.85, c, 0, 0.43, 0); torus(g, 0.66, 0.055, d, 0, 0.86, 0).rotation.x = PI / 2; cyl(g, 0.52, 0.52, 0.04, d, 0, 0.02, 0); cyl(g, 0.56, 0.5, 0.55, f, 0, 0.3, 0);
    },
    make(g) { table(g, 1.9, 1.1, 0.79, '#8f6be8', '#6a48c4'); },
    wardrobe(g, w, h, c = '#e9a85c') {
      box(g, w, h, 1.1, c, 0, h / 2, 0); box(g, 0.03, h - 0.2, 0.02, SHADE, 0, h / 2, 0.56);
      [-0.12, 0.12].forEach(x => ball(g, 0.06, '#8a5a22', x, h * 0.55, 0.58));
    },
    rack(g) {
      [-1.4, 1.4].forEach(x => { cyl(g, 0.06, 0.06, 2.5, '#9aa3ad', x, 1.25, 0, 10); box(g, 0.16, 0.08, 0.9, '#7c8794', x, 0.04, 0); });
      cyl(g, 0.045, 0.045, 2.9, '#cfd6dc', 0, 2.43, 0, 10).rotation.z = PI / 2;
    },
    shelf2(g) {
      [-1.04, 1.04].forEach(x => box(g, 0.1, 1.4, 1.0, '#c98a55', x, 0.7, 0));
      box(g, 2.2, 0.1, 1.0, '#e0a871', 0, 1.4, 0); box(g, 2.2, 0.1, 1.0, '#e0a871', 0, 0.7, 0); box(g, 2.2, 0.1, 1.0, '#c98a55', 0, 0.05, 0); box(g, 2.2, 1.4, 0.06, '#b9773a', 0, 0.7, -0.47);
    },
    divBox(g) {
      table(g, 1.3, 1.3, 0.5, '#f7a8c2', '#c2557c'); openBox(g, 1.24, 0.3, 1.24, '#f27ba6', 0.5);
      box(g, 1.2, 0.26, 0.04, '#c2557c', 0, 0.65, 0); box(g, 0.04, 0.26, 1.2, '#c2557c', 0, 0.65, 0);
    },
    washer(g) {
      box(g, 1.5, 1.3, 1.3, '#f4f7fb', 0, 0.65, 0); cyl(g, 0.5, 0.5, 0.03, '#445066', 0, 1.31, 0.02, 24);
      cyl(g, 0.4, 0.4, 0.06, '#9fdcff', 0, 0.58, 0.66, 24).rotation.x = PI / 2; torus(g, 0.42, 0.05, '#cfd6dc', 0, 0.58, 0.68);
      box(g, 1.5, 0.22, 0.1, '#dfe6ee', 0, 1.42, -0.6); [-0.4, -0.2].forEach(x => ball(g, 0.05, '#6c8cf5', x, 1.44, -0.54));
    },
    sewing(g) {
      F.basket(g, '#c99a62', '#8f6636', '#b98c5c');
      cyl(g, 0.12, 0.12, 0.2, '#e8635a', -0.5, 0.98, 0.3, 12); cyl(g, 0.15, 0.15, 0.03, '#fff', -0.5, 1.09, 0.3, 12); cyl(g, 0.15, 0.15, 0.03, '#fff', -0.5, 0.87, 0.3, 12);
      cyl(g, 0.015, 0.015, 0.5, '#cfd6dc', 0.5, 1.05, 0.3, 6).rotation.z = 0.5;
    },
    openWardrobe(g) {
      box(g, 2.6, 2.5, 0.08, '#d9924a', 0, 1.25, -0.5); [-1.25, 1.25].forEach(x => box(g, 0.1, 2.5, 1.1, '#e9a85c', x, 1.25, 0));
      box(g, 2.6, 0.1, 1.1, '#e9a85c', 0, 2.5, 0); box(g, 2.6, 0.1, 1.1, '#c98a55', 0, 0.05, 0);
      cyl(g, 0.04, 0.04, 2.4, '#cfd6dc', 0, 2.1, 0, 8).rotation.z = PI / 2;
      [[-0.35, 'shirt', '#9fdcff'], [0.3, 'tee', '#ffd24a']].forEach(p => { const h = hung(p[1], p[2]); h.position.set(p[0], 2.1, 0); g.add(h); });
      [-1, 1].forEach(s => { const d = box(g, 1.2, 2.4, 0.07, '#f0b872', s * 1.78, 1.25, 0.95); d.rotation.y = s * -1.0; });
    },
    ideaTable(g) {
      table(g, 2.0, 1.1, 0.79, '#b79cf0', '#8f6be8');
      const s = emojiSprite('💡', 0.7); s.position.set(0, 1.75, -0.3); g.add(s);
      box(g, 0.5, 0.6, 0.08, '#6dbb72', 0, 1.1, -0.42); arc(g, 0.14, 0.03, '#6dbb72', 0, 1.4, -0.42);
    },
    bookStand(g, c, dark) {
      box(g, 1.9, 0.9, 0.9, c, 0, 0.45, 0); box(g, 0.03, 0.7, 0.02, SHADE, 0, 0.45, 0.46);
      box(g, 1.9, 0.95, 0.07, dark, 0, 1.37, -0.42); [-0.91, 0.91].forEach(x => box(g, 0.08, 0.95, 0.9, dark, x, 1.37, 0));
      box(g, 0.1, 0.5, 0.4, '#cfd6dc', 0.55, 1.15, 0);
    },
    lowShelf(g) {
      [-0.96, 0.96].forEach(x => box(g, 0.08, 2.0, 1.0, '#7ecfc0', x, 1.0, 0)); box(g, 2.0, 2.0, 0.06, '#5bb3a3', 0, 1.0, -0.47);
      box(g, 2.0, 0.08, 1.0, '#7ecfc0', 0, 0.04, 0); box(g, 2.0, 0.08, 0.55, '#7ecfc0', 0, 1.05, -0.2); box(g, 2.0, 0.08, 0.55, '#7ecfc0', 0, 2.0, -0.2);
      ball(g, 0.24, '#4a90d9', -0.45, 1.4, -0.2); cyl(g, 0.12, 0.16, 0.08, '#8a5a22', -0.45, 1.13, -0.2, 10);
      box(g, 0.34, 0.4, 0.3, '#ffd24a', 0.4, 1.29, -0.2); ball(g, 0.2, '#6dbb72', 0, 2.3, -0.2); cyl(g, 0.14, 0.1, 0.2, '#e8974a', 0, 2.14, -0.2, 10);
    },
    fileDesk(g) {
      table(g, 2.0, 1.1, 0.98, '#c98a55', '#a66d3c');
      openBox(g, 0.9, 0.55, 0.44, mat('#8fd6ff', false, 0.5), 0.98);
      cyl(g, 0.13, 0.11, 0.26, '#f27ba6', 0.75, 1.11, 0.1, 12); cyl(g, 0.025, 0.025, 0.4, '#ffd24a', 0.75, 1.3, 0.1, 6).rotation.z = 0.2;
    },
    nameBox(g, c, e) {
      box(g, 1.7, 0.6, 1.0, '#c98a55', 0, 0.3, 0); openBox(g, 1.44, 0.46, 0.84, c, 0.6);
      face(g, e, 0.4, 0.4, 0, 0.84, 0.432, '#ffffff');
    },
    handDesk(g) {
      table(g, 2.4, 1.3, 1.26, '#c98a55', '#a66d3c');
      cyl(g, 0.05, 0.05, 0.7, '#8f6be8', -0.95, 1.6, -0.4, 8); cone(g, 0.3, 0.3, '#8f6be8', -0.95, 1.96, -0.3).rotation.x = 0.4;
      box(g, 0.7, 0.08, 0.7, '#e8974a', 0.2, 0.6, 1.0); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(p => box(g, 0.08, 0.56, 0.08, '#b9773a', 0.2 + p[0] * 0.28, 0.28, 1.0 + p[1] * 0.28));
    },
    trashCan(g) {
      tube(g, 0.6, 0.5, 1.0, '#8d97a5', 0, 0.5, 0); cyl(g, 0.5, 0.5, 0.04, '#5f6b7a', 0, 0.02, 0); torus(g, 0.6, 0.05, '#5f6b7a', 0, 1.0, 0).rotation.x = PI / 2;
      face(g, '🗑️', 0.6, 0.6, 0, 0.55, 0.62);
    },
    folder(g, c, light) {
      box(g, 2.0, 1.0, 0.1, c, 0, 0.5, -0.42); box(g, 0.8, 0.22, 0.1, c, -0.55, 1.1, -0.42);
      box(g, 2.0, 0.1, 0.9, c, 0, 0.05, 0); box(g, 2.0, 0.55, 0.1, light, 0, 0.3, 0.42);
      [-0.97, 0.97].forEach(x => box(g, 0.06, 0.55, 0.9, light, x, 0.3, 0));
    },
    album(g) {
      table(g, 1.8, 1.0, 0.7, '#e8974a', '#b9773a');
      [-1, 1].forEach(s => box(g, 0.8, 0.06, 0.9, '#fff7e8', s * 0.41, 0.76, 0).rotation.z = s * 0.12);
      box(g, 0.06, 0.1, 0.9, '#b9773a', 0, 0.75, 0); face(g, '📷', 0.4, 0.4, -0.42, 0.86, 0.1).rotation.x = -PI / 2;
    },
    bag(g) {
      tube(g, 0.8, 0.7, 1.15, '#f6f6f0', 0, 0.58, 0); cyl(g, 0.74, 0.68, 0.95, '#deded6', 0, 0.48, 0); torus(g, 0.76, 0.045, '#e8635a', 0, 0.7, 0).rotation.x = PI / 2;
      [-1, 1].forEach(s => arc(g, 0.16, 0.035, '#f6f6f0', s * 0.75, 1.15, 0));
    },
    foodBin(g) {
      tube(g, 0.56, 0.48, 0.9, '#ff9f43', 0, 0.45, 0); cyl(g, 0.5, 0.46, 0.72, '#d97f2b', 0, 0.37, 0); torus(g, 0.56, 0.045, '#d97f2b', 0, 0.9, 0).rotation.x = PI / 2;
      cyl(g, 0.58, 0.58, 0.06, '#ffb86b', 0, 1.0, -0.72, 20).rotation.x = 1.2;
    },
    special(g) {
      box(g, 2.0, 1.3, 1.2, '#3bb8a5', 0, 0.65, 0); [-0.5, 0.5].forEach(x => { box(g, 0.8, 0.02, 0.9, '#1f6e62', x, 1.31, 0); box(g, 0.86, 0.1, 0.06, '#26907f', x, 1.34, 0.45); });
      face(g, '🔋', 0.5, 0.5, -0.5, 0.65, 0.612, '#ffffff'); face(g, '💡', 0.5, 0.5, 0.5, 0.65, 0.612, '#ffffff');
    }
  };

  /* ================= 미션별 장면 ================= */
  const cl = (kind, c, o) => ({ make: () => lay(kind, c, o), g: [kind, c, o], c });
  const BINS = [-4.6, -2.3, 0, 2.3, 4.6], BINS6 = [-4.9, -2.94, -0.98, 0.98, 2.94, 4.9];
  const SC = R3.SCENES;

  /* ----- 1. 물건아, 제자리로! ----- */
  SC.room = [{
    room: scene => shell(scene),
    cheer: '우와! 방이 반짝반짝해졌어!',
    places: {
      bed: { x: -4.5, z: -3.1, w: 2.8, d: 3.7, ly: 2.3, build: F.bed },
      desk: { x: -0.6, z: -4.35, w: 2.6, d: 1.2, ly: 2.55, build: F.desk },
      toy: { x: 3.9, z: -4.2, w: 2.0, d: 1.3, ly: 2.25, build: F.toy },
      umb: { x: 5.3, z: -0.9, w: 0.9, d: 0.9, ly: 2.2, build: F.umb },
      wash: { x: -5.1, z: 1.9, w: 1.3, d: 1.3, ly: 1.9, build: g => F.basket(g) },
      make: { x: 4.6, z: 3.3, w: 1.9, d: 1.1, ly: 1.85, build: F.make }
    },
    look: {
      '마른 접이우산': { make: () => foldedUmbrella(), slot: [0, 0.15, 0] },
      '젖은 우산': { make: () => umbrella(false), after: () => umbrella(true), stored: () => foldedUmbrella(), gest: { t: 'shake', n: 8 }, verb: '좌우로 흔들어 물기를 털고 펼쳐 말려요!', slot: [0, 0.15, 0] },
      '흙 묻은 축구공': { make: () => soccer(false), after: () => soccer(true), gest: { t: 'wipe' }, verb: '손가락으로 쓱쓱 문질러 흙을 닦아요!', slot: [-0.55, 0.62, 0.05] },
      '곰 인형': { make: bear, slot: [0.05, 0.55, -0.12] },
      '퍼즐 조각': { make: puzzle, slot: [0.6, 0.74, 0.08] },
      '매일 쓰는 필통': { make: pencilCase, slot: [-0.55, 1.32, 0.15] },
      '공부 시간 알람 시계': { make: clock, slot: [0.65, 1.32, -0.15] },
      '구겨진 이불': { make: () => blanket(false), after: () => blanket(true), gest: { t: 'shake', n: 8 }, verb: '좌우로 탈탈 흔들어 반듯하게 펴요!', slot: [0, 0.82, 0.55], grow: [3.1, 1, 3.3] },
      '벗어 둔 양말': { make: socks, slot: [-0.18, 0.72, 0.1] },
      '땀에 젖은 체육복': { make: () => lay('tee', '#6dbb72', { drops: 1 }), slot: [0.1, 0.8, -0.1] },
      '튼튼한 빈 상자': { make: emptyBox, slot: [-0.4, 0.82, 0] },
      '다 쓴 휴지 심': { make: tissueCore, slot: [0.45, 0.82, 0] },
      '비 맞은 장우산': { make: () => umbrella(false), after: () => umbrella(true), stored: () => foldedUmbrella(), gest: { t: 'shake', n: 8 }, verb: '좌우로 흔들어 물기를 털고 펼쳐 말려요!', slot: [0, 0.15, 0] },
      '레고 블록 한 줌': { make: lego, slot: [0.6, 0.74, 0.08] },
      '굴러다니는 인형': { make: bear, slot: [0.05, 0.55, -0.12] },
      '날마다 쓰는 지우개': { make: eraser, slot: [-0.55, 1.32, 0.15] },
      '책상 위 작은 시계': { make: clock, slot: [0.65, 1.32, -0.15] },
      '구겨진 담요': { make: () => blanket(false), after: () => blanket(true), gest: { t: 'shake', n: 8 }, verb: '좌우로 탈탈 흔들어 반듯하게 펴요!', slot: [0, 0.82, 0.55], grow: [3.1, 1, 3.3] },
      '벗어 둔 장갑': { make: gloves, slot: [-0.18, 0.72, 0.1] },
      '땀에 젖은 티셔츠': { make: () => lay('tee', '#9fdcff', { drops: 1 }), slot: [0.1, 0.8, -0.1] },
      '과자 빈 상자': { make: emptyBox, slot: [-0.4, 0.82, 0] },
      '키친타월 심': { make: tissueCore, slot: [0.45, 0.82, 0] }
    }
  }];

  /* ----- 2. 옷장 정리의 달인 ----- */
  const closetRoom = scene => {
    shell(scene, { floor: '#e9c79c', line: '#d3a872', wall: '#ffe3ea', wall2: '#fff0f3', base: '#e6a4b6', win: 5.0, rug: ['#cfe9ff', '#e6f4ff'] });
    box(scene, 0.06, 2.0, 1.1, '#c98a55', -6.12, 1.5, 1.2); box(scene, 0.07, 1.8, 0.9, '#d8f1ff', -6.11, 1.5, 1.2);
  };
  SC.closet = [{
    room: scene => { closetRoom(scene); const sun = emojiSprite(R3.season === 'winter' ? '❄️' : '☀️', 1.0); sun.position.set(-5.7, 3.1, 1.2); scene.add(sun); }, tip: '지금은 무더운 여름! 옷을 주워서 알맞은 곳에 넣어요. 들고 있으면 이름표 아래에 설명이 나와요.',
    places: {
      top: { x: -4.7, z: -4.4, w: 2.0, d: 1.1, ly: 2.85, grow: 0.9, build: g => { F.wardrobe(g, 2.0, 1.7); openBox(g, 1.84, 0.5, 0.98, '#3bb8a5', 1.7); },
        slots: [[-0.55, 1.8, 0], [0.02, 1.8, 0.04], [0.56, 1.8, 0]], store: it => (it.look.g ? folded(it.look.c) : null) },
      hang: { x: -1.5, z: -4.45, w: 3.0, d: 0.9, ly: 3.05, build: F.rack, slots: [[-0.9, 2.4, 0], [0, 2.4, 0], [0.9, 2.4, 0]], store: it => (it.look.g ? hung(...it.look.g) : null) },
      fold: { x: 2.4, z: -4.45, w: 2.2, d: 1.0, ly: 2.35, build: F.shelf2, slots: [[-0.52, 1.46, 0.05], [0.52, 1.46, 0.05], [0, 0.76, 0.18]], store: it => (it.look.g ? folded(it.look.c) : null) },
      guard: { x: -5.05, z: 0.7, w: 1.1, d: 1.3, ly: 1.7, grow: 0.8, build: g => { box(g, 1.0, 0.7, 1.2, '#b9a6e8', 0, 0.35, 0); box(g, 1.08, 0.08, 1.28, '#8f6be8', 0, 0.74, 0); }, slots: [[-0.2, 0.8, -0.25], [0.2, 0.8, 0.25]] },
      box: { x: 5.0, z: -1.4, w: 1.4, d: 1.4, ly: 1.75, grow: 0.85, build: F.divBox, slots: [[-0.3, 0.58, -0.3], [0.3, 0.58, 0.3], [0.3, 0.58, -0.3]], store: it => (it.look.g ? folded(it.look.c) : rolledSocks()) }
    },
    look: {
      '두꺼운 겨울 패딩': cl('padding', '#e8635a'),
      '털목도리': { make: scarf }, '털장갑': { make: gloves },
      '얇은 여름 겉옷': cl('jacket', '#bfe9ff'),
      '하늘하늘 원피스': cl('dress', '#f27ba6'),
      '구김 잘 가는 셔츠': cl('shirt', '#9fdcff'),
      '면 티셔츠': cl('tee', '#ffd24a'),
      '청바지': cl('jeans', '#4a6fb5'),
      '잘 늘어나는 니트 조끼': cl('vest', '#8f6be8'),
      '양말': { make: socks },
      '속옷': cl('tank', '#ffffff', { h: 0.6 }),
      '두꺼운 털 점퍼': cl('padding', '#4a6fb5'),
      '얇은 바람막이': cl('jacket', '#ffd24a'),
      '구김 잘 가는 블라우스': cl('shirt', '#ffe3ea'),
      '초록 면 티셔츠': cl('tee', '#6dbb72'),
      '면 반바지': cl('jeans', '#9fdcff', { h: 0.5 }),
      '짝 맞는 새 양말': { make: socks },
      '속옷 한 벌': cl('tank', '#ffe3ea', { h: 0.6 }),
      // 나만의 옷장에서만 놓는 것
      '방충제': { make: () => moth(false), stored: () => moth(true) },
      '제습제': { make: dehumid }
    }
  }, {
    room: closetRoom, tip: '옷을 오래 입으려면 잘 돌봐야 해요. 옷과 물건을 알맞은 곳으로 보내요!', cheer: '옷장이 깔끔해졌어!',
    places: {
      wash: { x: -4.6, z: -4.3, w: 1.5, d: 1.3, ly: 2.4, grow: 0.85, build: F.washer, slots: [[-0.18, 1.33, 0.02], [0.2, 1.4, 0.06]], store: it => crumple(it.look.c) },
      mend: { x: 4.9, z: 1.4, w: 1.4, d: 1.4, ly: 1.8, grow: 0.8, build: F.sewing, slots: [[-0.12, 0.6, 0], [0.14, 0.74, 0.04]], store: it => folded(it.look.c) },
      in: { x: -0.9, z: -4.4, w: 2.6, d: 1.1, ly: 3.0, build: F.openWardrobe, slots: [[-0.85, 0.1, 0.15], [0.85, 0.1, 0.15]] },
      reuse: { x: 3.2, z: -4.3, w: 2.0, d: 1.1, ly: 2.5, build: F.ideaTable, slots: [[-0.5, 0.8, 0.12], [0.45, 0.8, 0.12]], store: it => folded(it.look.c) }
    },
    look: {
      '얼룩 묻은 티셔츠': cl('tee', '#ffffff', { stains: 1 }),
      '땀이 밴 운동복': cl('tee', '#6dbb72', { stripe: 1, drops: 1 }),
      '무릎이 해어진 바지': cl('jeans', '#4a6fb5', { hole: 1 }),
      '단추가 떨어진 셔츠': cl('shirt', '#9fdcff', { lost: 1 }),
      '제습제': { make: dehumid, slot: [-0.85, 0.1, 0.15] },
      '방충제': { make: () => moth(false), stored: () => moth(true), slot: [0.95, 2.1, 0.08] },
      '작아진 깨끗한 티셔츠': Object.assign(cl('tee', '#ffd24a', { w: 0.46, h: 0.52 }), {}),
      '커져서 못 입는 아빠의 셔츠': cl('shirt', '#6c8cf5', { w: 0.74, h: 0.86 }),
      '국물 튄 셔츠': cl('shirt', '#ffffff', { stains: 1 }),
      '찢어진 점퍼': cl('jacket', '#e8974a', { hole: 1 }),
      '작아진 청바지': cl('jeans', '#4a6fb5', { w: 0.46, h: 0.52 }),
      '빨아서 뽀송한 티셔츠': cl('tee', '#bfe9ff'),
      '깨끗한 새 바지': cl('jeans', '#6b8fd0')
    }
  }];

  /* ----- 3. 책상·책장 정리왕 ----- */
  const studyRoom = scene => {
    shell(scene, { floor: '#dcc39a', line: '#c4a777', wall: '#e3f1e0', wall2: '#eef7ec', base: '#8fbf8a', win: 5.2, rug: ['#ffe08a', '#fff3c4'] });
    box(scene, 0.06, 1.1, 1.6, '#c98a55', -6.12, 2.1, -1.5); box(scene, 0.07, 0.9, 1.4, '#fff7e8', -6.11, 2.1, -1.5);
  };
  const bk = (c, th, t) => ({ make: () => book(c, th), up: () => bookUp(c, th, t) });
  const st = (fn, L) => ({ make: fn, up: () => stand(fn(), L) });
  SC.desk = [{
    room: studyRoom, tip: '책, 공책, 프린트물을 주워서 알맞은 칸에 정리해요.',
    places: {
      book: { x: -4.2, z: -4.5, w: 1.9, d: 0.9, ly: 2.6, grow: 1.35, build: g => F.bookStand(g, '#e8635a', '#c14f47'), slots: [[-0.6, 0.9, 0.05], [-0.32, 0.9, 0.05], [-0.04, 0.9, 0.05]], store: it => it.look.up && it.look.up() },
      note: { x: -1.9, z: -4.5, w: 1.9, d: 0.9, ly: 2.6, grow: 1.35, build: g => F.bookStand(g, '#6c8cf5', '#4f6fd6'), slots: [[-0.6, 0.9, 0.05], [-0.36, 0.9, 0.05]], store: it => it.look.up && it.look.up() },
      file: { x: 0.6, z: -4.4, w: 2.0, d: 1.1, ly: 2.3, build: F.fileDesk, slots: [[-0.14, 1.03, -0.07], [0.12, 1.03, 0.07]], store: () => sheetUp() },
      low: { x: 3.3, z: -4.45, w: 2.0, d: 1.0, ly: 3.1, build: F.lowShelf, slots: [[-0.45, 0.1, 0.12], [0.45, 0.1, 0.14]], grow: 1 }
    },
    look: {
      '동화책': bk('#e8635a', 0.14, '동화책'), '과학 만화책': bk('#6dbb72', 0.14, '과학만화'), '위인전': bk('#4a90d9', 0.14, '위인전'),
      '수학 공책': { make: () => notebook('#8fd6ff'), up: () => bookUp('#8fd6ff', 0.1, '수학') },
      '일기장': { make: () => notebook('#f27ba6', { band: 1 }), up: () => bookUp('#f27ba6', 0.1, '일기장') },
      '가정 통신문': { make: () => sheet('#e8974a') }, '수학 학습지': { make: () => sheet('#6c8cf5') },
      '무거운 백과사전': { make: ency }, '가끔 쓰는 물감 세트': { make: paint },
      '요리책': bk('#e8974a', 0.14, '요리책'), '영어 공책': { make: () => notebook('#6dbb72'), up: () => bookUp('#6dbb72', 0.1, '영어') },
      '알림 프린트': { make: () => sheet('#6dbb72') }, '무거운 사전': { make: ency }
    }
  }, {
    room: studyRoom, tip: '쓰임이 같은 물건끼리 이름표 상자에 모아요. 날마다 쓰는 물건은 어디에 둘까요?', cheer: '책상이 말끔해졌어!',
    places: {
      pen: { x: -4.4, z: -4.4, w: 1.7, d: 1.0, ly: 2.2, build: g => F.nameBox(g, '#6c8cf5', '✏️'), slots: [[-0.35, 0.68, 0], [0.3, 0.68, 0.05]], store: it => it.look.up && it.look.up() },
      art: { x: -2.3, z: -4.4, w: 1.7, d: 1.0, ly: 2.2, build: g => F.nameBox(g, '#f27ba6', '🖌️'), slots: [[-0.3, 0.68, 0], [0.38, 0.68, 0]], store: it => it.look.up && it.look.up() },
      tool: { x: -0.2, z: -4.4, w: 1.7, d: 1.0, ly: 2.2, build: g => F.nameBox(g, '#e8974a', '✂️'), slots: [[-0.4, 0.68, 0], [0.05, 0.68, -0.1], [0.42, 0.68, 0.1]], store: it => it.look.up && it.look.up() },
      hand: { x: 3.4, z: -4.2, w: 2.4, d: 1.3, ly: 2.6, build: F.handDesk, slots: [[-0.2, 1.28, 0.2], [0.7, 1.28, 0.1], [-0.95, 1.28, 0.1], [0.25, 1.28, -0.15], [1.05, 1.28, 0.25], [-0.55, 1.28, -0.1]] }
    },
    look: {
      '연필': st(pencil, 0.86), '볼펜': st(pen, 0.86),
      '크레파스': { make: crayons, grow: 0.8 }, '그림 붓': st(brush, 0.9),
      '가위': st(scissors, 0.75), '자': st(ruler, 0.9), '집게(클립)': { make: clip },
      '날마다 쓰는 알림장': { make: () => notebook('#ffd24a', { band: 1 }) },
      '날마다 메는 책가방': { make: backpack, slot: [0.75, 1.28, 0.05] },
      '사인펜': st(pen, 0.86), '색연필': { make: coloredPencils, grow: 0.8 }, '투명 자': st(rulerClear, 0.9),
      '날마다 쓰는 필통': { make: pencilCase }
    }
  }];

  /* ----- 4. 디지털 대청소: 태블릿 속 세상 ----- */
  const APP = { '어제도 한 게임 앱': '#4a90d9', '1년째 안 쓴 게임 앱': '#7c8794', '수학 문제 앱': '#6c8cf5', '영어 낱말 앱': '#4a90d9', '그림 그리기 앱': '#f27ba6', '음악 듣기 앱': '#8f6be8', '날씨 앱': '#3bb8a5', '기상 알람 앱': '#e8974a', '광고만 나오는 게임 앱': '#7c8794', '국어 사전 앱': '#4a90d9', '만화 보기 앱': '#8f6be8', '길 찾기 지도 앱': '#3bb8a5' };
  const PHOTO = { '친구와 웃으며 찍은 조금 흐린 사진': '#ffe3a0', '흔들려서 흐린 사진': '#b8c0c4', '똑같은 사진 여러 장': '#ffe3ea', '다 본 긴 동영상': '#33333d', '가족 여행 사진': '#9fdcff', '실수로 찍은 바닥 사진': '#b8c0c4', '운동회 단체 사진': '#ffe3a0' };
  const tabletLook = {};
  MISSIONS.find(m => m.id === 'digital').rounds[0].items.concat(MISSIONS.find(m => m.id === 'digital').rounds[0].extra).forEach(o => { tabletLook[o.n] = { make: () => tile(o.e, APP[o.n] || PHOTO[o.n], !!PHOTO[o.n]), grow: 0.85 }; });
  SC.digital = [{
    view: { clear: '#141b33', ground: '#3d4f8a' }, bunnies: false, cheer: '태블릿이 가벼워졌어!',
    tip: '여기는 태블릿 속! 저장 공간이 꽉 찼어요. 지울 것은 휴지통에, 비슷한 앱은 같은 폴더에 모아요.',
    room(scene, ctx) {
      box(scene, 12.4, 0.3, 10.4, '#243056', 0, -0.16, 0);
      for (let i = -5; i <= 5; i += 1.25) { box(scene, 0.04, 0.004, 10.4, '#3d4f8a', i, 0, 0); if (Math.abs(i) < 4.9) box(scene, 12.4, 0.004, 0.04, '#3d4f8a', 0, 0, i); }
      box(scene, 12.4, 3.4, 0.3, '#1b2444', 0, 1.7, -5.3); box(scene, 0.3, 3.4, 10.7, '#202a50', -6.3, 1.7, -0.15);
      box(scene, 12.5, 0.16, 0.36, '#6cc5ff', 0, 3.42, -5.3); box(scene, 0.36, 0.16, 10.7, '#6cc5ff', -6.3, 3.42, -0.15);
      box(scene, 5.2, 0.56, 0.1, '#0f1630', 3.2, 2.85, -5.1);
      const fm = new T.MeshLambertMaterial({ color: '#e8635a' });
      ctx.fill = box(scene, 5.0, 0.38, 0.12, fm, 3.2, 2.85, -5.08); ctx.del = 0;
      const l = label('저장 공간', '#6cc5ff', null, 0.8); l.position.set(3.2, 3.2, -5.0); scene.add(l);
    },
    onPlace(ctx, it, zone) {
      if (zone.id !== 'del') return;
      ctx.del++; const s = Math.max(0.3, 1 - ctx.del * 0.17), f = ctx.fill;
      f.scale.x = s; f.position.x = 3.2 - 5.0 * (1 - s) / 2; f.material.color.set(ctx.del >= 4 ? '#3bb8a5' : ctx.del >= 2 ? '#ffd24a' : '#e8974a');
    },
    places: {
      del: { x: 4.9, z: 0.9, w: 1.3, d: 1.3, ly: 2.2, vanish: true, build: F.trashCan, slots: [[0, 0.8, 0]] },
      study: { x: -4.4, z: -4.4, w: 2.2, d: 1.0, ly: 2.35, grow: 0.85, build: g => F.folder(g, '#6c8cf5', '#9db3ff'), slots: [[-0.48, 0.42, 0], [0.48, 0.42, 0]] },
      hobby: { x: -1.9, z: -4.4, w: 2.2, d: 1.0, ly: 2.35, grow: 0.85, build: g => F.folder(g, '#f27ba6', '#ffb1cc'), slots: [[-0.48, 0.42, 0], [0.48, 0.42, 0]] },
      life: { x: 0.6, z: -4.4, w: 2.2, d: 1.0, ly: 2.35, grow: 0.85, build: g => F.folder(g, '#3bb8a5', '#7fd9cb'), slots: [[-0.48, 0.42, 0], [0.48, 0.42, 0]] },
      keep: { x: 4.2, z: -4.3, w: 1.8, d: 1.0, ly: 2.2, grow: 0.85, build: F.album, slots: [[0.4, 0.84, 0.05]] }
    },
    look: tabletLook
  }];

  /* ----- 6. 분리배출 박사: 분리배출장 ----- */
  const yard = scene => {
    shell(scene, { floor: '#d3d7da', line: null, outdoor: true, rug: null });
    box(scene, 12.4, 0.01, 0.12, '#ffffff', 0, 0.004, -3.2); box(scene, 4, 0.3, 3, '#a8dba0', 9, -0.16, -4);
  };
  const yardView = { clear: '#d8f1ff', ground: '#9aa3ad' };
  SC.trash = [{
    view: yardView, room: yard, tip: '여기는 분리배출장! 쓰레기를 주워서 알맞은 곳에 버려요. 손질이 필요한 것도 있어요.',
    places: {
      gen: { x: -3.6, z: -4.1, w: 1.9, d: 1.6, ly: 2.5, grow: 0.8, build: F.bag,
        slots: [[-0.32, 0.98, 0.05], [0.32, 1.02, 0.1], [0, 1.02, -0.32], [0.02, 1.08, 0.36], [-0.2, 1.22, -0.05], [0.24, 1.28, -0.1]] },
      food: { x: 0.5, z: -4.2, w: 1.4, d: 1.4, ly: 2.3, grow: 0.75, build: F.foodBin, slots: [[-0.16, 0.8, 0.02], [0.18, 0.9, 0.06]] },
      spec: { x: 4.1, z: -4.2, w: 2.0, d: 1.2, ly: 2.5, grow: 0.85, build: F.special, slots: [[-0.5, 1.34, 0], [0.5, 1.34, 0]] }
    },
    look: {
      '영수증': { make: receipt }, '달걀 껍데기': { make: eggshell }, '닭 뼈': { make: bone }, '조개껍데기': { make: seashell }, '복숭아 씨': { make: peachPit },
      '바나나 껍질': { make: banana },
      '카드 영수증': { make: receipt }, '메추리알 껍데기': { make: () => eggshell(true) }, '돼지 뼈': { make: bone }, '굴 껍데기': { make: oyster }, '살구 씨': { make: () => peachPit(true) },
      '남은 밥과 반찬': { make: () => riceBowl(true), after: () => riceBowl(false), gest: { t: 'tap', n: 6 }, verb: '톡톡 눌러 물기를 쏙 빼요!' },
      '다 쓴 건전지': { make: battery, slot: [-0.5, 1.34, 0] }, '다 쓴 형광등': { make: lamp, slot: [0.5, 1.34, 0], grow: 0.75 },
      '리모컨 속 건전지': { make: battery, slot: [-0.5, 1.34, 0] }, '고장 난 형광등': { make: lamp, slot: [0.5, 1.34, 0], grow: 0.75 },
      '깨진 거울': { make: () => mirror(false), after: () => mirror(true), gest: { t: 'drop', chips: [{ e: '📰', l: '신문지' }, { e: '📰', l: '신문지' }, { e: '📰', l: '신문지' }] }, verb: '신문지를 끌어다 거울 위에 덮어서 싸요!' }
    }
  }, {
    view: yardView, room: yard, tip: '재활용품은 손질한 뒤 종류별로 나누어요. 주우면 손질부터 해요!', cheer: '분리배출 박사가 됐어!',
    places: {
      can: { x: BINS6[0], z: -4.3, w: 1.7, d: 1.2, ly: 2.3, grow: 0.8, build: g => bin(g, 1.7, 1.2, '#9aa3ad', '#6f7985', '🥫'), slots: [[-0.4, 0.78, 0], [0.1, 0.78, 0.1], [0.5, 0.78, -0.1]] },
      paper: { x: BINS6[1], z: -4.3, w: 1.7, d: 1.2, ly: 2.3, grow: 0.7, build: g => bin(g, 1.7, 1.2, '#7c8794', '#5f6b7a', '📦'), slots: [[-0.35, 0.78, 0], [0.35, 0.8, 0.05], [0, 0.9, -0.05]] },
      glass: { x: BINS6[2], z: -4.3, w: 1.7, d: 1.2, ly: 2.3, grow: 0.85, build: g => bin(g, 1.7, 1.2, '#f0a85c', '#c98236', '🍾'), slots: [[0, 0.78, 0]] },
      pla: { x: BINS6[3], z: -4.3, w: 1.7, d: 1.2, ly: 2.3, grow: 0.85, build: g => bin(g, 1.7, 1.2, '#6aa9e6', '#3f7fc0', '🧴'), slots: [[0, 0.78, 0]] },
      vinyl: { x: BINS6[4], z: -4.3, w: 1.7, d: 1.2, ly: 2.3, grow: 0.8, build: g => bin(g, 1.7, 1.2, '#a88cf0', '#7b5fd0', '🛍️'), slots: [[-0.35, 0.78, 0], [0.35, 0.8, 0.05]] },
      gen: { x: BINS6[5], z: -4.3, w: 1.7, d: 1.2, ly: 2.3, grow: 0.75, build: g => bin(g, 1.7, 1.2, '#5b6068', '#3f444b', '🗑️'), slots: [[-0.35, 0.78, 0], [0.35, 0.8, 0.05]] }
    },
    look: {
      '음료수 캔': { make: () => can(false), after: () => can(true), gest: { t: 'press', sec: 1.8 }, verb: '속을 비우고 꾹 눌러 찌그러뜨려요!' },
      '참치 캔': { make: () => tuna(false), after: () => tuna(true), gest: { t: 'wipe' }, verb: '쓱쓱 문질러 헹궈요!' },
      '부탄가스 캔': { make: () => gasCan(false), after: () => gasCan(true), gest: { t: 'hold', sec: 2.4 }, verb: '꼭지를 꾹 누르고 있어서 가스를 빼요! (어른과 함께)' },
      '우유갑': { make: () => carton(false), after: () => carton(true), gest: { t: 'wipe' }, verb: '쓱쓱 문질러 헹궈요!' },
      '스프링 공책': { make: () => notebook('#6c8cf5', { spring: 1 }), after: () => notebook('#6c8cf5'), gest: { t: 'pull', chips: [{ e: '🌀', l: '스프링' }] }, verb: '스프링을 끌어서 떼어 내요!' },
      '테이프 붙은 택배 상자': { make: () => parcel(false), after: () => parcel(true), gest: { t: 'pull', chips: [{ e: '📼', l: '테이프' }, { e: '🏷️', l: '주소 딱지' }] }, verb: '테이프와 주소 딱지를 끌어서 떼어 내요!' },
      '주스 유리병': { make: () => bottle('glass', false), after: () => bottle('glass', true), gest: { t: 'pull', chips: [{ e: '🔩', l: '뚜껑' }, { e: '🏷️', l: '상표' }] }, verb: '뚜껑과 상표를 끌어서 떼어 내요!' },
      '플라스틱 물병': { make: () => bottle('pet', false), after: () => bottle('pet', true), gest: { t: 'pull', chips: [{ e: '🏷️', l: '상표' }] }, verb: '상표를 끌어서 쭉 떼어 내요!' },
      '과자 봉지': { make: snackBag }, '비닐봉지': { make: plasticBag },
      '콜라 캔': { make: () => can(false), after: () => can(true), gest: { t: 'press', sec: 1.8 }, verb: '속을 비우고 꾹 눌러 찌그러뜨려요!' },
      '두유 팩': { make: () => carton(false), after: () => carton(true), gest: { t: 'wipe' }, verb: '쓱쓱 문질러 헹궈요!' },
      '신발 택배 상자': { make: () => parcel(false), after: () => parcel(true), gest: { t: 'pull', chips: [{ e: '📼', l: '테이프' }, { e: '🏷️', l: '주소 딱지' }] }, verb: '테이프와 주소 딱지를 끌어서 떼어 내요!' },
      '잼 유리병': { make: () => jar(false), after: () => jar(true), gest: { t: 'pull', chips: [{ e: '🔩', l: '뚜껑' }, { e: '🏷️', l: '상표' }] }, verb: '뚜껑과 상표를 끌어서 떼어 내요!' },
      '탄산 페트병': { make: () => bottle('pet', false), after: () => bottle('pet', true), gest: { t: 'pull', chips: [{ e: '🏷️', l: '상표' }] }, verb: '상표를 끌어서 쭉 떼어 내요!' },
      '기름 묻은 피자 상자': { make: pizzaBox }, '양념 묻은 비닐': { make: sauceBag },
      '라면 봉지': { make: () => snackBag('#e8574a', '#ffd24a') }, '빵 봉지': { make: breadBag }
    }
  }];

  // 다른 화면(청소·방·결전)에서도 쓰는 모형
  R3.models = { umbrella, foldedUmbrella, soccer, bear, puzzle, blanket, socks, emptyBox, lay, book, sheet, can, banana, tile, F, openBox, table, folded, hung, bookUp };
})();

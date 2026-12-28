'use strict';
/* 손질 작업대: 물건을 크게 올려놓고 손가락으로 직접 떼고, 따르고, 헹구고, 접고, 돌려요.
   방 아래쪽에 작업대를 두고 카메라만 옮겨서, 하던 정리 화면은 그대로 남아 있어요.
   한 단계는 { text, guide(), down, move, up, tick, v } 로 이루어지고, v가 1이 되면 다음 단계로 가요. */
(() => {
  if (!window.THREE) return;
  const { T, mat, mesh, box, cyl, tube, ball, cone, torus, disc, G, emojiSprite } = R3.kit;
  const M = R3.models, PI = Math.PI, V3 = (x, y, z) => new T.Vector3(x, y, z);
  const ORIGIN = V3(0, -60, 0), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const WATER = mat('#7fd0ff', false, 0.65);

  /* ================= 작업대 ================= */
  R3.bench = function (V, spec, onDone, onStep) { // onStep: 한 단계를 마칠 때마다(타임어택에서 시간을 더해요)
    const root = G(); root.position.copy(ORIGIN); V.scene.add(root);
    const dir = spec.dir || [0, 0.42, 1];
    V.setStage({
      dir, home: [0, ORIGIN.y + (spec.homeY == null ? 1.8 : spec.homeY), 0],
      corners: (spec.corners || [[-3.7, 0, 1.2], [3.7, 0, 1.2], [-3.7, 4.5, 0], [3.7, 4.5, 0]]).map(c => [c[0], c[1] + ORIGIN.y, c[2]]),
      fitL: [0.62, -0.62], fitP: [0.6, -0.6]
    });
    V.setClear(spec.clear || '#f4e6c9');
    if (spec.table !== false) { box(root, 44, 0.3, spec.homeY === 0 ? 30 : 14, spec.table || '#e7c08a', 0, -0.16, -1); }
    const B = {
      V, root, i: -1, busy: false, closed: false,
      min: () => Math.min(V.W, V.H),
      // 작업대 안의 자리 → 화면 자리
      px: v => V.px(root.localToWorld(v.clone())),
      // 손가락이 가리키는 곳 (자리 at을 지나고 카메라를 마주 보는 판 위)
      at(e, at) {
        V.pick(e, []); const n = V.camera.getWorldDirection(V3(0, 0, 0)), q = root.localToWorld((at || V3(0, 1.5, 0)).clone());
        const p = V.planePoint(new T.Plane().setFromNormalAndCoplanarPoint(n, q)); return p ? root.worldToLocal(p) : V3(0, 0, 0);
      },
      floor(e) { V.pick(e, []); const p = V.planePoint(new T.Plane(V3(0, 1, 0), -ORIGIN.y)); return p ? root.worldToLocal(p) : V3(0, 0, 0); },
      near(e, v, k = 0.16) { const r = V.holder.getBoundingClientRect(), c = B.px(v); return Math.hypot(e.clientX - r.left - c.x, e.clientY - r.top - c.y) < Math.max(48, B.min() * k); },
      burst: (v, c, n = 8, up = 0.7) => V.burst(root.localToWorld(v.clone()), c, n, up),
      tween: (d, f, done) => V.tween(d, t => { if (!B.closed) f(t); }, () => { if (!B.closed && done) done(); })
    };
    const steps = spec.build(B), panel = $('#prep'), hand = emojiSprite('👆', 0.95);
    let cur = null, pid = null, idle = 0, clock = 0, beep = 0;
    hand.center.set(0.45, 0.95); root.add(hand); panel.classList.remove('hide');
    $('#tag').classList.add('hide');
    function next() {
      B.i++; B.busy = false; pid = null; idle = 9; clock = 0;
      if (B.i > 0 && onStep) onStep();
      if (B.i >= steps.length) return finish();
      cur = steps[B.i]; cur.v = 0; if (cur.start) cur.start();
      $('#prepText').textContent = (steps.length > 1 ? `${B.i + 1}/${steps.length} ` : '') + cur.text;
      $('#prepBar').style.width = '0%'; setTip('', cur.hint || cur.text);
    }
    function paint() {
      if (!panel.isConnected) return; // 타임어택이 끝나 화면이 바뀐 뒤
      $('#prepBar').style.width = clamp(cur.v) * 100 + '%';
      if (Math.abs(cur.v - beep) > 0.12) { beep = cur.v; SFX.tone(340 + cur.v * 420, 0.05, 'triangle', 0.07); }
      if (cur.v < 0.999 || B.busy) return;
      B.busy = true; pid = null; hand.visible = false; SFX.pick();
      const go = () => B.tween(0.18, () => {}, next);
      if (cur.end) cur.end(go); else go();
    }
    function finish() { close(); onDone(); }
    function close() {
      if (B.closed) return; B.closed = true;
      root.traverse(o => { if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); if (o.material && o.material.map) { o.material.map.dispose(); o.material.dispose(); } });
      V.scene.remove(root); V.setStage(null); V.setClear(spec.roomClear || (R3.roomClear || '#fff0d2')); panel.classList.add('hide'); $('#tag').classList.remove('hide');
    }
    const api = {
      down(e) {
        if (B.busy || pid !== null || !cur) return; idle = 0;
        if (cur.down(e) === false) { SFX.tone(200, 0.06, 'triangle', 0.06); setTip('', '👆 ' + (cur.hint || cur.text)); idle = 9; return; }
        pid = e.pointerId; try { V.holder.setPointerCapture(pid); } catch (x) { /* 무시 */ } paint();
      },
      move(e) { if (B.busy || pid === null || e.pointerId !== pid) return; idle = 0; if (cur.move) cur.move(e); paint(); },
      up(e) { if (pid === null || e.pointerId !== pid) return; pid = null; if (B.busy) return; if (cur.up) cur.up(e); paint(); },
      step(dt) {
        if (B.closed || !cur) return; clock += dt; idle += dt;
        if (cur.tick && !B.busy) cur.tick(dt, pid !== null);
        if (!B.busy) paint(); if (B.closed || B.busy) return;
        // 어디를 어떻게 끌지 손 모양이 보여 줘요
        hand.visible = pid === null && idle > 0.7;
        if (hand.visible) { const g = cur.guide(), k = g[1] ? clamp((clock % 1.7) / 1.15) : 0; hand.position.copy(g[0]); if (g[1]) hand.position.lerp(g[1], k); else hand.position.y += Math.abs(Math.sin(clock * 4)) * 0.15; }
      },
      auto() { finish(); },
      // 점검용: 지금 단계에서 사람이 할 손동작을 화면 자리로
      info() {
        if (B.closed || !cur) return null; const r = V.holder.getBoundingClientRect();
        return { i: B.i, n: steps.length, busy: B.busy, text: cur.text, v: cur.v, mode: cur.mode || 'drag', path: cur.guide().filter(Boolean).map(v => { const c = B.px(v); return { x: r.left + c.x, y: r.top + c.y }; }) };
      }
    };
    next();
    return api;
  };

  /* ================= 손동작 단계 ================= */
  // 붙어 있는 띠(테이프·상표·스프링)를 끝에서부터 쭉 떼기. rest: 붙어 있을 때 조각들의 자리와 방향
  function peel(B, o) {
    const segs = o.segs, N = segs.length, holder = o.parent; let fin = null, lv = 0;
    const X = V3(1, 0, 0);
    function pose() {
      const f = Math.min(N, lv * N * 1.02), k = Math.min(N - 1, Math.floor(f)), front = segs[k];
      if (o.turn) o.turn(k);
      holder.updateMatrixWorld(true);
      const tip = fin ? holder.worldToLocal(B.root.localToWorld(fin.clone())) : null;
      const line = tip ? tip.clone().sub(front.p) : null, dirq = line && line.lengthSq() > 0.001 ? new T.Quaternion().setFromUnitVectors(X.clone().applyQuaternion(front.q), line.normalize().negate()) : null;
      segs.forEach((s, i) => {
        if (i >= f || !tip) { s.m.position.copy(s.p); s.m.quaternion.copy(s.q); return; }
        const t = 1 - (i + 0.5) / Math.max(1, f); s.m.position.lerpVectors(front.p, tip, t); s.m.position.y += Math.sin(t * PI) * 0.12;
        if (dirq) s.m.quaternion.copy(dirq).multiply(front.q);
      });
    }
    const first = () => { holder.updateMatrixWorld(true); return fin && lv > 0.05 ? fin.clone() : B.root.worldToLocal(holder.localToWorld(segs[0].p.clone())); };
    let from = null;
    const S = {
      text: o.text, hint: o.hint || '끝을 잡고 손 모양처럼 쭉 끌어서 떼어요!', v: 0,
      start() { if (o.turn) o.turn(0); from = first(); },
      guide: () => [first(), o.to],
      down(e) { if (!B.near(e, first(), 0.2)) return false; S.move(e); },
      move(e) { fin = B.at(e, from.clone().setZ(from.z + 0.35)); lv = Math.max(lv, clamp((fin.distanceTo(from) - 0.15) / o.reach)); S.v = lv; pose(); },
      end(go) {
        SFX.prep(); const a = segs.map(s => s.m.position.clone()); B.burst(fin || from, '#fff3b0', 10);
        B.tween(0.35, t => segs.forEach((s, i) => { s.m.position.copy(a[i]); s.m.position.y -= t * t * 5; s.m.position.x += t * 1.5; }), () => { segs.forEach(s => { s.m.visible = false; }); if (o.after) o.after(); go(); });
      }
    };
    return S;
  }
  const seg = (parent, p, q, size, c) => ({ p, q, m: (() => { const m = box(parent, size[0], size[1], size[2], c, p.x, p.y, p.z); m.quaternion.copy(q); return m; })() });
  // 병·캔에 둘러 붙은 상표
  function wrapSegs(parent, r, y, h, colors, N = 22) {
    const out = [], L = 2 * PI * r / N * 1.06;
    for (let i = 0; i < N; i++) {
      const a = i / N * 2 * PI, x = V3(Math.cos(a), 0, -Math.sin(a)), n = V3(Math.sin(a), 0, Math.cos(a)), z = V3(0, -1, 0);
      out.push(seg(parent, V3(Math.sin(a) * r, y, Math.cos(a) * r), new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, n, z)), [L, 0.03, h], colors[i % colors.length]));
    }
    return out;
  }
  const wrapPeel = (B, g, segs, text, y) => peel(B, { text, parent: g, segs, reach: 2.5, to: V3(-3, y + 0.4, 1.4), turn: k => { g.rotation.y = -k / segs.length * 2 * PI + 0.35; }, after: () => { g.rotation.y = 0; } });

  // 뚜껑을 돌려서 열기
  function unscrew(B, cap, text) {
    let last = null; const y0 = cap.position.y, c = () => { cap.parent.updateMatrixWorld(true); return B.root.worldToLocal(cap.parent.localToWorld(cap.position.clone())); };
    const S = {
      mode: 'swipe', text: text || '뚜껑을 옆으로 쓱쓱 돌려서 열어요', hint: '뚜껑을 잡고 오른쪽으로 여러 번 밀어 돌려요!', v: 0,
      guide: () => { const p = c(); return [p.clone().setX(p.x - 0.7), p.clone().setX(p.x + 1.1)]; },
      down(e) { if (!B.near(e, c(), 0.2)) return false; last = e.clientX; },
      move(e) { const d = Math.max(0, e.clientX - last) / B.min(); last = e.clientX; S.v = clamp(S.v + d / 0.75); cap.rotation.y += d * 9; cap.position.y = y0 + S.v * 0.28; },
      end(go) { SFX.prep(); B.root.updateMatrixWorld(true); B.root.attach(cap); const p = cap.position.clone(), q = V3(2.9, 0.15, 0.5); B.tween(0.45, t => { cap.position.lerpVectors(p, q, t); cap.position.y += Math.sin(t * PI) * 0.9; }, go); }
    };
    return S;
  }

  // 기울여서 속에 든 것을 따르기: 많이 기울일수록 콸콸 나와요
  function pour(B, g, o) {
    let x0 = 0, base = 0, tilt = 0, on = false, buck = G(); const drops = []; // o.tub: 앞에서 헹군 세면대에 그대로 따라요
    const mouth = () => { g.updateMatrixWorld(true); return B.root.worldToLocal(g.localToWorld(V3(0, o.top, 0))); };
    const S = {
      text: o.text, hint: '물건을 잡고 오른쪽으로 끌어 기울여요. 다 나올 때까지 잡고 있어요!', mode: 'hold', v: 0,
      start() {
        if (o.tub) { buck = o.tub.sink; S.pool = cyl(buck, 0.7, 0.7, 0.03, o.c, -0.9, 0.18, 0.2); S.pool.visible = false; }
        else { B.root.add(buck); buck.position.set(2.1, 0, 0); tube(buck, 1.0, 0.8, 1.0, '#6c8cf5', 0, 0.5, 0); cyl(buck, 0.8, 0.8, 0.05, '#4f6fd6', 0, 0.03, 0); S.pool = cyl(buck, 0.86, 0.86, 0.04, o.c, 0, 0.08, 0); S.pool.visible = false; }
        const a = g.position.clone(); B.tween(0.3, t => g.position.lerpVectors(a, V3(-0.5, 1.7, 0), t));
      },
      guide: () => [g.position.clone().add(V3(-0.2, o.top * 0.55, 0.6)), g.position.clone().add(V3(2.5, o.top * 0.55, 0.6))],
      down(e) { if (!B.near(e, g.position.clone().add(V3(0, o.top * 0.5, 0)), 0.3)) return false; x0 = e.clientX; base = tilt; on = true; },
      move(e) { tilt = clamp(base + (e.clientX - x0) / B.min() / 0.3 * 2.1, 0, 2.1); },
      up() { on = false; },
      tick(dt) {
        if (!on) tilt = Math.max(0, tilt - dt * 2.5);
        g.rotation.z = -tilt;
        if (tilt > 1.25 && S.v < 1) {
          S.v = clamp(S.v + dt * (tilt - 0.9) / 1.6); if (o.level) o.level(1 - S.v);
          S.pool.visible = true; if (o.tub) { const w = 0.25 + Math.sin(S.v * PI) * 0.75; S.pool.scale.set(w, 1, w); } else S.pool.position.y = 0.08 + S.v * 0.5;
          const p = mouth(), d = ball(B.root, 0.07 + Math.random() * 0.06, o.c, p.x + 0.03, p.y, p.z); drops.push({ d, v: 0 });
          if (Math.random() < dt * 9) SFX.tone(500 + Math.random() * 300, 0.05, 'sine', 0.06);
        }
        for (let i = drops.length - 1; i >= 0; i--) { const q = drops[i]; q.v += dt * 12; q.d.position.y -= q.v * dt; q.d.position.x += dt * 0.5; if (q.d.position.y < 0.4) { B.root.remove(q.d); q.d.geometry.dispose(); drops.splice(i, 1); } }
      },
      end(go) { drops.forEach(q => B.root.remove(q.d)); const a = g.position.clone(), r = g.rotation.z, bx = buck.position.x; B.tween(0.45, t => { g.rotation.z = r * (1 - t); g.position.lerpVectors(a, V3(0, 0, 0), t); buck.position.x = bx + t * 7; }, () => { B.root.remove(buck); go(); }); }
    };
    return S;
  }

  // 세면대: 수도꼭지를 틀고, 물건을 물줄기에 대고 흔들어 헹궈요
  function rinse(B, g, o) {
    let sink = null, stream = null, water = false, off = null, last = null, wet = 0; const half = o.h / 2;
    const knob = V3(0.95, 3.45, -0.5), mid = () => g.position.clone().add(V3(0, half, 0.2));
    const S = {
      mode: 'rub', text: o.text || '세면대에서 물로 깨끗이 헹궈요', hint: '파란 손잡이를 눌러 물을 틀어요!', v: 0,
      start() {
        sink = G(); B.root.add(sink);
        M.openBox(sink, 4.2, 0.75, 2.4, '#f7fbff', 0, 0, 0, 0.14); cyl(sink, 0.16, 0.16, 0.03, '#9aa3ad', 0, 0.16, 0.2);
        cyl(sink, 0.13, 0.16, 3.4, '#cfd6dc', 0, 1.7, -0.9); box(sink, 0.26, 0.26, 1.2, '#cfd6dc', 0, 3.4, -0.4); cyl(sink, 0.13, 0.13, 0.35, '#b9c1c8', 0, 3.2, 0.1);
        const h = G(); h.position.copy(knob); sink.add(h); cyl(h, 0.08, 0.08, 0.7, '#cfd6dc', -0.4, 0, 0).rotation.z = PI / 2; torus(h, 0.26, 0.09, '#4a90d9', 0, 0, 0).rotation.y = PI / 2; ball(h, 0.16, '#4a90d9', 0, 0, 0); S.h = h;
        stream = cyl(sink, 0.13, 0.16, 1, WATER, 0, 1.6, 0.1); stream.visible = false;
        const a = g.position.clone(); g.visible = true; B.tween(0.35, t => g.position.lerpVectors(a, V3(-2.6, 0.9, 0.9), t));
      },
      guide: () => (water ? [mid(), V3(Math.abs(g.position.x) < 0.8 ? (g.position.x > 0 ? -0.6 : 0.6) : 0, 1.7, 0.4)] : [knob.clone()]),
      down(e) {
        if (!water) { if (!B.near(e, knob, 0.2)) return false; water = true; stream.visible = true; SFX.prep(); S.hint = '물건을 잡고 물줄기 아래로 끌어다 살살 흔들어요!'; setTip('', S.hint); return; }
        if (!B.near(e, mid(), 0.24)) return false; off = B.at(e, mid()).sub(g.position); last = g.position.clone();
      },
      move(e) {
        if (!off) return; const p = B.at(e, mid()).sub(off); p.x = clamp(p.x, -3, 3); p.y = clamp(p.y, 0.25, 2.9 - half); p.z = 0.2 + 0.7 * clamp((Math.abs(p.x) - 1) / 1.6);
        g.position.copy(p); if (Math.abs(p.x) < 0.75) { S.v = clamp(S.v + Math.min(0.4, last.distanceTo(p)) * 0.13); if (o.dirt) o.dirt(1 - S.v); } if (o.fill) o.fill(S.v); last = p.clone();
      },
      up() { off = null; },
      tick(dt) {
        if (!water) return; S.h.rotation.x += dt * (S.h.rotation.x < 1.2 ? 4 : 0);
        const under = Math.abs(g.position.x) < 0.75, low = under ? g.position.y + o.h * 0.9 : 0.15, len = Math.max(0.1, 3.05 - low);
        stream.scale.set(1 + Math.sin(B.V.time * 30) * 0.06, len, 1); stream.position.y = low + len / 2;
        if (!under) return; if (off) { S.v = clamp(S.v + dt * 0.22); if (o.dirt) o.dirt(1 - S.v); if (o.fill) o.fill(S.v); }
        wet += dt; if (wet > 0.09) { wet = 0; B.burst(V3(g.position.x, low, 0.3), '#9fe0ff', 2, 0.35); if (Math.random() < 0.3) SFX.tone(700 + Math.random() * 500, 0.04, 'sine', 0.03); }
      },
      end(go) {
        stream.visible = false; const a = g.position.clone();
        // 헹군 물이 병에 남아 있으면 세면대를 옆으로 옮겨 두고, 다음 단계에서 따라 버려요
        if (o.tub) { o.tub.sink = sink; const cp = o.tub.cap.position, c0 = cp.clone(); return B.tween(0.5, t => { cp.lerpVectors(c0, V3(-2.6, 0.15, 0.9), t); cp.y += Math.sin(t * PI) * 1.4; g.position.lerpVectors(a, V3(0, 0, 0), t); g.position.y += Math.sin(t * PI) * 1.2; sink.position.x = t * 2.9; }, go); }
        B.tween(0.5, t => { g.position.lerpVectors(a, V3(0, 0, 0), t); g.position.y += Math.sin(t * PI) * 1.2; g.rotation.z = Math.sin(t * 26) * 0.15 * (1 - t); sink.position.x = -t * 9; }, () => { B.root.remove(sink); g.rotation.z = 0; go(); }); }
    };
    return S;
  }

  // 솔로 병 속을 위아래로 문지르기
  function brushIn(B, g, o) {
    const br = G(); let last = null;
    const mouthY = o.h, pos = () => br.position.clone().add(V3(0, 1.5, 0));
    const S = {
      mode: 'rub', text: o.text, hint: '솔을 잡고 병 속에서 위아래로 쓱쓱 문질러요!', v: 0,
      start() { B.root.add(br); cyl(br, 0.07, 0.07, 2.4, '#4a90d9', 0, 1.8, 0); for (let i = 0; i < 5; i++) cyl(br, 0.34, 0.34, 0.12, i % 2 ? '#ffffff' : '#bfe9ff', 0, 0.1 + i * 0.18, 0); br.position.set(0, mouthY + 0.1, 0); },
      guide: () => [pos(), V3(0, br.position.y > 0.8 ? 1.75 : 3.0, 0)],
      down(e) { if (!B.near(e, pos(), 0.24)) return false; last = B.at(e, pos()); },
      move(e) { const p = B.at(e, pos()), d = p.y - last.y; last = p; const y = clamp(br.position.y + d, 0.2, mouthY + 0.3), k = Math.abs(y - br.position.y); br.position.y = y; if (y < mouthY - 0.3) { S.v = clamp(S.v + k / 9); br.rotation.y += k * 3; o.dirt(1 - S.v); if (k > 0.1) B.burst(V3(0, y + 0.3, 0.5), '#ffffff', 1, 0.3); } },
      end(go) { B.tween(0.35, t => { br.position.y += t * 0.5; }, () => { B.root.remove(br); go(); }); }
    };
    return S;
  }

  // 위에서 눌러 납작하게
  function crush(B, g, o) {
    let y0 = 0, on = false, want = 0; const top = () => V3(0, o.h * (1 - 0.7 * S.v), 0.3);
    const S = {
      mode: 'hold', text: o.text, hint: '윗부분을 잡고 아래로 꾹 눌러요. 손을 떼면 다시 펴져요!', v: 0,
      guide: () => [top(), V3(0, 0.2, 0.9)],
      down(e) { if (!B.near(e, top(), 0.24)) return false; y0 = e.clientY - S.v * B.min() * 0.22; on = true; },
      move(e) { want = clamp((e.clientY - y0) / (B.min() * 0.22)); }, up() { on = false; want = 0; },
      tick(dt) { S.v = clamp(S.v + clamp((on ? want : 0) - S.v, -dt * 1.5, dt * 1.3)); g.scale.set(1 + S.v * 0.22, 1 - S.v * 0.7, 1 + S.v * 0.22); g.rotation.z = Math.sin(S.v * 9) * 0.07; }
    };
    return S;
  }

  // 네 벽이 꺾이는 종이 상자: 날개(flap)를 열고, 옆을 밀면 납작해져요
  function foldingBox(w, h, d, c, inner, roof) {
    const g = G(), walls = [], t = 0.05, fl = roof ? d * 0.72 : d / 2;
    [[w, false], [d, true], [w, false], [d, true]].forEach(([L, side], i) => {
      const p = G(); g.add(p); const m = box(p, L, h, t, c, L / 2, h / 2, 0), hinge = G(); hinge.position.set(L / 2, h, 0); p.add(hinge);
      const f = side ? fl * (roof ? 0.6 : 1) : fl; box(hinge, L - 0.06, f, t * 0.8, inner, 0, f / 2, 0); walls.push({ p, m, hinge, L, inward: i === 0 || i === 1 ? -1 : 1 });
    });
    // a: 옆벽 각도(90도=네모, 0도=납작), f: 날개(0=닫힘, 1=위로 펼침)
    g.userData.set = (a, f) => {
      const ca = Math.cos(a), sa = Math.sin(a), ox = -(w + d * ca) / 2, oz = d * sa / 2, P = [[ox, oz, 0], [ox + w, oz, a], [ox + d * ca, oz - d * sa, 0], [ox, oz, a]];
      walls.forEach((q, i) => { q.p.position.set(P[i][0], i === 2 ? 0.01 : 0, P[i][1]); q.p.rotation.y = P[i][2]; const close = roof ? (i % 2 ? 1.2 : 0.8) : (i % 2 ? 1.56 : 1.5); q.hinge.rotation.x = q.inward * close * (1 - f); });
    };
    g.userData.walls = walls; g.userData.set(PI / 2, 0); g.userData.flapY = h + fl; return g;
  }
  function openFlaps(B, g, h, text) {
    let y0 = 0;
    const S = { text, hint: '윗부분을 잡고 위로 끌어 올려 펼쳐요!', v: 0, guide: () => [V3(0, h, 0.6), V3(0, h + 1.5, 0.6)],
      down(e) { if (!B.near(e, V3(0, h, 0.4), 0.26)) return false; y0 = e.clientY + S.v * B.min() * 0.18; }, move(e) { S.v = Math.max(S.v, clamp((y0 - e.clientY) / (B.min() * 0.18))); g.userData.set(PI / 2, S.v); } };
    return S;
  }
  function collapse(B, g, w, h, text) {
    let x0 = 0;
    const S = { text, hint: '오른쪽 벽을 잡고 왼쪽으로 쭉 밀어요!', v: 0, guide: () => [V3(w / 2, h * 0.55, 0.3), V3(-w / 2 - 0.4, h * 0.55, 0.3)],
      down(e) { if (!B.near(e, V3(w / 2 * (1 - S.v * 0.3), h * 0.55, 0.3), 0.3)) return false; x0 = e.clientX + S.v * B.min() * 0.32; },
      move(e) { S.v = Math.max(S.v, clamp((x0 - e.clientX) / (B.min() * 0.32))); g.userData.set(PI / 2 * (1 - S.v) + 0.03, 1); },
      end(go) { SFX.prep(); B.tween(0.45, t => { g.rotation.x = -PI / 2 * t; g.position.z = t * h * 0.5; g.position.y = 0.05; }, () => { B.burst(V3(0, 0.2, 0), '#e6cfa0', 14); go(); }); } };
    return S;
  }

  /* ================= 물건별 손질 순서 ================= */
  const QI = new T.Quaternion();
  const RC = R3.recipes;
  RC.parcel = () => ({ dir: [0, 0.62, 1], build(B) {
    const w = 3.2, h = 1.9, d = 2.0, g = foldingBox(w, h, d, '#c99a62', '#d8ab73'); B.root.add(g);
    const tp = [], n = 26, side = 0.8, L = w + 0.08 + side * 2, qL = new T.Quaternion().setFromAxisAngle(V3(0, 0, 1), PI / 2), qR = new T.Quaternion().setFromAxisAngle(V3(0, 0, 1), -PI / 2);
    for (let i = 0; i < n; i++) { const s = (i + 0.5) / n * L, a = s < side ? 0 : s < side + w + 0.08 ? 1 : 2; tp.push(seg(g, a === 0 ? V3(-w / 2 - 0.05, h - side + s, 0) : a === 1 ? V3(-w / 2 - 0.04 + s - side, h + 0.08, 0) : V3(w / 2 + 0.05, h - (s - side - w - 0.08), 0), a === 0 ? qL : a === 1 ? QI : qR, [L / n * 1.08, 0.025, 0.42], i % 2 ? '#f3e2a9' : '#eedb9b')); }
    const lb = [], qF = new T.Quaternion().setFromAxisAngle(V3(1, 0, 0), PI / 2);
    for (let i = 0; i < 12; i++) { const s = seg(g, V3(-1.15 + i * 0.1, 1.0, d / 2 + 0.05), qF, [0.106, 0.02, 0.85], '#ffffff'); if (i > 0 && i < 11) [-0.24, 0, 0.22].forEach((z, k) => box(s.m, 0.106, 0.012, 0.07, k ? '#9aa3ad' : '#3b2f2f', 0, 0.015, z)); lb.push(s); }
    return [
      peel(B, { text: '상자에 붙은 테이프를 쭉 떼어요', parent: g, segs: tp, reach: 3.6, to: V3(2.6, 4.0, 0.8) }),
      peel(B, { text: '주소 딱지도 떼어요 (이름·주소가 적혀 있어요!)', parent: g, segs: lb, reach: 1.9, to: V3(1.5, 1.7, 2.0) }),
      openFlaps(B, g, h, '상자 날개를 위로 펼쳐요'),
      collapse(B, g, w, h, '옆을 밀어 납작하게 접어요')
    ];
  } });
  RC.carton = () => ({ build(B) {
    const w = 1.4, h = 1.65, g = foldingBox(w, h, w, '#ffffff', '#f1f4f8', true); B.root.add(g);
    g.userData.walls.forEach(q => { box(q.p, q.L, 0.7, 0.06, '#4a90d9', q.L / 2, 0.85, 0); });
    const spots = [[-0.4, 1.4], [0.35, 1.5], [0.1, 0.25], [-0.45, 0.35]].map(p => { const s = ball(g, 0.13, '#fff3d0', p[0], p[1], w / 2 + 0.05); s.scale.z = 0.35; return s; });
    return [
      openFlaps(B, g, h + 0.5, '종이팩 입구를 활짝 펼쳐요'),
      rinse(B, g, { h: h + 0.8, text: '세면대에서 속까지 헹궈요', dirt: k => spots.forEach(s => s.scale.set(k + 0.01, k + 0.01, 0.35 * k + 0.01)) }),
      collapse(B, g, w, h, '물기를 털고, 옆을 밀어 납작하게 접어요')
    ];
  } });
  // 병 모양: 안이 비치고, 뚜껑·상표·속에 든 것을 따로 움직여요
  function bottleRig(B, o) {
    const g = G(), gl = mat(o.glass, false, o.op || 0.45), R = o.r; B.root.add(g);
    cyl(g, R, R * 0.96, o.body, gl, 0, o.body / 2, 0, 24); if (o.neck) { cyl(g, o.neckR, R, o.neck, gl, 0, o.body + o.neck / 2, 0, 24); cyl(g, o.neckR, o.neckR, 0.4, gl, 0, o.body + o.neck + 0.2, 0, 20); }
    const top = o.body + (o.neck ? o.neck + 0.4 : 0);
    const cap = G(); cap.position.y = top + 0.02; g.add(cap); const cr = (o.neck ? o.neckR : R) + 0.06; cyl(cap, cr, cr, 0.3, o.cap, 0, 0, 0, 20); for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; box(cap, 0.05, 0.26, 0.05, o.cap2, Math.sin(a) * cr, 0, Math.cos(a) * cr); }
    const liq = o.liq ? cyl(g, R * 0.9, R * 0.88, o.body * 0.86, o.liq, 0, o.body * 0.45, 0, 22) : null, H = o.body * 0.86;
    const level = k => { if (!liq) return; liq.visible = k > 0.02; liq.scale.y = Math.max(0.01, k); liq.position.y = 0.05 + H * k / 2; };
    // 헹구는 동안 병에 차는 물
    const rw = cyl(g, R * 0.88, R * 0.86, H, mat('#9fe0ff', false, 0.55), 0, 0, 0, 22); rw.visible = false;
    const fill = k => { rw.visible = k > 0.02; rw.scale.y = Math.max(0.01, k * 0.75); rw.position.y = 0.05 + H * k * 0.75 / 2; };
    return { g, cap, top, level, fill, label: wrapSegs(g, R + 0.03, o.body * 0.5, o.body * 0.42, o.label) };
  }
  // 유리병은 헹군 물까지 세면대에 따라 버려야 끝나요
  const rinseOut = (B, b, h, text, dirt) => { const tub = { cap: b.cap }; return [rinse(B, b.g, { h, text, dirt, fill: b.fill, tub }), pour(B, b.g, { top: b.top || h, c: '#9fe0ff', level: b.fill, tub, text: '헹군 물을 세면대에 따라 버려요' })]; };
  const pet = (liq, c, label) => () => ({ build(B) {
    const b = bottleRig(B, { r: 0.72, body: 2.1, neck: 0.55, neckR: 0.28, glass: '#cdeeff', op: 0.45, cap: '#3b7dd8', cap2: '#2e69a8', liq, label });
    return [unscrew(B, b.cap), pour(B, b.g, { top: b.top, c, level: b.level, text: '병을 기울여 속을 비워요' }), wrapPeel(B, b.g, b.label, '병에 붙은 상표를 쭉 떼어요', 1.05)];
  } });
  RC.water = pet(mat('#7fd0ff', false, 0.7), '#7fd0ff', ['#6fcf97', '#6fcf97', '#6fcf97', '#ffffff']);
  RC.soda = pet(mat('#7a4320', false, 0.85), '#7a4320', ['#e8533f', '#e8533f', '#ffffff']);
  RC.glass = () => ({ build(B) {
    const b = bottleRig(B, { r: 0.72, body: 2.1, neck: 0.6, neckR: 0.3, glass: '#5fbf8a', op: 0.6, cap: '#e8635a', cap2: '#c14f47', liq: '#ff9f43', label: ['#fff3b0', '#fff3b0', '#ffd24a'] }); b.level(0.14);
    return [unscrew(B, b.cap), wrapPeel(B, b.g, b.label, '병에 붙은 상표를 쭉 떼어요', 1.05), ...rinseOut(B, b, b.top, '남은 주스를 물로 헹궈요', k => b.level(0.14 * k))];
  } });
  RC.jam = () => ({ build(B) {
    const b = bottleRig(B, { r: 1.0, body: 2.0, glass: '#e2f4ff', op: 0.4, cap: '#e8b83a', cap2: '#c8962a', label: ['#fff3b0', '#fff3b0', '#f7b7c0'] });
    const jam = [[0, 0.16, 0, 0.8, 0.2], [-0.62, 0.8, 0.4, 0.28, 1], [0.55, 1.1, 0.5, 0.24, 1], [0.1, 1.5, 0.75, 0.2, 1], [0.6, 0.5, 0.4, 0.26, 1]].map(p => { const q = ball(b.g, p[3], '#c2273d', p[0], p[1], p[2]); q.userData.y = p[4]; q.scale.y = p[4]; return q; });
    const dirt = k => jam.forEach(q => { const s = Math.max(0.01, k); q.scale.set(s, s * q.userData.y, s); });
    return [unscrew(B, b.cap), wrapPeel(B, b.g, b.label, '병에 붙은 상표를 쭉 떼어요', 1.0),
      brushIn(B, b.g, { h: 2.0, text: '솔로 병 속의 잼을 닦아요', dirt: k => dirt(0.25 + 0.75 * k) }), ...rinseOut(B, b, 2.0, '물로 병 속까지 헹궈요', k => dirt(0.25 * k))];
  } });
  const canRig = (B, c) => { const g = G(); B.root.add(g); cyl(g, 0.8, 0.8, 2.2, c, 0, 1.15, 0, 26); cyl(g, 0.7, 0.8, 0.14, '#cfd6dc', 0, 2.3, 0, 26); cyl(g, 0.8, 0.7, 0.1, '#cfd6dc', 0, 0.05, 0, 26); disc(g, 0.22, '#3b2f2f', 0.36, 2.375, 0); box(g, 0.34, 0.03, 0.2, '#9aa3ad', -0.1, 2.39, 0); const s = ball(g, 0.4, '#ffffff', 0, 1.2, 0.7); s.scale.z = 0.35; return g; };
  const canRecipe = (c, liq) => () => ({ build(B) { const g = canRig(B, c); return [pour(B, g, { top: 2.35, c: liq, text: '캔을 기울여 속을 비워요' }), crush(B, g, { h: 2.3, text: '꾹 눌러 납작하게 만들어요' })]; } });
  RC.can = canRecipe('#e8533f', '#ffb347'); RC.cola = canRecipe('#c2273d', '#6b3a1a');
  RC.tuna = () => ({ build(B) {
    const g = G(); B.root.add(g); tube(g, 1.3, 1.25, 0.85, '#e9b949', 0, 0.43, 0, 28); cyl(g, 1.25, 1.25, 0.05, '#cfd6dc', 0, 0.04, 0, 28); tube(g, 1.32, 1.28, 0.4, '#4a90d9', 0, 0.43, 0, 28);
    const oil = cyl(g, 1.22, 1.22, 0.3, '#c8973f', 0, 0.3, 0, 26), bits = [[-0.5, 0.2], [0.4, -0.3], [0.1, 0.5], [0.7, 0.3]].map(p => { const b = ball(g, 0.2, '#e6b48a', p[0], 0.5, p[1]); b.scale.y = 0.6; return b; });
    const lid = G(); B.root.add(lid); cyl(lid, 1.12, 1.12, 0.06, '#dfe6ea', 0, 0, 0, 28); torus(lid, 0.22, 0.05, '#9aa3ad', 0.6, 0.06, 0).rotation.x = PI / 2; lid.position.set(2.9, 0.1, 0.4); let off = null;
    const S = { text: '떼어 낸 뚜껑을 캔 안에 넣어요', hint: '뚜껑을 끌어다 캔 안에 쏙 넣어요!', v: 0, start() { lid.position.set(2.6, 0.1, 0.6); }, guide: () => [lid.position.clone(), V3(0, 0.9, 0)],
      down(e) { if (!B.near(e, lid.position, 0.24)) return false; off = B.at(e, lid.position).sub(lid.position); }, move(e) { lid.position.copy(B.at(e, lid.position).sub(off)); lid.position.y = Math.max(0.1, lid.position.y); if (Math.hypot(lid.position.x, lid.position.y - 0.9) < 0.75) S.v = 1; },
      end(go) { const a = lid.position.clone(); B.tween(0.3, t => { lid.position.lerpVectors(a, V3(0, 0.4, 0), t); lid.rotation.x = Math.sin(t * PI) * 0.7; }, go); } };
    return [rinse(B, g, { h: 0.9, text: '세면대에서 기름기를 헹궈요', dirt: k => { const q = Math.max(0.01, k); oil.scale.y = q; oil.visible = k > 0.03; bits.forEach(b => b.scale.set(q, q * 0.6, q)); } }), S];
  } });
  // 부탄가스: 거꾸로 세워 꼭지를 바닥에 대고 눌러야 가스가 나와요
  RC.gas = () => ({ table: '#b9c0c6', clear: '#d8f1ff', roomClear: '#d8f1ff', build(B) {
    const g = G(), can = G(); B.root.add(g); g.add(can);
    cyl(can, 0.8, 0.8, 2.5, '#e8533f', 0, 1.25, 0, 26); cyl(can, 0.82, 0.82, 0.9, '#ffe08a', 0, 1.25, 0, 26); cyl(can, 0.35, 0.8, 0.3, '#cfd6dc', 0, 2.65, 0, 24); const nz = cyl(can, 0.1, 0.1, 0.4, '#888888', 0, 2.98, 0, 12); cone(can, 0.22, 0.5, '#e8533f', 0, 1.25, 0.8, 8);
    let x0 = 0, y0 = 0, on = false, want = 0, lift = 1, puff = 0;
    const flip = { text: '캔을 거꾸로 뒤집어요', hint: '캔을 잡고 오른쪽으로 끌어서 거꾸로 돌려요!', v: 0, guide: () => [V3(0, 1.8, 0.8), V3(2.6, 1.8, 0.8)], down(e) { if (!B.near(e, V3(0, 1.7, 0), 0.3)) return false; x0 = e.clientX - flip.v * B.min() * 0.35; }, move(e) { flip.v = Math.max(flip.v, clamp((e.clientX - x0) / (B.min() * 0.35))); g.rotation.z = -PI * flip.v; g.position.y = 1.9 * Math.sin(flip.v * PI / 2) * 2 ; },
      end(go) { B.tween(0.2, () => { g.rotation.z = -PI; g.position.y = 3.8; }, go); } };
    const press = { mode: 'hold', text: '꼭지를 바닥에 대고 꾹 눌러 가스를 빼요 (어른과 함께, 불 없는 바깥에서!)', hint: '캔을 아래로 끌어 바닥에 꾹 누르고 있어요. 치익 소리가 멈출 때까지!', v: 0, guide: () => [V3(0, 1.4 + lift * 0.6, 0.8), V3(0, 0.5, 0.8)],
      down(e) { if (!B.near(e, V3(0, 1.8 + lift * 0.6, 0.5), 0.32)) return false; y0 = e.clientY; on = true; }, move(e) { want = clamp((e.clientY - y0) / (B.min() * 0.13)); }, up() { on = false; want = 0; },
      tick(dt) {
        lift += clamp((on ? 1 - want : 1) - lift, -dt * 5, dt * 3); const down = lift < 0.12; g.position.y = 3.0 + lift * 0.8; nz.position.y = 2.98 - (down ? 0.18 : 0);
        if (!down) return; press.v = clamp(press.v + dt / 2.6); puff += dt; g.position.x = Math.sin(B.V.time * 60) * 0.015; if (puff > 0.07) { puff = 0; B.burst(V3((Math.random() - 0.5) * 0.8, 0.12, 0.4), '#f4f7fb', 3, 0.35); SFX.tone(1800 + Math.random() * 1500, 0.06, 'sawtooth', 0.015); }
      } };
    return [flip, press];
  } });
  RC.spring = () => ({ dir: [0, 0.9, 0.8], homeY: 0, corners: [[-3.6, 0, -2.2], [3.6, 0, -2.2], [-3.6, 0, 2.3], [3.6, 0, 2.3]], build(B) {
    const g = G(); B.root.add(g); box(g, 3.0, 0.28, 3.4, '#6c8cf5', 0.2, 0.16, 0); box(g, 2.94, 0.2, 3.34, '#fffdf5', 0.26, 0.16, 0.02); box(g, 1.5, 0.02, 0.6, '#ffffff', 0.3, 0.31, -0.8);
    const segs = [], q = new T.Quaternion().setFromAxisAngle(V3(0, 1, 0), PI / 2); for (let i = 0; i < 17; i++) { const m = torus(g, 0.24, 0.045, '#7c8794', -1.28, 0.2, 1.5 - i * 0.19); segs.push({ m, p: m.position.clone(), q: QI.clone() }); m.quaternion.copy(QI); }
    void q; return [peel(B, { text: '스프링을 잡아당겨 빼내요', hint: '스프링 아래쪽 끝을 잡고 쭉 당겨요!', parent: g, segs, reach: 2.4, to: V3(-3.2, 0.6, 2.4) })];
  } });
  RC.mirror = () => ({ dir: [0, 0.9, 0.8], homeY: 0, corners: [[-3.6, 0, -2.2], [3.6, 0, -2.2], [-3.6, 0, 2.3], [3.6, 0, 2.3]], build(B) {
    const m = M.mirror(false); m.scale.setScalar(3.4); B.root.add(m);
    return [-2.8, 2.8, -2.8].map((x, k) => { const sh = G(); let off = null; B.root.add(sh); box(sh, 2.9, 0.05, 2.2, k % 2 ? '#e4dec9' : '#f1ecdc', 0, 0, 0); [-0.7, -0.3, 0.1, 0.5].forEach(z => box(sh, 2.3, 0.02, 0.1, '#9aa3ad', 0, 0.035, z)); box(sh, 1.2, 0.02, 0.24, '#3b2f2f', -0.5, 0.036, -0.95); sh.position.set(x, 0.05 + k * 0.03, 1.4 - k * 0.2); sh.rotation.y = k * 0.3 - 0.2; sh.visible = k === 0;
      const S = { text: `신문지를 덮어 감싸요 (${k + 1}/3)`, hint: '신문지를 끌어다 깨진 거울 위에 덮어요. 거울은 맨손으로 만지지 않아요!', v: 0, start() { sh.visible = true; }, guide: () => [sh.position.clone(), V3(0, 0.4, 0)],
        down(e) { if (!B.near(e, sh.position, 0.26)) return false; off = B.floor(e).sub(sh.position); }, move(e) { const p = B.floor(e).sub(off); sh.position.set(p.x, 0.6, p.z); if (Math.hypot(p.x, p.z) < 0.6) S.v = 1; },
        end(go) { const a = sh.position.clone(); B.tween(0.25, t => sh.position.lerpVectors(a, V3((k - 1) * 0.1, 0.36 + k * 0.06, 0), t), go); } }; return S; });
  } });

  /* ================= 넣기 전에 하는 일: 옷 개기, 책 바로 돌리기 ================= */
  const KIND = { tee: 'tee', shirt: 'shirt', jeans: 'jeans' };
  R3.foldId = o => { const q = o && o.g; return q ? (q[0] === 'jeans' && q[2] && q[2].h === 0.5 ? 'shorts' : KIND[q[0]] || null) : null; };
  function tinted(id, c) { const k = new T.Color(c); return Object.assign({}, FOLDLAB.GARMENTS[id], { c, b: '#' + k.clone().lerp(new T.Color('#ffffff'), 0.45).getHexString(), d: '#' + k.clone().multiplyScalar(0.62).getHexString() }); }
  function foldJob(id, c) {
    const g = tinted(id, c), L = FOLDLAB; let layers = L.newLayers(g);
    const finalLayers = () => g.steps.reduce((a, s) => L.applyFold(a, L.rs(a, s)), L.newLayers(g));
    return {
      model: () => Fold3D.piece(finalLayers(), g, 0.62),
      spec: { dir: [0, 1, 0.5], homeY: 0, corners: [[-5.4, 0, -5], [5.4, 0, -5], [-5.4, 0, 5], [5.4, 0, 5]], build(B) {
        let grp = null; const w = u => (u - 50) * 0.1;
        const draw = (s, p) => { if (grp) { B.root.remove(grp); grp.traverse(o => { if (o.geometry) o.geometry.dispose(); }); } grp = Fold3D.folding(layers, g, s, p); B.root.add(grp); };
        const u = e => { const f = B.floor(e); return [f.x * 10 + 50, f.z * 10 + 50]; };
        return g.steps.map((raw, i) => {
          let s, h, u0; const S = { text: raw.t, hint: raw.flip ? '🔄 옷을 톡 눌러 뒤집어요!' : '손 모양을 따라 점선 너머로 끌어서 접어요!', v: 0, mode: raw.flip ? 'tap' : 'drag',
            start() { s = L.rs(layers, raw); h = L.hOf(layers, s); draw(s, 0); }, guide: () => { const a = V3(w(h.pos[0]), 0.5, w(h.pos[1])); return h.flip ? [a] : [a, V3(w(h.pos[0] + h.dir[0] * h.dist), 0.5, w(h.pos[1] + h.dir[1] * h.dist))]; },
            down(e) { u0 = u(e); if (Math.hypot(u0[0] - h.pos[0], u0[1] - h.pos[1]) > (h.flip ? 20 : 14)) return false; if (h.flip) S.v = 1; },
            move(e) { if (h.flip) return; const q = u(e); S.p = clamp(((q[0] - u0[0]) * h.dir[0] + (q[1] - u0[1]) * h.dir[1]) / Math.max(10, h.dist)); draw(s, S.p); if (S.p >= 0.97) S.v = 1; },
            up() { if (S.p > 0.55) S.v = 1; else if (S.p) { S.p = 0; draw(s, 0); setTip('bad', '조금 더 끌어서 점선을 넘겨 줘요!'); } },
            end(go) { const a = S.p || 0; B.tween(h.flip ? 0.5 : 0.16, t => draw(s, a + (1 - a) * t), () => { layers = L.applyFold(layers, s); draw(null, 0); go(); }); } };
          void i; return S;
        });
      } }
    };
  }
  function bookJob(look) {
    const yaw0 = Math.random() < 0.6 ? pick([PI / 2, -PI / 2, PI]) : 0, roll0 = yaw0 && Math.random() < 0.4 ? 0 : pick([PI, PI / 2, -PI / 2]);
    return { model: () => look.up(), spec: { build(B) {
      const K = 3.6, out = G(), yaw = G(), roll = G(), m = look.up(); m.scale.setScalar(K); m.position.y = -0.35 * K; roll.add(m); yaw.add(roll); out.add(yaw); out.position.set(0, 1.75, 1.5); B.root.add(out); yaw.rotation.y = yaw0; roll.rotation.z = roll0;
      // 뒤에 보이는 책장과 빈자리
      box(B.root, 7.4, 0.2, 2.2, '#c98a55', 0, 0.1, -1.2); box(B.root, 7.4, 3.6, 0.15, '#a66d3c', 0, 1.8, -2.3);
      [[-2.6, '#4a90d9'], [-1.9, '#6dbb72'], [-1.2, '#ffd24a'], [1.2, '#8f6be8'], [1.9, '#e8974a'], [2.6, '#3bb8a5']].forEach(q => { const b = M.bookUp(q[1], 0.16); b.scale.setScalar(K); b.position.set(q[0], 0.2, -1.2); B.root.add(b); });
      const c = V3(0, 1.75, 1.6), steps = []; let x0 = 0, a0 = 0, base = 0;
      const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
      const settle = (S, obj, ax, st) => { const a = wrap(obj.rotation[ax]); if (Math.abs(a) < 0.6) { S.v = 1; } else { const q = Math.round(a / (PI / 2)) * PI / 2; B.tween(0.15, t => { if (S.v < 1) obj.rotation[ax] = a + (q - a) * t; }); S.v = 0; setTip('bad', '조금 더 돌려 봐요!'); } void st; };
      const S1 = { mode: 'drag', text: '책을 돌려 제목이 있는 책등이 앞으로 오게 해요', hint: '책을 잡고 옆으로 밀어서 돌려요!', v: 0, guide: () => { const d = wrap(yaw.rotation.y) > 0 ? -1 : 1, L = Math.abs(wrap(yaw.rotation.y)) / PI * 3.4; return [c.clone().setX(-d * L / 2), c.clone().setX(d * L / 2)]; },
        down(e) { if (!B.near(e, c, 0.36)) return false; x0 = e.clientX; base = yaw.rotation.y; }, move(e) { yaw.rotation.y = base + (e.clientX - x0) / B.min() * 6; }, up() { settle(S1, yaw, 'y'); }, end(go) { const a = wrap(yaw.rotation.y); B.tween(0.15, t => { yaw.rotation.y = a * (1 - t); }, go); } };
      const ang = e => { const r = B.V.holder.getBoundingClientRect(), q = B.px(c); return Math.atan2(-(e.clientY - r.top - q.y), e.clientX - r.left - q.x); };
      const S2 = { mode: 'arc', text: '제목이 똑바로 보이게 책을 세워요', hint: '책의 끝을 잡고 빙 돌려서 똑바로 세워요!', v: 0,
        guide: () => { const r = wrap(roll.rotation.z), p = V3(-Math.sin(r) * 1.3, Math.cos(r) * 1.3, 0.2).add(c); return [p, Math.abs(Math.abs(r) - PI) < 0.3 ? V3(1.5, 0.1, 0.2).add(c) : V3(0, 1.4, 0.2).add(c)]; },
        down(e) { if (!B.near(e, c, 0.45)) return false; a0 = ang(e); }, move(e) { const a = ang(e); roll.rotation.z += wrap(a - a0); a0 = a; }, up() { settle(S2, roll, 'z'); }, end(go) { const a = wrap(roll.rotation.z); B.tween(0.15, t => { roll.rotation.z = a * (1 - t); }, go); } };
      if (yaw0) steps.push(S1); if (roll0) steps.push(S2);
      const S3 = { text: '책장 빈자리에 밀어 넣어요', hint: '책을 위로 밀어 빈자리에 쏙 넣어요!', v: 0, guide: () => [c.clone(), V3(0, 3.0, 0.4)], down(e) { if (!B.near(e, out.position, 0.36)) return false; x0 = e.clientY + S3.v * B.min() * 0.2; },
        move(e) { S3.v = Math.max(S3.v, clamp((x0 - e.clientY) / (B.min() * 0.2))); out.position.set(0, 1.75 - 0.29 * S3.v, 1.5 - 2.7 * S3.v); } };
      steps.push(S3); return steps;
    } } };
  }
  const pick = a => a[Math.floor(Math.random() * a.length)];
  R3.stowJob = (it, zone) => {
    if (zone.P.folds) { const id = R3.foldId(it.look); return id && window.Fold3D ? foldJob(id, it.look.c) : null; }
    return zone.P.shelf && it.look.up ? bookJob(it.look) : null;
  };
})();

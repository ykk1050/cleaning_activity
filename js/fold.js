/* 옷 개기 연습: 점선을 따라 손잡이를 끌어서 옷을 접고, 다 갠 옷은 칸막이 상자에 세워 넣어요.
   입체 화면(fold3d.js)에서 천이 넘어가고, 입체가 안 되는 기기는 평면 그림으로 해요. 접는 순서는 직접 쓴 말이에요. */
(function () {
  // 옷 그림은 가로·세로 100칸짜리 도화지에 그려요. ax: v=세로선(왼쪽·오른쪽으로 접기), h=가로선(위·아래로 접기)
  const GARMENTS = {
    jeans: {
      n: '청바지', e: '👖', c: '#4a6fb5', b: '#8aa6d6', d: '#2f4a85',
      poly: [[22, 2], [78, 2], [82, 98], [53, 98], [50, 34], [47, 98], [18, 98]],
      det: [[[22, 2], [78, 2], [78, 11], [22, 11]], [[27, 18], [44, 18], [44, 34], [27, 34]], [[56, 18], [73, 18], [73, 34], [56, 34]]],
      steps: [
        { ax: 'v', at: 50, mv: 'L', t: '한쪽 다리를 다른 쪽 다리 위에 포개요' },
        { ax: 'h', at: 50, mv: 'B', t: '아랫부분을 허리 쪽으로 반 접어 올려요' },
        { ax: 'h', at: 26, mv: 'B', t: '한 번 더 접어 반듯한 네모로 만들어요' }
      ]
    },
    shorts: {
      n: '반바지', e: '🩳', c: '#6dbb72', b: '#a9dcae', d: '#3f8a46',
      poly: [[18, 10], [82, 10], [88, 78], [54, 78], [50, 40], [46, 78], [12, 78]],
      det: [[[18, 10], [82, 10], [82, 19], [18, 19]]],
      steps: [
        { ax: 'v', at: 50, mv: 'L', t: '반으로 접어 두 다리를 포개요' },
        { ax: 'h', at: 44, mv: 'B', t: '아랫부분을 위로 접어 올려요' },
        { ax: 'h', at: 27, mv: 'B', t: '한 번 더 접어 작은 네모로 만들어요' }
      ]
    },
    tee: {
      n: '반팔 티셔츠', e: '👕', c: '#ffd24a', b: '#ffe99a', d: '#e8a21f', back: true,
      poly: [[34, 14], [42, 14], [50, 22], [58, 14], [66, 14], [90, 30], [80, 46], [70, 38], [70, 82], [30, 82], [30, 38], [20, 46], [10, 30]],
      det: [[[40, 13], [60, 13], [50, 26]]],
      steps: [
        { ax: 'v', at: 30, mv: 'L', t: '왼쪽 소매와 옆을 가운데로 접어요' },
        { ax: 'v', at: 70, mv: 'R', t: '오른쪽도 가운데로 접어요' },
        { ax: 'h', at: 54, mv: 'B', t: '아래쪽을 위로 반 접어요' },
        { ax: 'h', at: 34, mv: 'B', t: '한 번 더 접어 반듯하게 만들어요' },
        { ax: 'v', at: 50, mv: 'R', all: true, flip: true, t: '뒤집어요! 앞면이 위로 오게 가운데 버튼을 눌러요' }
      ]
    },
    sweat: {
      n: '맨투맨', e: '🧥', c: '#9aa7b8', b: '#cfd7e2', d: '#6d7a8d', back: true,
      poly: [[36, 4], [44, 4], [50, 10], [56, 4], [64, 4], [78, 10], [96, 62], [84, 68], [70, 36], [70, 94], [30, 94], [30, 36], [16, 68], [4, 62], [22, 10]],
      det: [[[30, 85], [70, 85], [70, 94], [30, 94]], [[38, 3], [62, 3], [50, 15]]],
      steps: [
        { ax: 'v', at: 30, mv: 'L', t: '왼쪽 소매를 몸통 가운데로 접어요' },
        { ax: 'v', at: 70, mv: 'R', t: '오른쪽 소매도 가운데로 접어요' },
        { ax: 'h', at: 49, mv: 'B', t: '아래쪽을 위로 반 접어요' },
        { ax: 'h', at: 27, mv: 'B', t: '한 번 더 접어 두툼하게 만들어요' },
        { ax: 'v', at: 50, mv: 'R', all: true, flip: true, t: '뒤집어요! 앞면이 위로 오게 가운데 버튼을 눌러요' }
      ]
    },
    shirt: {
      n: '와이셔츠', e: '👔', c: '#9fdcff', b: '#d6f0ff', d: '#5aa9d6', back: true,
      poly: [[38, 3], [62, 3], [72, 12], [88, 18], [94, 82], [80, 84], [74, 36], [72, 94], [28, 94], [26, 36], [20, 84], [6, 82], [12, 18], [28, 12]],
      det: [[[38, 3], [62, 3], [50, 14]], [[48, 14], [52, 14], [52, 94], [48, 94]], [[34, 40], [46, 40], [46, 52], [34, 52]]],
      steps: [
        { ax: 'v', at: 30, mv: 'L', t: '왼쪽 소매와 옆 부분을 가운데로 접어요' },
        { ax: 'v', at: 70, mv: 'R', t: '오른쪽도 가운데로 접어요' },
        { ax: 'h', at: 50, mv: 'B', t: '아래쪽을 위로 접어 올려요' },
        { ax: 'v', at: 50, mv: 'R', all: true, flip: true, t: '뒤집어요! 깃이 있는 앞면이 위로 오게 가운데 버튼을 눌러요' }
      ]
    }
  };

  // ----- 기하: 종이를 접는 계산 -----
  const K = ax => (ax === 'v' ? 0 : 1);
  function clip(poly, ax, at, keepLow) {
    const k = K(ax), out = [], inside = p => (keepLow ? p[k] <= at : p[k] >= at);
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], ia = inside(a), ib = inside(b);
      if (ia) out.push(a);
      if (ia !== ib) { const t = (at - a[k]) / (b[k] - a[k]), p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; p[k] = at; out.push(p); }
    }
    return out.length >= 3 ? out : null;
  }
  let SID = 1000;
  // 뒤집을 때는 천 한 장(몸판+무늬)을 한 덩어리로 보고 쌓인 순서만 뒤집어요
  function reverseSheets(list) { const order = [], by = {}; list.forEach(l => { if (!(l.sid in by)) { by[l.sid] = []; order.push(l.sid); } by[l.sid].push(l); }); return order.reverse().reduce((a, k) => a.concat(by[k]), []); }
  const lowSide = s => s.mv === 'L' || s.mv === 'T';
  function split(layers, s) {
    const stay = [], moved = [];
    if (s.all) return { stay, moved: layers.map(l => ({ pts: l.pts.map(p => p.slice()), kind: l.kind, flip: l.flip, sid: l.sid })) };
    const nid = {};
    layers.forEach(l => {
      const a = clip(l.pts, s.ax, s.at, !lowSide(s)), b = clip(l.pts, s.ax, s.at, lowSide(s));
      if (a) stay.push({ pts: a, kind: l.kind, flip: l.flip, sid: l.sid });
      if (b) { if (!(l.sid in nid)) nid[l.sid] = ++SID; moved.push({ pts: b, kind: l.kind, flip: l.flip, sid: nid[l.sid] }); }
    });
    return { stay, moved };
  }
  // 접히는 쪽을 angle(0~π)만큼 세워요. π이면 완전히 뒤집혀 올라가요.
  function foldView(layers, s, angle) {
    const { stay, moved } = split(layers, s), k = K(s.ax), c = Math.cos(angle);
    const top = (angle > Math.PI / 2 ? reverseSheets(moved) : moved).map(l => ({ sid: l.sid, kind: l.kind, flip: angle > Math.PI / 2 ? !l.flip : l.flip, pts: l.pts.map(p => { const q = p.slice(); q[k] = s.at + (p[k] - s.at) * c; return q; }) }));
    return { stay, top, moved: top };
  }
  const applyFold = (layers, s) => { const v = foldView(layers, s, Math.PI); return v.stay.concat(v.top); };
  function bounds(layers) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    layers.forEach(l => l.pts.forEach(p => { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }));
    return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 };
  }
  function newLayers(g) { const f = !!g.back; return [{ pts: g.poly.map(p => p.slice()), kind: 'body', flip: f, sid: 0 }].concat(g.det.map(d => ({ pts: d.map(p => p.slice()), kind: 'det', flip: f, sid: 0 }))); }
  // 통째로 뒤집는 단계는 옷 한가운데를 축으로 삼아요
  function rs(layers, s) { if (!s.all) return s; const b = bounds(layers.filter(l => l.kind === 'body')); return Object.assign({}, s, { at: (b.x0 + b.x1) / 2 }); }
  // 손잡이 위치와 끌어야 하는 방향, 끌어야 하는 거리(칸 단위)
  function handleOf(layers, s) {
    const { moved } = split(layers, s), b = bounds(moved), k = K(s.ax), dirSign = lowSide(s) ? 1 : -1;
    const edge = lowSide(s) ? b['xy'[k] + '0'] : b['xy'[k] + '1'], inset = 3.5 * dirSign;
    // 왼쪽·오른쪽으로 접을 때는 가장 바깥(소매 끝) 높이에 손잡이를 놓아요
    const tip = [].concat(...moved.filter(l => l.kind === 'body').map(l => l.pts)).filter(p => Math.abs(p[k] - edge) < 11);
    const mid = k === 0 ? (tip.length ? tip.reduce((a, p) => a + p[1], 0) / tip.length : (b.y0 + b.y1) / 2) : (b.x0 + b.x1) / 2;
    const pos = k === 0 ? [edge + inset, mid] : [mid, edge + inset];
    return { pos, dir: k === 0 ? [dirSign, 0] : [0, dirSign], dist: Math.abs(edge - s.at) * 2 - 7 };
  }

  window.FOLDLAB = { GARMENTS, newLayers, applyFold, bounds, rs };

  // 뒤집기 단계의 손잡이: 옷 한가운데 동그란 버튼(누르면 뒤집혀요)
  function hOf(layers, s) {
    if (!s.flip) return handleOf(layers, s);
    const b = bounds(layers.filter(l => l.kind === 'body')); return { pos: [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2], dir: [1, 0], dist: 0, flip: true };
  }

  // ----- 화면 -----
  let F = null;
  function pick3() { const ids = Object.keys(GARMENTS).sort(() => Math.random() - 0.5).slice(0, 3); return ids; }

  // opt(타임어택): { head: 윗줄 HTML, done: 다 갠 뒤 부를 함수 } — 옷 한 벌만 개요
  window.foldRound = function (st, opt) {
    const m = st.m, r = m.rounds && m.rounds[st.ri], TOTAL = opt ? 1 : 3;
    screen('fold', (opt ? opt.head : hudHtml(m.title, r.name)) + `<div class="fold-wrap">
      <aside class="fold-side"><h3 id="fName"></h3><ol id="fSteps"></ol><p class="fold-box-help">다 개면 칸막이 상자에 <b>세워서</b> 넣어요. 한눈에 보이고 꺼내기 쉬워요!</p></aside>
      <div class="fold-stage" id="fStage"><canvas id="fc"></canvas></div></div>`);
    $('#pause').onclick = () => { SFX.tap(); openMenu('play'); };
    const stage = $('#fStage'), three = !!(window.Fold3D && typeof R3 !== 'undefined' && R3.ok());
    if (three) $('#fc').remove();
    const cv = three ? stage : $('#fc'), ctx = three ? null : $('#fc').getContext('2d');
    let B = null;
    const ids = pick3().slice(0, TOTAL);
    F = { active: true, gi: 0, si: 0, mode: 'fold', layers: null, prog: 0, drag: null, slots: [null, null, null], ids, piece: null, busy: false, ended: false };
    st.score = st.score || 0;
    let W = 0, H = 0, S = 1, ox = 0, oy = 0, dpr = 1;
    const garment = () => GARMENTS[F.ids[F.gi]];
    function resize() {
      if (three) return draw();
      const r0 = stage.getBoundingClientRect(); dpr = Math.min(2, window.devicePixelRatio || 1);
      W = Math.max(200, Math.floor(r0.width)); H = Math.max(200, Math.floor(r0.height));
      cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
      S = Math.min(W, H * 0.92) / 108; ox = (W - 100 * S) / 2; oy = (H - 100 * S) / 2;
      draw();
    }
    const px = p => [ox + p[0] * S, oy + p[1] * S];
    const toUnits = e => { if (B) return B.units(e); const b = cv.getBoundingClientRect(); return [(e.clientX - b.left - ox) / S, (e.clientY - b.top - oy) / S]; };
    const toPx = e => { if (B) { const q = B.point(e); return [q.x, q.y]; } const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    function polyPath(pts) { ctx.beginPath(); pts.forEach((p, i) => { const q = px(p); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.closePath(); }
    function drawLayer(l, g, shadow) {
      if (l.kind === 'det' && l.flip) return;
      polyPath(l.pts);
      ctx.save();
      if (shadow) { ctx.shadowColor = 'rgba(0,0,0,.28)'; ctx.shadowBlur = 10 * dpr; ctx.shadowOffsetY = 3 * dpr; }
      ctx.fillStyle = l.kind === 'det' ? g.d : (l.flip ? g.b : g.c); ctx.fill(); ctx.restore();
      ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(40,30,20,.35)'; ctx.stroke();
    }
    function drawLayers(layers, g, shadow) { layers.forEach(l => drawLayer(l, g, shadow)); }
    // 갠 옷은 앞이 보이게: 깃·단추·허리단처럼 앞에만 있는 것을 그려요
    function drawFront(ctx, id, x, y, w, h) {
      const g = GARMENTS[id], cx = x + w / 2, u = Math.min(w, h);
      const shape = (pts, fill) => { ctx.beginPath(); pts.forEach((q, i) => ctx[i ? 'lineTo' : 'moveTo'](q[0], q[1])); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.stroke(); };
      const dot = (px0, py0, r, fill) => { ctx.beginPath(); ctx.arc(px0, py0, r, 0, 7); ctx.fillStyle = fill; ctx.fill(); ctx.stroke(); };
      ctx.save(); ctx.strokeStyle = 'rgba(40,30,20,.45)'; ctx.lineWidth = 1.5;
      ctx.fillStyle = g.c; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h);
      if (id === 'shirt') {
        shape([[cx - w * 0.04, y], [cx + w * 0.04, y], [cx + w * 0.04, y + h], [cx - w * 0.04, y + h]], g.d);
        shape([[cx - w * 0.26, y], [cx, y + u * 0.2], [cx - w * 0.04, y]], g.b); shape([[cx + w * 0.26, y], [cx, y + u * 0.2], [cx + w * 0.04, y]], g.b);
        for (let k = 1; k <= 3; k++) dot(cx, y + u * 0.2 + (h - u * 0.2) * k / 4, u * 0.028, '#fff');
        shape([[x + w * 0.14, y + h * 0.4], [x + w * 0.34, y + h * 0.4], [x + w * 0.34, y + h * 0.58], [x + w * 0.14, y + h * 0.58]], g.c);
      } else if (id === 'tee' || id === 'sweat') {
        ctx.beginPath(); ctx.ellipse(cx, y, w * 0.2, u * 0.16, 0, 0, Math.PI); ctx.fillStyle = g.d; ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(cx, y, w * 0.13, u * 0.09, 0, 0, Math.PI); ctx.fillStyle = g.b; ctx.fill(); ctx.stroke();
        dot(cx, y + h * 0.55, u * 0.14, id === 'tee' ? '#e8635a' : '#fff');
      } else {
        const band = h * 0.15;
        shape([[x, y], [x + w, y], [x + w, y + band], [x, y + band]], g.d);
        shape([[cx - w * 0.02, y + band], [cx + w * 0.02, y + band], [cx + w * 0.02, y + h * 0.6], [cx - w * 0.02, y + h * 0.6]], g.d);
        if (id === 'jeans') {
          dot(cx, y + band / 2, u * 0.045, '#ffd24a');
          [-1, 1].forEach(d => { ctx.beginPath(); ctx.arc(cx + d * w * 0.5, y + band, u * 0.28, d < 0 ? 0 : Math.PI / 2, d < 0 ? Math.PI / 2 : Math.PI); ctx.stroke(); });
        } else {
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; [-1, 1].forEach(d => { ctx.beginPath(); ctx.moveTo(cx, y + band * 0.5); ctx.lineTo(cx + d * w * 0.1, y + band + h * 0.2); ctx.stroke(); });
        }
      }
      ctx.restore();
    }
    function drawBox(g) {
      const bx = W * 0.1, bw = W * 0.8, bh = H * 0.34, by = H - bh - H * 0.05, sw = bw / 3;
      ctx.fillStyle = '#e7d3b0'; ctx.strokeStyle = '#a88a5a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(bx, by, bw, bh, 12) : ctx.rect(bx, by, bw, bh); ctx.fill(); ctx.stroke();
      for (let i = 0; i < 3; i++) {
        const sx = bx + i * sw;
        ctx.fillStyle = F.mode === 'store' && !F.slots[i] ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.25)';
        ctx.fillRect(sx + 6, by + 6, sw - 12, bh - 12);
        const s = F.slots[i];
        if (s) { const pw = Math.min(sw - 26, bh * 0.66), ph = bh * 0.78; drawFront(ctx, s, sx + (sw - pw) / 2, by + bh - 8 - ph, pw, ph); }
      }
      ctx.fillStyle = '#7a5a2e'; ctx.font = `800 ${Math.max(14, H * 0.035)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('칸막이 상자', bx + bw / 2, by - 10);
      return { bx, by, bw, bh, sw };
    }
    function draw() {
      if (!F.layers) return;
      if (B) return B.draw();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      const g = garment();
      if (F.mode === 'fold') {
        const s = rs(F.layers, g.steps[F.si]);
        // 바닥 무늬
        ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(ox - 4 * S, oy - 4 * S, 108 * S, 108 * S);
        const v = foldView(F.layers, s, F.prog * Math.PI);
        drawLayers(v.stay, g, false); drawLayers(v.top, g, true);
        // 점선(접는 선)과 손잡이
        const L = s.ax === 'v' ? [[s.at, -4], [s.at, 104]] : [[-4, s.at], [104, s.at]];
        if (!s.flip) { ctx.save(); ctx.setLineDash([8, 7]); ctx.lineWidth = 3; ctx.strokeStyle = '#e8635a'; ctx.beginPath(); const a = px(L[0]), b2 = px(L[1]); ctx.moveTo(a[0], a[1]); ctx.lineTo(b2[0], b2[1]); ctx.stroke(); ctx.restore(); }
        if (F.prog < 0.02 && !F.busy) {
          const h = hOf(F.layers, s), q = px(h.pos), pulse = 1 + Math.sin(performance.now() / 220) * 0.12, rad = (s.flip ? 6.5 : 4.6) * S * pulse;
          ctx.beginPath(); ctx.arc(q[0], q[1], rad, 0, 7); ctx.fillStyle = '#ffd24a'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#e8974a'; ctx.stroke();
          ctx.fillStyle = '#7a4a10'; ctx.font = `800 ${rad * 1.3}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(h.flip ? '🔄' : h.dir[0] > 0 ? '👉' : h.dir[0] < 0 ? '👈' : h.dir[1] > 0 ? '👇' : '👆', q[0], q[1] + 1); ctx.textBaseline = 'alphabetic';
          F.h = { q, rad: Math.max(rad, 7 * S), h };
        } else if (F.drag) { F.h = F.h; }
      } else {
        const bx = drawBox(g);
        const p = F.piece; if (p) {
          const pw = p.w * S * 0.9, ph = p.h * S * 0.9;
          ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = 10 * dpr; ctx.shadowOffsetY = 4 * dpr;
          ctx.fillStyle = g.c; ctx.fillRect(p.x - pw / 2, p.y - ph / 2, pw, ph); ctx.restore();
          drawFront(ctx, F.ids[F.gi], p.x - pw / 2, p.y - ph / 2, pw, ph);
          F.box = bx;
        }
      }
    }
    function sideList() {
      const g = garment(); $('#fName').textContent = `${g.e} ${g.n} (${F.gi + 1}/${TOTAL})`;
      $('#fSteps').innerHTML = g.steps.map((s, i) => `<li class="${F.mode === 'store' || i < F.si ? 'done' : i === F.si ? 'now' : ''}">${s.t}</li>`).join('') + `<li class="${F.mode === 'store' ? 'now' : ''}">칸막이 상자에 세워서 넣어요</li>`;
    }
    function tween(ms, fn, end) {
      F.busy = true; const t0 = performance.now(); const tok = F;
      (function f(now) { if (F !== tok || !F.active) return; const t = Math.min(1, (now - t0) / ms); fn(t); draw(); if (t < 1) setTimeout(() => f(performance.now()), 16); else { F.busy = false; end && end(); } })(t0);
    }
    function startGarment() {
      const g = garment(); F.mode = 'fold'; F.si = 0; F.prog = 0; F.layers = newLayers(g); F.piece = null; sideList(); draw();
      const jo = (ch => ((ch.charCodeAt(0) - 0xAC00) % 28 ? '을' : '를'))(g.n.slice(-1));
      setTip('', `${g.e} ${g.n}${jo} 개 볼까요? ${g.back ? '뒷면이 위로 오게 놓고 시작해요. ' : ''}반짝이는 손잡이를 점선 쪽으로 끌어요!`);
    }
    function stepDone() {
      const g = garment(), s = rs(F.layers, g.steps[F.si]);
      F.layers = applyFold(F.layers, s); F.prog = 0; F.si++; SFX.pick(); st.score += 20; updHud(st);
      if (F.si >= g.steps.length) {
        F.mode = 'store'; const b = bounds(F.layers);
        F.piece = Object.assign({ w: b.w, h: b.h }, B ? B.home() : { x: W / 2, y: H * 0.3 }); sideList(); draw();
        setTip('ok', '⭕ 잘 갰어요! 이제 칸막이 상자에 세워서 넣어요. 끌어다 놓거나, 빈 칸을 눌러요.');
      } else { sideList(); draw(); setTip('', g.steps[F.si].flip ? '🔄 이제 뒤집어요! 가운데 동그란 버튼을 눌러요.' : '👍 좋아요! 다음 점선도 접어 봐요.'); }
    }
    function place(i) {
      if (F.mode !== 'store' || F.slots[i] || F.busy || F.ended) return;
      if (B) B.remember(i);
      F.slots[i] = F.ids[F.gi]; F.piece = null; SFX.ok(F.gi + 1); st.score += 100; updHud(st); F.gi++;
      if (F.gi >= TOTAL) {
        F.ended = true; F.mode = 'store'; draw(); $('#fName').textContent = '🎉 다 갰어요!'; $('#fSteps').innerHTML = '';
        setTip('ok', '⭕ 옷을 반듯하게 개서 세워 두었어요! 이렇게 하면 한눈에 보이고 꺼내기 쉬워요.');
        if (opt) opt.done(); else later(2600, () => finish(st.m, st));
      } else { setTip('ok', '⭕ 상자에 쏙! 다음 옷도 개 봐요.'); later(900, startGarment); draw(); }
    }
    // ----- 손가락·마우스 -----
    cv.style.touchAction = 'none';
    cv.addEventListener('pointerdown', e => {
      if (F.busy || F.ended) return; e.preventDefault();
      if (F.mode === 'fold') {
        const u = toUnits(e), s = rs(F.layers, garment().steps[F.si]), h = hOf(F.layers, s);
        if (Math.hypot(u[0] - h.pos[0], u[1] - h.pos[1]) > (s.flip ? 14 : 9)) { SFX.bad(); setTip('bad', '🟡 반짝이는 노란 손잡이를 잡고 끌어요!'); return; }
        if (s.flip) { SFX.tap && SFX.tap(); tween(520, t => { F.prog = t; }, stepDone); return; }
        try { cv.setPointerCapture(e.pointerId); } catch (x) { /* 무시 */ }
        F.drag = { u0: u, h, s };
      } else if (F.piece) {
        const p = toPx(e), pc = F.piece; if (B ? !B.hitPiece({ x: p[0], y: p[1] }, pc) : Math.abs(p[0] - pc.x) > pc.w * S * 0.6 + 14 || Math.abs(p[1] - pc.y) > pc.h * S * 0.6 + 14) {
          if (B) { const i = B.slotOf({ x: p[0], y: p[1] }); if (i >= 0) place(i); return; }
          const bx = F.box, i = bx ? Math.floor((p[0] - bx.bx) / bx.sw) : -1; if (i >= 0 && i < 3 && p[1] > bx.by) place(i); return;
        }
        try { cv.setPointerCapture(e.pointerId); } catch (x) { /* 무시 */ }
        F.drag = { off: [pc.x - p[0], pc.y - p[1]] };
      }
    });
    cv.addEventListener('pointermove', e => {
      if (!F.drag) return;
      if (F.mode === 'fold') {
        const u = toUnits(e), d = F.drag, dx = u[0] - d.u0[0], dy = u[1] - d.u0[1];
        F.prog = Math.max(0, Math.min(1, (dx * d.h.dir[0] + dy * d.h.dir[1]) / Math.max(10, d.h.dist)));
      } else { const p = toPx(e); F.piece.x = p[0] + F.drag.off[0]; F.piece.y = p[1] + F.drag.off[1]; }
      draw();
    });
    const up = e => {
      if (!F.drag) return; const d = F.drag; F.drag = null;
      if (F.mode === 'fold') {
        if (F.prog > 0.55) { const from = F.prog; tween(160, t => { F.prog = from + (1 - from) * t; }, stepDone); }
        else { const from = F.prog; if (from > 0.05) setTip('bad', '조금 더 끌어서 점선을 넘겨 줘요!'); tween(140, t => { F.prog = from * (1 - t); }); }
      } else {
        const bx = F.box, pc = F.piece, i = B ? B.slotOf(pc) : bx && pc.y > bx.by - H * 0.12 ? Math.floor((pc.x - bx.bx) / bx.sw) : -1;
        if (i >= 0 && i < 3 && !F.slots[i]) place(i);
        else { SFX.bad(); setTip('bad', '빈 칸 위에 놓아 줘요!'); const x0 = pc.x, y0 = pc.y; tween(180, t => { const h0 = B ? B.home() : { x: W / 2, y: H * 0.3 }; pc.x = x0 + (h0.x - x0) * t; pc.y = y0 + (h0.y - y0) * t; }); }
      }
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    const onResize = () => { if (cv.isConnected) resize(); else window.removeEventListener('resize', onResize); };
    window.addEventListener('resize', onResize);
    if (three) B = Fold3D(stage, { F, garment, split, rs, hOf, bounds, drawFront, GARMENTS });
    resize(); startGarment(); setTimeout(resize, 120);
    (function loop() { if (three || !F || F.ended || !document.body.contains(cv)) return; if (F.mode === 'fold' && F.prog < 0.02 && !F.busy) draw(); requestAnimationFrame(loop); })();
    // 점검용: 사람 대신 끝까지 해 보기
    window.FOLD = {
      get active() { return !!(F && F.active && !F.ended); },
      info: () => ({ g: F.ids[F.gi], si: F.si, mode: F.mode, slots: F.slots.slice(), busy: F.busy, prog: F.prog, drag: !!F.drag }),
      handle: () => { if (F.mode !== 'fold') return null; const s = rs(F.layers, garment().steps[F.si]), h = hOf(F.layers, s); if (B) return B.handleScreen(h); const b = cv.getBoundingClientRect(); return { x: b.left + ox + h.pos[0] * S, y: b.top + oy + h.pos[1] * S, dir: h.dir, dist: h.dist * S, S }; },
      auto: async () => { const sleep = ms => new Promise(r => setTimeout(r, ms)), me = F; while (F === me && !F.ended) { if (F.mode === 'fold') { stepDone(); await sleep(30); } else { const i = F.slots.findIndex(x => !x); place(i); await sleep(1100); } } }
    };
    if (window.R3) R3.debug = { kind: 'fold' };
    if (!opt) cur = { m, st };
  };
})();

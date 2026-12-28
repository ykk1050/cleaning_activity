/* 정리 도감: 물건을 처음 제대로 정리하면 도감에 모이고, 정리 방법을 다시 읽을 수 있어요. */
(function () {
  // 타임어택에서만 드물게 나오는 물건 (ri: 그 물건이 속한 단계)
  const RARE = [
    { m: 'room', ri: 0, e: '🤖', n: '생일 선물 로봇', to: 'toy', tip: '아끼는 장난감도 놀고 나면 장난감 상자에 넣어요.' },
    { m: 'room', ri: 0, e: '🫙', n: '깨끗이 씻은 빈 병', to: 'make', tip: '씻은 병은 연필꽂이나 작은 물건 통으로 다시 쓸 수 있어요.' },
    { m: 'closet', ri: 1, e: '👗', n: '단이 뜯어진 치마', to: 'mend', tip: '뜯어진 곳을 꿰매면 다시 예쁘게 입을 수 있어요.' },
    { m: 'desk', ri: 0, e: '🗺️', n: '크고 무거운 지도책', to: 'low', tip: '크고 무거운 책은 아래쪽에 두어야 안전해요.' },
    { m: 'digital', ri: 0, e: '🏅', n: '상 받은 날 사진', to: 'keep', tip: '기억하고 싶은 사진은 사진첩에 잘 모아 두어요.' },
    { m: 'trash', ri: 0, e: '🍵', n: '깨진 도자기 컵', to: 'gen', tip: '깨진 도자기는 재활용이 안 돼요. 신문지로 싸서 종량제 봉투에 버려요. (많으면 전용 자루에)' }
  ];
  // 판의 조건(날씨 등)에 따라 새로 생기는 물건
  const EXTRA = [{ m: 'room', ri: 0, e: '☂️', n: '마른 접이우산', to: 'umb', tip: '마른 우산은 접어서 우산꽂이에 꽂아요. 젖은 우산만 말려서 보관해요.' }];
  let list = null;
  function catalog() {
    if (list) return list;
    list = [];
    const seen = {};
    const add = (m, r, o, rare) => {
      const key = m.id + ':' + o.n; if (seen[key]) return; seen[key] = 1;
      const z = r.zones.find(z => z.id === o.to);
      list.push({ key, mid: m.id, e: o.e, n: o.n, tip: o.tip, zone: o.season ? '계절에 따라 달라져요' : z ? z.name : '', rare: !!rare });
    };
    MISSIONS.filter(m => m.type === 'sort').forEach(m => {
      m.rounds.forEach((r, ri) => {
        if (r.type === 'fold') return;
        r.items.concat(r.extra || []).forEach(o => add(m, r, o));
        EXTRA.filter(o => o.m === m.id && o.ri === ri).forEach(o => add(m, r, o));
      });
      RARE.filter(o => o.m === m.id).forEach(o => add(m, m.rounds[o.ri], o, true));
    });
    return list;
  }
  let fresh = [];
  const RENAMED = { 'trash:플라스틱 물병': 'trash:물이 든 페트병', 'digital:다 본 긴 동영상': 'digital:학예회 영상', 'digital:친구와 웃으며 찍은 조금 흐린 사진': 'digital:친구와 웃으며 찍은 선명한 사진' }; // 이름이 바뀐 물건은 모은 기록을 이어 줘요
  const got = () => { const d = save.dex || (save.dex = {}); Object.keys(RENAMED).forEach(k => { if (d[k]) { d[RENAMED[k]] = 1; delete d[k]; } }); return d; };
  window.DEX = {
    RARE, catalog,
    count: () => catalog().filter(x => got()[x.key]).length,
    reset() { fresh = []; },
    add(mid, name) {
      const x = catalog().find(v => v.key === mid + ':' + name);
      if (!x || got()[x.key]) return false;
      got()[x.key] = 1; fresh.push(x); store(); return true;
    },
    freshHtml() {
      if (!fresh.length) return '';
      const some = fresh.slice(0, 5).map(x => `${icon(x.e)} ${esc(x.n)}`).join(', ');
      return `<p class="r-gift dex">📖 도감에 ${fresh.length}개 새로 등록! <small>${some}${fresh.length > 5 ? ' …' : ''}</small></p>`;
    },
    show(tab) {
      cur = null;
      const all = catalog(), ms = MISSIONS.filter(m => m.type === 'sort');
      tab = tab || ms[0].id;
      const here = all.filter(x => x.mid === tab), have = x => !!got()[x.key];
      screen('dex', `<div class="dex-head"><button class="btn alt" id="back">← 방으로</button><h2>📖 정리 도감 <small>${DEX.count()}/${all.length}</small></h2></div>
        <div class="dex-tabs">${ms.map(m => { const l = all.filter(x => x.mid === m.id); return `<button class="dex-tab${m.id === tab ? ' on' : ''}" data-t="${m.id}">${m.icon} ${esc(m.short)} <small>${l.filter(have).length}/${l.length}</small></button>`; }).join('')}</div>
        <div class="dex-info" id="info">물건을 누르면 정리 방법이 나와요. ❔는 아직 정리해 보지 않은 물건, ⭐는 타임어택이나 태블릿에 드물게 나오는 물건이에요.</div>
        <div class="dex-grid">${here.map((x, i) => `<button class="dex-item${have(x) ? '' : ' no'}${x.rare ? ' rare' : ''}" data-i="${i}"><span class="ce">${have(x) ? icon(x.e) : '❔'}</span><span class="cn">${have(x) ? esc(x.n) : '???'}</span></button>`).join('')}</div>`);
      $('#back').onclick = () => { SFX.tap(); showHub(); };
      $('.dex-tabs').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) { SFX.tap(); DEX.show(b.dataset.t); } });
      $('.dex-grid').addEventListener('click', e => {
        const b = e.target.closest('[data-i]'); if (!b) return;
        const x = here[+b.dataset.i], info = $('#info'); SFX.tap();
        $$('.dex-item.sel').forEach(o => o.classList.remove('sel')); b.classList.add('sel');
        info.innerHTML = have(x) ? `<b>${icon(x.e)} ${esc(x.n)}</b> → ${esc(x.zone)}<br>${esc(x.tip)}` : x.rare ? '⭐ 대청소 타임어택에서 아주 가끔 나오는 물건이에요.' : '아직 만나지 못했어요. 미션이나 타임어택에서 제대로 정리하면 등록돼요.';
      });
    }
  };
})();

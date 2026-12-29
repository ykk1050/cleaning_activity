'use strict';
/* 정리 동아리 「제자리」의 의뢰: 의뢰인, 편지, 방 배치, 할 일, 게시판·결과 화면.
   물건의 모양·손질·설명은 연습 미션(data.js, r3d-scenes.js)의 것을 그대로 가져다 써요. 방을 움직이는 코드는 r3d-job.js에 있어요.
   zones: [칸 이름, '미션/단계/칸', x, z, 덧씌울 값]   items: [미션, 물건 이름, 놓을 칸, 덧씌울 값]
   say: 물건을 들었을 때 의뢰인이 들려주는 말   dust: [x, y, z]   stains·piles: [x, z] */
const JOBS = [
  {
    id: 'harin', e: '👧', who: '하린', role: '전학 온 친구', title: '이삿짐이 그대로인 방',
    look: { hair: '#2f2320', style: 'tail', top: '#8f6be8', trim: '#ffffff', pants: '#5b6b7d' },
    letter: '지난주에 이사 왔어. 상자를 아직 다 못 풀어서 잘 자리도 없어. 이번 주말에 새 친구들을 집에 부르고 싶은데, 도와줄 수 있을까?',
    hello: '와 줘서 고마워! 상자 때문에 발 디딜 틈도 없지?',
    thanks: '이제 진짜 내 방 같아! 친구들한테 바로 연락해야지.',
    gift: { e: '📕', n: '하린이가 준 동화책' },
    areas: [{
      room: { floor: '#e6c493', line: '#cda66e', wall: '#cfe9ff', wall2: '#e2f2ff', base: '#7fb3e0', rug: ['#ffe08a', '#fff3c4'] }, win: 1.65,
      zones: [['bed', 'room/0/bed', -4.5, -3.1], ['book', 'desk/0/book', -1.3, -4.5], ['toy', 'room/0/toy', 4.4, -4.2], ['paper', 'trash/1/paper', 5.0, -1.6], ['vinyl', 'trash/1/vinyl', 5.0, 1.2]],
      items: [
        ['trash', '테이프 붙은 택배 상자', 'paper'], ['trash', '신발 택배 상자', 'paper'], ['trash', '비닐봉지', 'vinyl'],
        ['desk', '동화책', 'book', { say: '한글을 처음 뗀 책이야. 그래서 못 버리겠어.' }], ['desk', '위인전', 'book'],
        ['room', '곰 인형', 'toy', { say: '네 살 때부터 이사 갈 때마다 같이 다닌 인형이야.' }], ['room', '레고 블록 한 줌', 'toy'], ['room', '구겨진 이불', 'bed']
      ],
      dust: [[-1.3, 1.9, -4.7]], stains: [[-0.8, 1.2], [2.4, 2.4]], piles: [[0.4, -1.4], [-1.9, 3.0]]
    }]
  },
  {
    id: 'granny', e: '👵', who: '할머니', role: '아래층 이웃', title: '할머니의 겨울 옷장',
    look: { hair: '#d9d6d0', style: 'bun', top: '#c2557c', trim: '#ffe3ea', pants: '#6b5b7a', glasses: 1 },
    letter: '허리를 다쳐서 높은 곳에 손이 안 닿는단다. 겨울인데 아직 여름옷이 앞에 나와 있어서 날마다 불편하구나. 지금 입을 옷을 꺼내기 쉬운 곳에 두고 싶단다.',
    hello: '어서 오렴. 지금은 겨울이니, 겨울옷을 손 닿는 곳에 부탁하마.',
    thanks: '까치발을 안 들어도 목도리가 손에 잡히는구나. 정말 고맙다.',
    gift: { e: '📗', n: '할머니가 준 요리책' },
    areas: [{
      season: 'winter',
      room: { floor: '#e9c79c', line: '#d3a872', wall: '#ffe3ea', wall2: '#fff0f3', base: '#e6a4b6', rug: ['#cfe9ff', '#e6f4ff'] }, win: 1.85,
      zones: [
        ['top', 'closet/0/top', -4.7, -4.4, { desc: '계절이 지난 옷 (여름옷)' }], ['hang', 'closet/0/hang', -1.65, -4.45], ['fold', 'closet/0/fold', 1.85, -4.45],
        ['wash', 'closet/1/wash', 4.8, -4.3], ['box', 'closet/0/box', 5.0, -1.6], ['mend', 'closet/1/mend', 5.0, 1.2]
      ],
      items: [
        ['closet', '두꺼운 겨울 패딩', 'hang', { hint: '겨울에 자주 입는 겉옷이에요', tip: '겉옷은 옷걸이에 걸어 보관해요. 겨울에 자주 입으니 손이 닿기 쉬운 곳이에요.' }],
        ['closet', '털목도리', 'fold', { hint: '겨울에 자주 써요. 꺼내기 쉬운 선반에 개어 두어요', tip: '지금 자주 쓰는 물건은 손이 닿기 쉬운 곳에 두어요.', say: '돌아가신 할아버지가 떠 준 목도리란다. 솜씨가 좋았지.' }],
        ['closet', '얇은 여름 겉옷', 'top', { hint: '지금은 겨울! 계절이 지난 옷이에요', tip: '계절이 지난 옷은 옷장의 위쪽이나 보관함에 보관해요.' }],
        ['closet', '하늘하늘 원피스', 'top', { n: '여름 원피스', hint: '지금은 겨울! 계절이 지난 옷이에요', tip: '계절이 지난 옷은 위쪽에 두었다가 여름에 다시 꺼내요.', say: '손녀 졸업식 때 입었던 옷이란다. 여름에 또 입어야지.' }],
        ['closet', '잘 늘어나는 니트 조끼', 'fold'], ['closet', '짝 맞는 새 양말', 'box'], ['closet', '단추가 떨어진 셔츠', 'mend'], ['closet', '얼룩 묻은 티셔츠', 'wash'],
        ['closet', '방충제', 'top', { also: ['hang', 'fold', 'box'], hint: '옷을 보관하는 곳에 함께 넣어요' }],
        ['closet', '제습제', 'top', { also: ['hang', 'fold', 'box'], hint: '옷을 보관하는 곳에 함께 넣어요' }]
      ],
      dust: [[2.5, 1.5, -4.6], [4.8, 1.6, -4.5]], stains: [[-1.6, 1.0]], piles: [[0.6, -2.2], [-0.4, 3.0]]
    }]
  },
  {
    id: 'teacher', e: '🧑‍🏫', who: '선생님', role: '우리 학교 선생님', title: '학예회가 끝난 교실',
    look: { hair: '#4a3020', top: '#3bb8a5', trim: '#ffffff', pants: '#3b4a5a', glasses: 1 },
    letter: '학예회는 정말 멋졌어요. 그런데 무대 뒤로 쓰던 교실이 이 모양이네요. 월요일 첫 시간이 미술이라, 그 전에 재료를 찾을 수 있게 정리해야 해요.',
    hello: '재료는 쓰임이 같은 것끼리 모으면 다음 시간에 찾기 쉬워요.',
    thanks: '어디에 무엇이 있는지 한눈에 보이네요. 월요일 미술 시간이 기다려져요!',
    gift: { e: '🖍️', n: '선생님이 준 크레파스' },
    areas: [{
      room: { floor: '#d8c3a0', line: '#c0a67c', wall: '#e3f1e0', wall2: '#eef7ec', base: '#8fbf8a', rug: null }, win: -1.6,
      zones: [
        ['art', 'desk/1/art', -4.8, -4.4], ['tool', 'desk/1/tool', -2.7, -4.4, { slots: [[-0.35, 0.68, 0], [0.25, 0.68, 0.05]] }], ['file', 'desk/0/file', -0.4, -4.4], ['low', 'desk/0/low', 2.2, -4.45],
        ['vinyl', 'trash/1/vinyl', 4.9, -4.2], ['can', 'trash/1/can', 5.0, -1.6], ['pla', 'trash/1/pla', 5.0, 1.2]
      ],
      items: [
        ['desk', '크레파스', 'art'], ['desk', '사인펜', 'art', { say: '무대 간판 글씨를 이걸로 썼어요. 두 통이나 썼지요.' }], ['desk', '그림 붓', 'art'], ['desk', '가위', 'tool'], ['desk', '투명 자', 'tool'],
        ['desk', '가정 통신문', 'file', { say: '아, 그걸 한참 찾았어요!' }], ['desk', '무거운 백과사전', 'low'],
        ['trash', '음료수 캔', 'can'], ['trash', '탄산 페트병', 'pla'], ['trash', '과자 봉지', 'vinyl']
      ],
      props: [['desk', -4.6, -1.3]],
      dust: [[2.2, 2.1, -4.7], [-4.6, 1.4, -1.4]], stains: [[2.6, 1.6], [-2.3, -1.2]], piles: [[-2.0, 2.6], [1.5, -1.8], [1.4, 3.4]]
    }]
  },
  {
    id: 'camper', e: '🧔', who: '옆집 아저씨', role: '캠핑을 좋아하는 이웃', title: '캠핑에서 돌아온 마당',
    look: { hair: '#3a2a1c', beard: 1, top: '#e8635a', trim: '#ffd24a', pants: '#6b5a3c' },
    letter: '어젯밤에 캠핑에서 돌아왔는데 비까지 만났지 뭐니. 짐과 쓰레기를 마당에 부려 놓고 쓰러져 잤단다. 오늘이 분리배출하는 날인데 어디서부터 손대야 할지 모르겠구나!',
    hello: '부탄가스는 꼭 바깥에서 빼야 한다더라. 마당이라 다행이지!',
    thanks: '수거차가 오기 전에 끝났구나! 다음 캠핑 때는 나도 이렇게 나눠 버릴게.',
    gift: { e: '☂️', n: '아저씨가 준 우산' },
    areas: [{
      room: { floor: '#cdd8b8', line: null, outdoor: true, rug: null }, view: { clear: '#d8f1ff', ground: '#9aa3ad' }, outdoor: true,
      zones: [
        ['gen', 'trash/0/gen', -4.6, -4.0], ['food', 'trash/0/food', -2.3, -4.2], ['can', 'trash/1/can', -0.3, -4.3], ['glass', 'trash/1/glass', 1.7, -4.3], ['pla', 'trash/1/pla', 3.7, -4.3],
        ['umb', 'room/0/umb', 5.4, -2.4], ['wash', 'room/0/wash', 5.0, 0.5]
      ],
      items: [
        ['trash', '부탄가스 캔', 'can'], ['trash', '참치 캔', 'can'], ['trash', '잼 유리병', 'glass', { say: '우리 어머니가 만든 딸기잼이야. 아껴 먹었는데 벌써 비었네.' }], ['trash', '물이 든 페트병', 'pla'],
        ['trash', '남은 밥과 반찬', 'food'], ['trash', '바나나 껍질', 'food'], ['trash', '조개껍데기', 'gen'], ['trash', '기름 묻은 피자 상자', 'gen'],
        ['room', '비 맞은 장우산', 'umb', { say: '새벽에 비가 쏟아져서 우산 하나로 넷이 버텼단다.' }], ['room', '땀에 젖은 티셔츠', 'wash', { n: '비에 젖은 티셔츠' }]
      ],
      dust: [], stains: [], piles: [[-2.6, -0.6], [0.6, -2.0], [2.2, 1.9], [-1.0, 3.2]], leaves: true
    }]
  },
  {
    id: 'jiu', e: '👩‍🎓', who: '지우 언니', role: '시험이 끝난 중학생', title: '시험이 끝난 공부방',
    look: { hair: '#1f1a1a', style: 'long', top: '#4a90d9', trim: '#ffffff', pants: '#2f3a55', glasses: 1 },
    letter: '드디어 시험이 끝났어! 석 달 동안 책상을 한 번도 안 치웠더니 지우개 하나 찾는 데 십 분이 걸려. 필요한 것과 다 쓴 것을 나누고 싶어.',
    hello: '다 쓴 건 보내 주고, 날마다 쓰는 건 바로 손 닿는 데 두고 싶어.',
    thanks: '책상이 이렇게 넓었나? 오늘은 여기서 만화책이나 실컷 볼래!',
    gift: { e: '📚', n: '지우 언니가 준 백과사전' },
    areas: [{
      room: { floor: '#dcc39a', line: '#c4a777', wall: '#e3d6ff', wall2: '#efe6ff', base: '#a68ce0', rug: ['#c6aef5', '#e6dcff'] }, win: 1.9,
      zones: [
        ['book', 'desk/0/book', -4.9, -4.5], ['note', 'desk/0/note', -2.8, -4.5], ['file', 'desk/0/file', -0.5, -4.4, { desc: '다시 볼 낱장 프린트물' }], ['pen', 'desk/1/pen', 1.9, -4.4], ['hand', 'desk/1/hand', 4.6, -4.1],
        ['paper', 'trash/1/paper', 5.0, -1.5, { desc: '다 쓴 종이와 공책' }], ['gen', 'trash/1/gen', 5.0, 1.3, { desc: '재활용이 안 되는 것' }]
      ],
      items: [
        ['desk', '과학 만화책', 'book', { say: '시험 끝나면 보려고 석 달을 참았어.' }], ['desk', '요리책', 'book'], ['desk', '일기장', 'note'], ['desk', '영어 공책', 'note', { n: '아직 쓰는 영어 공책' }],
        ['desk', '수학 학습지', 'file', { n: '다시 볼 수학 학습지' }], ['desk', '연필', 'pen'], ['desk', '볼펜', 'pen'], ['desk', '날마다 쓰는 알림장', 'hand'], ['desk', '날마다 메는 책가방', 'hand'],
        ['trash', '스프링 공책', 'paper', { n: '다 쓴 스프링 공책', hint: '빈 쪽이 없는 다 쓴 공책이에요', say: '빈 쪽이 하나도 없지? 이만큼 풀었다니까!' }], ['trash', '영수증', 'gen']
      ],
      dust: [[-4.9, 1.9, -4.7], [-2.8, 1.9, -4.7]], stains: [[0.9, 1.0]], piles: [[-1.6, -1.8], [1.6, 3.2]]
    }]
  },
  {
    id: 'twins', e: '👨‍👧‍👦', who: '쌍둥이 아빠', role: '윗집 이웃', title: '쌍둥이네 놀이방',
    look: { hair: '#4a3020', top: '#ffffff', trim: '#4a90d9', pants: '#5b6b7d', apron: '#6dbb72' },
    letter: '쌍둥이가 놀고 나면 방에 태풍이 지나간 것 같아요. 치우라고 하면 둘 다 어디에 둘지 모르겠대요. 아이들이 혼자서도 정리할 수 있게 제자리를 정해 주세요.',
    hello: '어젯밤에 비가 와서 우산도 그대로예요. 부끄럽네요, 하하.',
    thanks: '제자리가 생기니까 둘이 알아서 갖다 놓네요. 저도 드디어 앉아 봅니다.',
    gift: { e: '🧸', n: '쌍둥이가 준 인형' },
    areas: [{
      room: { floor: '#e3b77f', wall: '#fff0b8', wall2: '#fff7d6', base: '#e8b84a', rug: ['#a8e0b0', '#d6f3da'] }, win: 1.3,
      zones: [['bed', 'room/0/bed', -4.5, -3.1], ['toy', 'room/0/toy', -1.4, -4.2], ['umb', 'room/0/umb', 0.9, -4.4], ['make', 'room/0/make', 3.2, -4.3], ['wash', 'room/0/wash', 5.2, -2.3], ['spec', 'trash/0/spec', 4.8, 0.9]],
      items: [
        ['room', '굴러다니는 인형', 'toy', { say: '하나를 두고 둘이 싸우다가, 이제는 요일을 정해서 데리고 자요.' }], ['room', '퍼즐 조각', 'toy', { say: '한 조각이 없다고 어제 울었는데, 거기 있었군요!' }], ['room', '흙 묻은 축구공', 'toy'],
        ['room', '구겨진 담요', 'bed'], ['room', '젖은 우산', 'umb'], ['room', '벗어 둔 양말', 'wash'], ['room', '땀에 젖은 체육복', 'wash'],
        ['room', '튼튼한 빈 상자', 'make'], ['room', '다 쓴 휴지 심', 'make'], ['trash', '다 쓴 건전지', 'spec'], ['trash', '다 쓴 형광등', 'spec']
      ],
      dust: [[2.6, 1.0, -4.5], [-4.5, 1.4, -4.9]], stains: [[-0.9, 0.6], [2.2, 2.6]], piles: [[1.0, -1.6], [-1.8, 3.2], [3.4, 3.3]]
    }]
  },
  {
    id: 'library', big: true, e: '🏛️', who: '마을 이장님', role: '우리 마을', title: '마을 도서관 되살리기',
    look: { hair: '#8d8a84', top: '#6a8f5a', trim: '#ffffff', pants: '#5b4a3a' },
    letter: '십 년 동안 문을 닫았던 마을 도서관을 다시 열기로 했습니다. 큰일이라 망설였는데, 여러분이 도와준 이웃들이 입을 모아 「제자리」를 추천하더군요. 창고를 비우고 열람실을 채워 주세요. 이웃들도 책과 물건을 들고 오겠답니다.',
    hello: '먼저 창고부터 비워 봅시다. 십 년 묵은 짐이라 먼지가 대단해요.',
    thanks: '불이 다시 켜졌군요. 오늘부터 이곳은 여러분의 도서관이기도 합니다.',
    areas: [{
      name: '1. 창고 비우기',
      room: { floor: '#b9a68a', line: '#a18d70', wall: '#d9d0c0', wall2: '#e3dccf', base: '#9a8a70', rug: null }, view: { light: 1.7, clear: '#e6d9c2' }, win: 1.3,
      zones: [['paper', 'trash/1/paper', -4.8, -4.3], ['vinyl', 'trash/1/vinyl', -2.7, -4.3], ['gen', 'trash/0/gen', 3.6, -4.1], ['spec', 'trash/0/spec', 4.8, -1.2]],
      items: [
        ['trash', '테이프 붙은 택배 상자', 'paper'], ['trash', '신발 택배 상자', 'paper', { n: '오래된 택배 상자' }], ['trash', '스프링 공책', 'paper', { n: '다 쓴 스프링 공책', say: '옛날 대출 기록이군요. 새 컴퓨터에 다 옮겨 두었습니다.' }],
        ['trash', '비닐봉지', 'vinyl'], ['trash', '깨진 거울', 'gen'], ['trash', '영수증', 'gen'], ['trash', '고장 난 형광등', 'spec'], ['trash', '다 쓴 건전지', 'spec', { say: '벽시계 건전지네요. 시계가 세 시에 멈춰 있었지요.' }]
      ],
      props: [['desk', 0.4, -4.35]],
      dust: [[0.4, 1.4, -4.4], [-4.8, 1.1, -4.5], [1.3, 2.9, -5.0]], stains: [[-1.5, 0.8], [1.9, 2.3], [2.4, -0.4]], piles: [[-2.2, -1.2], [0.2, 3.2], [-0.6, -1.8]]
    }, {
      name: '2. 열람실 채우기', guests: true,
      room: { floor: '#e3b77f', wall: '#fff3dc', wall2: '#fff8ea', base: '#c98a55', rug: ['#a8d8ff', '#d6eeff'] }, win: 5.0,
      hello: '이웃들이 모두 왔어요! 저마다 도서관에 두고 싶은 것을 하나씩 들고 왔답니다.',
      zones: [['book', 'desk/0/book', -4.9, -4.5, { slots: [[-0.66, 0.9, 0.05], [-0.42, 0.9, 0.05], [-0.18, 0.9, 0.05], [0.06, 0.9, 0.05]] }], ['file', 'desk/0/file', -2.6, -4.4], ['low', 'desk/0/low', -0.2, -4.45], ['art', 'desk/1/art', 2.0, -4.4], ['toy', 'room/0/toy', 4.5, -4.2, { name: '인형 상자', desc: '읽어 주기 놀이에 쓸 인형' }], ['umb', 'room/0/umb', 5.4, -2.0, { desc: '비 오는 날 빌려주는 우산' }]],
      items: [
        ['desk', '동화책', 'book', { n: '하린이의 동화책', from: 'harin', say: '내가 한글을 뗀 책이야. 다른 아이도 이걸로 배우면 좋겠어.' }],
        ['desk', '요리책', 'book', { n: '할머니의 요리책', from: 'granny', say: '할아버지가 좋아하던 음식이 다 들어 있단다. 여럿이 보면 더 좋지.' }],
        ['desk', '크레파스', 'art', { n: '선생님의 크레파스', from: 'teacher', say: '도서관에서도 그림을 그릴 수 있게 새것으로 가져왔어요.' }],
        ['room', '마른 접이우산', 'umb', { n: '아저씨의 우산', from: 'camper', say: '비 오는 날 누구든 빌려 가라고 말려서 가져왔단다.' }],
        ['desk', '무거운 백과사전', 'low', { n: '지우 언니의 백과사전', from: 'jiu', say: '시험 때마다 나를 구해 준 책이야. 무거우니까 조심해!' }],
        ['room', '굴러다니는 인형', 'toy', { n: '쌍둥이의 인형', from: 'twins', say: '둘이 의논해서 정했대요. 이제 요일을 안 나눠도 된다나요.' }],
        ['desk', '과학 만화책', 'book'], ['desk', '알림 프린트', 'file', { n: '도서관 이용 안내문' }], ['desk', '색연필', 'art']
      ],
      dust: [[-0.2, 2.1, -4.7]], stains: [[-1.2, 1.0]], piles: [[-0.4, -1.6]]
    }],
    ask: [
      ['harin', '택배 상자는 테이프를 붙인 채로 버려도 된다.'], ['granny', '방충제와 제습제는 벌레와 곰팡이를 막아 준다.'], ['teacher', '쓴 물건은 다 쓴 뒤에 제자리에 갖다 놓는다.'],
      ['camper', '부탄가스 캔은 가스가 남은 채로 버려도 된다.'], ['jiu', '자주 쓰는 물건은 손이 쉽게 닿는 곳에 둔다.'], ['twins', '젖은 우산은 접어서 바로 우산꽂이에 넣는다.']
    ]
  }
];

const JOB = (() => {
  const rec = id => (save.jobs && save.jobs[id]) || null;
  const doneCount = () => JOBS.filter(j => !j.big && rec(j.id)).length;
  const small = JOBS.filter(j => !j.big);
  // 처음에는 세 곳, 하나를 끝낼 때마다 한 곳씩 더. 도서관은 이웃 여섯 명을 모두 도운 뒤에 와요
  const open = j => !!rec(j.id) || (j.big ? doneCount() === small.length : small.indexOf(j) < doneCount() + 3);
  const by = id => JOBS.find(j => j.id === id);

  /* ----- 연습 미션의 물건·가구를 의뢰 방에 맞게 가져와요 ----- */
  function findItem(mid, n) {
    const m = MISSIONS.find(x => x.id === mid);
    for (const r of m.rounds) { const o = (r.items || []).concat(r.extra || []).find(x => x.n === n); if (o) return o; }
    if (n === '마른 접이우산') return { e: '☂️', n, tip: '마른 우산은 접어서 우산꽂이에 꽂아요.' };
    throw new Error('의뢰 물건을 못 찾음: ' + n);
  }
  function findLook(mid, n) { for (const s of R3.SCENES[mid]) if (s.look[n]) return s.look[n]; throw new Error('의뢰 물건 모양을 못 찾음: ' + n); }
  function build(job, ai) {
    const A = job.areas[ai], look = {}, places = {}, zones = A.zones.map(q => {
      const [mid, ri, zid] = q[1].split('/'), z0 = MISSIONS.find(m => m.id === mid).rounds[ri].zones.find(z => z.id === zid), p0 = R3.SCENES[mid][ri].places[zid], over = q[4] || {};
      places[q[0]] = Object.assign({}, p0, { x: q[2], z: q[3] }, over.slots ? { slots: over.slots } : {});
      return Object.assign({}, z0, { id: q[0] }, over.name ? { name: over.name } : {}, over.desc ? { desc: over.desc } : {});
    });
    const items = A.items.map(q => {
      const o = Object.assign({}, findItem(q[0], q[1]), { mid: q[0], dn: q[1], to: q[2], season: null, today: false }, q[3] || {});
      look[q[1]] = findLook(q[0], q[1]); return o;
    });
    return { A, round: { name: A.name || job.title, zones, items, season: A.season }, places, look };
  }

  /* ----- 화면: 게시판 → 편지 → 방 → 결과 ----- */
  const pics = {};
  const face = j => { if (pics[j.id] == null) pics[j.id] = R3.ok() ? R3.portrait(j.look) : ''; return pics[j.id] ? `<img class="jb-face" src="${pics[j.id]}" alt="">` : `<span class="jb-face">${j.e}</span>`; };
  function board() {
    cur = null;
    const n = doneCount();
    screen('board', `<header class="jb-head"><div><h1>📋 의뢰 게시판</h1><p>정리 동아리 「제자리」 · 도와준 이웃 ${n}/${small.length}</p></div>
        <div class="hb"><button class="btn alt" id="prac">🏠 나의 방 (연습)</button><button class="ibtn" id="opt" aria-label="설정">⚙</button></div></header>
      <p class="jb-note hide" id="jbn"></p>
      <div class="jb-grid">${JOBS.map(j => {
        const r = rec(j.id), o = open(j);
        return `<button class="jb-card${j.big ? ' big' : ''}${r ? ' done' : ''}${o ? '' : ' lock'}" data-j="${j.id}"><i class="pin"></i>${face(j)}<span class="jb-t"><b>${o ? esc(j.title) : j.big ? '아직 오지 않은 큰 의뢰' : '아직 오지 않은 의뢰'}</b><small>${o ? esc(j.who) + ' · ' + esc(j.role) : j.big ? '이웃 여섯 명을 모두 도우면 와요' : '다른 의뢰를 끝내면 와요'}</small>${r ? `<em>${starText(r.stars)}</em>${j.gift ? `<small class="gift">🎁 ${j.gift.e} ${esc(j.gift.n)}</small>` : ''}` : o ? '<em class="new">새 의뢰</em>' : ''}</span></button>`;
      }).join('')}</div>`);
    const note = t => { const e = $('#jbn'); e.textContent = t; e.classList.remove('hide', 'flash'); void e.offsetWidth; e.classList.add('flash'); };
    $('#prac').onclick = () => { SFX.tap(); showHub(); };
    $('#opt').onclick = () => { SFX.tap(); openMenu('hub'); };
    $('.jb-grid').addEventListener('click', e => {
      const b = e.target.closest('[data-j]'); if (!b) return; const j = by(b.dataset.j);
      if (!open(j)) { SFX.bad(); return note(j.big ? `🔒 이웃 여섯 명을 모두 도우면 큰 의뢰가 와요. (지금 ${n}명)` : '🔒 다른 의뢰를 하나 더 끝내면 새 편지가 와요.'); }
      if (!R3.ok()) { SFX.bad(); return note('이 기기에서는 입체 방이 열리지 않아요. 「나의 방 (연습)」에서 정리 연습을 할 수 있어요.'); }
      SFX.tap(); letter(j);
    });
  }
  function chores(j) {
    const c = [];
    if (j.areas.some(a => a.win != null)) c.push('🪟 창문 열기');
    c.push(`📦 물건 정리 ${j.areas.reduce((s, a) => s + a.items.length, 0)}개`);
    if (j.areas.some(a => a.dust.length)) c.push('🪶 먼지 떨기');
    c.push(j.areas.some(a => a.leaves) ? '🧹 낙엽 쓸기' : '🧹 바닥 쓸기');
    if (j.areas.some(a => a.stains.length)) c.push('🧽 얼룩 닦기');
    c.push('🧰 도구 정리'); return c;
  }
  function letter(j) {
    screen('intro', `<div class="card-big jb-letter"><div class="ib-head">${face(j)}<div><h2>${esc(j.title)}</h2><p>${esc(j.who)} · ${esc(j.role)}</p></div></div>
      <p class="jb-text">${esc(j.letter)}</p>
      <div class="jb-chores">${chores(j).map(c => `<span>${c}</span>`).join('')}</div>
      <p class="jb-tip">순서는 마음대로 정해도 돼요. 다만 순서에 따라 일이 줄기도 하고 늘기도 해요.</p>
      <div class="row"><button class="btn alt" id="back">← 게시판으로</button><button class="btn big" id="go">의뢰 맡기</button></div></div>`);
    $('#back').onclick = () => { SFX.tap(); board(); };
    $('#go').onclick = () => { SFX.tap(); start(j); };
  }
  function start(j) {
    DEX.reset();
    const m = { id: 'job', type: 'job', title: j.title, job: j };
    const st = { m, ri: 0, score: 0, combo: 0, maxCombo: 0, mistakes: 0, log: { air: 0, redo: 0, left: 0 }, shots: [] };
    cur = { m, st }; area(st);
  }
  function area(st) {
    const j = st.m.job, b = build(j, st.ri), A = b.A;
    st.job = {
      round: b.round,
      scene: Object.assign({ view: A.view || {}, places: b.places, look: b.look, bunnies: false }, R3.jobRoom(A)),
      attach: ctx => R3.jobAttach(ctx, j, A, st, () => { if (st.ri < j.areas.length - 1) { st.ri++; area(st); } else result(st); })
    };
    R3.sortRound(st);
  }
  function result(st) {
    const j = st.m.job, L = st.log, full = L.left === 0;
    const stars = full && !L.air && st.mistakes <= 2 ? 3 : (full || L.left <= 10) && st.mistakes <= 6 ? 2 : 1;
    const old = rec(j.id), first = !old, before = JOBS.filter(open).length;
    save.jobs = save.jobs || {}; save.jobs[j.id] = { stars: Math.max(stars, old ? old.stars : 0), score: Math.max(st.score, old ? old.score : 0) }; store();
    const fresh = JOBS.filter(open).length > before, s = st.shots[st.shots.length - 1] || {};
    // 의뢰인의 뒷이야기: 내가 고른 순서가 어떤 결과로 돌아왔는지 알려 줘요
    const notes = [];
    if (L.left) notes.push(`조금 남기고 마쳤어요. 남은 일 ${L.left}%`);
    if (L.air) notes.push('창문을 닫은 채 먼지를 떨어서 방에 먼지가 자욱했어요. 창문부터 열면 좋아요.');
    if (L.redo) notes.push('바닥을 쓴 다음에 먼지를 떨어서 다시 쓸어야 했어요. 높은 곳부터, 바닥은 나중에!');
    if (!notes.length) notes.push('일하는 순서도 훌륭했어요. 두 번 일한 곳이 하나도 없어요!');
    SFX.win();
    screen('result', `<div class="card-big res jb-res"><h2>${j.big ? '도서관이 다시 열렸어요! 🎉' : '의뢰를 마쳤어요!'}</h2>
      ${s.a && s.b ? `<div class="jb-ba"><figure><img src="${s.a}" alt="정리하기 전 방"><figcaption>전</figcaption></figure><figure><img src="${s.b}" alt="정리한 뒤 방"><figcaption class="on">후</figcaption></figure></div>` : ''}
      <div class="bigstars">${[0, 1, 2].map(i => `<span class="${i < stars ? 'on' : ''}" style="animation-delay:${i * 0.22}s">★</span>`).join('')}</div>
      <p class="jb-thx">${face(j)}<span><b>${esc(j.who)}</b> 「${esc(L.left > 5 ? '고마워요! 남은 곳은 제가 마저 해 볼게요.' : j.thanks)}」</span></p>
      ${first && j.gift ? `<p class="r-gift">🎁 ${j.gift.e} ${esc(j.gift.n)}</p>` : ''}
      ${first && fresh ? `<p class="r-gift">📬 게시판에 새 의뢰가 왔어요!</p>` : ''}
      ${first && j.big ? '<p class="r-gift">🎨 새 벽지 「황금」이 열렸어요! (나의 방 → 🎨)</p>' : ''}
      <p class="r-line">점수 <b>${st.score}</b> · 잘못 놓은 물건 ${st.mistakes}번 · 가장 긴 연속 ${st.maxCombo}번</p>
      <ul class="rules small">${notes.map(t => `<li>${t}</li>`).join('')}</ul>${DEX.freshHtml()}
      <div class="row"><button class="btn alt" id="again">↻ 다시 하기</button><button class="btn big" id="home">📋 게시판으로</button></div></div>`);
    confetti();
    $('#again').onclick = () => { SFX.tap(); start(j); };
    $('#home').onclick = () => { SFX.tap(); board(); };
  }
  return { board, letter, start, open, rec, by, build, doneCount, face };
})();
const showBoard = () => JOB.board();

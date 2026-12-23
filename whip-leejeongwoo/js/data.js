/* 이정우 문명 타이쿤 — 게임 데이터. 수치는 balance.js에 있다. */
export const NAME = '이정우';

export const ERAS = [
  { id: 'stone', name: '석기시대' }, { id: 'farm', name: '농경시대' }, { id: 'bronze', name: '청동기시대' },
  { id: 'medieval', name: '중세시대' }, { id: 'industry', name: '산업시대' }, { id: 'modern', name: '현대' }, { id: 'space', name: '우주시대' },
];
export const GALAXY_FROM = ERAS.length;                     // gen 7 = 은하 문명 1기
export const galaxyNo = gen => gen - GALAXY_FROM + 1;       // 1 이상이면 은하 단계
export const eraName = gen => gen < GALAXY_FROM ? ERAS[gen].name : `은하 문명 ${galaxyNo(gen)}기`;

export const JOBS = { food: '식량', craft: '제작', study: '연구', art: '문화' };

/* id는 저장에 쓰이므로 바꾸지 않는다 */
const S = (id, era, job, name, line) => ({ id, era, job, name, line });
export const SPECIES = [
  S('berry', 0, 'food', '열매', '이 열매 먹어도 되는 거 맞지?'), S('axe', 0, 'craft', '돌도끼', '돌은 거짓말 안 해.'),
  S('fire', 0, 'study', '불씨', '불 내가 발견함. 진짜임.'), S('mural', 0, 'art', '벽화', '이거 소 아니고 나야.'),
  S('farmer', 1, 'food', '농부', '비 오면 쉬는 거 아니었어?'), S('pottery', 1, 'craft', '토기', '금 간 게 디자인이야.'),
  S('sundial', 1, 'study', '절기', '지금은 쉬는 절기야.'), S('drum', 1, 'art', '풍물', '덩기덕 쿵더러러러!'),
  S('fisher', 2, 'food', '어부', '이만한 거 놓쳤다니까?'), S('smith', 2, 'craft', '대장장이', '두드리면 다 돼.'),
  S('astro', 2, 'study', '점성술', '별이 오늘은 쉬래.'), S('shaman', 2, 'art', '제사장', '하늘이시여, 간식을…'),
  S('baker', 3, 'food', '빵집', '한 입만 먹고 할게.'), S('mason', 3, 'craft', '석공', '벽돌은 쌓는 맛이지.'),
  S('alchemy', 3, 'study', '연금술', '금은 다음 주에 나와.'), S('knight', 3, 'art', '기사', '말은 어디 갔지?'),
  S('canner', 4, 'food', '통조림', '유통기한은 마음에 달렸어.'), S('steam', 4, 'craft', '증기기관', '칙칙폭폭! 퇴근!'),
  S('inventor', 4, 'study', '발명가', '전구 켜진 거 보이지?'), S('news', 4, 'art', '신문팔이', '호외요! 나 배고프대요!'),
  S('rider', 5, 'food', '배달', '문 앞에 두고 갈게요.'), S('welder', 5, 'craft', '용접공', '눈 부시니까 안경 썼지.'),
  S('overtime', 5, 'study', '야근', '커피가 몸에 흐른다.'), S('idol', 5, 'art', '아이돌', '여러분 사랑해요! 찰싹!'),
  S('sprout', 6, 'food', '우주 농부', '무중력 상추 드실 분?'), S('robot', 6, 'craft', '로봇 정비', '로봇도 쉬던데 나는?'),
  S('cosmo', 6, 'study', '우주인', '여기선 채찍 소리 안 들려.'), S('dj', 6, 'art', '은하 DJ', '드랍 더 블랙홀!'),
];
export const SP = Object.fromEntries(SPECIES.map(s => [s.id, s]));

export const GRADES = ['일반', '희귀', '영웅', '전설', '신화'];
export const GRADE_COLORS = ['#9aa5b1', '#4dabf7', '#b06cff', '#ffb020', '#ff5c8a'];
export const COLORS = { none: '', gold: '황금', diamond: '다이아', rainbow: '무지개' };
export const COLOR_KEYS = ['none', 'gold', 'diamond', 'rainbow'];
export const SIZES = ['보통', '대형', '특대', '자이언트', '타이탄'];
export const SIZE_SCALE = [1, 1.25, 1.5, 2, 2.6];
export const GIANT = 3;                                     // 이 크기부터 전용 연출

export const ZONES = ['풀밭', '숲', '언덕', '협곡', '신비의 땅'];

export const WORKPLACES = [
  { id: 'farm', name: '농장', job: 'food', era: 0, icon: '🌾', fx: '도시락을 만들고 딴짓이 덜 일어나요',
    names: ['채집터', '논밭', '포도밭', '장원 농장', '기계 농장', '스마트팜', '수경 농장', '은하 농원'] },
  { id: 'workshop', name: '공방', job: 'craft', era: 0, icon: '🔨', fx: '강화 비용 할인',
    names: ['석기 공방', '목공방', '주조소', '대장간', '공장', '자동차 공장', '로봇 공장', '별 제작소'] },
  { id: 'fishing', name: '낚시터', job: 'food', era: 1, icon: '🎣', fx: '도시락을 만들고 가끔 대어를 낚아요',
    names: ['낚시터', '나루터', '부두', '항구', '마리나', '우주 양식장', '별고기 낚시터'] },
  { id: 'plaza', name: '광장', job: 'art', era: 1, icon: '📣', fx: '딴짓 잡기 보너스',
    names: ['마을 마당', '아고라', '장터 광장', '시민 광장', '미디어 광장', '홀로그램 광장', '은하 광장'] },
  { id: 'mine', name: '광산', job: 'craft', era: 2, icon: '⛏️', fx: '많이 벌지만 딴짓이 잦아요',
    names: ['구리 광산', '은광', '탄광', '중장비 광산', '소행성 광산', '별 광산'] },
  { id: 'lab', name: '연구소', job: 'study', era: 2, icon: '🔬', fx: '도시 전체 생산량',
    names: ['현자의 집', '연금술방', '발명소', '연구소', '우주 연구소', '은하 연구소'] },
  { id: 'stage', name: '공연장', job: 'art', era: 3, icon: '🎭', fx: '콤보 유지 시간',
    names: ['유랑 극장', '극장', '콘서트홀', '홀로그램 공연장', '은하 공연장'] },
  { id: 'observatory', name: '천문대', job: 'study', era: 4, icon: '🔭', fx: '변이 확률',
    names: ['천문대', '전파 천문대', '궤도 관측소', '은하 관측소'] },
];
/* 받침에 맞는 조사. josa('농장') → '을' */
export const josa = (w, a = '을', b = '를') => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 ? a : b; };
export const WP = Object.fromEntries(WORKPLACES.map(w => [w.id, w]));
/* 시대에 맞는 건물 이름. names는 해금 시대부터 차례로 있고, 은하 단계는 마지막 이름을 쓴다 */
export const wpName = (type, era) => { const d = WP[type]; return d.names[Math.max(0, Math.min(d.names.length - 1, era - d.era))]; };
/* 도시 회관의 시대별 이름 */
const HALL_NAMES = ['족장 움집', '촌장댁', '대신전', '왕성', '시청', '종합 청사', '우주 본부', '은하 의회'];
export const hallName = era => HALL_NAMES[Math.min(era, HALL_NAMES.length - 1)];

export const WHIPS = [
  { id: 'vine', name: '덩굴 채찍', era: 0, color: '#4caf50', trail: '#8be78f', ability: '없음' },
  { id: 'leather', name: '가죽 채찍', era: 0, color: '#8a5a33', trail: '#d9a873', ability: '힘이 더 실려요' },
  { id: 'straw', name: '새끼줄 채찍', era: 1, color: '#e2c46c', trail: '#fff0b0', ability: '가끔 도시락을 쓰지 않아요' },
  { id: 'bronze', name: '청동 채찍', era: 2, color: '#3f9c86', trail: '#d28a4a', ability: '딴짓 잡기 보너스가 커져요' },
  { id: 'silk', name: '비단 채찍', era: 3, color: '#e8388f', trail: '#ffb3da', ability: '잘못 때려도 금방 풀려요' },
  { id: 'chain', name: '강철 체인 채찍', era: 4, color: '#a9b4c0', trail: '#eef3f8', ability: '근처에서 딴짓하는 1명도 깨워요' },
  { id: 'rubber', name: '고무 채찍', era: 4, color: '#ff8a1f', trail: '#ffc48a', ability: '가끔 튕겨서 더 먼 구역에서 뽑아요' },
  { id: 'neon', name: '네온 전기 채찍', era: 5, color: '#f4ff2b', trail: '#ffffc0', ability: '명중 후 더 오래 빨라져요' },
  { id: 'laser', name: '레이저 채찍', era: 6, color: '#ff2436', trail: '#ff8f98', ability: '색 변이 확률이 올라요' },
  { id: 'blackhole', name: '블랙홀 채찍', era: 7, color: '#14101f', trail: '#a34dff', ability: '크기 변이 확률이 오르고 가끔 2명을 뽑아요' },
];
export const WHIP = Object.fromEntries(WHIPS.map(w => [w.id, w]));

export const SLACKS = {
  nap: { icon: '💤', lines: ['5분만…', '음냐… 문명…'] },
  phone: { icon: '📱', old: '🪨', lines: ['이것만 보고', '돌판이 안 넘어가네'] },
  dance: { icon: '💃', lines: ['둠칫 둠칫', '이게 내 문명이야'] },
  chat: { icon: '💬', lines: ['아니 근데 있잖아', '어제 그거 봤어?'] },
  snack: { icon: '🍠', lines: ['한 입만', '당 떨어졌어'] },
};
export const SLACK_KEYS = Object.keys(SLACKS);
export const HIT_LINES = ['앗 따가!', '일하고 있었어!', '깜짝이야!', '넵! 갑니다!', '안경 삐뚤어졌잖아!'];
export const SULK_LINES = ['나 일했는데?!', '억울해!', '흥.', '노조 만들 거야… 농담이야'];

export const workerName = w => [
  w.gen >= GALAXY_FROM ? `은하 ${galaxyNo(w.gen)}기` : '', COLORS[w.color], w.size ? SIZES[w.size] : '', SP[w.sp].name, NAME,
].filter(Boolean).join(' ');

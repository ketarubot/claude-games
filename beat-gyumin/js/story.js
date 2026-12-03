'use strict';
/* ---------------- story ---------------- */
const CTRL_HINT = () => touchUI()
  ? '(조작) ◀ ▶ 이동, ▲ 점프, 펀치·킥으로 공격, 막기 버튼으로 방어!'
  : '(조작) ← → 이동, ↑ 점프, J 펀치, K 킥, L 막기!';
const MOVE_HINT = () => touchUI()
  ? '(팁) ◀▶을 빠르게 두 번 탭하면 대시! 맞기 직전에 막기를 누르면 퍼펙트 가드로 피해 없이 게이지가 찬다!'
  : '(팁) 방향키 두 번(또는 Shift)으로 대시! 맞기 직전에 막기를 누르면 퍼펙트 가드로 피해 없이 게이지가 찬다!';
const SPECIAL_HINT = () => touchUI()
  ? '(팁) 아래 게이지가 꽉 차면 필살 버튼으로 거대 뿅망치를 휘두를 수 있다!'
  : '(팁) 아래 게이지가 꽉 차면 I 키로 거대 뿅망치를 휘두를 수 있다!';
const PROLOGUE = [
  { who: 'nar', fb: true, text: '15년 전, 햇살 유치원.' },
  { who: 'gyumin', face: 'taunt', fb: true, text: '네 푸딩 내가 먹었지롱~ 메롱!' },
  { who: 'me', face: 'hit', fb: true, text: '내... 내 푸딩...!!' },
  { who: 'nar', fb: true, text: '그날, 양정우는 맹세했다. 규민이를 반드시 혼내주겠다고.' },
  { who: 'nar', text: '그리고 현재. 규민이는 동네를 주름잡는 조직 \'안경파\'의 보스가 되어 있었다.' },
  { who: 'nar', text: '안경파는 정우의 단골 떡볶이집까지 빼앗아 버렸는데...' },
  { who: 'me', face: 'angry', text: '규민이 이 녀석... 이번엔 푸딩으로 안 끝나!' },
  { who: 'me', face: 'normal', text: '뿅망치, 출동이다!' },
];
const STAGES = [
  { place: '뒷골목', enemy: 'chulsoo', bg: 'alley',
    pre: [
      { who: 'chulsoo', face: 'normal', text: '멈춰라! 여긴 안경파 구역이다!' },
      { who: 'me', face: 'normal', text: '규민이 어딨어?' },
      { who: 'chulsoo', face: 'taunt', text: '형님이 너 오면 혼내주랬어! 나는 안경파 막내, 철수다!' },
      { who: 'nar', text: CTRL_HINT },
      { who: 'nar', text: MOVE_HINT },
      { who: 'chulsoo', face: 'normal', text: '선글라스 쓴 나는 무적이다!' },
    ],
    post: [
      { who: 'chulsoo', face: 'hit', text: '으앙~ 형님한테 이를 거야!' },
      { who: 'me', face: 'normal', text: '이르든가. 규민이는 어딨지?' },
      { who: 'chulsoo', face: 'hit', text: '오, 오락실에 만수 형님이...' },
    ] },
  { place: '오락실', enemy: 'mansu', bg: 'arcade',
    pre: [
      { who: 'mansu', face: 'normal', text: '이 오락실은 우리 안경파가 접수했다!' },
      { who: 'me', face: 'angry', text: '내 최고 기록 지운 것도 너희냐?' },
      { who: 'mansu', face: 'normal', text: '그건... 규민 형님이 지웠다!' },
      { who: 'me', face: 'angry', text: '용서 못 해.' },
      { who: 'mansu', face: 'taunt', text: '만수 몸통박치기 맛 좀 봐라!' },
      { who: 'nar', text: SPECIAL_HINT },
    ],
    post: [
      { who: 'mansu', face: 'hit', text: '내 몸통박치기가... 지다니...' },
      { who: 'mansu', face: 'hit', text: '떡볶이 시장엔 영철이가 있다. 걔는... 빠르다...' },
    ] },
  { place: '떡볶이 시장', enemy: 'youngchul', bg: 'market',
    pre: [
      { who: 'youngchul', face: 'taunt', text: '늦었네? 난 벌써 떡볶이 세 접시 먹었는데!' },
      { who: 'me', face: 'hit', text: '그거 내 단골집 떡볶이잖아!!' },
      { who: 'youngchul', face: 'normal', text: '안경파 최고 스피드, 날쌘돌이 영철! 잡아보시지~' },
    ],
    post: [
      { who: 'youngchul', face: 'hit', text: '헉헉... 너 왜 이렇게 끈질겨...' },
      { who: 'me', face: 'normal', text: '15년 묵은 원한이거든.' },
      { who: 'youngchul', face: 'hit', text: '사무실엔 박사장님이... 조심해, 그분 돋보기는 진짜야.' },
    ] },
  { place: '안경파 사무실', enemy: 'park', bg: 'office',
    pre: [
      { who: 'park', face: 'normal', text: '어서 오게, 양정우 군. 기다리고 있었네.' },
      { who: 'me', face: 'normal', text: '당신이 부두목?' },
      { who: 'park', face: 'normal', text: '안경파 부두목, \'돋보기\' 박사장이라고 하지.' },
      { who: 'park', face: 'normal', text: '보스께선 옥상에 계시네. 하지만 날 넘어야 갈 수 있지.' },
      { who: 'park', face: 'taunt', text: '이 돋보기로 햇빛을 모으면... 꽤 뜨겁다네.' },
    ],
    post: [
      { who: 'park', face: 'hit', text: '허허... 젊음이 좋구먼.' },
      { who: 'park', face: 'hit', text: '옥상으로 가게. 보스께서... 사실 자네를 기다리고 계셨네.' },
      { who: 'me', face: 'normal', text: '...?' },
    ] },
  { place: '빌딩 옥상', enemy: 'gyumin', bg: 'roof',
    pre: [
      { who: 'gyumin', face: 'taunt', text: '오랜만이다, 양정우. 그 푸딩 맛있었어.' },
      { who: 'me', face: 'angry', text: '규민이!! 15년 동안 이날만 기다렸다!' },
      { who: 'gyumin', face: 'normal', text: '내 안경빔을 피할 수 있을까?' },
      { who: 'gyumin', face: 'glint', text: '덤벼라! 안경파 보스의 진짜 힘을 보여주지!' },
    ],
    post: [
      { who: 'gyumin', face: 'hit', text: '크윽... 졌다...' },
      { who: 'gyumin', face: 'hit', text: '...사실, 그 푸딩... 미안했어.' },
      { who: 'me', face: 'normal', text: '...뭐?' },
      { who: 'gyumin', face: 'hit', text: '사과할 타이밍을 놓쳐서... 15년이 지나버렸어.' },
      { who: 'me', face: 'hit', text: '그래서 조직까지 만든 거야?!' },
      { who: 'nar', scene: 'market', text: '그날 저녁, 떡볶이집.' },
      { who: 'me', face: 'win', text: '떡볶이는 내가 살게. 대신 푸딩은 네가 사.' },
      { who: 'gyumin', face: 'normal', text: '...알았어. 근데 다음엔 내가 이긴다?' },
      { who: 'nar', text: '양정우와 규민의 싸움은... 아마 계속될 것이다.' },
    ] },
];
/* ---------------- 2편: 지우개 원정대 ---------------- */
const TAG_HINT = () => touchUI()
  ? '(협동) 교대 버튼으로 정우와 규민을 바꿀 수 있다! 쉬는 쪽은 체력이 회복되고, 규민이의 필살 버튼은 게이지 절반짜리 안경빔이다.'
  : '(협동) O 키로 정우와 규민을 바꿀 수 있다! 쉬는 쪽은 체력이 회복되고, 규민이의 필살기(I)는 게이지 절반짜리 안경빔이다.';
const PROLOGUE2 = [
  { who: 'nar', fb: true, partner: false, text: '초등학교 3학년, 미술 시간.' },
  { who: 'jiwoon', face: 'taunt', fb: true, text: '정우야, 지우개 잠깐만 빌려줘~ 금방 돌려줄게!' },
  { who: 'me', face: 'normal', fb: true, text: '응, 여기. 꼭 돌려줘야 해!' },
  { who: 'nar', fb: true, text: '그 지우개는... 15년째 돌아오지 않았다.' },
  { who: 'nar', text: '안경파와의 싸움이 끝나고 평화로운 어느 날.' },
  { who: 'nar', text: '동네 문방구가 하나둘 \'지운문구\'로 간판을 바꾸기 시작했다.' },
  { who: 'me', face: 'angry', text: '지운문구 사장이... 김지운?! 내 지우개 가져간 그 김지운?!' },
  { who: 'nar', text: '소문에 따르면 지운은 그 지우개를 본사 금고에 \'1호 전리품\'으로 걸어 두었다고 한다.' },
  { who: 'gyumin', face: 'normal', partner: true, text: '정우야, 나도 같이 갈게. 나도 지운이한테 안경닦이를 뺏겼거든.' },
  { who: 'me', face: 'normal', text: '규민이 네가...? 좋아, 오늘만 한 팀이다!' },
];
const STAGES2 = [
  { place: '학교 앞 문방구', enemy: 'doyun', bg: 'stationery', team: 'tag',
    pre: [
      { who: 'doyun', face: 'taunt', text: '어서 오세요~ 지운문구입니다! ...가 아니라, 너희 못 지나가!' },
      { who: 'doyun', face: 'normal', text: '지운 사장님 친위대, 샤프 도윤! 샤프하게 찔러주지!' },
      { who: 'gyumin', face: 'normal', text: '정우야, 힘들면 나랑 교대해. 내 안경빔도 쓸 수 있어.' },
      { who: 'nar', text: TAG_HINT },
      { who: 'nar', text: MOVE_HINT },
    ],
    post: [
      { who: 'doyun', face: 'hit', text: '샤프심이 다 부러졌어... 도서관에 태호 형이 있다고!' },
      { who: 'gyumin', face: 'normal', text: '우리 호흡 꽤 잘 맞는데?' },
      { who: 'me', face: 'normal', text: '...인정하기 싫지만 그렇네.' },
    ] },
  { place: '도서관', enemy: 'taeho', bg: 'library', team: 'tag',
    pre: [
      { who: 'taeho', face: 'normal', text: '쉿!! 도서관에선 조용히 해야지!!!' },
      { who: 'me', face: 'normal', text: '네가 제일 시끄러워...' },
      { who: 'taeho', face: 'taunt', text: '스테이플러 태호님이 너희를 철컥철컥 찍어주마!' },
      { who: 'gyumin', face: 'normal', text: '책장 무너지기 전에 빨리 끝내자!' },
    ],
    post: [
      { who: 'taeho', face: 'hit', text: '...쉿... (기절)' },
      { who: 'nar', text: '그때, 규민이의 휴대폰이 조용히 울렸다.' },
      { who: 'gyumin', face: 'normal', text: '아, 엄마 문자야. 신경 쓰지 마.' },
    ] },
  { place: '미술실', enemy: 'harin', bg: 'artroom', team: 'tag',
    pre: [
      { who: 'harin', face: 'taunt', text: '어머, 손님들이네? 마침 새 작품 재료가 필요했는데~' },
      { who: 'harin', face: 'normal', text: '물감 하린이야. 너희를 알록달록하게 칠해줄게!' },
      { who: 'me', face: 'normal', text: '규민아, 또 문자 보내?' },
      { who: 'gyumin', face: 'normal', text: '어? 아, 아무것도 아냐! 싸우자!' },
    ],
    post: [
      { who: 'harin', face: 'hit', text: '내 걸작이... 사장님은 강당에서 기다리고 계셔...' },
      { who: 'me', face: 'normal', text: '드디어 김지운을 만나는구나.' },
      { who: 'gyumin', face: 'normal', text: '...그래. 드디어지.' },
    ] },
  { place: '강당', enemy: 'gyuminEvil', bg: 'gym', team: 'solo', rounds: 2, sceneFoe: 'jiwoon', scenePartner: true,
    pre: [
      { who: 'jiwoon', face: 'taunt', text: '오랜만이야, 양정우. 지우개는 아주 잘 쓰고 있어~' },
      { who: 'me', face: 'angry', text: '김지운!! 내 지우개 돌려줘!' },
      { who: 'jiwoon', face: 'normal', text: '그 전에... 소개할 사람이 있지. 이규민 군?' },
      { who: 'gyuminEvil', face: 'taunt', partner: false, foe: 'gyuminEvil', text: '미안, 정우야. 지운이가 평생 푸딩 무료권을 준대서.' },
      { who: 'me', face: 'hit', text: '뭐...?! 그 문자들이 다...!' },
      { who: 'gyuminEvil', face: 'normal', text: '지운 사장님께 가려면 날 먼저 쓰러뜨려야 할걸?' },
      { who: 'nar', text: '정우는 혼자가 되었다.' },
    ],
    post: [
      { who: 'gyuminEvil', face: 'hit', text: '크윽... 역시 너한텐 못 이기겠다...' },
      { who: 'gyuminEvil', face: 'hit', text: '...공장으로 가. 지운이는 본사 옥상에 있어.' },
      { who: 'me', face: 'angry', text: '배신자 말은 안 믿어. ...그래도 가 볼 거야.' },
    ] },
  { place: '지운문구 공장', enemy: 'gangcheol', bg: 'factory', team: 'solo',
    pre: [
      { who: 'gangcheol', face: 'normal', text: '정확히 3분 늦었군. 지운문구 공장장, 자 선배 강철이다.' },
      { who: 'me', face: 'angry', text: '비켜. 지금 기분 최악이니까.' },
      { who: 'gangcheol', face: 'taunt', text: '30cm 자로 네 실력을 재 주지. 아마 1mm도 안 되겠지만.' },
    ],
    post: [
      { who: 'gangcheol', face: 'hit', text: '측정... 불가...' },
      { who: 'me', face: 'normal', text: '이제 김지운만 남았다.' },
    ] },
  { place: '본사 옥상', enemy: 'jiwoon', bg: 'roofNight', team: 'solo', rounds: 2,
    pre: [
      { who: 'jiwoon', face: 'taunt', text: '여기까지 오다니. 하지만 혼자서 날 이길 수 있을까?' },
      { who: 'me', face: 'angry', text: '지우개 하나 때문에 여기까지 왔다. 꼭 돌려받겠어!' },
      { who: 'jiwoon', face: 'normal', text: '지운문구 사장, 김지운. 네 존재를 깨끗이 지워주마!' },
    ],
    midEvent: [
      { who: 'jiwoon', face: 'hit', text: '큭... 제법이군. 하지만 금고 열쇠는 나만 갖고 있—' },
      { who: 'nar', partner: true, text: '옥상 문이 열리고, 이규민이 지우개를 들고 나타났다!' },
      { who: 'gyumin', face: 'taunt', text: '찾는 게 이거야?' },
      { who: 'jiwoon', face: 'hit', text: '이, 이규민?! 금고 비밀번호를 어떻게!' },
      { who: 'gyumin', face: 'taunt', text: '푸딩 무료권 받으면서 알아냈지. 사실 나 이중스파이였지롱~' },
      { who: 'me', face: 'hit', text: '...너 진짜...!' },
      { who: 'gyumin', face: 'normal', text: '정우야, 교대 준비됐지? 같이 끝내자!' },
    ],
    post: [
      { who: 'jiwoon', face: 'hit', text: '내... 지우개... 15년 동안 아껴 썼는데...' },
      { who: 'nar', scene: 'market', foe: 'jiwoon', partner: true, text: '며칠 뒤, 떡볶이집.' },
      { who: 'me', face: 'normal', text: '...근데 지우개가 왜 콩알만 해?' },
      { who: 'jiwoon', face: 'hit', text: '15년 동안 썼다니까... 미안. 새 지우개 사줄게.' },
      { who: 'gyumin', face: 'taunt', text: '그럼 나는 새 안경닦이!' },
      { who: 'me', face: 'win', text: '좋아. 오늘 떡볶이는 지운이가 사는 걸로!' },
      { who: 'nar', text: '그런데 정우의 필통은... 대체 누가 가져간 걸까?' },
    ] },
];
/* ---------------- 외전: 임소리의 복수 ---------------- */
// 임소리와 양정우는 중학교 동창. 서로 성까지 붙여 부르는 티격태격 사이예요.
const SORI_HINT = () => touchUI()
  ? '(팁) 임소리는 작고 빨라요. 공격이 빠른 대신 약하니 연타로 몰아붙이세요! 게이지가 차면 필살 버튼으로 고음 샤우팅!'
  : '(팁) 임소리는 작고 빨라요. 공격이 빠른 대신 약하니 연타로 몰아붙이세요! 게이지가 차면 I 키로 고음 샤우팅!';
const PROLOGUE3 = [
  { who: 'nar', fb: true, text: '10년 전, 고등학교 축제 무대.' },
  { who: 'sori', face: 'win', fb: true, text: '라라라~ 라~!!' },
  { who: 'gyumin', face: 'taunt', fb: true, text: '와~ 고막 터지는 줄! 확성기다, 확성기~' },
  { who: 'nar', fb: true, text: '그날부터 임소리의 별명은 \'확성기\'가 되었다.' },
  { who: 'nar', text: '그리고 10년 뒤.' },
  { who: 'nar', text: '구독자 50만 \'안경맨 규민\' 채널에 새 영상이 올라왔다.' },
  { who: 'nar', text: '"고딩 시절 레전드: 확성기 노래 리액션" 조회수 500만.' },
  { who: 'sori', face: 'angry', text: '이규민... 아직도 그걸 우려먹어?!' },
  { who: 'sori', face: 'angry', text: '이번엔 내 목소리로 날려버린다!' },
];
const STAGES3 = [
  { place: '팬미팅 현장', enemy: 'minji', bg: 'fanmeet', team: 'solo',
    pre: [
      { who: 'minji', face: 'taunt', text: '규민 오빠 팬미팅은 이쪽 줄이에요~ 새치기 금지!' },
      { who: 'sori', face: 'normal', text: '팬미팅 말고, 이규민 본인한테 볼일 있어.' },
      { who: 'minji', face: 'normal', text: '팬클럽 회장 민지가 허락 못 해요! 오빠는 내가 지켜!' },
      { who: 'nar', text: CTRL_HINT },
      { who: 'nar', text: SORI_HINT },
    ],
    post: [
      { who: 'minji', face: 'hit', text: '오빠는... 편집실에 재현 씨랑 있어요...' },
    ] },
  { place: '편집실', enemy: 'jaehyun', bg: 'editroom', team: 'solo',
    pre: [
      { who: 'jaehyun', face: 'normal', text: '...뭐야, 지금 마감 중인데.' },
      { who: 'sori', face: 'angry', text: '그 확성기 영상, 네가 편집했지?' },
      { who: 'jaehyun', face: 'taunt', text: '조회수 500만 찍은 내 걸작? 이 장면은 통편집해 주지!' },
    ],
    post: [
      { who: 'jaehyun', face: 'hit', text: '...저장 안 했는데... 매니저님은 위층에...' },
    ] },
  { place: '매니저 사무실', enemy: 'hangyeol', bg: 'office', team: 'solo',
    pre: [
      { who: 'hangyeol', face: 'normal', text: '광고 문의는 메일로 주세요. 아, 광고가 아니신가?' },
      { who: 'sori', face: 'normal', text: '이규민 만나러 왔어요. 지금 당장.' },
      { who: 'hangyeol', face: 'taunt', text: '스케줄이 꽉 찼어요. 계약서로 정중히 돌려보내 드리죠.' },
    ],
    post: [
      { who: 'hangyeol', face: 'hit', text: '...지금 생방송 중이에요. 스튜디오는 복도 끝...' },
      { who: 'sori', face: 'normal', text: '생방송? 딱 좋네.' },
    ] },
  { place: '방송 스튜디오', enemy: 'gyuminStream', bg: 'studio', team: 'solo', rounds: 2,
    pre: [
      { who: 'gyuminStream', face: 'taunt', text: '시청자 여러분~ 오늘 특별 게스트! 확성기 등장~' },
      { who: 'sori', face: 'angry', text: '그 별명 부르지 마!!' },
      { who: 'gyuminStream', face: 'normal', text: '어? 안경 캐릭터는 나 하나로 충분한데?' },
      { who: 'sori', face: 'angry', text: '10년 치 복수, 생방송으로 보여줄게!' },
    ],
    post: [
      { who: 'gyuminStream', face: 'hit', text: '크윽... 채팅창이 전부 임소리 응원이야...' },
      { who: 'gyuminStream', face: 'hit', text: '...사실 그때 노래 좋았어. 그래서 자꾸 틀었던 거야.' },
      { who: 'sori', face: 'angry', text: '그게 더 짜증나!!' },
      { who: 'nar', text: '방송은 그대로 끝났다. 역대 최고 동시 시청자 수와 함께.' },
      { who: 'nar', scene: 'market', foe: 'gyuminStream', partner: 'me', text: '며칠 뒤, 떡볶이집.' },
      { who: 'me', face: 'normal', text: '임소리? 너도 이규민한테 당했냐?' },
      { who: 'sori', face: 'normal', text: '양정우... 하필 여기서 너를 만나네.' },
      { who: 'me', face: 'normal', text: '난 푸딩 피해자 1호거든. 중학교 때 말했잖아.' },
      { who: 'sori', face: 'normal', text: '그 얘기 백 번은 들었어. 지겹다, 양정우.' },
      { who: 'me', face: 'win', text: '떡볶이 내가 사려고 했는데, 임소리는 빼야겠다.' },
      { who: 'sori', face: 'angry', text: '...누가 얻어먹는대? 내가 살 거야, 양정우.' },
      { who: 'gyuminStream', face: 'taunt', text: '그럼 나는 공짜로 먹어도 되는 거지?' },
      { who: 'nar', text: '임소리의 다음 노래는, 50만 명이 들었다.' },
    ] },
];
/* ---------------- 외전2: 미수의 분노 ---------------- */
// 고등학교 시절. 윤미수·이규민·양정우·임소리·김지운은 같은 학교라 서로 알아요. 미수는 원래 규민을 싫어해요.
const MISU_HINT = () => touchUI()
  ? '(팁) 게이지가 차면 필살 버튼으로 동생 윤형노 소환! 형노가 달려가 몸통박치기로 상대를 벽까지 날려요.'
  : '(팁) 게이지가 차면 I 키로 동생 윤형노 소환! 형노가 달려가 몸통박치기로 상대를 벽까지 날려요.';
const PROLOGUE4 = [
  { who: 'nar', text: '고등학교 2학년, 점심시간.' },
  { who: 'gyumin', face: 'taunt', text: '미수야~ 형노 요즘 잘 지내? 형노 키 많이 컸더라~' },
  { who: 'misu', face: 'normal', text: '...' },
  { who: 'gyumin', face: 'taunt', text: '형노는 너랑 하나도 안 닮아서 다행이야~ 형노한테 안부 전해줘~' },
  { who: 'nar', text: '이번 주에만 벌써 열일곱 번째 형노 얘기다.' },
  { who: 'misu', face: 'angry', text: '이규민. 한 번만 더 형노 얘기하면, 진짜 가만 안 둔다.' },
  { who: 'gyumin', face: 'taunt', text: '형노! 형노! 형노~! 메롱~' },
  { who: 'nar', text: '이규민은 교실 밖으로 도망쳤다.' },
  { who: 'misu', face: 'angry', text: '...오늘이 네 제삿날이다.' },
];
const STAGES4 = [
  { place: '2학년 교실', enemy: 'jiwoon', bg: 'classroom', team: 'solo', rounds: 1, foeMod: { hp: 0.65, dmg: 0.7, skill: -0.25, noRage: true },
    pre: [
      { who: 'jiwoon', face: 'normal', text: '어, 윤미수. 아까 빌린 지우개 말인데...' },
      { who: 'misu', face: 'angry', text: '지우개 필요 없어. 이규민 어디 갔어?' },
      { who: 'jiwoon', face: 'taunt', text: '이 지우개, 이제 내 거야. 지우개는 원래 빌리면 안 돌려주는 거거든.' },
      { who: 'misu', face: 'angry', text: '...그것도 지금 받아 갈게.' },
      { who: 'nar', text: CTRL_HINT },
      { who: 'nar', text: MISU_HINT },
    ],
    post: [
      { who: 'jiwoon', face: 'hit', text: '내 지우개 컬렉션이... 규민이는 매점 쪽으로 뛰어가던데...' },
    ] },
  { place: '매점', enemy: 'me', bg: 'canteen', team: 'solo', rounds: 1, foeMod: { hp: 0.85, skill: -0.15 },
    pre: [
      { who: 'me', face: 'normal', text: '윤미수? 너도 이규민 찾냐?' },
      { who: 'misu', face: 'normal', text: '비켜, 양정우. 급해.' },
      { who: 'me', face: 'angry', text: '이규민은 내 평생 원수야. 푸딩의 원한이 먼저라고. 줄 서, 윤미수.' },
      { who: 'misu', face: 'angry', text: '줄은 너 이기고 설게.' },
    ],
    post: [
      { who: 'me', face: 'hit', text: '크윽... 알았어, 먼저 가. 대신 푸딩 하나만 뺏어 와 줘.' },
      { who: 'me', face: 'normal', text: '이규민은 음악실 쪽으로 갔어. 임소리 노래 연습하는 데.' },
    ] },
  { place: '음악실', enemy: 'sori', bg: 'musicroom', team: 'solo', rounds: 1, foeMod: { skill: -0.1 },
    pre: [
      { who: 'sori', face: 'win', text: '라라라~ 라~...' },
      { who: 'nar', text: '쾅! 음악실 문이 열렸다.' },
      { who: 'sori', face: 'angry', text: '꺄악! 노크 좀 해! 너도 나 놀리러 왔지?!' },
      { who: 'misu', face: 'normal', text: '아니. 이규민 찾으러 왔어.' },
      { who: 'sori', face: 'angry', text: '거짓말! 방금 이규민도 "확성기~" 하고 도망갔단 말이야! 한패지?!' },
      { who: 'misu', face: 'angry', text: '...말이 안 통하네.' },
    ],
    post: [
      { who: 'sori', face: 'hit', text: '아야... 진짜 한패가 아니었구나.' },
      { who: 'misu', face: 'normal', text: '이규민이 내 동생 얘기를 자꾸 해.' },
      { who: 'sori', face: 'angry', text: '나한테는 확성기래. 나도 볼일 있어. 같이 가!' },
      { who: 'misu', face: 'normal', text: '...방해만 하지 마.' },
      { who: 'nar', partner: 'sori', text: '임소리가 따라왔다. 이규민은 옥상으로 도망쳤다.' },
    ] },
  { place: '학교 옥상', enemy: 'gyumin', bg: 'roof', team: 'solo', rounds: 2, ally: 'sori', scenePartner: 'sori', foeMod: { hp: 2.2 },
    pre: [
      { who: 'gyumin', face: 'taunt', text: '어? 미수랑 확성기가 같이 오네? 조합 웃기다~' },
      { who: 'sori', face: 'angry', text: '그 별명 부르지 마!!' },
      { who: 'gyumin', face: 'normal', text: '미수야, 그래서 형노는 잘 지내?' },
      { who: 'misu', face: 'angry', text: '......방금 그게 마지막이었어.' },
      { who: 'nar', text: '(이번 싸움은 임소리가 옆에서 같이 싸워요. 2:1!)' },
    ],
    post: [
      { who: 'gyumin', face: 'hit', text: '크윽... 2:1은 반칙이잖아...' },
      { who: 'misu', face: 'normal', text: '앞으로 형노 얘기 꺼내지 마.' },
      { who: 'gyumin', face: 'hit', text: '...알았어, 알았어.' },
      { who: 'gyumin', face: 'taunt', text: '...근데 형노는 잘 지내지? 확성기도 잘 가~' },
      { who: 'sori', face: 'angry', text: '야!!!' },
      { who: 'nar', scene: 'classroom', foe: 'gyumin', partner: 'hyungno', text: '다음 날, 2학년 교실.' },
      { who: 'hyungno', face: 'win', text: '누나! 어제 규민이 형이 나 매점 빵 사줬어!' },
      { who: 'hyungno', face: 'win', text: '규민이 형 완전 좋은 사람이더라! 나 규민이 형 같은 사람 될래!' },
      { who: 'misu', face: 'hit', text: '......뭐?' },
      { who: 'gyumin', face: 'taunt', text: '형노야~ 내일도 사줄게~ 누나한테 안부 전하고~' },
      { who: 'misu', face: 'angry', text: '......이규민. 졸업할 때까지 각오해.' },
      { who: 'nar', text: '그날 이후, 이규민의 형노 얘기는 두 배로 늘었다.' },
    ] },
];
const CHAPTERS = [
  { title: '1편 · 안경파 소탕 작전', prologue: PROLOGUE, stages: STAGES, names: {}, saveKey: 'gyumin-story' },
  { title: '2편 · 지우개 원정대', prologue: PROLOGUE2, stages: STAGES2, names: { gyumin: '이규민', gyuminEvil: '이규민', jiwoon: '김지운' }, saveKey: 'gyumin-story2' },
  { title: '외전 · 소리의 복수', short: '외전', hero: 'sori', alwaysOpen: true, prologue: PROLOGUE3, stages: STAGES3,
    names: { gyumin: '고딩 이규민', gyuminStream: '이규민' }, saveKey: 'gyumin-story3' },
  { title: '외전 · 미수의 분노', short: '외전2', hero: 'misu', alwaysOpen: true, prologue: PROLOGUE4, stages: STAGES4, nameFoes: true,
    names: { gyumin: '고딩 이규민', jiwoon: '고딩 김지운' }, saveKey: 'gyumin-story4' },
];
const CH = () => CHAPTERS[G.ch];
const speakerName = ln => ln.name || CH().names[ln.who] || (HERO_STYLE[ln.who] && !ENEMIES[ln.who] ? HERO_STYLE[ln.who].name : ln.who === 'me' ? HERO : ENEMIES[ln.who].name);
const allyName = f => (HERO_STYLE[f.id] || HERO_STYLE.me).name;

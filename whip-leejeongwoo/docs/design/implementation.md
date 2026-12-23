# 구현

빌드 도구 없는 ES 모듈이다. 외부 의존은 CDN의 three@0.160.0, Galmuri 글꼴, supabase-js@2.119.0뿐이고, 그림과 소리는 코드로 만든다.

| 파일 | 역할 |
|---|---|
| index.html, style.css | 화면 뼈대, HUD, 탭 |
| package.json | Node에서 ES 모듈로 읽기 위한 표시(의존성 없음) |
| js/balance.js | 모든 수치의 원본 |
| js/data.js | 시대, 28종, 건물 8종, 채찍, 딴짓, 대사 |
| js/sim.js | 규칙 계산. DOM과 THREE에 의존하지 않고 난수를 바꿔 끼울 수 있다 |
| js/save.js | 이 기기의 저장, 불러오기, 버전 처리 |
| js/cloud.js | 서버 저장, 충돌 처리, Google 연결 |
| ../supabase/migrations/20261223090000_whip_jeongwoo_saves.sql | 서버의 `wj_saves` 테이블과 `wj_load`, `wj_save`, `wj_reset` 함수 |
| js/gfx.js | 렌더러, 재질, 정점 색을 합치는 `Builder`, 파티클 |
| js/jeongwoo.js, js/looks.js | 이정우 뼈대와 동작 / 얼굴, 시대 옷차림, 종류 소품 |
| js/palette.js | 시대별 도시 색, 은하 단계 자동 색 |
| js/portrait.js, js/preview.js | 이정우 초상화·채찍 아이콘 / 상점의 채찍 미리보기 |
| js/fx.js | 파티클, 떠오르는 글자, 알림 |
| js/input.js | 탭·드래그·확대 구분 |
| js/buildings.js | 시대와 단계에 맞는 건물 고르기, 빈 터, 확장 표지판 |
| js/build/ | 건물마다 파일 하나. 시대별 모습과 성장 4단계. 도시 회관은 `cityhall.js` |
| js/scenery.js, js/residents.js | 외곽의 집·나무·소품 / 길을 다니는 주민과 탈것 |
| js/village.js, js/field.js | 도시 장면 / 들판 장면과 던져서 드러나는 연출 |
| js/bushes.js | 구역마다 다른 흔들리는 수풀 |
| js/space.js | 블랙홀 채찍을 쓸 때 우주로 바뀌는 하늘 |
| js/whips.js, js/whip-designs.js | 채찍 줄 움직임과 휘두르기, 10종 디자인 |
| js/ui.js, js/audio.js, js/main.js | 화면, 소리, 루프와 입력 |
| tools/balance-test.mjs | 밸런스 시뮬레이션 |
| tools/build-alpha.mjs | 알파 테스트용 업로드 폴더 만들기 |
| tools/gallery.html | 이정우, 채찍, 건물, 외곽 장식을 늘어놓고 외형을 확인하는 화면 |
| tools/smoke.mjs | 헤드리스 Chrome으로 열어 오류 확인과 스크린샷 |

## 상태(S)
```
{ v, power, lunch, meal, might, total, era, nextId,   // 문명력, 도시락, 새참 남은 초, 힘 강화 횟수
  workers: [{ id, sp, gen, grade, color, size, lv, lock }],   // 보유 전원
  city: { ext, outer, lots: [{ type, lv, seats: [id|null, …], spent } | null, …] },   // 터 번호 순서
  whip, whips: { vine: 0, … }, overseer, dex: {}, stats, settings }
```
딴짓, 콤보, 가속 같은 순간 상태는 `S.rt`에 두고 저장하지 않는다.

배치 위치는 `{ lot: 터 번호, i: 자리 번호 }`로 가리킨다. 저장 형식은 v2다. `lunch`나 `might`가 없는 저장은 도시락을 한도까지, 힘을 시대에 맞는 단계로 채워 읽는다. v1(종류별 일터 하나)은 열려 있던 일터를 터로 옮겨 읽고, 원본을 `whip-jeongwoo-v1-backup-v1`에 한 번 남긴다.

## 규칙
- 모델은 몸체 + 시대 옷차림 층 + 종류 소품 층 + 변이 재질의 조합이다. 부위별로 지오메트리를 하나로 합치고 외형별로 캐시한다.
- 도시와 들판은 한 번에 하나만 그린다. 들판에 있어도 시뮬레이션은 계속된다.
- 뽑기는 `sim.js`의 `throwWhip`이 누르는 순간 끝내고 바로 저장한다. `field.js`는 그 결과를 보여 주기만 한다.
- 탭과 드래그는 이동 거리로 구분하고, 대상은 화면 좌표에서 가장 가까운 이정우로 고른다.
- 탭이 숨겨졌다 돌아오면 경과 시간을 오프라인 공식으로 정산한다.
- 저장은 10초마다, 그리고 `visibilitychange`와 `pagehide` 때 한다. `savedAt`은 저장한 시각이 아니라 생산을 마지막으로 계산한 시각이다. 숨겨진 탭을 그대로 닫아도 보상이 남는다.
- 저장을 읽지 못하면 원본을 `whip-jeongwoo-v1-backup`에 남기고 새로 시작한다. 초기화는 확인을 한 번 받은 뒤 저장을 지우고 다시 연다.
- 서버 저장은 30초마다, 그리고 창을 숨기거나 닫을 때 한다. 게임은 서버를 기다리지 않는다. 서버는 저장 횟수(`rev`)와 기기 식별자(`writer`)로 다른 기기의 저장을 덮어쓰지 않게 막는다. 기기 쪽 기록은 `whip-jeongwoo-cloud`에 둔다.
- 서버의 진행으로 바꿀 때 이 기기의 진행을 `whip-jeongwoo-v1-backup-cloud`에 남긴다. 저장 형식의 버전이 더 높으면 덮어쓰지 않고 새로고침을 안내한다.
- **알파판과 정식판은 같은 Supabase 프로젝트와 `wj_saves` 테이블을 쓴다.** 둘 중 하나라도 바꾸면 테스터의 진행이 이어지지 않는다. 저장 형식을 바꿀 때는 옛 저장을 읽을 수 있어야 한다.
- 로그인 세션은 같은 주소의 다른 게임(운영체제 타이쿤, 규민이 때리기)과 함께 쓴다. 그래서 익명 계정이 있으면 새로 로그인하지 않고 그 계정에 Google을 연결한다.
- 새 주소에 올릴 때는 Supabase의 Authentication → URL Configuration → Redirect URLs에 그 주소를 먼저 추가한다.
- 주소에 `?dev`를 붙이면 서버 저장이 꺼진다. 시험할 때 실제 서버에 계정이 쌓이지 않게 하기 위해서다. `?dev&cloud`로 켠다.
- 주소에 `?dev`를 붙이면 확인용으로 `window.WJ`가 열린다.

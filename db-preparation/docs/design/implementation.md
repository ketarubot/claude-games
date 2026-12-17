# 구현

- 파일: `game.html` 하나(HTML+CSS+JS), 외부 의존 없음. 그래픽은 Canvas + 이모지
- 문제 데이터: 스크립트 상단. 헬퍼 `M(q,choices,answer,explain,concept)`, `O(q,answer,explain,concept)`, `C(prompt,buckets,[[text,bucketIdx]...],explain,concept)`로 만든 `STAGES_1_4`, `STAGES_5_8` 배열. 로드 시 id(`s{n}-q{m}`)와 `stage` 필드를 자동 부여. `schema.md`의 mcq/ox/classify 필드와 동일(+`concept`).
- `QUESTIONS`: id, title, passRate(0.7), baseHp(5), bossTimer(40), stages
- 보스 스테이지는 별도 데이터 없이 `buildList()`가 각 스테이지에서 2문제씩 뽑아 구성
- 저장: localStorage 키 `study-game:db-null-serverroom-2026`, 값 `{stages:{idx:{attempts,best,cleared}}, stats:{idx:{c,t}}, wrong:[문제 id]}`. 읽기/쓰기 try/catch, 실패 시 메모리로 진행
- 주요 함수: `startStage/startReview/startRun`(런 시작), `nextQuestion/buildAnswerUI/answer`(문제 진행), `finishRun/renderResult`, `renderMenu`, `openNotes/renderNotes`, `frame`(캔버스 루프, `FX` 상태: approach→wait→kill/hit)
- 텍스트는 모두 `textContent`로 삽입
- 검증 메모: 헤드리스가 아닌 앱 브라우저 창에서 1스테이지 자동 플레이(클리어·정답률·오답 기록), 보스 플레이, 분류 UI(모바일 폭), 해설 노트 렌더 확인. 미리보기 환경은 localStorage 접근이 막혀 있어 새로고침 후 진행 유지는 직접 확인하지 못함(메모리 폴백은 동작)

## 비주얼 (2026-12-14 리디자인)
- 폰트(웹폰트, `<head>`의 link): Press Start 2P(제목·HUD, Google Fonts), Galmuri11/GalmuriMono11(한글 본문·코드, jsdelivr npm `galmuri`). 로드 실패 시 시스템 폰트로 폴백
- 팔레트·폰트는 `:root` CSS 변수. 모든 박스는 직각 + 두꺼운 테두리 + 계단식 그림자, body::after 로 CRT 스캔라인
- 캔버스는 내부 320x128 픽셀 해상도(`image-rendering: pixelated`로 확대). 몬스터·타워는 `SPR` 문자 배열 스프라이트, 서버·배경 랙은 `rect()`로 직접 그림. 연출 상태기계 `FX`(approach/wait/kill/hit)는 그대로
- 결과 화면에 RANK(S/A/B/C/D) 표시, 스테이지 카드는 LEVEL n 라벨

## 서술 연습 (2026-12-15)
- 데이터: `ESSAYS`(스테이지 그룹 배열, 헬퍼 `E(q,model,rubric[],explain,concept)`)가 `QUESTIONS` 앞에 있다. 로드 시 id `e{n}-{m}`를 붙여 `ESSAY_LIST`, `ESSAY_BY_ID`, `GET_Q(id)`를 만든다. `STAGES_*`·`BY_ID`·보스 풀에는 넣지 않는다
- 흐름: 메뉴 `renderEssayMenu` → `startEssay` → 기존 `startRun/nextQuestion`(kind `essay`) → `buildAnswerUI`의 essay 분기 `buildEssayUI`(작성) → `buildEssayGrade`(비교·기준 체크) → `answer(ok,0,false,frac)`. `answer`는 essay일 때 `SAVE.essay`에만 기록하고, 미달이면 정답 패널 없이 바로 다음으로 넘어간다
- 저장: `SAVE.essay = { stats:{c,t}, best:{id:점수}, wrong:[id] }`. 저장 키는 그대로이며 옛 저장에는 `loadSave`가 기본값을 채운다
- Claude 보조: `getSample()`이 `claude.use("sample")`(없으면 null)을 부르고 `askClaudeGrade`가 기준 번호별 `{i,met,reason}` JSON을 받아 체크박스만 미리 채운다(`modelTier:"default"`, `cache:false`, 학생 답은 데이터로 취급). 게시본에는 `sample` 기능 선언이 필요하다. 호출 실패(rate_limited·not_granted)는 안내만 하고 재시도하지 않는다
- 키 입력: 전역 keydown은 textarea·input·select에서 온 이벤트를 무시한다(서술 입력 중 숫자·O/X·Enter 단축키 방지)
- 상수: `ESSAY_PASS=0.6`, `AI_URL`(게시본 링크)

## 질문 챗봇 (2026-12-15)
- `CONCEPT_KB`: docs/concepts 31개 파일을 "출제한 문제" 절만 빼고 game.html에 문자열로 내장(개념 문서를 고치면 재생성 필요). `chatPick`이 질문의 키워드로 상위 4개 개념을 골라(최대 14,000자) 프롬프트에 넣음
- `chatSend`: `claude.use("sample")`(`getSample` 공유)로 `sample(prompt,{cache:false,onText})` 스트리밍, 최근 4턴을 프롬프트에 포함. 오류: rate_limited/not_granted 안내, 재시도 루프 없음
- `initChat`: `window.claude`가 있을 때만 카드 표시. 배포본·file://에서는 챗봇 대신 AI_URL 링크만 표시. 게시 전 `declare_capabilities {sample:{}}`(서술 채점과 공유)
- 대화 영역만 `--f-chat`(Pretendard, jsdelivr CDN, 실패 시 시스템 한글 글꼴)과 밝은 말풍선(AI #f3f0ff / 나 #d8f6ff, 진한 글자색) 사용. 게임 나머지 화면은 픽셀 글꼴 유지
- 말풍선(.cb)·입력창은 z-index 60으로 CRT 스캔라인 오버레이(body::after, z 50) 위에 그려 줄무늬 없이 표시. 그래서 #app에는 z-index를 두지 않음(스태킹 컨텍스트가 생기면 오버레이 위로 못 올림)
- 화면 곡률: `body::before` 고정 오버레이(z 100, pointer-events:none)가 `border-radius`(28px, ≤600px에서 16px)와 바깥 `box-shadow:0 0 0 #000`로 모서리를 둥글게 깎음. 볼록 왜곡·내부 음영 없음

## 웨이브·보상·기지 구조 (2026-12-15)
- 저장: `SAVE.meta = {coins,totalCoins,towers[4],owned,equip{hat,color,prop},dex,ach,seen,stats{kills,bestStreak,essayPass,hadWrong,perfect}}`. `freshSave`/`loadSave`→`fixMeta`가 옛 저장에도 기본값을 채움(저장 키 불변)
- 데이터 상수(game.html `let RUN=null;` 바로 위): `MON`, `TOWER_DEF/TOWER_COST`, `COLORS`·`ADM`(캐릭터 스프라이트·모자·소품), `ITEMS`, `ACH`, `CARDS`
- RUN 확장: `maxHp, shield, repairs, comboGuard, boostScore/boostCoin, coins, newAch, wave, waveEnds[], waveCorrect/waveTotal, brk`. `startRun`이 타워 레벨로 시작 HP·방어막을 정하고 `makeWaveEnds`로 웨이브 경계를 만든다(서술은 null)
- `answer()`가 코인·방어막·콤보 보호·도감·업적을 처리하고, `advance()`가 웨이브 경계에서 `showWaveBreak()`(정비 화면·카드)로 분기. 키보드는 `RUN.brk`가 있으면 1~3/Enter만 처리
- 캔버스 `frame()`: 대기열(`FX.behind`, `FX.from`), 타워 레벨 점(★ 대신 노란 점), 캐릭터(`drawAdmin`), 방어막 연출(`FX.shield`), 코인 팝업(`FX.gain`)
- 기지 화면 `<section id="s-base">`: `renderBase`가 탭별(`baseTower/baseStyle/baseDex/baseAch`) DOM 생성. 토스트 `#toasts`

- HARD(2026-12-17): `HARD`(레벨별 `items`, 헬퍼 `S(q,answers,explain,concept)`), `HARD_LIST/HARD_BY_ID`, `GET_Q`가 HARD도 해석. 채점 `shortOk(q,input)`(`shortNorm`). UI `buildShortUI`, 실행 `startHard(li)`(RUN.kind="hard", 1웨이브), 메뉴 `renderHardMenu`
- 저장 `SAVE.hard = {rec:{레벨:{best,attempts,cleared}}, stats:{레벨:{c,t}}}` — `loadSave`가 없으면 기본값으로 채움(저장 키 불변). 해설 노트는 HARD 문제를 스테이지 필터(레벨)와 오답 필터에 포함
- EXPLAIN 사전(2026-12-17): `DICT_TABS`(탭별 items: n/g/s/d/x/sup), `renderDict`, 화면 `<section id="s-dict">`. 저장 `SAVE.dict.unsure`(키 "탭:항목", 없으면 기본값으로 채움, 저장 키 불변)

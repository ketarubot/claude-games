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

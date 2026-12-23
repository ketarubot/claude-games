# 작업 방법

## 실행
저장소 **루트**에서 서버를 띄운다(파비콘과 목록 링크가 루트 기준이다).

```bash
python3 -m http.server 8765
```

`http://localhost:8765/whip-leejeongwoo/`를 연다. 주소 끝에 `?dev`를 붙이면 확인용 `window.WJ`가 열린다.

## 브랜치와 커밋
- `whip-leejeongwoo` 브랜치에서 작업한다. 푸시와 main 병합은 사이트 공개로 이어질 수 있으므로 요청받았을 때만 한다.
- `docs/design/tasks.md`의 세부 작업 하나에 커밋 하나. 크면 더 나눈다. 검증에서 찾은 문제도 문제별로 나눈다.
- 메시지는 `whip-leejeongwoo: 한 일`.
- 그 작업의 파일만 지정해서 스테이징한다. `git add -A`는 쓰지 않는다.
- 커밋마다 게임이 오류 없이 실행되어야 한다.
- `.claude`는 `.gitignore` 대상이라 `SKILL.md`는 `git add -f`로 추가한다.

## 순서
1. `CLAUDE.md`의 문서 지도에서 관련 문서를 읽는다.
2. 구현한다. 수치는 `js/balance.js`에만 둔다.
3. 바뀐 동작을 문서에 반영하고 `tasks.md`를 갱신한다.
4. `whip-jeongwoo-verify` 스킬로 검증한다.
5. 통과하면 커밋한다.

## 알파 테스트 배포
```bash
node tools/build-alpha.mjs
```

`alpha-build/`(게임)와 `alpha-first/`(빈 페이지)가 생긴다. 둘 다 커밋하지 않는다. Cloudflare Pages에는 직접 업로드로 올린다.
1. `alpha-first/`로 프로젝트를 만든다. 게임은 아직 올리지 않는다.
2. Cloudflare Access에서 `프로젝트.pages.dev`와 `*.프로젝트.pages.dev`를 모두 막고 테스터의 이메일만 허용한다.
3. 시크릿 창에서 두 주소 모두 로그인 화면이 뜨는지 본다.
4. Supabase의 Redirect URLs에 알파 주소를 추가한다.
5. `alpha-build/`를 새 배포로 올린다. 게임을 고치면 폴더를 다시 만들어 올린다.

## 공개 전
이정우가 실제 인물을 본뜬 캐릭터라면 본인 동의를 확인한다.

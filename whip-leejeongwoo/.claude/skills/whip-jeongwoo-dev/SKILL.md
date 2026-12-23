---
name: whip-jeongwoo-dev
description: 이정우 문명 타이쿤(whip-leejeongwoo)에 이정우 종류, 채찍, 건물, 시대, 변이를 추가하거나 고칠 때 쓰는 절차와 점검표.
---

# 이정우 문명 타이쿤 콘텐츠 추가

먼저 `CLAUDE.md`의 규칙과 해당 문서를 읽는다. 수치는 `js/balance.js`에만 넣는다.

## 이정우 종류
1. `docs/design/characters.md` 28종 표에 이름, 직업, 대표 소품을 적는다.
2. `js/data.js`의 `SPECIES`에 추가한다. `id`는 저장에 쓰이므로 나중에 바꾸지 않는다.
3. `js/looks.js`의 `PROPS`에 소품을 그린다. 안경과 광대를 가리지 않는다.
4. 모든 시대 옷차림 위에서 알아볼 수 있는지 확인한다.

## 채찍
1. `docs/design/whips.md` 두 표에 색, 능력, 디자인, 연출, 완성형을 적는다.
2. `js/data.js`의 `WHIPS`와 `js/balance.js`에 추가한다.
3. `js/whips.js`에 모델과 연출을, `js/audio.js`에 타격음을 만든다. 기존 채찍과 색, 모양, 소리가 겹치면 안 된다.
4. 앞 채찍 +7과 새 채찍 +0의 세기가 비슷한지 확인한다.

## 건물
1. `docs/design/workplaces.md`에 직업, 해금, 고유 효과, 동작을 적는다.
2. `js/data.js`의 `WORKPLACES`(시대별 이름 `names` 포함), `js/balance.js`의 효과(상한 포함), `js/sim.js`의 계산을 고친다.
3. `js/build/<건물>.js`에 해금 시대부터 은하까지 시대마다 함수 하나를 그려 배열로 내보내고, 새 파일이면 `js/buildings.js`의 `LOOKS`에 더한다. 함수마다 성장 4단계와 자리 앞 물건을 그린다. 터(9.4×9) 안, 높이 7.45 이하, 한 채 5,800삼각형 이하로 맞춘다. 앞 건물을 확대했을 때 뒤 터의 일꾼을 가리지 않는지도 본다. 공용 도구는 `js/build/common.js`, 규칙은 `docs/design/city.md`에 있다.
4. `tools/gallery.html?mode=buildings&id=farm&all=1`로 한 건물의 모든 시대와 단계를 한 화면에서 비교한다.

## 시대
1. `docs/design/progression.md`와 `characters.md` 옷차림 표를 고친다.
2. `js/data.js`의 `ERAS`, `js/looks.js`의 `OUTFITS`, `js/palette.js`의 도시 색을 고친다.
3. `js/scenery.js`의 `KITS`에 마을(집, 뒤쪽 큰 건물, 소품, 나무)을, `js/residents.js`의 `RIDES`에 탈것을 더한다. 높은 건물은 `back`에만 넣는다. `tools/gallery.html?mode=scenery`와 `mode=residents`로 확인한다.
4. `js/build/`의 건물마다 새 시대 모양을, `WORKPLACES`의 `names`에 새 이름을 더한다. 도시 회관은 `js/build/cityhall.js`의 `HALLS`와 `js/data.js`의 `HALL_NAMES`에 더하고 `tools/gallery.html?mode=halls`로 확인한다.
5. 이미 가진 이정우와 지은 건물까지 모두 바뀌는지 확인한다.

## 마무리
`tasks.md`와 `changelog.md`를 갱신하고 `whip-jeongwoo-verify` 스킬로 검증한 뒤 커밋한다.

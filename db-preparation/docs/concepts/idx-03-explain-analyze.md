# EXPLAIN ANALYZE · FORMAT=JSON · 비용(cost)

- 단원: 인덱스
- 출처: S1 노션 '인덱스' > 추정이 아니라 실제로 확인하기
- 사용 스테이지: 1 (+보스 무작위)
- 강조: 없음

## 정의
EXPLAIN은 예고, EXPLAIN ANALYZE는 실제 실행 후 단계별 실제 시간·행 수를 붙여 보여 준다.

## 핵심 포인트
- actual time=a..b (첫 행까지 · 모든 행까지 ms), actual rows(실제 내보낸 행), loops(반복 횟수, 2 이상이면 time·rows는 1회 평균)
- UPDATE·DELETE에 EXPLAIN ANALYZE를 쓰면 실제로 바뀐다
- 추정 rows와 실제 rows가 크게 다르면 통계가 낡았을 수 있음 → ANALYZE TABLE (갱신 후에도 다르면 추정 방식의 한계, 예: KRW-LSK 2배 차이)
- EXPLAIN FORMAT=JSON: cost_info → query_cost(전체 비용 점수), read_cost(읽는 비용), eval_cost(조건 검사 비용), prefix_cost(그 단계까지 누적)
- cost는 실제 실행 시간이 아님 → 실행 계획 + 실제 시간/행 수를 함께 봐야 함
- 옵티마이저는 추정 비용이 가장 낮은 계획을 고름 → 추정이 틀리면 실제로 더 느릴 수 있음

## 출제한 문제
- s1-q12, s1-q13
- HARD: h1-4

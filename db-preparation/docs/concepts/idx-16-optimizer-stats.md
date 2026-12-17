# 옵티마이저 · 통계 · 히스토그램 · 인덱스 힌트

- 단원: 인덱스
- 출처: S1 노션 '인덱스' > 옵티마이저(Optimizer)
- 사용 스테이지: 5 (+보스 무작위)
- 강조: ★

## 정의
인덱스를 쓸지는 개발자가 아니라 옵티마이저가 비용으로 정한다. 같은 SELECT를 실행하는 방법(풀스캔/인덱스 B/C …)의 비용을 계산해 가장 낮은 것을 고른다(query_cost).

## 핵심 포인트
- 풀스캔 비용 ≈ 읽을 페이지 수 + 행마다 조건 검사 / 인덱스 비용 ≈ 인덱스 탐색 + 걸리는 행 수만큼 2차 조회 → 걸리는 행이 많아지면 인덱스가 풀스캔을 넘음
- MySQL 비용 모델은 순차·랜덤 읽기 단가를 따로 두지 않음(디스크 페이지 1.0 · 메모리 페이지 0.25). PostgreSQL은 따로(seq_page_cost 1, random_page_cost 4)
- 같은 쿼리·인덱스인데 값에 따라 뒤집힘: traded_at 좁은 범위(하루 8,328건)는 type=range/key 사용, 넓은 범위(87%, 857,159건)는 type=ALL/key=NULL(possible_keys에는 있음). 인덱스를 두고 풀스캔을 고르는 건 고장이 아니라 계산 결과. 단 MySQL은 등치(ref)에서 절반이 걸려도 인덱스를 고르는 경우가 있음 → 비율로 예측 말고 EXPLAIN·시간으로 확인
- 통계 재료: 테이블 행 수(TABLE_ROWS, 추정), Cardinality(인덱스 페이지 표본), 히스토그램
- 히스토그램: `ANALYZE TABLE trade UPDATE HISTOGRAM ON side;` 인덱스 없는 컬럼의 추정을 바로잡음. 인덱스 없고 히스토그램 없으면 = 조건은 filtered 10%로 정해 놓고 추정(실제 49%인 side='BID'도 10.00), 히스토그램 있으면 49.54. 인덱스가 있는 컬럼은 index dive를 우선하므로 히스토그램을 만들어도 rows 그대로(KRW-LSK 297,036 vs 실제 149,480). 히스토그램은 information_schema.COLUMN_STATISTICS, 표본(sampling-rate 0.12)이라 재생성마다 조금씩 다름, 삭제: DROP HISTOGRAM
- 옵티마이저가 틀렸다고 하기 전: ① ANALYZE TABLE ② 인덱스 없는 컬럼은 히스토그램 ③ 그래도면 힌트 + 이유 주석
- 힌트: USE INDEX(이 인덱스 중에서만) / FORCE INDEX(풀스캔보다 우선) / IGNORE INDEX(후보에서 제외). 최후의 수단 — 분포가 바뀌면 느린 계획을 강제, 인덱스를 지우거나 이름 바꾸면 에러
- 개발 DB vs 운영 DB 계획이 다른 이유: 건수뿐 아니라 값 분포·통계·버퍼 풀 크기

## 출제한 문제
- s5-q5, s5-q6, s5-q7, s5-q8
- 서술: e5-2
- HARD: h5-2

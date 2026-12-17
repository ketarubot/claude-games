# EXPLAIN 읽기 (컬럼 · type · Extra)

- 단원: 인덱스
- 출처: S1 노션 '인덱스' > 실행 계획 읽기
- 사용 스테이지: 1 (+보스 무작위)
- 강조: ★ (실무에서 먼저 보는 5개)

## 정의
EXPLAIN은 SELECT를 실제로 실행하지 않고 DB가 어떤 방법으로 데이터를 찾을지(실행 계획)를 보여 준다. 12개 컬럼 중 먼저 보는 5개: type · key · rows · filtered · Extra (복합 인덱스면 key_len, 서브쿼리면 select_type).

## 핵심 포인트
- type 좋은 순: system > const > eq_ref > ref > index_merge > range > index > ALL
  - const: PK/유니크로 1건 확정 / eq_ref: 조인 시 상대 테이블 정확히 1건 / ref: 비유니크 인덱스 등치 / range: BETWEEN·IN·>·LIKE 'x%' / index: 인덱스 전체 스캔 / ALL: 풀 테이블 스캔
- possible_keys = 후보, key = 실제 선택(NULL이면 인덱스 안 탐). 후보가 있는데 key가 NULL → 옵티마이저가 안 쓰기로 함
- rows = 읽을 것으로 예상되는 행 수(추정치), filtered = 조건 통과 예상 비율(%)
- key_len = 탐색에 쓴 인덱스 키 길이(바이트) → 복합 인덱스를 어디까지 탔는지
- Extra: Using index(커버링, 좋음) / Using where(읽은 뒤 WHERE로 거름) / Using index condition(ICP) / Using filesort(별도 정렬) / Using temporary(임시 테이블: GROUP BY·DISTINCT·UNION) / Using join buffer(조인 컬럼 인덱스 없음) / Impossible WHERE
- select_type: SIMPLE, PRIMARY, SUBQUERY, DERIVED(FROM 절 서브쿼리), DEPENDENT SUBQUERY(바깥 값마다 재실행 → 튜닝 대상), MATERIALIZED, UNION
- 실습: market 인덱스 없을 때 type=ALL, key=NULL, rows≈983,511 / 인덱스 생성 후 type=ref, rows=20

## 헷갈리는 것
- ALL이 항상 나쁜 것은 아님: 걸리는 행이 많으면 순차 풀스캔이 인덱스 왕복보다 빠름. 문제는 1건 찾으려고 100만 건 읽는 경우
- Using filesort의 'file'은 항상 파일을 쓴다는 뜻이 아님 (sort buffer에 들어가면 메모리에서 끝남)
- Using index(커버링) vs Using index condition(ICP, 테이블은 읽음)
- rows는 추정치라 실제 건수와 딱 맞지 않는 게 정상

## 출제한 문제
- s1-q6, s1-q7, s1-q8, s1-q9, s1-q10, s1-q11, s1-q14
- 서술: e1-2
- HARD: h1-2, h1-3

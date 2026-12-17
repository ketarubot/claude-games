# 인덱스의 대가와 정리 (INVISIBLE · 안 쓰는/중복 인덱스)

- 단원: 인덱스
- 출처: S1 노션 '인덱스' > 인덱스의 대가(Trade-off) / 실습 6
- 사용 스테이지: 4 (+보스 무작위)
- 강조: ★

## 정의
인덱스는 읽기를 빠르게 하는 대신 공간·쓰기·메모리·옵티마이저 부담을 낸다. '일단 다 걸어두자'는 흔한 실수.

## 핵심 포인트
- 비용: 디스크(인덱스마다 별도 B+트리) / INSERT 지연(인덱스 수만큼 삽입+분할) / UPDATE(인덱스 컬럼 수정 = 삭제 후 재삽입) / DELETE(모든 인덱스에서 제거+단편화) / 버퍼 풀 경쟁 / 잘못된 인덱스 선택 확률 증가
- 읽기:쓰기 비율을 봐야 함: 로그 테이블처럼 쓰기 압도적이면 최소한으로
- 반대로 맞는 인덱스가 없는 UPDATE·DELETE는 스캔한 행을 전부 잠금 → 다른 세션 쓰기까지 막힘 → 쓰기 쿼리 WHERE도 EXPLAIN
- 안 쓰는 인덱스: `sys.schema_unused_indexes`, 사용 통계 `sys.schema_index_statistics`(서버 재시작 후 쿼리가 닿은 것만 집계, PRIMARY 제외). 지우기 전에 `SHOW GLOBAL STATUS LIKE 'Uptime'` 확인
- 바로 DROP 하지 않고 `ALTER TABLE ... ALTER INDEX idx INVISIBLE`(옵티마이저만 못 봄, 인덱스는 계속 갱신) → 문제 없으면 삭제, 문제면 VISIBLE로 즉시 복구(메타데이터만 변경, 0.02초). 지운 인덱스 재생성은 오래 걸림
- 중복 인덱스: `sys.schema_redundant_indexes`. (a)는 (a,b)와 왼쪽 접두사가 겹쳐 중복. 단 InnoDB의 (a)는 실제 (a,PK)라 WHERE a=? ORDER BY PK 쿼리가 있으면 지울 때 filesort 발생 → EXPLAIN 확인
- 예: (market,traded_at)+(market) 둘 다 걸면 57.2MB, 데이터의 74%. 행이 짧을수록 비율 커짐
- 인덱스 후보는 '중요해 보이는 컬럼'이 아니라 실제 자주 실행되는 쿼리의 WHERE·JOIN·ORDER BY·GROUP BY

## 출제한 문제
- s4-q1, s4-q2, s4-q3, s4-q16
- 서술: e4-1
- HARD: h4-1

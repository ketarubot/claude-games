# 느린 쿼리 찾기 (슬로우 쿼리 로그 · sys · performance_schema · APM)

- 단원: 인덱스
- 출처: S1 노션 '인덱스' (도입부)
- 사용 스테이지: 1 (+보스 무작위)
- 강조: 없음

## 정의
느리다는 감각이 아니라 기록으로 느린 쿼리를 잡는다. 대상은 (1) 1회가 매우 느린 쿼리 (2) 빠르지만 너무 자주 실행되는 쿼리 (3) 특정 API 병목 쿼리.

## 핵심 포인트
| 수단 | 보는 것 | 쓰는 시점 |
|---|---|---|
| 슬로우 쿼리 로그 | 임계 시간을 넘긴 SQL 원문 | 오래 걸린 SQL 목록을 처음 만들 때 |
| sys 스키마 | statement_analysis의 실행 횟수·평균·누적 시간 | 자주 실행되거나 누적 시간이 큰 쿼리 |
| performance_schema | 내부 계측 원천 데이터 (sys는 이를 가공한 뷰) | 락·I/O·스레드 등 세부 원인 |
| APM | API 응답 중 DB 구간 비중 | 사용자가 느리다고 느낀 API 찾기 |
- 총 부하 = 1회 시간 × 호출 횟수 (하루 한 번 3초보다 30ms를 초당 100번이 더 부하 큼)
- 설정: `SET GLOBAL slow_query_log=ON; SET GLOBAL long_query_time=1;` → SET GLOBAL은 새 연결에만 적용, 현재 연결엔 SET SESSION도. 락 대기 시간은 제외. ALTER TABLE 같은 관리문은 log_slow_admin_statements 필요
- sys.statement_analysis의 시간은 '1.23 s' 문자열 → 숫자 정렬은 x$ 붙은 `sys.x$statement_analysis`의 total_latency
- APM 흐름: 느린 API → 트레이스 → DB 구간 → 실제 SQL → EXPLAIN

## 헷갈리는 것
- performance_schema(원천) vs sys(사람이 읽게 가공한 뷰)
- 한 번 느린 SQL만 찾는 것이 전부가 아님

## 출제한 문제
- s1-q1, s1-q2, s1-q3, s1-q4, s1-q5
- 서술: e1-1
- HARD: h1-1

# 커버링 인덱스 · ICP · SELECT * 의 위험

- 단원: 인덱스
- 출처: S1 노션 '인덱스' > 커버링 인덱스
- 사용 스테이지: 4 (+보스 무작위)
- 강조: ★

## 정의
쿼리가 참조하는 모든 컬럼(SELECT뿐 아니라 WHERE·ORDER BY·GROUP BY 컬럼까지)이 인덱스 안에 있어 테이블을 읽지 않는 상태. 증거는 Extra의 Using index. 2차 조회가 사라진다(InnoDB는 최근 바뀐 인덱스 페이지면 예외적으로 테이블을 읽음).

## 핵심 포인트
- 인덱스 (market, traded_at): `SELECT price WHERE market=...` → price가 인덱스에 없어 커버링 X (Extra 비어 있음). `SELECT market, traded_at` → Using index. price까지 포함하려면 (market, traded_at, price)
- Using index(커버링: 인덱스만 읽음) vs Using index condition(ICP: 테이블은 읽지만 조건을 엔진 레벨에서 먼저 걸러 접근 횟수를 줄임)
- SELECT *는 모든 컬럼을 요구해 커버링이 사실상 불가(모든 컬럼 인덱스 = 테이블 한 벌 더), 불필요한 데이터 네트워크 전송, 컬럼이 늘 때마다 읽고 보내는 양 증가
- 대가: 인덱스가 뚱뚱해져 쓰기 비용·버퍼 풀 점유 증가 → 모든 쿼리를 커버링으로 만들지 말고 가장 자주 호출되는 몇 개에만
- 실습 5 문제3(24시간 거래대금): 성공 기준 range + Using index

## 출제한 문제
- s4-q11, s4-q12, s4-q13, s4-q14
- 서술: e4-3
- HARD: h4-4

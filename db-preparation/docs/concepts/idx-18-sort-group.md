# 정렬·GROUP BY와 인덱스 (filesort / temporary)

- 단원: 인덱스
- 출처: S1 노션 '인덱스' > 정렬과 인덱스
- 사용 스테이지: 5 (+보스 무작위)
- 강조: 없음

## 정의
B+트리 리프는 이미 정렬돼 있으므로 정렬 컬럼이 인덱스 순서와 맞으면 읽는 순서가 곧 정렬 결과 → LIMIT이 차면 멈출 수 있음.

## 핵심 포인트
- (market)만 있을 때 WHERE market=? ORDER BY traded_at DESC → Using filesort. (market, traded_at)이면 filesort 사라지고 Extra: Backward index scan(DESC라 리프를 거꾸로). ASC면 Extra 비어 있음
- 등치 컬럼 바로 뒤에 ORDER BY 컬럼
- MySQL 8은 인덱스 컬럼마다 방향 지정 가능: (market ASC, traded_at DESC) → ORDER BY market ASC, traded_at DESC LIMIT 20이 354ms(ALL+filesort) → 0.09ms. 한 마켓만 보는 화면은 거꾸로 읽기로 충분, 방향 지정은 여러 마켓을 한 목록에 섞을 때만
- GROUP BY: 인덱스 없는 컬럼 → Using temporary (MySQL 8.0부터 GROUP BY가 자동 정렬 안 함 → filesort 없음). market 인덱스 있으면 type=index, Using index(정렬된 순서로 읽으며 집계). 집계값(COUNT(*))으로 정렬하면 인덱스 순서로 대신 못 해 Using temporary; Using filesort

## 출제한 문제
- s5-q13, s5-q14

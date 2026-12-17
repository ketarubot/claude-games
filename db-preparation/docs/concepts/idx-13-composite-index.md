# 복합 인덱스 · 왼쪽 접두사 · 컬럼 순서 · key_len

- 단원: 인덱스
- 출처: S1 노션 '인덱스' > 복합 인덱스
- 사용 스테이지: 4 (+보스 무작위)
- 강조: ★

## 정의
(a, b)는 a로 정렬하고 a가 같으면 b로 정렬한 B+트리 하나. 인덱스 두 개가 아니라 정렬 기준이 두 단계. 사전 순서와 같다.

## 핵심 포인트
- 왼쪽 접두사 법칙, INDEX(a,b,c): a / a,b / a,b,c 사용 O. WHERE 작성 순서는 무관(옵티마이저 재배치). b 단독·c 단독은 시작점이 없어 X(MySQL 8 skip scan 가능). a=1 AND c=3은 a로 좁히고 c는 ICP로 인덱스에서 거름. a>1 AND b=2는 a가 범위를 정하고 b는 거르는 데만 사용
- 단일 인덱스 2개: 하나만 사용(또는 Using intersect) → market로 찾은 뒤 side 안 맞는 행을 버림(Using where). 복합 1개는 처음부터 둘 다 맞는 것만 읽음(38~40ms → 13~15ms, rows 68,188 → 23,746)
- (market, side) vs (side, market): market 단독 조회에서 (market,side)는 ref 32.3ms, (side,market)은 ALL 219.9ms(6.8배). 등치만이면 순서 차이 없고, 진짜 이유는 왼쪽 접두사 재사용
- 컬럼 순서: ① 등치(=) 컬럼 앞 ② 등치 여럿이면 다른 쿼리에서도 단독 쓰이는 컬럼 앞 ③ 범위(>, BETWEEN, LIKE 'x%')는 뒤 — 범위 뒤 컬럼은 탐색 범위도 정렬도 못 함. 카디널리티만으로 정하지 않음(보조)
- 범위 vs 정렬 컬럼이 다를 때: 범위에 걸리는 행이 적으면 범위 컬럼 먼저, 많고 LIMIT 작으면 정렬 컬럼 먼저 → 재서 고름 (KRW-XRP 예: 427행이면 (m,t,p) 0.66ms vs (m,p,t) 3.3ms / 32,771행이면 31ms vs 0.41ms)
- 같은 컬럼이 범위+정렬(traded_at)이면 한 번에 처리: `(market, traded_at)` + ORDER BY traded_at DESC → Backward index scan, filesort 없음
- key_len: market VARCHAR(20) utf8mb4 NOT NULL = 20×4+2 = 82. (market,traded_at)에서 82면 market까지, 89면 traded_at(DATETIME(3) 7B)까지. (market,side) 둘 다 타면 100(82+18). 컬럼명으로 보려면 FORMAT=JSON의 used_key_parts

## 출제한 문제
- s4-q4, s4-q5, s4-q6, s4-q7, s4-q8, s4-q9, s4-q10, s4-q15
- 서술: e4-2
- HARD: h4-2, h4-3

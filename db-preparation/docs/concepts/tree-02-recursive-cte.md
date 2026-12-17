# CTE와 재귀 쿼리 (WITH RECURSIVE)

- 단원: 계층 구조 설계
- 출처: S2 노션 '비교 & 정리' (CTE 상세 페이지는 비공개/미열람) · S1 노션 '인덱스' 재귀 CTE 100만 건 생성 예
- 사용 스테이지: 8 (+보스 무작위)
- 강조: ★

## 정의
- CTE(Common Table Expression): 쿼리 안에서 임시로 쓰는 이름 있는 결과 집합, `WITH` 절로 정의
- 재귀 CTE: `WITH RECURSIVE`로 자기 자신을 참조. 기본(Anchor) 케이스 = 재귀의 시작점, 재귀(Recursive) 케이스 = CTE 자신을 참조해 반복 실행, 둘은 `UNION ALL`로 결합

## 핵심 포인트
- 계층 깊이를 몰라도 한 번의 쿼리로 모든 자손을 조회
- 활용: 모든 조상 조회, 특정 깊이 제한, 경로(Path) 문자열 생성, 카테고리별 상품 수 집계 등
- 장점: 가변 깊이 지원, 단일 쿼리, 표준 SQL, 가독성
- MySQL 재귀 CTE 기본 최대 1,000단계(cte_max_recursion_depth) → 초과하면 ERROR 3636. 100만 단계는 `SET SESSION cte_max_recursion_depth = 1000000`로 올려야 함 (SESSION = 현재 연결에서만)
- 폐쇄 테이블이 필요한 경우 중 하나: 재귀 쿼리를 쓸 수 없는 레거시·MySQL 5.7 이하

## 출제한 문제
- s8-q6, s8-q7
- HARD: h8-2

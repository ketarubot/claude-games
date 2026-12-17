# 계층 구조: 폐쇄 테이블 모델 (Closure Table)

- 단원: 계층 구조 설계
- 출처: S2 노션 '폐쇄 테이블 모델' · '비교 & 정리'
- 사용 스테이지: 8 (+보스 무작위)
- 강조: ★

## 정의
모든 조상-자손 관계를 미리 계산해 별도 경로 테이블에 저장. '모든 숨겨진 조상-자손 관계를 미리 찾아 테이블에 가두어(close) 버렸다'는 뜻. 조회 시점의 재귀를 저장 시점으로 옮긴다.

## 핵심 포인트
- 테이블 2개: 노드 테이블(category_closure: category_id, name) + 경로 테이블(category_path: ancestor_id, descendant_id, depth, PK (ancestor_id, descendant_id), FK 둘 다 노드 참조)
- depth = 두 노드 사이 거리(자기 자신 0, 직속 부모/자식 1). 자기 자신 경로(depth=0)도 저장
- 예: 노트북 → 노트북(0), 컴퓨터(1), 전자제품(2) 모두 저장 (인접 리스트는 노트북→컴퓨터만)
- 인덱스: idx_descendant(descendant_id), idx_depth(depth). ancestor_id는 PK의 앞 컬럼이라 PK 인덱스로 이미 커버되어 별도 인덱스 불필요
- 모든 자손 조회: `SELECT * FROM category_closure c JOIN category_path p ON c.category_id = p.descendant_id WHERE p.ancestor_id = 1;` — 재귀 없이 단순 JOIN. 조인 조건을 c.category_id = p.ancestor_id로 바꾸면 행 수는 같아도 모든 행의 이름이 '전자제품'으로 찍히는 버그
- 실행 원리: 옵티마이저가 WHERE p.ancestor_id=1이 걸린 category_path를 드라이빙 테이블로 선택(Nested Loop Join), PK 범위 탐색(B+트리 3~4번 내려가 (1,…) 시작점 → 옆으로 읽다 (2,…)에서 멈춤), 클러스터드 인덱스라 같은 ancestor_id 행이 인접해 한두 페이지 순차 읽기, 리프에 depth까지 있어 추가 조회 없음
- 데이터 조작: 추가 = 자기 자신 경로 + 모든 조상과의 경로 계산 입력 / 삭제·이동 = 관련 모든 경로 수정 → 복잡
- 언제 쓰나: 조회가 압도적으로 많고(쓰기 드묾), 데이터가 수만 개 이상이고 깊이가 깊고(10단계+), 재귀 쿼리를 못 쓰는 경우. 대부분은 인접 리스트 + CTE로 충분 → 성능 문제가 실제로 생길 때 도입 검토. 구조가 잘 안 변하면 애플리케이션 캐시도 좋은 방법

## 출제한 문제
- s8-q8, s8-q9, s8-q10, s8-q11, s8-q12, s8-q13, s8-q14, s8-q15
- 서술: e8-2, e8-3
- HARD: h8-3, h8-4

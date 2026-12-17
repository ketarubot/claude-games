# 계층 구조: 인접 리스트 모델 (Adjacency List)

- 단원: 계층 구조 설계
- 출처: S2 노션 '인접 리스트 모델'
- 사용 스테이지: 8 (+보스 무작위)
- 강조: ★

## 정의
각 행이 자신의 부모를 참조하는 방식. 각 노드가 부모를 가리키는 외래 키(parent_id)를 가지고, 루트는 부모가 없으므로 NULL. 같은 테이블을 참조하는 자기 참조(Self-Referencing) 외래 키.

## 핵심 포인트
- 계층 구조 예: 쇼핑몰 카테고리, 조직도, 게시판 댓글·대댓글, 폴더 구조, 메뉴. 관계형 DB는 평면적 2차원 테이블이라 별도 설계 필요
- 테이블: category(category_id PK AUTO_INCREMENT, name, parent_id NULL, FK parent_id → category(category_id))
- 루트: `WHERE parent_id IS NULL` / 직속 자식: `WHERE parent_id = 1` / 부모 조회는 셀프 조인: `SELECT p.* FROM category c JOIN category p ON c.parent_id = p.category_id WHERE c.category_id = 7`
- where절이 없는 SELECT *는 튜플 14개·애트리뷰트 3개(자료 데이터 기준)
- 장점: 직관적, 추가·이동·삭제 단순(이동은 parent_id UPDATE 한 번), 저장 공간 효율(노드당 1행), 외래 키로 참조 무결성
- 한계: 깊이를 모르는 상태에서 모든 자손(손자·증손자…)·조상을 한 번에 조회하기 어려움. 애플리케이션 반복 호출은 네트워크 비용·성능 저하, JOIN 고정 깊이·UNION ALL은 가변 깊이에 대응 불가 → 재귀 CTE 필요

## 출제한 문제
- s8-q1, s8-q2, s8-q3, s8-q4, s8-q5
- 서술: e8-1
- HARD: h8-1

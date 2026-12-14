# PostgreSQL과의 차이 (읽어보기)

- 단원: 인덱스
- 출처: S1 노션 '인덱스' > PostgreSQL과 무엇이 다른가?
- 사용 스테이지: 3 (+보스 무작위)
- 강조: 없음

## 핵심 포인트
| | MySQL(InnoDB) | PostgreSQL |
|---|---|---|
| 저장 | PK 순서로 정렬 저장(클러스터형) | Heap(저장 순서 없음) |
| PK | 테이블 그 자체 | 별도 B-tree 하나 |
| 인덱스 리프 | PK 값 | 물리 위치(ctid) |
| 2차 조회 | PK로 클러스터형 재탐색 | ctid로 바로 접근 |
- PostgreSQL CLUSTER 명령은 한 번 정렬만 하고 유지되지 않음
- 인덱스 종류: B-tree(기본) / GIN(JSONB·배열·전문 검색) / GiST(위치·범위) / BRIN(시간순 초대용량 로그, 크기 극소) / Hash(등치 전용)
- 부분 인덱스 `CREATE UNIQUE INDEX ... WHERE deleted_at IS NULL` (MySQL은 함수 기반 인덱스로 대체)
- 표현식 인덱스는 MySQL도 8.0.13+ 지원 → 차이 아님

## 출제한 문제
- s3-q15

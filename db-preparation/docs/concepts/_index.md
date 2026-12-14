# 개념 목록

출처 약칭: **S1** = 2026학년도 2학기 데이터베이스 프로그래밍 노션(abrupt-hedge-9ed.notion.site, 지혜T) / **S2** = 2026학년도 2학년 2학기 DB(박제현T) 노션(autumn-dichondra-295.notion.site)
두 자료는 서로 다른 파트이고 일부 겹침(B+트리·PK·인덱스, 자연키/대리키, CTE). 겹치는 개념은 해당 파일의 '출처'에 함께 표기.
읽지 못한 부분: S1 '조인'·'트랜잭션' 페이지는 노션에서 '작성 중'이라 일부만 공개 / S2 '데이터 변경 이력 설계'는 도입부만, CTE·실습과제 1~3·5 등 일부 페이지는 과제 모음 목록에 노출되지 않음.

## S1 — 인덱스
| 파일 | 개념 | 한 줄 요약 | 강조 | 스테이지 |
|---|---|---|---|---|
| idx-01-slow-query-detect.md | 느린 쿼리 찾기 | 슬로우 로그·sys·performance_schema·APM, 총 부하=1회×횟수 |  | 1 |
| idx-02-explain-columns.md | EXPLAIN 읽기 | type 순서·key·rows·Extra 신호 | ★ | 1 |
| idx-03-explain-analyze.md | EXPLAIN ANALYZE·cost | 실제 시간·loops, cost≠시간 |  | 1 |
| idx-04-page-bufferpool.md | 페이지·버퍼 풀 | 16KB 페이지, 캐시, 히트율 |  | 2 |
| idx-05-innodb-vs-myisam.md | InnoDB vs MyISAM | 트랜잭션·행 잠금·클러스터 저장 |  | 2 |
| idx-06-index-structure-choice.md | 왜 B+트리인가 | 배열/해시/BST 탈락 이유 | ★ | 2 |
| idx-07-bplus-tree.md | B+트리·팬아웃·깊이 | 928·230, 깊이 3≈2억 건 | ★ | 2 |
| idx-08-split-merge-fragmentation.md | 분할·병합·단편화 | 무작위 삽입 분할, fill factor |  | 2 |
| idx-09-clustered-secondary.md | 클러스터형 vs 세컨더리 | 리프 내용 차이, 2차 조회 | ★ | 3 |
| idx-10-pk-choice-uuid.md | PK 선택(UUID) | 키 길이·삽입 순서 두 축 | ★ | 3 |
| idx-11-unique-index.md | 유니크 인덱스·멱등키 | 제약=인덱스, NULL 중복 |  | 3 |
| idx-12-index-tradeoff.md | 인덱스의 대가·정리 | INVISIBLE, 중복·미사용 인덱스 | ★ | 4 |
| idx-13-composite-index.md | 복합 인덱스 | 왼쪽 접두사·컬럼 순서·key_len | ★ | 4 |
| idx-14-covering-icp.md | 커버링·ICP | Using index vs index condition | ★ | 4 |
| idx-15-cardinality-selectivity.md | 카디널리티·선택도 | side 같은 저카디널리티 | ★ | 5 |
| idx-16-optimizer-stats.md | 옵티마이저·통계·힌트 | 비용 기반, 히스토그램 | ★ | 5 |
| idx-17-index-killers.md | 인덱스 못 타는 경우 | 함수·형변환·LIKE·OR | ★ | 5 |
| idx-18-sort-group.md | 정렬·GROUP BY | filesort·temporary 제거 |  | 5 |
| idx-19-time-charset.md | 시간·문자셋 | UTC, DATETIME vs TIMESTAMP, utf8mb4 |  | 5 |
| idx-20-postgres-diff.md | PostgreSQL 차이 | Heap·ctid·부분 인덱스 |  | 3 |

## S1 — 조인·트랜잭션 (작성 중 페이지)
| 파일 | 개념 | 한 줄 요약 | 강조 | 스테이지 |
|---|---|---|---|---|
| join-01-join-tuning.md | 조인 알고리즘·쿼리 튜닝 | 중첩 루프 비용, 해시 조인, LEFT JOIN·NOT IN 함정 | ★ | 6 |
| tx-01-transaction-acid.md | 트랜잭션·ACID | 원자성=Undo·지속성=Redo, autocommit, 멱등키 | ★ | 6 |

## S2 — 공통 코드·계층 구조·변경 이력
| 파일 | 개념 | 한 줄 요약 | 강조 | 스테이지 |
|---|---|---|---|---|
| code-01-common-code.md | 공통 코드 | 코드값 분리, 그룹/상세 복합 PK | ★ | 7 |
| code-02-common-code-cons.md | 공통 코드 단점·캐싱 | 조인 지옥 → 앱 매핑·TTL 캐시 | ★ | 7 |
| code-03-enum-hybrid.md | 공통 코드 vs ENUM | 선택 기준 Decision Tree, 하이브리드 | ★ | 7 |
| code-04-common-code-vs-business.md | 공통 코드 vs 비즈니스 설계 | 자연키·FK 미사용 이유 | ★ | 7 |
| tree-01-adjacency-list.md | 인접 리스트 | parent_id 자기 참조 | ★ | 8 |
| tree-02-recursive-cte.md | 재귀 CTE | Anchor+Recursive, UNION ALL | ★ | 8 |
| tree-03-closure-table.md | 폐쇄 테이블 | 모든 조상-자손 경로 저장 | ★ | 8 |
| hist-01-change-history-why.md | 변경 이력이 필요한 이유 | 누가·언제·왜·이전 값 | ★ | 8 |

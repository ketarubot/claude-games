/* ============================================================
   단서(힌트) 데이터. questions.js 다음에 로드되어 QUESTIONS에 합쳐진다.
   - theme: 구역(방) 디자인 종류 (server / lab / console / core)
   - clues: 구역 안에 놓이는 단서. lockedBy(구역 내 문제 인덱스)가 있으면 '상자 단서':
            그 문제를 맞혀야 상자가 열린다. 없으면 열린 단서(조사하면 바로 얻음).
   - map:   문제 인덱스 → 연결 단서 id 목록 (문제 창의 '관련 단서'에 표시)
   원칙: 핵심 개념만. 정답 문장(특히 빈칸 정답)을 그대로 쓰지 않는다.
   ============================================================ */
const CLUE_DATA = [
  { theme:"server",
    clues:[
      { id:"c0a", kind:"서버 랙 메모", title:"랙에 붙은 장애 메모 — 주문 상태", lines:[
        "orders.order_status (VARCHAR) 에 이렇게 쌓여 있다:",
        "  '주문완료' / '주문 완료' / 'ORDER_COMPLETE' / '배송증'",
        "• WHERE order_status = '주문완료' → 3건이어야 하는데 1건만 조회됨",
        "• 기획팀: '주문완료'를 '주문성공'으로 바꾸자 → 수백만 건 UPDATE (락)",
        "• 영어 서비스를 추가하려면 'Order Complete'를 어디서 가져오나?"] },
      { id:"c0b", kind:"벽 포스터", title:"공통 코드 한 장 요약", lines:[
        "코드값은 업무 테이블에, 사람이 읽는 이름은 매핑 테이블에.",
        "orders.order_status = 'PAID'  →  화면 표시: 결제완료",
        "매핑 테이블: common_code_detail (group_code, code, name, sort_order)",
        "• 이름을 바꿔야 할 때 고치는 곳은 어디인가? (실제 주문 데이터는?)",
        "• 이름을 한글/영문으로 따로 둘 수 있다면 무엇이 쉬워지나?"] },
      { id:"c0c", kind:"모니터 화면", title:"코드 테이블 설계 노트", lines:[
        "1차 설계: code(PK) + name",
        "문제: ORDER_STATUS의 CANCEL, PAYMENT_STATUS의 CANCEL — 같은 코드값이 여러 그룹에 있다",
        "해결: 그룹 코드 테이블 + 상세 코드 테이블 (group_code, code, name)",
        "한 행을 특정하려면 그룹과 코드가 둘 다 필요하다 → 이 PK는 어떻게 부를까?"] },
      { id:"c0d", kind:"벽 도표", title:"실무에서 코드로 관리하는 데이터", lines:[
        "상태값: 주문(ORDER … CANCEL), 회원(ACTIVE …), 결제(PENDING …)",
        "유형/종류: 회원 유형, 상품 유형, 결제 수단",
        "카테고리성: 배송 방법, 문의 유형",
        "기타 코드성: 성별(MALE/FEMALE), 요일(MON~SUN)",
        "→ 공통점: 값의 종류가 정해져 있고 자주 바뀌지 않는다."] },
      { id:"c0e", kind:"화이트보드", title:"카테고리 트리와 표", lines:[
        "전자제품 ─ 컴퓨터 ─ 노트북",
        "category (category_id, name, parent_id)",
        "  1  전자제품  (비어 있음)",
        "  4  컴퓨터    1",
        "  7  노트북    4",
        "각 행은 '나의 부모는 누구인가?'에 답한다.",
        "• 부모가 없는 최상위 행의 parent_id 는 어떻게 표시할까?",
        "• 같은 테이블의 PK를 가리키는 FK를 뭐라 부를까?"] },
      { id:"c0x", kind:"비상 보관함", lockedBy:1, title:"폐쇄 테이블 스케치", lines:[
        "노트북 한 가지에 대해 적어 둘 항목: 자기 자신 · 컴퓨터 · 전자제품 (각각 얼마나 떨어져 있는지도)",
        "인접 리스트는 직속 부모만 알고, 이 모델은 위로 이어지는 연결을 전부 따로 적어 둔다.",
        "한 번 적어 두면 조회는 단순해진다."] },
      { id:"c0y", kind:"비상 보관함", lockedBy:3, title:"고객 클레임 기록", lines:[
        "• 고객: '10,000원에 주문했는데 12,000원이 결제됐다' → 상품 테이블엔 현재 가격만 있다",
        "• 배송 반송: 주소를 바꾼 건 고객인가, 시스템 오류인가?",
        "• 감사관: '한도가 바뀐 경위를 보여 달라'",
        "현재 테이블 하나만으로 이 질문들에 증명할 수 있을까?"] },
      { id:"c0z", kind:"비상 보관함", lockedBy:7, title:"인접 리스트 장단점 메모", lines:[
        "직속 부모/자식 조회: parent_id 한 번으로 끝",
        "노드 이동: parent_id 를 UPDATE 한 번",
        "하지만 '전자제품 아래 전부'를 요청받으면: 직속 자식 → 그 자식의 자식 → … ",
        "계층 깊이를 모르면 몇 번을 반복해야 할까?"] }
    ],
    map:[["c0a"],["c0b"],["c0c"],["c0b"],["c0b"],["c0d"],["c0e"],["c0e"],["c0e"],["c0z"],["c0x"],["c0x"],["c0y"],["c0y"]] },

  { theme:"lab",
    clues:[
      { id:"c1a", kind:"화이트보드", title:"키의 두 종류", lines:[
        "대리키: 시스템이 만든 의미 없는 숫자 — 비즈니스 키가 바뀌어도 영향이 적다",
        "반대편 키: 값 자체에 의미가 있다 (문자열 코드 등)",
        "• 일반 업무 테이블(member, orders)은 어느 쪽이 권장될까?",
        "• 변경이 거의 없고 참조용인 코드성 테이블은?"] },
      { id:"c1b", kind:"홀로그램 도표", title:"조회 결과 비교", lines:[
        "SELECT order_id, order_status_id FROM orders;   →  10, 15, 10, 20 …",
        "SELECT order_id, order_status    FROM orders;   →  ORDER, SHIPPING, ORDER …",
        "어느 쪽이 조인 없이 의미를 읽을 수 있나?"] },
      { id:"c1c", kind:"모니터 화면", title:"Enum 매핑", lines:[
        "public enum OrderStatus { ORDER, SHIPPING, CANCEL }",
        "DB에 'ORDER' (문자열) 저장 → enum 이름과 DB 값이 그대로 대응",
        "DB에 10 (숫자) 저장 → '10 = ORDER' 같은 별도 규칙이 필요"] },
      { id:"c1d", kind:"책상 메모", title:"외래 키 조건", lines:[
        "FK는 참조 대상 테이블의 PK 구성을 그대로 따라야 한다.",
        "common_code_detail 의 PK = (group_code, code)",
        "→ orders 에 FK를 걸려면 어떤 컬럼들이 필요해질까? 그 컬럼에는 주문마다 어떤 값이 들어갈까?"] },
      { id:"c1e", kind:"모니터 화면", title:"코드 사용 두 가지 경우", lines:[
        "경우 A: 결제 수단 → 화면 목록 표시, 이름 변환만",
        "   CommonCodeCache.getName('PAYMENT_METHOD', code)",
        "경우 B: 주문 상태 → 코드값으로 분기",
        "   if (order.status == \"SHIPING\") { … }   // 오타인데도 문법 오류가 없다",
        "코드값에 따라 로직이 달라지는가? 문자열은 무엇이든 유효한 값이다."] },
      { id:"c1f", kind:"화이트보드", title:"재귀 CTE 조각", lines:[
        "WITH RECURSIVE tree AS ( 시작점 SELECT  ⟷  tree를 참조하는 SELECT )  SELECT …   (두 SELECT는 이어 붙는다)",
        "깊이를 몰라도 한 번의 쿼리로 모든 자손을 가져온다."] },
      { id:"c1x", kind:"연구 보관함", lockedBy:0, title:"FK 비용 메모", lines:[
        "orders 는 INSERT 가 매우 많은 테이블",
        "FK가 있으면 INSERT 때마다 DB가 무슨 일을 더 해야 할까?",
        "정합성을 DB 말고 어디에서 지킬 수 있을까?"] },
      { id:"c1y", kind:"연구 보관함", lockedBy:3, title:"속성 확장 두 방식", lines:[
        "방식 A: attr1, attr2 같은 범용 컬럼을 두고 그룹 테이블에 의미를 적어 둔다",
        "방식 B: EAV — 속성마다 따로 쌓는 구조 (속성이 매우 가변적일 때)",
        "B의 대가: 조회 성능 저하, 쿼리 복잡도 증가",
        "실무에서 가장 간단하고 효율적이라고 하는 쪽은?"] },
      { id:"c1z", kind:"연구 보관함", lockedBy:7, title:"계층 모델 비교표", lines:[
        "인접 리스트 — parent_id 한 컬럼 / 구조가 단순 / 깊이를 모르는 조회에는 재귀 도구가 필요",
        "폐쇄 테이블 — 노드 테이블 + 관계 전용 테이블(위쪽 노드, 아래쪽 노드, 거리) / 조회에 재귀가 필요 없음",
        "두 모델 모두 장점과 대가가 있다. 읽기와 쓰기 중 어느 쪽이 무거워지는지 비교해 보자.",
        "어느 모델부터 시작할지는 상황(규모, 읽기/쓰기 비율, 버전)을 보고 정한다."] }
    ],
    map:[["c1a"],["c1a","c1b"],["c1b"],["c1c"],["c1d"],["c1x"],["c1e"],["c1e"],["c1y"],["c1f","c1z"],["c1f","c1z"],["c1z"],["c1z"],["c1z"]] },

  { theme:"console",
    clues:[
      { id:"c2a", kind:"관제 모니터", title:"NULL 비교 규칙", lines:[
        "SQL에서 NULL은 '값이 없음(알 수 없음)'이다.",
        "WHERE parent_id = NULL   → 어떤 행도 참이 되지 않는다",
        "NULL 여부는 = 가 아니라 전용 비교 구문으로 확인해야 한다."] },
      { id:"c2b", kind:"출력물", title:"셀프 조인 읽는 법", lines:[
        "FROM category c JOIN category p ON c.parent_id = ( ??? )",
        "c = 자식 역할, p = 부모 역할 (같은 테이블에 별칭 두 개)",
        "자식의 parent_id 는 부모의 어떤 컬럼을 가리키는가?",
        "p.* 는 p 쪽 컬럼만 가져온다 (c 쪽 컬럼은 포함되지 않음)",
        "직속 자식 조회: WHERE parent_id = (부모의 id)"] },
      { id:"c2c", kind:"프린터 출력", title:"CTE 용어집", lines:[
        "CTE: WITH 로 정의하는 이름 있는 임시 결과 집합",
        "재귀 CTE: WITH RECURSIVE — 자기 자신을 참조",
        "기본 케이스(Anchor): 재귀의 시작점 / 재귀 케이스: CTE 자신을 참조해 반복",
        "두 부분은 하나의 결과로 이어 붙는다.",
        "트리의 '모든 자손' = 시작점의 자식 → 그 자식의 자식 → … 끝까지"] },
      { id:"c2d", kind:"벽 스크린", title:"category_path 읽는 법", lines:[
        "category_path (조상 ID, 자손 ID, 거리)",
        "거리는 자기 자신 → 직속 부모/자식 → 한 단계 건너(손자) 순으로 커진다.",
        "노드 이름은 노드 테이블에 있다. 어느 쪽 이름이 필요한지에 따라 조인하는 컬럼이 달라진다.",
        "조상만 보려면 '자기 자신'(가장 작은 거리)을 어떻게 제외할까?"] },
      { id:"c2e", kind:"케이블 라벨", title:"행 수 세는 요령", lines:[
        "셀프 조인에서 부모가 없는(최상위) 행은 짝이 없어 결과에서 빠진다.",
        "경로 테이블을 세기 전에 '자기 자신 경로'가 들어 있는지 먼저 확인하자."] },
      { id:"c2x", kind:"관제 보관함", lockedBy:1, title:"EXPLAIN type 해설", lines:[
        "ALL: 테이블 전체를 훑는 풀 스캔",
        "ref: 인덱스(또는 PK 앞부분)로 일치하는 여러 행을 찾음",
        "eq_ref: 조인 대상을 PK/유니크 키로 정확히 1건씩 찾음",
        "조인 대상 테이블(category_closure)은 어떤 방식으로, 몇 건씩 찾는지 생각해 보자."] },
      { id:"c2y", kind:"관제 보관함", lockedBy:3, title:"예제 트리", lines:[
        "전자제품(1) ─ 컴퓨터(2) ─ 노트북(4), 데스크탑(5)",
        "          └ 스마트폰(3) ─ 애플(6), 삼성(7)",
        "경로 테이블에는 모든 노드의 '자기 자신' 경로도 들어간다.",
        "각 노드가 자기 자손 수만큼 행을 가진다고 생각해 보자."] },
      { id:"c2z", kind:"관제 보관함", lockedBy:5, title:"재귀 쿼리를 읽는 감각", lines:[
        "WITH 블록은 '정의'이고, 마지막 SELECT 가 '조회'다.",
        "시작점(앵커)은 반복 전에 먼저, 재귀 부분은 앵커 결과를 받아 반복된다."] }
    ],
    map:[["c2a"],["c2b"],["c2b"],["c2b"],["c2b","c2e"],["c2b"],["c2c","c2z"],["c2c"],["c2d"],["c2y","c2e"],["c2d","c2y"],["c2d","c2y"],["c2d"],["c2x"]] },

  { theme:"core",
    clues:[
      { id:"c3a", kind:"코어 패널", title:"장애 증상 로그", lines:[
        "orders.order_status 값: '주문완료' '주문 완료' 'ORDER_COMPLETE' '배송증'",
        "기획 요청: '주문완료' → '주문성공' 으로 변경",
        "영어 서비스 추가 요청",
        "→ 증상 세 가지를 각각 한 단어로 요약해 보자."] },
      { id:"c3b", kind:"작업 매뉴얼", title:"외래 키 체크리스트", lines:[
        "① FK는 참조 PK의 구성을 따라야 한다 → 공통 코드 상세 테이블의 PK는?",
        "② 대량 INSERT 테이블에서 FK 검증은 어떤 비용을 만들까?",
        "③ 값의 정합성은 누가 책임지는가? (앱 레벨 검증)"] },
      { id:"c3c", kind:"홀로 패널", title:"폐쇄 테이블 한 줄 요약", lines:[
        "인접 리스트: 각 노드는 부모만 안다 → 자손 찾기는 반복/재귀",
        "폐쇄 테이블: 노드 테이블 + 관계 전용 테이블 (위쪽 노드, 아래쪽 노드, 거리)",
        "재귀가 필요한 계산을 언제 해 두는가? 조회할 때? 데이터를 넣을 때?",
        "노드를 넣거나 옮기거나 지울 때 관계 테이블에서는 무슨 일이 생길지 상상해 보자."] },
      { id:"c3d", kind:"콘솔 로그", title:"이력이 없는 테이블 문의", lines:[
        "UPDATE 뒤에 사라지는 정보를 생각해 보자:",
        "   변경한 주체 · 변경 시점 · 변경 사유 · 변경 전 값"] },
      { id:"c3e", kind:"벽 사전", title:"키 용어", lines:[
        "시스템이 붙이는 의미 없는 번호 키: BIGINT 컬럼에 자동으로 1씩 증가하는 속성을 건다.",
        "의미를 가진 값(문자열 코드)을 그대로 PK로 쓰는 키: 코드성 테이블에서 조인 없이 의미를 알 수 있다."] },
      { id:"c3f", kind:"설계 도면", title:"공통 코드 도입 키워드", lines:[
        "키워드(순서 없음): 그룹/상세 코드 · 하드코딩 · 문제 발견 · 코드값과 이름 분리 · 매핑 테이블",
        "'왜 바꿨는가'를 따라가면 순서가 보인다: 원인 → 해결 → 저장 위치 → 범용화"] },
      { id:"c3x", kind:"코어 보관함", lockedBy:5, title:"재귀 CTE 두 부분", lines:[
        "재귀 CTE = 기본 케이스(Anchor) + 재귀 케이스(CTE 자신 참조)",
        "두 부분은 UNION 계열 연산자로 이어 붙인다 (중복을 지우지 않는 쪽).",
        "계층을 앱이 반복 호출로 푼다면: 호출 횟수가 늘수록 무엇이 커질까?"] },
      { id:"c3y", kind:"코어 보관함", lockedBy:6, title:"B+Tree 인덱스 메모", lines:[
        "PK (ancestor_id, descendant_id) 는 ancestor_id 순으로 정렬되고, 같은 값 안에서는 descendant_id 순.",
        "descendant_id 로 조상을 찾는 반대 방향은 어떨까? (정렬 순서를 떠올려 보자)",
        "비용 식 O(log N + K·log M) 에서 N, K 가 각각 무엇을 세는지 생각해 보자."] },
      { id:"c3z", kind:"코어 보관함", lockedBy:7, title:"환경·속성 메모", lines:[
        "재귀 CTE는 MySQL 8.0부터 쓸 수 있다. 5.7 이하에는 없다.",
        "EAV: 속성을 (엔티티, 속성명, 값) 행으로 저장 — 유연하지만 조인·집계가 복잡하다."] }
    ],
    map:[["c3a"],["c3b"],["c3c"],["c3c"],["c3d"],["c3e"],["c3e"],["c3x"],["c3x"],["c3y"],["c3y","c3c"],["c3z"],["c3f"],["c3z"]] }
];

// QUESTIONS에 합치기
CLUE_DATA.forEach((d,k)=>{
  const room = QUESTIONS.rooms[k];
  room.theme = d.theme; room.clues = d.clues;
  d.map.forEach((ids,i)=>{ room.items[i].clue = ids; });
});

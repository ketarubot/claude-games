# 유니크 인덱스 / 멱등키

- 단원: 인덱스
- 출처: S1 노션 '인덱스' > 유니크 인덱스
- 사용 스테이지: 3 (+보스 무작위)
- 강조: 없음

## 정의
UNIQUE 제약을 걸면 그 컬럼에 세컨더리 인덱스가 만들어지고 INSERT마다 그 인덱스로 중복을 검사한다. 제약과 인덱스는 같은 물건.

## 핵심 포인트
- 유니크 컬럼 등치 조회는 PK처럼 type=const로 1건 확정
- 중복 INSERT: ERROR 1062 (23000) Duplicate entry
- 'SELECT로 있는지 확인 후 INSERT'는 두 요청이 동시에 들어오면 둘 다 통과(경쟁 상태) → UNIQUE로 DB가 막아야 함
- 실무 사용: 이메일·아이디 중복 가입, 같은 주문 두 번 방지(멱등키)
- NULL끼리는 같다고 보지 않아 여러 건 들어감 → 소프트 삭제에서 문제
- 해법: PostgreSQL 부분 인덱스 `WHERE deleted_at IS NULL`, MySQL 8.0.13+ 함수 기반 인덱스 `((IF(deleted_at IS NULL, email, NULL)))`
- SHOW INDEX의 Non_unique = 0이 유니크 인덱스

## 출제한 문제
- s3-q12, s3-q13, s3-q14
- HARD: h3-4

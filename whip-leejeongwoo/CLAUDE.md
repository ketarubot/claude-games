# 이정우 문명 타이쿤

## 핵심 목표
수풀에 숨은 이정우를 채찍으로 뽑아 도시의 건물에 배치하고, 딴짓하는 이정우를 채찍으로 깨우며 작은 마을을 점점 큰 도시로 키우는 끝없는 3D 방치형 타이쿤.

## 커밋 전 검증 (필수)
**커밋하기 전에 반드시 `whip-jeongwoo-verify` 스킬을 실행하고, 통과하지 못하면 커밋하지 않는다.**
스킬 위치: `.claude/skills/whip-jeongwoo-verify/SKILL.md`

## 깨면 안 되는 규칙
- 일꾼은 전원 이정우다. 모두 **반뿔테 안경**을 쓰고 **광대가 살짝 튀어나온** 얼굴이다.
- 시대가 바뀌면 이미 가진 이정우까지 **전원**의 옷차림이 바뀐다.
- 채찍 10종은 색, 디자인, 휘두르는 연출, 타격음이 모두 다르다.
- 끝없는 방치형이다. 엔딩과 환생은 없다. 체력, 파업, 반란도 없다.
- 만화식 슬랩스틱만 쓴다. 피, 부상, 죽음, 노예 묘사와 실존 인물의 신상 정보는 넣지 않는다.
- claude.ai 아티팩트로 만들거나 게시하지 않는다.
- 저장 키 `whip-jeongwoo-v1`을 바꾸지 않는다(바꾸면 사용자 진행이 사라진다).
- `docs/design/decisions.md`의 사용자 결정은 사용자 확인 없이 바꾸지 않는다.

## 문서 지도
| 필요할 때 | 읽을 문서 |
|---|---|
| 사용자가 정한 것 | docs/design/decisions.md |
| 조작, 던져서 뽑기, 도시락, 배치, 딴짓 규칙 | docs/design/gameplay.md |
| 시대, 성장, 오프라인 보상 | docs/design/progression.md |
| 얼굴, 28종, 시대 옷차림, 변이 | docs/design/characters.md |
| 도시 확장, 터, 건설, 건물 성장 | docs/design/city.md |
| 건물 8종의 직업과 효과 | docs/design/workplaces.md |
| 채찍 10종 | docs/design/whips.md |
| 코드와 저장 구조 | docs/design/implementation.md |
| 수치의 의도와 기준 | docs/design/balance.md |
| 남은 작업 | docs/design/tasks.md |
| 변경 이력 | docs/design/changelog.md |
| 실행, 브랜치, 커밋 방법 | CONTRIBUTING.md |
| 종류·채찍·건물·시대 추가 절차 | .claude/skills/whip-jeongwoo-dev/SKILL.md |

## 작업 규칙
관련 문서 읽기 → 구현 → 문서와 `tasks.md` 갱신 → 검증 스킬 → 커밋. 세부 작업 하나에 커밋 하나.

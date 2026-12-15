# Trace

에이전트가 거친 단계를 순서대로, 단계마다 상태와 상세 내용을 함께 보여 주는 기록.

## 사용자가 정하는 내용

단계, 상태 변화와 공개할 상세 내용의 범위를 정한다. 레코드 이력은 Timeline을 쓴다.

## 사용

- 에이전트가 한 일을 순서대로 보여 줄 때 쓴다. 작업 중에도, 끝난 뒤에도 쓴다. 사용자가 판단 과정을 확인하거나 어디서 실패했는지 볼 수 있다.
- 단계를 확인하는 데 도움이 되면 `detail`(요청, 쿼리, 오류 메시지)을 준다. 상세 내용은 눌러서 펼친다.
- 사용자가 폼이나 마법사에서 거치는 단계에는 쓰지 않는다. Stepper를 쓴다. 사람들의 활동 피드에도 쓰지 않는다. 목록이나 Table을 쓴다.
- `defaultOpen`(단계 번호)을 주면 처음부터 그 단계의 상세 내용이 펼쳐진다. 예: 실패한 단계.

## 변형

없음. 단계의 모양은 `status`가 정한다(상태 참고).

## 좁은 화면

단계 이름은 줄바꿈하고 넓은 상세의 스크롤은 그 안에 둔다. 뒤 단계가 끝나도 읽던 위치를 유지한다.

## 상태

- `done` — 성공 톤과 ✓ 아이콘 → `Default`
- `running` — primary 톤, … 아이콘. 동작 줄이기를 켜지 않았으면 깜박인다 → `Default`
- `pending` — 중립 톤, 빈 아이콘, 제목은 `color.fg.subtle` → `Default`
- `error` — 실패한 단계는 danger로 표시한다. `color.danger.*` 톤과 ! 아이콘 → `Failed`
- `expanded` — `detail`이 있는 단계를 펼친 상태. 한 번에 한 단계만 펼친다 → `Expanded`
- `focus-visible` — 키보드로 단계 제목에 포커스했을 때의 포커스 링 → `FocusVisible`
- 상세 내용(`detail`)이 없는 단계의 제목은 버튼이 아닌 글자로 그린다. 포커스하거나 펼칠 것이 없다.

## 접근성

- 역할: 순서 있는 목록(`<ol>`), 단계마다 `<li>` 하나. `detail`이 있는 단계의 제목은 `aria-expanded`를 가진 네이티브 `<button>`이고, 펼쳐져 있는 동안 `aria-controls`가 상세 내용을 가리킨다. 나머지 제목은 글자다.
- 키보드: `Tab`은 상세 내용이 있는 단계 사이를 오간다(나머지는 건너뛴다). `Enter`나 `Space`로 상세 내용을 펼치고 다시 접는다. 다른 단계를 펼치면 앞의 단계는 접힌다.
- 포커스: `:focus-visible`에서만 `color.focus` 링, 두께 2px, 오프셋 2px. 상세 내용이 펼쳐져도 포커스는 제목에 남는다.
- 이름: 단계 제목, 이어서 화면에 보이지 않는 상태 글자("주문 목록 조회, 완료"), `duration`이 있으면 그 뒤에 소요 시간. 상태 아이콘 자체는 `aria-hidden`이다.
- 내장 문구: 영어가 기본이다(`Done`, `In progress`, `Failed`, `Not started`). 다른 언어로 보이려면 바꿀 항목만 `labels`로 넘긴다. 예: `labels={{ done: "완료", running: "진행 중", error: "실패", pending: "대기" }}`

## 간격

- 펼칠 수 있는 단계 제목의 최소 너비와 높이는 `spacing.lg`(기본 24px)다.
- 단계 사이(각 단계의 아래 패딩), 아이콘과 텍스트 사이, 제목과 소요 시간 사이는 `spacing.sm`.
- 상태 아이콘은 `spacing.lg` 정사각형에 `radius.max`. 이어지는 아이콘은 `color.line.default` 선으로 잇는다.
- 펼친 상세 내용은 제목 아래 `spacing.2xs`에 놓이고, 패딩 `spacing.xs`, `radius.sm`, `color.surface.subtle` 배경, `font.mono` 글꼴이다.

```pottery-rules
{
  "Trace": { "gap": "spacing.sm" }
}
```

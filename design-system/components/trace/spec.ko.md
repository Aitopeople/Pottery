# Trace

에이전트가 거친 단계를 순서대로, 단계마다 상태와 상세 내용을 함께 보여 주는 기록.

## 사용

- 에이전트가 한 일을 순서대로 보여 줄 때 쓴다. 작업 중에도, 끝난 뒤에도 쓴다. 사용자가 판단 과정을 확인하거나 어디서 실패했는지 볼 수 있다.
- 단계를 확인하는 데 도움이 되면 `detail`(요청, 쿼리, 오류 메시지)을 준다. 상세 내용은 눌러서 펼친다.
- 사용자가 폼이나 마법사에서 거치는 단계에는 쓰지 않는다. Stepper를 쓴다. 사람들의 활동 피드에도 쓰지 않는다. 목록이나 Table을 쓴다.

## 변형

없음. 단계의 모양은 `status`가 정한다(상태 참고).

## 상태

- `done` — 성공 톤과 ✓ 아이콘 → `Default`
- `running` — primary 톤, 깜박이는 … 아이콘 → `Default`
- `pending` — 중립 톤, 빈 아이콘, 제목은 `color.fg.subtle` → `Default`
- `error` — 실패한 단계는 danger로 표시한다. `color.danger.*` 톤과 ! 아이콘 → `Failed`
- `expanded` — `detail`이 있는 단계를 펼친 상태. 한 번에 한 단계만 펼친다 → `Expanded`
- `focus-visible` — 키보드로 단계 제목에 포커스했을 때의 포커스 링 → `FocusVisible`
- 상세 내용(`detail`)이 없는 단계의 제목은 비활성 버튼으로 그린다. 포커스하거나 펼칠 수 없다.

## 접근성

- 역할: 순서 있는 목록(`<ol>`), 단계마다 `<li>` 하나. 제목은 네이티브 `<button>`이고, `detail`이 있는 단계에서는 `aria-expanded`를 가진다.
- 키보드: `Tab`은 상세 내용이 있는 단계 사이를 오간다(나머지는 건너뛴다). `Enter`나 `Space`로 상세 내용을 펼치고 다시 접는다. 다른 단계를 펼치면 앞의 단계는 접힌다.
- 포커스: `:focus-visible`에서만 `color.focus` 링, 두께 2px, 오프셋 2px. 상세 내용이 펼쳐져도 포커스는 제목에 남는다.
- 이름: 단계 제목, 그리고 `duration`이 있으면 그 뒤에 소요 시간. 상태 아이콘은 `aria-hidden`이라 화면 낭독기가 상태를 읽지 않는다. 결과가 중요하면 제목에 쓴다(`안내 문자 발송`이 아니라 `안내 문자 발송 실패`).

## 간격

- 단계 사이(각 단계의 아래 패딩), 아이콘과 텍스트 사이, 제목과 소요 시간 사이는 `spacing.sm`.
- 상태 아이콘은 `spacing.lg` 정사각형에 `radius.max`. 이어지는 아이콘은 `color.line.default` 선으로 잇는다.
- 펼친 상세 내용은 제목 아래 `spacing.2xs`에 놓이고, 패딩 `spacing.xs`, `radius.sm`, `color.surface.subtle` 배경, `font.mono` 글꼴이다.

```pottery-rules
{
  "Trace": { "gap": "spacing.sm" }
}
```

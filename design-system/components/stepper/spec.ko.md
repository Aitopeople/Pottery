# Stepper

여러 단계로 나뉜 작업에서 지금 어디에 있는지 보여준다. MUI·Ant Design을 참고해 추가했다.

direction으로 자동, 세로, 가로 배치를 고르고 classNames로 목록과 단계, 이름, 연결선을 꾸밀 수 있다.

## 사용자가 정하는 내용

단계 이름과 순서, 완료 기준과 앞 단계로 돌아갈 수 있는지 정한다. 독립된 보기에는 Tabs를 쓴다.

## 사용

- 주문 처리나 초기 설정처럼 순서대로 진행되는 3~5단계 작업에 쓴다.
- 기본으로 Stepper는 진행 상황만 보여주고 누를 것이 없다. `onStepSelect`를 주면 끝낸 단계로 돌아갈 수 있다. `current`보다 앞의 단계가 모두 버튼이 된다. 현재 단계와 그 뒤 단계는 버튼이 되지 않으므로 이전, 다음 동작은 화면에 따로 둔다.
- 단계는 이름이거나, 끝냈지만 다시 볼 값이 있는 단계(예: 뒤의 검사에서 거절된 단계)라면 `{ label, state: "error" }`다. 무엇이 틀렸는지는 화면에 적는다. Stepper는 그 단계를 가리키기만 한다.
- 자유롭게 오가는 보기(Tabs)나 현재 화면까지의 경로(Breadcrumb)에는 쓰지 않는다. 퍼센트 하나로 나타낼 때는 Progress를 쓴다.
- 단계 이름은 훑어보기 쉽게 짧게 쓴다. 긴 이름은 줄을 바꿔 끝까지 보여준다.

## 변형

컨테이너 너비가 sm 미만이면 단계를 위에서 아래로 놓고 원 옆에 이름을 표시한다. sm 이상이면 단계를 가로로 배치하고 긴 이름은 각 단계 안에서 줄을 바꾼다.

## 좁은 화면

현재 단계와 이름을 보이게 한다. 글자를 키워 가장 긴 완료 단계와 다음 단계 이름을 확인한다.

## 상태

- `default` — `current` 앞의 단계는 완료, `current`는 진행 중, 나머지는 예정 → `Default`
- `complete` — `color.primary.default`로 채운 원에 체크 표시, 뒤로 이어지는 선도 `color.primary.default` → `Default`
- `current` — `<li>`에 `aria-current="step"`이 붙는다. `color.primary.default` 테두리 원에 단계 번호 → `Default`
- `upcoming` — `color.line.strong` 테두리 원에 `color.fg.subtle` 번호 → `Default`
- `first` — `current={0}`. 아직 완료한 단계가 없다 → `First`
- `all-complete` — `current`가 단계 수와 같다. 모든 단계가 완료이고 진행 중인 단계는 없다 → `AllComplete`
- `error` — `current`보다 앞 단계의 `state: "error"`. `color.danger.default`로 채운 원에 체크 대신 느낌표, 이름 아래에 `labels.error`("Needs attention")를 `color.danger.fg`로 쓴다. `current`나 그 뒤 단계에서는 무시한다 → `StepError`
- `selectable` — `onStepSelect`를 주면 `current`보다 앞의 단계마다 원과 이름을 담은 버튼이 된다. 누르면 `onStepSelect(index)`를 부른다. `SelectableWithError`는 `error` 단계와 함께 보여준다 → `Selectable`
- 선택할 수 있는 단계에 포인터를 올리면 이름에 밑줄이 생긴다. 포커스하면 포커스 링이 보인다.

## 접근성

- 역할: 단계의 순서 목록(`<ol>`). 현재 단계의 `aria-current="step"`은 Stepper가 직접 붙이므로 따로 주지 않는다.
- 각 단계는 원 안의 내용과 단계 이름 순서로 읽힌다. 번호가 읽히고, 끝난 단계는 체크(스크린 리더에서 숨긴 인라인 SVG) 대신 "Completed,"가 읽힌다. 이 말은 `labels.complete`에서 온다. 예: `labels={{ complete: "완료" }}` 단계를 잇는 선은 `aria-hidden`이다.
- `error` 단계는 이름 다음에 "Needs attention"(`labels.error`)이 읽힌다. 이 말은 화면에 보이는 글자다. 느낌표는 스크린 리더에서 숨기고, "Completed"는 읽히지 않는다.
- 키보드: `onStepSelect`가 없으면 없음. 이때 Stepper에는 포커스를 받는 요소가 없다. 있으면 Tab이 `current`보다 앞의 단계를 차례로 지나고, Enter나 Space가 그 단계의 순번으로 `onStepSelect`를 부른다. 각 단계는 그 단계가 이름인 네이티브 `<button>`이다("Completed, Business details").
- 포커스: `:focus-visible`에서만 `color.focus` 링, 두께 2px, 오프셋 2px, 모서리 `radius.sm`. 단계를 고른 뒤 포커스를 옮기는 것은 화면의 일이다. Stepper는 옮기지 않는다.
- 상태를 색으로만 구분하지 않는다. 완료한 단계는 번호 대신 체크 표시를 보이고, 예정 단계의 이름은 더 옅은 글자색을 쓰고, `error` 단계는 느낌표를 보이며 글로도 알린다.
- 내장 문구: PotteryProvider나 페이지의 언어에 따라 한국어나 영어로 쓴다("완료", "확인 필요"). 바꿀 항목만 `labels`로 넘긴다.

## 간격

- 원과 이름 사이는 `spacing.xs`다. 세로 연결선 길이는 `spacing.sm`이고 가로 연결선은 남은 폭을 쓰며 최소 `spacing.xs`다.
- 원의 지름은 `spacing.xl`, 모서리는 `radius.max`.
- `error` 단계의 글자는 이름 바로 아래에 `text.label-sm`으로 놓인다. 선택할 수 있는 단계의 버튼은 원과 이름이다. 높이는 `spacing.xl` 이상이다.

```pottery-rules
{
  "Stepper": { "gap": "spacing.xs" }
}
```

# Stepper

여러 단계로 나뉜 작업에서 지금 어디에 있는지 보여준다. MUI·Ant Design을 참고해 추가했다.

## 사용

- 주문 처리나 초기 설정처럼 순서대로 진행되는 3~5단계 작업에 쓴다.
- Stepper는 진행 상황만 보여준다. 단계는 링크나 버튼이 아니다. 이전, 다음 동작은 화면에 따로 둔다.
- 자유롭게 오가는 보기(Tabs)나 현재 화면까지의 경로(Breadcrumb)에는 쓰지 않는다. 퍼센트 하나로 나타낼 때는 Progress를 쓴다.
- 단계 이름은 짧게 쓴다. 넓은 칸에서는 한 줄로 잘린다.

## 변형

없음. 레이아웃은 화면이 아니라 Stepper가 놓인 칸의 너비를 따른다. 좁은 칸(컨테이너 sm 미만)에서는 단계 이름이 원 아래로 내려가고, sm 이상에서는 원 옆에 한 줄로 놓인다. 그래서 카드·사이드 패널에서도 넘치지 않는다.

## 상태

- `default` — `current` 앞의 단계는 완료, `current`는 진행 중, 나머지는 예정 → `Default`
- `complete` — `color.primary.default`로 채운 원에 체크 표시, 뒤로 이어지는 선도 `color.primary.default` → `Default`
- `current` — `<li>`에 `aria-current="step"`이 붙는다. `color.primary.default` 테두리 원에 단계 번호 → `Default`
- `upcoming` — `color.line.strong` 테두리 원에 `color.fg.subtle` 번호 → `Default`
- `first` — `current={0}`. 아직 완료한 단계가 없다 → `First`
- `all-complete` — `current`가 단계 수와 같다. 모든 단계가 완료이고 진행 중인 단계는 없다 → `AllComplete`

## 접근성

- 역할: 단계의 순서 목록(`<ol>`). 현재 단계의 `aria-current="step"`은 Stepper가 직접 붙이므로 따로 주지 않는다.
- 각 단계는 원 안의 내용과 단계 이름 순서로 읽힌다. 번호가 읽히고, 끝난 단계는 체크(스크린 리더에서 숨긴 인라인 SVG) 대신 "Completed,"가 읽힌다. 이 말은 `labels.complete`에서 온다. 예: `labels={{ complete: "완료" }}` 단계를 잇는 선은 `aria-hidden`이다.
- 키보드: 없음. Stepper에는 포커스를 받는 요소가 없다.
- 상태를 색으로만 구분하지 않는다. 완료한 단계는 번호 대신 체크 표시를 보이고, 예정 단계의 이름은 더 옅은 글자색을 쓴다.

## 간격

- 넓을 때: 단계 사이, 그리고 원·이름·연결선 사이는 `spacing.xs`. 연결선은 최소 `spacing.lg`.
- 좁을 때: 원이 있는 줄과 이름 사이는 `spacing.2xs`, 이름의 좌우 패딩은 `spacing.2xs`.
- 원의 지름은 `spacing.xl`, 모서리는 `radius.max`.

```pottery-rules
{
  "Stepper": { "gap": "spacing.xs" }
}
```

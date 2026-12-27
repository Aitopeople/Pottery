# Button

현재 화면에서 동작을 시작한다: 저장, 제출, 대화상자 열기.

## 사용

`unstyled`로 기본 외형을 뺄 수 있다. 조작 요소에는 초점과 상태가 보이게 스타일을 지정한다.

- 사용자가 지금 실행하는 동작에 쓴다. `primary` 버튼은 결정 하나에 하나만 둔다. 대화상자나 업무 화면에는 하나, 요금제나 상품, 반복되는 행동 유도처럼 따로 결정하는 구역이 있는 긴 페이지에는 구역마다 하나다.
- `danger`는 되돌릴 수 없는 동작에만 쓰고, 실행 전에 확인을 받는다(AlertDialog).
- 다른 페이지로 이동할 때는 버튼이 아니라 링크를 쓴다. 링크가 버튼처럼 보여야 할 때만 `render={<a href="…" />}`를 준다.
- 폼이 덜 채워졌다는 신호로 제출 버튼을 비활성화하지 않는다. 활성 상태로 두고 제출할 때 오류를 보여 준다.

## 사용자가 정하는 내용

행동 이름, 실행 조건, 처리 중·오류·완료 상태를 정한다. 주변 글과 시작선을 맞출 때는 텍스트 버튼의 가로 패딩만 빼는 `flush`를 쓴다. 아이콘 전용 크기는 유지한다. → `Flush`

## 변형

- `primary` — 주요 동작. 결정 하나에 하나
- `secondary` — 대안이나 보조 동작(취소, 내보내기)
- `ghost` — 툴바, 테이블 행, 카드 안의 낮은 강조 동작. `aria-current="page"`를 주면 묶음의 현재 항목으로 보인다(`color.primary.subtle`). Pagination의 현재 페이지가 이렇게 보인다. `aria-pressed="true"`를 주면 바로 가기 묶음에서 고른 항목이 같은 모양으로 보인다. Date Range Picker의 빠른 기간 버튼이 이렇게 보인다
- `danger` — 삭제처럼 되돌릴 수 없는 동작
- `sm` · `md` · `lg` — `size`로 정하는 크기. 기본은 `md` → `Sizes`
- `iconOnly` — 아이콘 하나만 보일 때 쓴다. 레이블 패딩 없이 가로와 세로를 같은 크기로 맞춘다. 기본 글자 크기에서 32·36·40px이다. 텍스트도 보이면 기본 배치를 유지한다 → `IconOnly`

## 좁은 화면

긴 동작 이름은 줄바꿈하고 조작 영역 전체를 행 안에 둔다. 로딩 전과 도중에 폭과 초점을 비교한다.

## 상태

- `default` — 기본 상태 → `Primary`
- `focus-visible` — 키보드로 포커스했을 때의 포커스 링 → `FocusVisible`
- `disabled` — `disabled` prop. `data-disabled`가 붙고 불투명도 50%, 포커스할 수 없다
- `loading` — 중복 실행을 막고 포커스를 유지하며 `aria-busy`로 진행 상태를 알린다.
- `FastSave`, `SlowSave`, `FailedSave`, `SaveRetried`는 같은 저장 작업을 쓴다. 예시에서는 즉시 중복 실행을 막고 200ms가 지나면 진행 문구를 표시한다. 실패하면 같은 버튼에 초점을 두고 다시 시도할 수 있다. 표시 지연 시간은 이 예시에서 정했다.
- hover는 배경을 어둡게 한다(`color.primary-hover` 또는 `color.surface-muted`). 포인터 상호작용이라 스토리가 없다.

## 모션

- 누르는 동안 버튼은 `transition-duration.instant` 동안 `ease.out`으로 `motion.scale-press`까지 줄었다가 떼면 돌아온다. hover 색도 같은 시간에 바뀐다. 비활성이면 줄지 않는다.
- 동작 줄이기(시스템 설정, 또는 상위 요소의 `data-motion="reduce"`)에서는 `motion.scale-press`가 1이라 줄지 않는다.
- `primary`는 눌림 색을 쓰고 `secondary`, `ghost`, `danger`는 안쪽 선으로 누름을 표시한다. 처리 중에는 불투명도를 유지한다. `StateMatrix`에서 비활성과 비교한다.
- 거친 포인터에서는 아이콘 전용을 포함해 너비와 높이를 최소 `spacing.touch`로 한다.

## 접근성

- 역할: 네이티브 `<button>`(Base UI Button). 다른 요소가 필요하면 `render`를 쓴다. Base UI가 버튼 역할과 키보드 처리를 유지한다.
- 키보드: `Enter`와 `Space`로 실행한다. 비활성화되지 않았다면 `Tab`으로 포커스가 온다.
- 포커스: `:focus-visible`에서만 `color.focus` 링, 두께 2px, 오프셋 2px.
- 이름: 보이는 레이블. 아이콘만 있는 버튼에는 `aria-label` 또는 `aria-labelledby`를 주고 장식 아이콘에는 `aria-hidden`을 준다.
- 로딩 중에는 `focusableWhenDisabled`로 포커스를 유지하고, 결과는 다른 곳(토스트나 인라인 상태)에서 알린다.

## 간격

- 최소 높이는 크기별 `spacing.control-sm` · `-md` · `-lg`다. 공간이 부족하면 작업 줄에서 버튼을 다음 줄로 보낸다. 라벨이 한 줄의 너비보다 길면 버튼 안에서 줄을 바꾸고 버튼 높이가 늘어난다.
- 레이블이 보이는 버튼의 좌우 패딩은 `component.button.padding-x-sm` · `-md` · `-lg` (`spacing.sm` · `spacing.md` · `spacing.lg`, compact 밀도에서는 한 단계 좁다).
- 아이콘과 레이블 사이는 `spacing.xs`.
- 따로 놓은 버튼 사이는 `spacing.sm`만큼 띄운다. ButtonGroup 안에서는 버튼 테두리를 맞붙인다.

```pottery-rules
{
  "Button": { "padding": "spacing.md", "gap": "spacing.xs", "height": "spacing.control-md" }
}
```

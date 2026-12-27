# Alert Dialog

삭제나 취소처럼 되돌릴 수 없는 작업 전에 확인을 받는다.

## 사용자가 정하는 내용

실제 영향과 돌아가는 동작, 확정 동작을 정한다. 일반 작업에는 Dialog를 쓴다.

## 사용

- 삭제, 취소처럼 되돌릴 수 없는 작업에만 쓴다. 무슨 일이 일어나는지 제목과 설명에 적는다.
- 위험한 버튼은 `danger`(Button)로 하고, 취소 버튼을 먼저 둔다.
- 바깥을 눌러도 닫히지 않는다. 사용자는 버튼 중 하나를 골라야 한다.
- 입력을 받거나 되돌릴 수 있는 선택이면 Dialog를 쓴다. 끝난 작업의 결과를 알릴 때는 Toast를 쓴다.

## 변형

없음. AlertDialogClose마다 Button을 넣고, 위험한 쪽에 `variant="danger"`를 준다.

## 좁은 화면

글자를 키워 두 동작을 확인한다. 확정 문구가 줄을 바꿔도 실패 전후에 조작할 수 있어야 한다.

## 상태

- `default` — 닫힘. 트리거만 보인다 → `Default`
- `open` — `defaultOpen` 또는 `open`. 배경이 어두워지고 팝업이 커지며 나타난다 → `Open`

## 모션

- 배경은 `transition-duration.slow` 동안 흐려지며 나타난다. AlertDialogContent는 같은 시간 동안 `ease.out`으로 흐려지며 `motion.scale-enter`부터 커진다. 사라질 때는 둘 다 더 짧게(`transition-duration.normal`) 사라진다.
- 동작 줄이기(시스템 설정, 또는 상위 요소의 `data-motion="reduce"`)에서는 둘 다 흐려지기만 한다.

## 접근성

- 역할: AlertDialogContent는 `role="alertdialog"`로 렌더링된다. AlertDialogTitle이 이름(`aria-labelledby`), AlertDialogDescription이 설명(`aria-describedby`)이 된다. 트리거는 `aria-haspopup="dialog"`와 `aria-expanded`가 붙은 `<button>`이다.
- 키보드: 트리거에서 `Enter`나 `Space`로 연다. 열려 있는 동안 `Tab`과 `Shift+Tab`은 안쪽 버튼만 돌고 대화상자 밖으로 나가지 않는다. `Escape`로 닫는다. 배경을 눌러서는 닫히지 않는다.
- 포커스: 열리면 첫 번째 포커스 가능한 요소로 간다. 취소 버튼을 먼저 두면 취소 버튼이다. 닫히면 트리거로 돌아온다. 뒤쪽 페이지는 비활성이 되고 스크롤이 잠긴다.
- 이름: AlertDialogTitle은 항상 넣고, 결과는 AlertDialogDescription에 적는다.
- 필수 부품: AlertDialogContent 안의 AlertDialogTitle. 없으면 Drift의 `complete-composition`이 보고한다. 보이는 제목이 맞지 않을 때만 대신 `aria-label`이나 `aria-labelledby`로 이름을 준다.

## 간격

- 내용은 팝업 패딩 안쪽에서 스크롤한다. 좁은 화면에서는 패딩을 `spacing.sm`으로 줄여 본문 공간을 확보한다. 본문을 스크롤하는 동안 제목과 작업 버튼을 볼 수 있다. 화면 높이가 매우 낮으면 팝업 전체를 스크롤한다. 작업 버튼은 너비가 부족하면 문서 순서대로 다음 줄에 놓인다.
- AlertDialogContent는 패딩 `spacing.lg`, 모서리 `radius.lg`, 그림자 `shadow.modal`, 너비는 최대 32rem이다. 화면 가장자리와는 `spacing.md`만큼 띄운다.
- AlertDialogDescription은 제목 아래 `spacing.xs`에 둔다.
- AlertDialogFooter는 본문 아래 `spacing.lg`에 두고, 버튼 사이는 `spacing.sm`, 오른쪽 정렬이다.
- 배경은 `color.overlay`.

```pottery-rules
{
  "AlertDialogContent": { "padding": "spacing.lg", "border-radius": "radius.lg" },
  "AlertDialogDescription": { "margin": "spacing.xs" },
  "AlertDialogFooter": { "margin": "spacing.lg", "gap": "spacing.sm" }
}
```

classNames로 각 레이어를 따로 꾸밀 수 있다 (backdrop, viewport, popup, scroll).

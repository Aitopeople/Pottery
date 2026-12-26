# Toast

작업 결과를 잠깐 알리고 사라지는 알림.

## 사용자가 정하는 내용

짧은 사건 안내와 긴급도, 선택적인 복구 동작을 정한다. 반드시 처리할 내용은 Alert로 남긴다.

## 사용

- 앱 최상위에 ToastProvider를 한 번 두고, 작업이 끝나면 `useToast().add({ title, description })`를 부른다.
- 사용자가 방금 한 작업의 결과에만 쓰고, 읽고 행동해야 하는 내용은 Alert나 Dialog로 보여준다.
- 짧은 제목과, 필요하면 한 줄 설명만 둔다. 5초 뒤 스스로 닫히므로 되돌리기의 유일한 수단으로 쓰지 않는다.
- 복구 동작 하나를 붙이려면 `add()`에 `actionProps: { children: "실행 취소", onClick }`을 넘긴다. 버튼을 눌러도 토스트는 닫히지 않으므로 `onClick`에서 `add()`가 돌려준 id로 `close(id)`를 부른다.

## 변형

- `with-action` — `add()`의 `actionProps`. 글 아래에 버튼이 붙는다 → `WithAction`

모든 토스트가 반전된 배경을 쓴다. `add()`에 넘긴 `type`은 `data-type`으로 붙지만 따로 스타일은 없다.

## 좁은 화면

메시지가 겹칠 때 안전 영역과 닫기 경로를 본다. 초점이 있거나 유일한 복구 동작인 조작을 가리지 않는다.

## 상태

- `default` — 토스트 없음. 프로바이더는 빈 뷰포트만 렌더링한다 → `Default`
- `open` — 오른쪽 아래 뷰포트에 토스트가 떠 있다 → `Open`
- 가장 새로운 세 개만 보인다. 더 오래된 토스트는 숨은 채로 타이머가 계속 흐르고, 새 토스트가 먼저 닫히면 다시 나타난다.
- 토스트에 마우스를 올리면 타이머가 멈춘다. 포인터 상호작용이라 스토리가 없다.

## 모션

- 토스트는 `transition-duration.normal` 동안 `ease.out`으로 흐려졌다 나타나며 자기 높이만큼 올라오고, `transition-duration.fast` 동안 흐려지며 사라진다. 오른쪽이나 아래로 쓸면 손가락을 따라오고(Base UI의 `--toast-swipe-movement-x`/`-y`), 기준을 넘겨 놓으면 놓은 자리에서 그 방향으로 나간다.
- 동작 줄이기(시스템 설정, 또는 상위 요소의 `data-motion="reduce"`)에서는 `motion.slide`가 0이 되어 제자리에서 흐려지고, 쓸어 낸 토스트는 놓은 자리에서 흐려진다.

## 접근성

- 역할: 뷰포트는 기본 이름이 "Notifications"인 `role="region"` 랜드마크이고 `aria-live="polite"`라서 새 토스트를 읽어 준다. 각 토스트는 모달이 아닌 `role="dialog"`이고, 제목이 이름, 설명이 설명이 된다.
- 키보드: `F6`으로 뷰포트에 포커스가 가고 타이머가 멈춘다. 이어서 `Tab`으로 토스트, 동작 버튼, 닫기 버튼으로 간다. `Escape`는 포커스된 토스트를 닫고, 닫기 버튼에서 `Enter`나 `Space`를 눌러도 닫힌다. 뷰포트에서 `Shift+Tab`을 누르면 원래 있던 곳으로 포커스가 돌아간다.
- 포커스: 토스트는 스스로 포커스를 가져가지 않는다. `:focus-visible`에서 토스트에 `color.focus` 링(두께 2px, 오프셋 2px)이 보인다. 동작 버튼과 닫기 버튼은 반전된 배경 위에 있어 그 색으로는 흐리므로 링이 `color.fg.inverse`이고, 닫기 버튼은 불투명해진다. 닫기 아이콘은 스크린 리더에서 숨긴 인라인 SVG다.
- 이름: 닫기 버튼의 `aria-label`은 기본으로 "Close", 뷰포트 이름은 "Notifications"이고, 둘 다 `labels`에서 온다.
- 내장 문구: PotteryProvider나 페이지의 언어에 따라 한국어나 영어로 쓴다("닫기", "알림"). 바꿀 항목만 `labels`로 넘긴다(ToastProvider에).

## 간격

- 뷰포트는 아래쪽과 글줄 끝 가장자리에서 `spacing.md` 떨어지고 최대 너비는 22rem이다. 좁은 화면에서는 양쪽 여백을 유지하고 닫기 버튼 옆에서 글을 줄바꿈한다. 토스트 사이는 `spacing.xs`다.
- 토스트마다 패딩 `spacing.md`, 모서리 `radius.md`, 그림자 `shadow.notice`이고, `color.surface.inverse` 배경에 `color.fg.inverse` 글자다.
- 닫기 버튼은 `spacing.control-sm` 정사각형이다.
- 글과 닫기 버튼 사이는 `spacing.sm`, 설명은 제목 아래 `spacing.3xs`, 동작 버튼은 글 아래 `spacing.xs`에 둔다.

```pottery-rules
{
  "ToastProvider": { "gap": "spacing.xs", "inset": "spacing.md" }
}
```

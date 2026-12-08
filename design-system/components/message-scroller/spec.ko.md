# Message Scroller

스크롤되는 대화 영역. 읽는 사람이 맨 아래에 있으면 새 메시지를 따라가고, 위로 올리면 위치를 지킨다.

## 사용

- 대화의 Message 목록을 담는 컨테이너로 쓴다. 높이를 고정하거나(또는 높이를 제한하는 flex 부모 안에 두고) `aria-label`을 준다.
- 읽는 사람이 맨 아래에 있을 때만 새 메시지를 따라간다. 위로 올려 읽는 중이면 위치를 지키고 이동 버튼을 보여 준다.
- 실시간 대화가 아닌 고정된 기록이나 긴 본문에는 쓰지 않는다. ScrollArea를 쓰거나 페이지가 스크롤되게 둔다.

## 변형

없음. Message를 자식으로 넣는다. 높이, 테두리, 모서리는 부모가 `className`으로 정한다.

## 상태

- `default` — 맨 아래에 있다. 새 메시지가 오면 보이는 곳으로 스크롤한다 → `Default`
- 위로 스크롤한 상태: 맨 아래에서 24px보다 멀어지면 새 메시지가 와도 화면을 움직이지 않고, 아래 가운데에 이동 버튼(기본 `Jump to new messages`)이 나타난다. 스크롤 위치에 달린 상태라 스토리가 없다.

## 접근성

- 역할: 스크롤 영역은 `role="log"`와 `aria-live="polite"`이다. 화면 낭독기는 하던 낭독을 끊지 않고 새 메시지를 읽어 준다. 이름은 `aria-label`에서 온다.
- 키보드: 영역이 탭 순서에 들어 있어(`tabIndex={0}`) `Tab`으로 포커스하고 화살표, `Page Up`/`Page Down`, `Home`, `End`로 스크롤한다. 그다음 `Tab`은 메시지 안의 컨트롤로, 이동 버튼이 보이면 그 버튼으로 간다. 이동 버튼에서 `Enter`나 `Space`를 누르면 가장 새 메시지로 스크롤한다.
- 포커스: `:focus-visible`에서만 `color.focus` 링, 두께 2px, 오프셋 2px. 새 메시지가 와도 포커스는 제자리에 있다.
- 이름: `aria-label`(예: "대화")을 꼭 준다. 없으면 log에 이름이 없다.
- 내장 문구: 이동 버튼은 영어 `Jump to new messages`가 기본이다. 다른 언어로 보이려면 바꿀 항목만 `labels`로 넘긴다. 예: `labels={{ jumpToLatest: "새 메시지로 이동" }}`

## 간격

- 영역 안쪽 패딩과 메시지 사이는 `spacing.md`.
- 이동 버튼은 아래 가장자리에서 `spacing.sm` 위에 놓인다.

```pottery-rules
{
  "MessageScroller": { "padding": "spacing.md", "gap": "spacing.md" }
}
```

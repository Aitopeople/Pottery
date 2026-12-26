# Message

대화 한 줄. 보낸 사람 이름과 시간, 말풍선, 그 아래의 작업을 묶는다.

## 사용자가 정하는 내용

화자와 시각, 내용과 동작을 정한다. 텍스트만 담으면 Bubble, 대화 흐름은 MessageScroller를 쓴다.

## 사용

- 에이전트와의 대화에서 한 차례의 말마다 쓴다. MessageScroller 안에 둔다.
- `from="user"`는 아바타 없이 오른쪽에, `from="assistant"`는 Avatar와 함께 왼쪽에 놓는다.
- 메시지 하나에 대한 후속 동작(복사, 다시 생성)은 `actions`에 작은 `ghost` Button으로 넣는다.
- 대화 밖의 알림이나 댓글 목록에는 쓰지 않는다. Alert나 목록을 쓴다. 이름과 아바타 없이 말풍선만 필요하면 Bubble을 쓴다.

## 변형

- `user` — 사용자의 말. 오른쪽 정렬, primary 말풍선, 아바타 없음
- `assistant` — 에이전트의 말. 왼쪽 정렬, `name`으로 만든 장식용 Avatar(이름이 보이므로 스크린 리더에서 숨김), surface-muted 말풍선
- `actions` — 말풍선 아래의 작업 줄 → `WithActions`

## 좁은 화면

본문을 압축하기 전에 화자와 시각을 줄바꿈한다. 양방향에서 첨부와 동작을 본다.

## 상태

- `default` — 대화 속 사용자 메시지와 어시스턴트 메시지 → `Conversation`
- Message 자체에는 상호작용 상태가 없다. 포커스와 hover는 `actions` 안의 컨트롤이 가진다.

## 접근성

- 역할: ARIA 역할이 없는 일반 `<div>`. MessageScroller 안에 두면 그 `role="log"`가 새 메시지를 알린다.
- 키보드: Message 자체의 키 동작은 없다. `Tab`은 읽는 순서대로 `actions`의 컨트롤에 간다.
- 포커스: `actions` 안의 컨트롤이 각자의 포커스 링을 보여 준다.
- 이름: 보낸 사람은 화면에 보이는 `name` 텍스트(뒤에 ` · `와 `time`)이고, 말풍선보다 먼저 읽힌다. 사용자 메시지에는 아바타가 없으니 `name`을 꼭 준다. 아이콘만 있는 작업 버튼에는 `aria-label`을 준다.

## 간격

- 아바타와 내용 열 사이는 `spacing.sm`(`Message` 루트).
- 열 안에서 이름, 말풍선, 작업 사이와 작업 버튼끼리는 `spacing.2xs`.
- 메시지 사이는 `spacing.md`이고, Message가 아니라 부모(MessageScroller)가 정한다.
- 이름 줄은 `color.fg.subtle` 색의 `text.label-sm`.

```pottery-rules
{
  "Message": { "gap": "spacing.sm" }
}
```

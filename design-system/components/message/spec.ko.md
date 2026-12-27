# Message

대화 한 줄. 보낸 사람 이름과 시간, 말풍선, 그 아래의 작업을 묶는다.

## 사용자가 정하는 내용

발화자와 관계없이 align으로 시작, 가운데, 끝을 정한다. avatar, header, actions를 선택하고 bubble={false}로 일반 본문을 넣는다.

## 사용

기존 from 값은 단축 설정이다. 이름과 시각, 아바타를 별도로 정할 수 있다. 발화자가 바뀌는 대화에는 이름이나 헤더를 제공한다.

## 변형

- `align` — start, center, end → `TeamThread`
- `actions` — 동작 영역 → `WithActions`

## 좁은 화면

본문을 압축하기 전에 화자와 시각을 줄바꿈한다. 양방향에서 첨부와 동작을 본다.

## 상태

- `default` — 대화 속 사용자 메시지와 어시스턴트 메시지 → `Conversation`
- Message 자체에는 상호작용 상태가 없다. 포커스와 hover는 `actions` 안의 컨트롤이 가진다.

## 접근성

- 역할: ARIA 역할이 없는 일반 `<div>`. MessageScroller 안에 두면 그 `role="log"`가 새 메시지를 알린다.
- 키보드: Message 자체의 키 동작은 없다. `Tab`은 읽는 순서대로 `actions`의 컨트롤에 간다.
- 포커스: `actions` 안의 컨트롤이 각자의 포커스 링을 보여 준다.
- 이름: 보낸 사람은 화면에 보이는 `name` 텍스트(뒤에 ` · `와 `time`)이고, 말풍선보다 먼저 읽힌다. 아이콘만 있는 작업 버튼에는 `aria-label`을 준다.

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

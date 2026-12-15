# Bubble

대화 한 마디의 텍스트를 담는 말풍선.

## 사용자가 정하는 내용

내용과 화자 맥락을 정한다. 이름, 시각, 동작이 필요하면 Message를 쓴다.

## 사용

- 대화에서 한 차례 말의 본문에 쓴다. 채팅에서는 Bubble 둘레에 보낸 사람 이름, 아바타, 작업을 더해 주는 Message를 쓴다.
- Bubble만 따로 쓰는 건 마지막 메시지 미리보기처럼 누가 말했는지 이미 분명한 곳뿐이다.
- 텍스트의 줄바꿈은 그대로 유지된다(`whitespace-pre-wrap`).
- 공지, 툴팁, 카드 내용에는 쓰지 않는다. Alert, Tooltip, Card를 쓴다.

## 변형

- `user` — 오른쪽 정렬(`ml-auto`), `color.primary` 배경에 `color.on-primary` 글자. 오른쪽 아래 모서리를 `radius.sm`으로 좁힌다
- `assistant` — 기본값. 왼쪽 정렬, `color.surface.muted` 배경에 `color.fg.default` 글자. 왼쪽 아래 모서리를 `radius.sm`으로 좁힌다

## 좁은 화면

긴 링크를 바깥 가로 스크롤 없이 줄바꿈한다. 두 배 글자에서도 메시지를 읽을 수 있게 한다.

## 상태

- `default` — `from`을 주지 않으면 `assistant`로 그린다 → `Assistant`
- Bubble에는 상호작용 상태가 없다. 정적인 텍스트다.

## 접근성

- 역할: ARIA 역할이 없는 일반 `<div>`. 화면 낭독기는 제자리에서 텍스트를 읽는다.
- 키보드: 없음. Bubble은 포커스를 받지 않는다. 안에 넣은 링크나 버튼은 각자의 키보드 동작을 유지한다.
- 포커스: 자체 포커스는 없다.
- 이름: Bubble은 누가 말하는지 알려 주지 않고, 색과 정렬만으로는 부족하다. 보이는 보낸 사람 이름과 함께 쓴다(Message가 그렇게 한다).

## 간격

- 패딩은 좌우 `spacing.md`, 위아래 `spacing.sm`.
- 모서리는 `radius.xl`이고, 보낸 사람 쪽 아래 모서리만 `radius.sm`.
- 너비는 텍스트에 맞추되 대화 영역의 80%까지. 공백 없는 긴 링크도 말풍선 안에서 줄을 바꾼다.
- 글자는 `text.body-sm`.

```pottery-rules
{
  "Bubble": { "padding": "spacing.md" }
}
```

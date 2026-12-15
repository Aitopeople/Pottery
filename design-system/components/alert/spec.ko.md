# Alert

화면에 머물면서 상태나 주의를 알리는 메시지다.

## 사용자가 정하는 내용

영향과 긴급도, 다음 동작을 정한다. 응답이 필요 없는 일시적인 안내는 Toast를 쓴다.

## 사용

- 서비스 점검 안내, 다시 시도해야 할 결제 실패, 정산 완료처럼 지금 화면이나 작업에 대한 상태나 주의를 상황이 바뀔 때까지 보여줄 때 쓴다.
- 잠깐 떴다 사라지는 알림은 Toast를 쓴다. 폼 필드 하나의 오류는 그 필드의 오류 메시지로, 되돌릴 수 없는 동작의 확인은 AlertDialog로 한다.
- 색만으로 구분하지 않도록 아이콘과 제목을 함께 두고, 설명에는 다음에 할 일을 쓴다.
- 톤은 색이 아니라 의미로 고른다. `danger`와 `warning`은 스크린 리더를 끊고 읽힌다.

## 변형

- `info` — 기본 톤. 중립적인 안내 → `Tones`
- `success` — 작업이 예상대로 끝났다
- `warning` — 아직 실패한 것은 없지만 곧 확인이 필요하다
- `danger` — 무언가 실패했거나 지금 조치가 필요하다 → `Tones`

## 좁은 화면

복구 동작은 메시지 전체 뒤에 둔다. 아이콘 때문에 문구가 한 글자씩 세로로 쌓이지 않게 한다.

## 상태

- `default` — 제목과 설명이 있는 정적인 메시지 → `Tones`
- Alert에는 상호작용 상태가 없다. 안에 넣은 링크나 버튼은 각자의 상태를 가진다.

## 접근성

- 역할: `danger`와 `warning`은 `role="alert"`(assertive), `info`와 `success`는 `role="status"`(polite)로 그린다. 페이지가 열린 뒤 삽입된 Alert는 스크린 리더가 알리고, 처음 그릴 때부터 있던 Alert는 제자리에서 읽힌다.
- 톤 표시(i, 체크, !)는 인라인 SVG이고 장식이다(`aria-hidden`). 의미는 AlertTitle이 전하므로 제목을 항상 넣는다.
- 키보드: Alert 자체는 포커스를 받지 않는다. 안에 둔 동작은 평소처럼 `Tab`으로 간다.
- 색: 톤마다 `*.subtle` 배경, `*.line` 테두리, `*.fg` 글자를 쓴다. 설명은 `color.fg.default`를 쓴다.

## 간격

- 패딩 `spacing.md`, 아이콘과 글 사이 `spacing.sm`, 모서리 `radius.md`.
- 제목과 설명 사이 `spacing.3xs`.
- 아이콘은 지름 `spacing.lg`의 원(`radius.max`).

```pottery-rules
{
  "Alert": { "padding": "spacing.md", "gap": "spacing.sm", "border-radius": "radius.md" }
}
```

# Badge

상태나 분류 하나를 짧은 단어로 표시한다. 색만으로 상태를 구분하지 않도록 항상 텍스트를 둔다.

## 사용

- 레코드 옆에 상태(배송 중, 취소)나 분류(신규)를 보여 줄 때 쓴다. 글자는 한두 단어로 줄인다.
- 톤은 겉모습이 아니라 의미로 고른다. 같은 상태는 제품 전체에서 늘 같은 톤을 쓴다.
- 배지를 컨트롤로 쓰지 않는다. 동작에는 Button, 켜고 끄는 필터에는 Toggle을 쓴다.
- 사용자가 꼭 읽어야 하는 메시지에는 쓰지 않는다. 화면 안에서는 Alert, 잠깐 보이는 확인에는 Toast를 쓴다.

## 변형

`variant`로 soft 또는 outline을 고른다. `size`는 sm, md, lg 중 하나다.

- `neutral` — 기본값. 임시 저장, 보관처럼 활성이 아닌 상태
- `primary` — 새 항목이나 강조할 항목 → `Tones`
- `info` — 진행 중, 안내 → `Tones`
- `success` — 완료, 결제됨, 배송 완료 → `Tones`
- `warning` — 지연, 확인이 필요함 → `Tones`
- `danger` — 취소, 실패 → `Tones`

## 상태

- `default` — 배지에는 상호작용 상태가 없다 → `Neutral`

## 접근성

- 역할: 역할이 없는 일반 `<span>`. 주변 텍스트의 일부로 읽힌다.
- 키보드: 없음. 배지는 포커스를 받지 않는다.
- 포커스: 없음.
- 이름: 배지의 텍스트. 톤만으로 의미를 전하지 않고 단어가 의미를 담게 한다. 사용자가 보는 동안 상태가 바뀌면 다른 곳(`role="status"` 영역이나 Toast)에서 알린다. 배지는 알리지 않는다.

## 간격

- 좌우 패딩은 `spacing.xs`, 아이콘과 글자 사이는 `spacing.3xs`.
- 높이는 1.375rem으로 고정, 글자는 `text.label-sm`.
- 모서리는 `component.badge.radius` (`radius.max`).
- 나란한 배지 사이는 `spacing.xs`.

```pottery-rules
{
  "Badge": { "padding": "spacing.xs", "gap": "spacing.3xs" }
}
```

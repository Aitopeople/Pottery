# Button

한 화면에서 주요 액션(`primary`)은 하나만 둔다. 되돌릴 수 없는 액션은 `danger`를 쓴다.

## 상태

기본 · hover · focus-visible · disabled(`data-disabled`) · 로딩(`focusableWhenDisabled`로 포커스 유지)

## 간격 규칙

- 높이는 `spacing.control-*`, 좌우 패딩은 크기별 `component.button.padding-x-sm`·`-md`·`-lg` (`spacing.sm`·`spacing.md`·`spacing.lg`, 밀도가 compact면 한 단계 좁다)
- 아이콘과 레이블 사이는 `spacing.xs`
- 나란한 버튼 사이는 `spacing.sm`

```pottery-rules
{
  "Button": { "padding": "spacing.md", "gap": "spacing.xs", "height": "spacing.control-md" }
}
```

## 접근성

- 아이콘만 있는 버튼은 `aria-label`을 둔다
- 포커스 링은 `color.focus`, 2px, 오프셋 2px

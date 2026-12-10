# 장면: 쌓이는 카드

스크롤하면 카드가 쌓인다. 카드마다 앞 카드 위로 올라오고, 앞 카드는 그 뒤에서 작아지며 어두워진다.
`ScrollScene`과 `SceneLayer`(transform, opacity)만으로 만든다.

```tsx
<SceneStack id="features">
  <StackCard>…</StackCard>
  <StackCard>…</StackCard>
  <StackCard>…</StackCard>
</SceneStack>
```

## 동작 방식

`n`개 중 `i`번째 카드는 장면 진행도 `[(i−1)/(n−1), i/(n−1)]` 동안 무대 아래에서 올라온다(`y: 100svh → 0`).
다음 카드가 올라오는 동안 0.9배로 작아지고, 그 위로 `overlay` 토큰 레이어가 서서히 나타난다. 첫 카드는
처음부터 무대에 있다.

## Props

| 부품 | Prop | 기본값 | 하는 일 |
| --- | --- | --- | --- |
| `SceneStack` | `id` | | 장면 id |
| | `children` | | 카드들. 순서대로 |
| | `length` | 카드마다 뷰포트 하나 | 장면을 지나는 스크롤 길이 |
| `StackCard` | `article` props | | 시스템의 반지름과 그림자를 가진 표면 카드 |

`cardRange(i, n)`은 카드 하나가 맡는 진행도 구간이다.

## 동작

| 조건 | 일어나는 일 |
| --- | --- |
| 동작 줄이기, 서버 HTML | 카드가 평범한 목록. 작아지거나 어두워진 카드가 없다(밀려나는 레이어가 `from`에서 쉰다) |
| 카드 안에 키보드 포커스 | 그 카드가 맨 위에 오는 곳으로 페이지를 스크롤한다. 무대 아래 카드가 보이지 않는 채로 포커스되지 않는다 |

## 메타데이터

`surface: marketing`, `weight: heavy`, `loops: false`, `scroll: true`, `needs: []`.

## 쓰지 않을 때

- 앱 화면, 또는 카드끼리 비교해야 하는 내용. 한 번에 한 카드만 읽힌다.
- 카드가 대여섯 장을 넘을 때. 카드마다 장면이 뷰포트 하나씩 길어진다. 그리드를 쓴다.
- 폼이나 긴 글이 든 카드. 다음 카드 뒤의 카드는 페이지에 있는 채로 어둡고 작아진다.

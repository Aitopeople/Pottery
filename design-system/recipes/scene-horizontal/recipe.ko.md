# 장면: 가로 트랙

세로 스크롤이 트랙을 옆으로 움직인다. 페이지를 내리면 항목들이 오른쪽에서 왼쪽으로 지나간다.
`ScrollScene`과 `translateX` 위의 `SceneLayer` 하나로 만든다.

```tsx
<SceneHorizontal id="crafts" title={<h2>다섯 가지 공예</h2>}>
  <HorizontalItem>…</HorizontalItem>
  <HorizontalItem>…</HorizontalItem>
</SceneHorizontal>
```

## 동작 방식

트랙은 `x: 0`에서 `x: calc(-100% + 100cqw)`로 간다. 자기 너비에서 무대 너비를 뺀 만큼이다(무대가 size
container라 스크롤바는 빠진다). 항목은 탭 순서에 남는 목록(`ul` / `li`)이다.

## Props

| 부품 | Prop | 기본값 | 하는 일 |
| --- | --- | --- | --- |
| `SceneHorizontal` | `id` | | 장면 id |
| | `title` | | 트랙 위에 보인다. 움직이지 않는다 |
| | `children` | | `HorizontalItem`들 |
| | `length` | `"300vh"` | 장면을 지나는 스크롤 길이 |
| `HorizontalItem` | `li` props | | 너비 `min(80cqw, 20rem)`의 표면 카드 |

## 동작

| 조건 | 일어나는 일 |
| --- | --- |
| 항목에 키보드 포커스 | 그 항목이 무대 가운데 오는 진행도로 페이지를 스크롤한다(`itemProgress`). 포커스가 옆으로 화면 밖에 있는 일이 없다 |
| 동작 줄이기, 서버 HTML | 트랙이 시작 위치에서 쉬고 여러 줄로 감긴다. 아무것도 옆으로 움직이거나 스크롤되지 않는다 |
| 휠, 터치, 키 | 브라우저의 세로 스크롤뿐. 트랙은 가로 입력을 가로채지 않는다 |

## 메타데이터

`surface: marketing`, `weight: heavy`, `loops: false`, `scroll: true`, `needs: []`.

## 쓰지 않을 때

- 앱 화면, 그리고 읽는 사람이 고르거나 비교하는 항목. 그리드나 컨트롤 있는 캐러셀을 쓴다.
- 항목이 여덟 개쯤을 넘을 때. 장면이 길어지고 몇 번째인지 놓친다.
- 읽는 사람이 직접 옆으로 스크롤하는 곳(트랙패드, 터치). 트랙이 스와이프를 따르리라 기대한다. 이 장면은
  세로 스크롤에만 답한다.

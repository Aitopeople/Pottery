# Card

한 주제의 정보와 작업을 떠 있는 표면 위에 묶는다.

## 사용

- 대시보드나 설정 화면에서 혼자 완결되는 덩어리에 쓴다: 지표 하나, 요약, 짧은 폼.
- 제목과 설명은 `CardHeader`, 본문은 `CardContent`, 작업 버튼은 `CardFooter`(오른쪽 정렬)에 둔다.
- 카드 안에 카드를 넣지 않는다. 카드 안의 묶음은 Separator나 제목으로 나눈다.
- 목록의 행마다 카드를 쓰지 않는다. Item을 쓰고, 열이 있는 레코드는 Table을 쓴다. "아직 아무것도 없음"에는 Empty를 쓴다.

## 변형

없음. `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter`를 필요한 만큼 조합하고, 쓰지 않는 부분은 뺀다.

## 상태

- `default` — 헤더, 본문, 푸터가 있는 기본 상태 → `Default`
- 카드는 상호작용하지 않으므로 hover나 눌림 상태가 없다.

## 접근성

- 역할: `Card`는 일반 `<div>`다. `CardTitle`은 `<h3>`, `CardDescription`은 `<p>`다.
- 키보드: 카드 자체에는 없다. 안의 컨트롤(`CardFooter`)만 일반 `Tab` 순서로 포커스를 받는다.
- 포커스: 카드에는 없다. 안의 컨트롤이 자기 포커스 링을 보여 준다.
- 이름: `CardTitle`은 제목이라 스크린 리더 사용자가 카드 사이를 건너뛸 수 있다. 기본은 `h3`이고, 페이지 제목 구조에 맞게 `headingLevel`(2–6)로 바꾼다(페이지 `h1`, 섹션 `h2`, 카드 `h3`).
- 카드 전체를 클릭 영역으로 만들지 않는다. 동작에 이름이 붙도록 `CardFooter`에 Button이나 링크를 둔다.

## 간격

- 패딩은 `spacing.lg`, 헤더·본문·푸터 사이는 `spacing.md`.
- `CardHeader` 안의 제목과 설명 사이는 `spacing.2xs`.
- `CardFooter` 안의 작업 버튼 사이는 `spacing.sm`.
- 모서리 `radius.lg`, 테두리 `color.line.default`, 표면 `color.surface.default`에 그림자 `shadow.sm`.

```pottery-rules
{
  "Card": { "padding": "spacing.lg", "gap": "spacing.md" },
  "CardHeader": { "gap": "spacing.2xs" },
  "CardFooter": { "gap": "spacing.sm" }
}
```

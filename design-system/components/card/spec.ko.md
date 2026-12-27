# Card

사용자 지정 다열 배치에서는 34rem 아래에서도 비교 정렬을 쓸 수 있다. 조합 컴포넌트가 순서에 맞는 슬롯을 가진 Card를 바로 반환하면 마운트 후 정렬에 참여한다. 중간 DOM 래퍼가 있으면 자연 배치를 유지한다.

비교할 때는 헤더, 본문, 푸터를 순서대로 직접 배치한다. 자유 구획, unstyled, 두 값을 함께 쓴 gap 클래스는 자연 배치를 유지한다. 비교 정렬을 유지하려면 gap-y와 gap-x를 따로 쓴다.

textAlign과 actions는 각각 글자와 동작 정렬을 정한다. 슬롯 클래스가 기본값보다 우선한다. CardGroup은 gridClassName으로 꾸미고 autoColumns={false}로 직접 열을 정한다. compare에서는 기본 또는 반응형 gap 클래스나 카드와 헤더에 각각 --card-body-gap, --card-header-gap을 지정해 간격을 조정한다. unstyled 카드가 섞인 그룹은 독립 배치를 유지한다. 비교 모드에서 헤더가 없는 카드도 본문 시작선을 공유한다. 슬롯의 gap, rowGap 또는 CSS 변수로 간격을 정한다.

그리드에서 독립 패널은 heightMode content, 나란히 비교할 때는 stretch를 쓴다. 짧은 패널과 긴 패널을 붙여 확인한다.

한 주제의 정보와 동작을 묶는다.

## 사용자가 정하는 내용

함께 읽을 내용, 제목, 동작을 정한다. 구분이 필요한 묶음에 표면을 쓴다. 제목·아이콘·링크·버튼은 각각 필요할 때만 넣는다.

## 사용

`unstyled`로 카드와 슬롯 기본 스타일을 뺀다. `classNames`로 root와 하위 요소 header, title, description, content, footer를 꾸민다. 각 자식의 className을 우선한다. 영역별 스타일은 래퍼 안의 하위 요소에도 전달된다. 중첩된 카드는 독립된 스타일을 사용한다.

- 먼저 제목과 Stack으로 묶는다. 별도 요약이나 독립된 작업처럼 한 단위로 옮기거나 비교하는 내용에 Card를 쓴다.
- 제목과 설명은 `CardHeader`, 본문은 `CardContent`, 작업 버튼은 `CardFooter`(기본값은 끝 정렬)에 둔다.
- 관련 내용은 제목이나 Separator로 나눌 수 있다. 독립적인 내용이라면 카드를 중첩할 수 있다.
- 목록의 행마다 카드를 쓰지 않는다. Item을 쓰고, 열이 있는 레코드는 Table을 쓴다. "아직 아무것도 없음"에는 Empty를 쓴다.

Centered는 가운데 정렬, Horizontal은 줄바꿈되는 가로 배치, Media는 작품 중심, Split은 서로 다른 정렬, Profile은 인물 중심, Asymmetric은 직접 만든 구성을 보여 준다. 필요한 부분만 선택한다.

## CardGroup

카드끼리 맞출 범위를 고른다. 기본 `align="independent"`는 각 카드의 자연 높이를 쓴다. `align="footer"`는 같은 줄에서 동작 아래쪽을 맞춘다. `align="compare"`는 제목, 설명, 본문 시작과 푸터를 줄마다 함께 맞춘다. `Independent`, `FooterAligned`, `Comparison`에서 같은 데이터로 비교할 수 있다. `Stress`에서 두 행의 독립적인 배치, 긴 숫자, 설명 생략과 길이가 다른 동작을 확인한다.

각 `Card`를 바로 아래에 둔다. 비교 시 `CardHeader` 하나에 제목과 선택적인 `CardDescription`을 순서대로 넣고 `CardContent` 하나와 필요한 경우 `CardFooter`를 둔다. 비교 대상의 안쪽 여백은 같게 한다. 최대 열 수는 `columns={2}`, `{3}`(기본), `{4}` 중 고른다. 그룹 자체 너비가 34, 52, 70rem에 닿으면 각각 2, 3, 4열까지 배치한다. CSS subgrid로 글을 복제하거나 읽기 순서를 바꾸지 않고 자리를 공유한다. 수치만 나열할 때는 StatGroup을 쓴다.

## 변형

- `flat` → `Flat`. 제목과 간격으로 구분하는 본문이다. 안쪽 여백과 테두리가 없다.
- `filled` → `Filled`. 바탕색이 다를 때 요약을 `color.surface.subtle`로 구분한다.
- `outlined` → `Outlined`. 독립적인 항목을 `color.surface.raised` 위에 선 한 겹으로 표시한다.
- `elevated` → `Elevated`. 이동 중인 항목을 `color.surface.floating`과 `shadow.drag`로 띄운다.
- 변형을 생략하면 기존 테두리와 `shadow.sm`을 유지한다. 새 화면에서는 용도에 맞게 지정한다.

## 좁은 화면

CardGroup은 컨테이너 너비를 따른다. 한 열에서는 자연스러운 간격으로 돌아간다. 긴 제목 하나, 설명 생략, 마지막 줄의 카드 하나를 확인한다.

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

- flat을 제외한 패딩은 `spacing.lg`, 헤더·본문·푸터 사이는 `spacing.md`.
- `CardHeader` 안의 제목과 설명 사이는 `spacing.2xs`.
- `CardFooter` 안의 작업 버튼 사이는 `spacing.sm`.
- 기존 기본값은 모서리 `radius.lg`, 테두리 `color.line.default`, 표면 `color.surface.raised`에 그림자 `shadow.sm`.

```pottery-rules
{
  "Card": { "padding": "spacing.lg", "gap": "spacing.md" },
  "CardHeader": { "gap": "spacing.2xs" },
  "CardFooter": { "gap": "spacing.sm" }
}
```

layout="flow"는 표면 스타일만 남기고 내부 배치를 사용자가 정한다. 비교 정렬은 로컬 CSS를 포함한 실제 열 수를 따른다.

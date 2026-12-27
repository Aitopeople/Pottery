# Page shell

@container 부모 안에서 respondTo="container"를 쓰면 탐색, 여백, 배치가 42rem과 56rem의 내부 너비에 따라 전환된다.

classNames로 main, header, actions, filters, content, sidebar를 따로 꾸민다.

고정 헤더가 있는 기존 셸을 AppSurface로 감싼다. body 포털은 밖에 두고 대화 상단 동작과 초점 복귀를 확인한다.

PageShell은 본문 랜드마크, 반응형 내용 폭, 좌우 여백과 구역 간격을 제공한다. 내비게이션을 내용 옆에 두고 좁은 화면에서는 패널로 옮길 수 있다. 여러 배치 중 하나이며 모든 페이지의 출발점이 아니다. 페이지가 직접 `<main>`을 두고 구역을 grid와 flex로 배치해도 된다.

## 사용

- 하는 일이 페이지에 맞을 때 쓴다. 제목 아래 내용을 가운데로 모으거나, 내비게이션을 패널로 접어야 하는 경우다. 그림, 지도, 재생 화면, 대화, 글이 이끄는 페이지는 직접 배치한다.
- 이미 상위에 `<main>`이 있으면 Container를 쓰거나 구역을 직접 배치한다.
- 내용에 필요한 폭을 `width`로 정한다. 반응형 `maxWidth`로 상한을 조절하고 `gutter`로 머리말과 필터, 본문의 좌우 여백을 맞출 수 있다. 좌우 여백과 구역 간격은 PageShell이 넣는다. 내용이 리듬을 직접 정하면 `spacing="none"`을 넘긴다.
- 페이지 제목은 하나만 둔다. `title`을 넘기면 기본 머리말에 `<h1>`을 그린다. 제목의 위치나 구성이 내용의 일부라면 본문에 직접 둔다.

## 사용자가 정하는 내용

- `children`의 순서와 내용을 정한다. 머리말의 각 부분은 선택 사항이다. `description`, `actions`, `filters`를 따로 넘기거나 조작이 적용되는 본문 위치에 직접 둔다.
- 내비게이션은 `sidebar`로 넘기고 조작 문구는 `labels`로 번역한다. 폭은 사이드바나 필터 사용 여부와 독립적으로 고른다.
- 분할, 비대칭, 창을 채우는 배치는 사용하는 쪽이 정한다. `children`에 grid를 두고, 페이지에 필요하면 `<aside>`나 `<footer>`를 넣는다.

## 변형

- `width-default` — `width="default"`: 내용 폭은 최대 `container.2xl`(86rem), 가운데 정렬. 요약 옆에 표를 두는 것처럼 넓은 창을 쓰는 내용에 맞다 → `WidthDefault`
- `width-md` — `width="md"`는 검색 결과와 단계별 폼을 `container.md` 폭의 한 열에 둔다 → `WidthMd`
- `width-lg` — `width="lg"`는 설명과 입력란을 나란히 두는 페이지를 `container.lg`로 제한한다 → `WidthLg`
- `width-wide` — `width="wide"`: 최대 폭 없이 좌우 여백은 둔다. 넓은 표와 보드에 쓴다 → `WidthWide`
- `width-full` — `width="full"`: 내용을 좌우 여백 없이 가장자리까지 채운다(지도, 화면을 가득 채우는 표). 머리말과 필터는 여백을 지킨다 → `WidthFull`
- `width-narrow` — `width="narrow"`는 머리말과 내용을 `container.sm`(40rem) 폭의 가운데 한 열에 둔다 → `WidthNarrow`
- `spacing-none` — `spacing="none"`: 페이지 위아래 여백과 구역 간격이 없다. `width="full"`, `className="h-dvh"`와 함께 쓰면 내용이 창을 채우고 그 안에서 스크롤된다. 랜드마크와 내비게이션은 셸이 맡는다 → `SpacingNone`
- `with-sidebar` — `sidebar`: `lg`부터는 내용 옆 열에, `lg` 미만에서는 메뉴 버튼 뒤에 내비게이션을 둔다 → `WithSidebar`

## 상태

- `default` — 한 열. 제목, 설명, 작업이 있는 머리말 아래로 구역이 이어진다 → `Default`
- `custom-heading` — 사용처에서 레이블 다음에 제목을 둔다. 별도 머리말이나 추가 간격이 없다 → `CustomHeading`
- `with-filters` — 머리말 아래 필터 한 줄. 좁으면 여러 줄로 줄바꿈된다 → `WithFilters`
- `long-title` — 한 줄을 넘는 제목은 줄바꿈된다. 작업은 둘이 들어가는 동안 제목 옆에 있다가, 모자라면 제목 아래로 내려간다 → `LongTitle`
- `many-actions` — 작업 네 개가 페이지를 옆으로 밀지 않고 제목 아래에서 서로 줄바꿈된다 → `ManyActions`
- 좁은 화면의 내비게이션 패널은 메뉴 버튼을 눌러야 열리고, 메뉴 버튼은 `lg` 미만에만 있다. 키보드 동작은 `page-shell.test.tsx`가 확인하므로 스토리는 없다.

## 좁은 화면

- 페이지가 문서 스크롤을 맡으면 `scrollbarGutter="stable"`로 일반 스크롤바 자리를 확보한다. 양쪽 대칭이 필요하면 `"both-edges"`를 쓴다. 임베드나 호스트가 이미 관리하는 곳에서는 생략한다.
- `lg`(`breakpoint.lg`, 64rem) 미만에서는 사이드바를 내용 옆에 두지 않는다. 상단의 ghost 메뉴 Button이 같은 사이드바를 시작 쪽(RTL에서는 오른쪽)에서 나오는 Sheet로 연다. 높이는 화면 전체, 너비는 사이드바 자신의 너비다. 그 안의 링크를 따라가거나, 닫기 버튼, `Escape`, 배경 누르기로 닫히고, 창을 `lg`까지 넓혀도 닫힌다.
- `md`가 아니라 `lg`인 까닭: Sidebar는 `lg`부터 펼쳐 보인다(Sidebar 명세). `md`에서 15rem 열을 두면 내용 폭이 33rem 남짓만 남는다.
- 글자를 키우는 등 메뉴 버튼 옆에 남은 폭이 12rem보다 좁아지면 제목이 버튼 아래로 내려간다. 작업과 긴 낱말은 가용 폭 안에서 줄바꿈한다.
- 좌우 여백은 `lg` 미만에서 `layout.gutter-narrow`, `lg`부터 `layout.gutter`다.
- `width="narrow"`도 좌우 여백은 같다. 그래서 `container.sm`보다 좁은 창에서는 다른 폭과 마찬가지로 창에서 좌우 여백을 뺀 만큼이 열의 폭이다.
- 360px에서 틀의 어느 부분도 옆으로 스크롤되지 않는다. 본래 넓은 내용(열이 많은 표)은 페이지가 아니라 자기 컨테이너 안에서 스크롤된다.

## 접근성

- PageShell은 `<main>` 하나를 그린다. `title`을 주면 머리말에 놓는다. 제목을 직접 구성할 때에도 페이지에 `<h1>`이 하나인지 확인한다. 내비게이션은 자체 랜드마크를 유지한다.
- 구역마다 `<h2>`로 시작하거나 `aria-labelledby`로 이름을 붙여, 제목 이동과 랜드마크 이동으로 닿게 한다.
- 키보드: `lg`부터는 `Tab`이 사이드바를 먼저 지나고, 머리말의 작업, 필터, 내용 순서로 간다. `lg` 미만에서는 메뉴 버튼이 먼저다. `Enter`나 `Space`로 패널을 열면 포커스가 안으로 들어가고, `Tab`과 `Shift+Tab`은 안에서만 돈다. `Escape`로 닫는다.
- 포커스: 메뉴 버튼과 닫기 버튼은 Button의 포커스 링(`color.focus`)을 보인다. 패널이 닫히면 포커스는 메뉴 버튼으로 돌아온다.
- 이름: 메뉴 버튼은 "Open navigation"(`aria-haspopup="dialog"`, `aria-expanded`), 패널은 "Navigation"(눈에 보이지 않는 SheetTitle), 닫기 버튼은 "Close navigation"이다. 아이콘은 장식이다(`aria-hidden`).
- 내장 문구: PotteryProvider나 페이지의 언어에 따라 한국어나 영어로 쓴다("메뉴 열기", "메뉴", "메뉴 닫기"). 바꿀 항목만 `labels`로 넘긴다.

## 간격

- 머리말 위에 `layout.page-top`, 내용 아래에 `layout.content-bottom`을 둔다. `md` 미만에서 위쪽은 `spacing.md`다. `spacing="none"`이면 이 여백과 구역 간격이 없고, 머리말이 있으면 위아래에 `spacing.sm`을 둔다.
- 좌우 여백: `lg` 미만은 `layout.gutter-narrow`, `lg`부터는 `layout.gutter`. 머리말과 필터에는 늘 있고, 내용에는 `width="full"`일 때만 없다.
- 최대 폭: `width="default"`는 `container.2xl`, `md`는 `container.md`, `lg`는 `container.lg`, `width="narrow"`는 `container.sm`이고 좌우 여백을 포함해 가운데에 둔다. `wide`와 `full`에는 없다.
- 머리말: 제목과 작업 사이 `spacing.md`, 제목과 설명 사이 `spacing.2xs`, 메뉴 버튼과 제목 사이와 작업끼리는 `spacing.xs`. 제목은 `text.page-title` semibold, `color.fg.default`. 설명은 `text.body-sm`, `color.fg.subtle`.
- 필터 줄은 머리말 아래 `spacing.lg`에 두고, 필터끼리는 `spacing.sm`. `md` 미만에서는 각각 `spacing.md`와 `spacing.xs`다.
- 내용은 머리말(또는 필터) 아래 `layout.section-gap`(`md` 미만은 `spacing.md`)에서 시작하고, 구역 사이도 `layout.section-gap`이다. 그 간격은 PageShell이 맡으므로, 여기서는 Section 자식이 자기 페이지 수준 패딩을 뺀다.
- 좁은 화면의 패널은 시작 쪽의 Sheet다. 사이드바가 가장자리까지 채우고, 닫기 버튼은 위와 끝에서 `spacing.xs` 떨어져 있다.

```pottery-rules
{
  "PageShell": { "padding": "layout.gutter", "gap": "layout.section-gap" }
}
```

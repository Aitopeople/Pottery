# Page shell

페이지가 시작하는 틀. 페이지의 제목 하나와 설명, 작업이 있는 머리말, 페이지 전체에 걸리는 필터 한 줄, 내용 폭과 좌우 여백, 구역 사이 간격, 그리고 옆의 내비게이션을 맡는다.

## 사용

- 모든 페이지를 이것으로 시작한다. 페이지 템플릿에서 왔든 직접 조립했든 같다. 페이지의 구역은 children으로 넘긴다.
- 내용만 넘기고 배치는 넘기지 않는다. PageShell이나 구역 사이에 margin, padding, 폭 클래스를 붙이지 않는다. 다른 틀이 필요한 페이지는 이 컴포넌트를 고치고, Drift가 그것을 알린다(`modified-component`).
- `filters`는 페이지 전체를 바꾸는 필터(검색, 상태, 기간)에 쓴다. 표 하나에만 걸리는 필터는 그 구역 안 표의 도구 막대에 둔다.
- `actions`에는 페이지 자체의 작업을 두고, 주 작업을 맨 끝에 둔다. 기록 하나에 대한 작업은 그 기록 곁에 둔다(행 메뉴, 카드 아래).
- `sidebar`는 제품의 내비게이션이다. 보통 Sidebar를 넘긴다. 페이지 내용을 넣지 않는다. 목록 옆에 항목 하나의 상세를 보이려면 Sheet를 쓴다.
- 옆에 둘 것이 없는 짧은 폼 하나짜리 페이지(로그인, 비밀번호 재설정)는 `width="narrow"`를 쓴다. 좁은 페이지는 `sidebar`·`filters`와 함께 쓰지 않는다. 보여 줄 내비게이션도, 거를 것도 없다.
- 로고 자리는 없다. 페이지는 내용만 넘기고, 로고와 배경과 뷰포트는 PageShell 바깥 제품의 레이아웃이 맡는다.
- PageShell을 겹쳐 쓰지 않고, Dialog, Sheet, Drawer 안에도 넣지 않는다. 페이지의 `<h1>`과 `<main>`을 그린다.

## 변형

- `width-default` — `width="default"`: 내용 폭은 최대 `container.2xl`(86rem), 가운데 정렬. 대부분의 페이지에 맞다 → `WidthDefault`
- `width-md` — `width="md"`는 검색 결과와 단계별 폼을 `container.md` 폭의 한 열에 둔다 → `WidthMd`
- `width-lg` — `width="lg"`는 설명과 입력란을 나란히 두는 페이지를 `container.lg`로 제한한다 → `WidthLg`
- `width-wide` — `width="wide"`: 최대 폭 없이 좌우 여백은 둔다. 넓은 표와 보드에 쓴다 → `WidthWide`
- `width-full` — `width="full"`: 내용을 좌우 여백 없이 가장자리까지 채운다(지도, 화면을 가득 채우는 표). 머리말과 필터는 여백을 지킨다 → `WidthFull`
- `width-narrow` — `width="narrow"`: 머리말과 내용이 `container.sm`(40rem) 폭의 가운데 한 열에 함께 놓인다. 짧은 폼 하나짜리 페이지에 쓴다. `sidebar`·`filters`와 함께 쓰지 않는다 → `WidthNarrow`
- `with-sidebar` — `sidebar`: `lg`부터는 내용 옆 열에, `lg` 미만에서는 메뉴 버튼 뒤에 내비게이션을 둔다 → `WithSidebar`

## 상태

- `default` — 한 열. 제목, 설명, 작업이 있는 머리말 아래로 구역이 이어진다 → `Default`
- `with-filters` — 머리말 아래 필터 한 줄. 좁으면 여러 줄로 줄바꿈된다 → `WithFilters`
- `long-title` — 한 줄을 넘는 제목은 줄바꿈된다. 작업은 둘이 들어가는 동안 제목 옆에 있다가, 모자라면 제목 아래로 내려간다 → `LongTitle`
- `many-actions` — 작업 네 개가 페이지를 옆으로 밀지 않고 제목 아래에서 서로 줄바꿈된다 → `ManyActions`
- 좁은 화면의 내비게이션 패널은 메뉴 버튼을 눌러야 열리고, 메뉴 버튼은 `lg` 미만에만 있다. 키보드 동작은 `page-shell.test.tsx`가 확인하므로 스토리는 없다.

## 좁은 화면

- `lg`(`breakpoint.lg`, 64rem) 미만에서는 사이드바를 내용 옆에 두지 않는다. 제목 앞의 ghost 메뉴 Button이 같은 사이드바를 왼쪽에서 나오는 Sheet로 연다. 높이는 화면 전체, 너비는 사이드바 자신의 너비다. 그 안의 링크를 따라가거나, 닫기 버튼, `Escape`, 배경 누르기로 닫히고, 창을 `lg`까지 넓혀도 닫힌다.
- `md`가 아니라 `lg`인 까닭: Sidebar는 `lg`부터 펼쳐 보인다(Sidebar 명세). `md`에서 15rem 열을 두면 내용 폭이 33rem 남짓만 남는다.
- 제목은 최소 16rem을 차지하고 늘어난다. 작업은 둘이 들어가는 동안 제목과 같은 줄에 있다가, 모자라면 제목 아래로 내려가 시작 쪽에 맞추고 서로 줄바꿈된다. 제목과 설명의 긴 낱말은 넘치지 않고 끊긴다.
- 좌우 여백은 `lg` 미만에서 `layout.gutter-narrow`, `lg`부터 `layout.gutter`다.
- `width="narrow"`도 좌우 여백은 같다. 그래서 `container.sm`보다 좁은 창에서는 다른 폭과 마찬가지로 창에서 좌우 여백을 뺀 만큼이 열의 폭이다.
- 360px에서 틀의 어느 부분도 옆으로 스크롤되지 않는다. 본래 넓은 내용(열이 많은 표)은 페이지가 아니라 자기 컨테이너 안에서 스크롤된다.

## 접근성

- 역할: 제목은 페이지의 유일한 `<h1>`이고, `<main>` 안의 `<header>`에 있다(그래서 사이트 배너가 아니다). 사이드바 열은 자기 랜드마크를 유지한다(Sidebar는 `<aside>`이고 안에 `<nav>`가 있다). PageShell을 다른 `<main>`으로 감싸지 않는다.
- 구역마다 `<h2>`로 시작하거나 `aria-labelledby`로 이름을 붙여, 제목 이동과 랜드마크 이동으로 닿게 한다.
- 키보드: `lg`부터는 `Tab`이 사이드바를 먼저 지나고, 머리말의 작업, 필터, 내용 순서로 간다. `lg` 미만에서는 메뉴 버튼이 먼저다. `Enter`나 `Space`로 패널을 열면 포커스가 안으로 들어가고, `Tab`과 `Shift+Tab`은 안에서만 돈다. `Escape`로 닫는다.
- 포커스: 메뉴 버튼과 닫기 버튼은 Button의 포커스 링(`color.focus`)을 보인다. 패널이 닫히면 포커스는 메뉴 버튼으로 돌아온다.
- 이름: 메뉴 버튼은 "Open navigation"(`aria-haspopup="dialog"`, `aria-expanded`), 패널은 "Navigation"(눈에 보이지 않는 SheetTitle), 닫기 버튼은 "Close navigation"이다. 아이콘은 장식이다(`aria-hidden`).
- 내장 문구: 기본은 영어다. 바꿀 항목만 `labels`로 넘긴다. 예: `labels={{ menu: "메뉴 열기", navigation: "메뉴", close: "메뉴 닫기" }}`.

## 간격

- 머리말 위에 `layout.page-top`, 내용 아래에 `layout.content-bottom`을 둔다.
- 좌우 여백: `lg` 미만은 `layout.gutter-narrow`, `lg`부터는 `layout.gutter`. 머리말과 필터에는 늘 있고, 내용에는 `width="full"`일 때만 없다.
- 최대 폭: `width="default"`는 `container.2xl`, `md`는 `container.md`, `lg`는 `container.lg`, `width="narrow"`는 `container.sm`이고 좌우 여백을 포함해 가운데에 둔다. `wide`와 `full`에는 없다.
- 머리말: 제목과 작업 사이 `spacing.md`, 제목과 설명 사이 `spacing.2xs`, 메뉴 버튼과 제목 사이와 작업끼리는 `spacing.xs`. 제목은 `text.page-title` semibold, `color.fg.default`. 설명은 `text.body-sm`, `color.fg.subtle`.
- 필터 줄은 머리말 아래 `spacing.lg`에 두고, 필터끼리는 `spacing.sm`.
- 내용은 머리말(또는 필터) 아래 `layout.section-gap`에서 시작하고, 구역 사이도 `layout.section-gap`이다. 그 간격은 PageShell이 맡으므로, 여기서는 Section 자식이 자기 페이지 수준 패딩을 뺀다.
- 좁은 화면의 패널은 왼쪽 Sheet다. 사이드바가 가장자리까지 채우고, 닫기 버튼은 위와 끝에서 `spacing.xs` 떨어져 있다.

```pottery-rules
{
  "PageShell": { "padding": "layout.gutter", "gap": "layout.section-gap" }
}
```

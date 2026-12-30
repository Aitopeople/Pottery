# 포터리의 세 분류는 어디까지 유효한가

> 기능 탐색을 개편하기 전의 조사와 제안이다. 이후 [적용 결과](../plans/functional-discovery.ko.md)와 [현재 구성 가이드](../composition.ko.md)를 확인할 수 있다.

[기능별 현황](../component-map.ko.md) · [기능을 고르고 연결하는 방법](system-architecture.ko.md) · [기존 구성 원칙](../composition.ko.md)

**판정은 조건부 채택이다.** Foundations·Components·Patterns는 서로 다른 질문에 답하는 문서 진입점으로 유용하다. 세 개의 배타적인 폴더, 설치 등급, 고정된 대시보드 메뉴로 확정할 근거는 부족하다. 지금 가장 큰 문제는 이름을 모르는 기능을 찾고, 찾은 동작까지 바로 도달하는 과정에서 생긴다.

| 질문 | 먼저 보여 줄 것 | 같은 정보로 연결할 곳 |
| --- | --- | --- |
| 무엇을 일관되게 유지할까? | **Foundations**에서 디자인 값과 동작 기준, 기본값을 바꿀 때의 영향 | 실제 사용처와 허용한 예외, 관련 컴포넌트 |
| 어떤 코드를 쓰고 무엇을 선택할까? | **Components**에서 지원 기능, 공개 API, 선택 설치와 조합 범위 | 관련 설계 기준, 검증 케이스, 구성 예시 |
| 이 일이 끝날 때까지 어떤 결정을 해야 할까? | **Patterns**에서 대안과 선택 조건, 상태의 소유자, 취소와 실패 후 복구 | 필요한 기능별 진입점과 이미 있는 예시 |

페이지 구성을 세 번째 단계로 의무화하지 않는다. [기존 문서](../composition.ko.md)의 ‘구성’ 전부를 패턴으로 등록하면 창의적인 조합마다 관리할 문서가 생긴다. 반복되는 선택의 이유만 패턴으로 남긴다. 제품이 처음 시도하는 디자인도 바로 사용할 수 있다.

## 1. 공식 문서와 구현이 가리키는 서로 다른 경계

아래는 공개 문서와 해당 의사결정에 관련된 소스의 대조다. GitHub 링크는 조사 시점의 커밋으로 고정했다. 각 저장소의 전체 코드 감사나 사용성 연구는 수행하지 않았다.

### Carbon · 하나의 개념에 여러 진입점이 필요하다

- **문서** — [Carbon 홈](https://carbondesignsystem.com/)은 Foundations, Components, Patterns와 함께 Data visualization을 노출한다. [2x Grid 코드](https://www.carbondesignsystem.com/building-blocks/foundations/2x-grid/code)는 기반 원리에서 바로 Grid와 Column의 사용법으로 연결한다. [패턴](https://www.carbondesignsystem.com/building-blocks/core/patterns/overview)은 하나의 요구를 여러 방식으로 해결할 수 있다고 설명한다.
- **저장소** — [스타일 패키지](https://github.com/carbon-design-system/carbon/blob/049870581654d0e38b3ad06c6c45bd99a9da8ede/packages/styles/package.json#L43-L49)는 색·격자·레이아웃·모션·테마·타이포그래피 패키지에 의존하고 [React 패키지](https://github.com/carbon-design-system/carbon/blob/049870581654d0e38b3ad06c6c45bd99a9da8ede/packages/react/package.json#L64-L67)는 스타일과 레이아웃을 사용한다. [Grid](https://github.com/carbon-design-system/carbon/blob/049870581654d0e38b3ad06c6c45bd99a9da8ede/packages/react/src/components/Grid/Grid.tsx#L11-L20)는 구체적 구현을 선택한다. [DataTable 사용 문서](https://github.com/carbon-design-system/carbon/blob/049870581654d0e38b3ad06c6c45bd99a9da8ede/packages/react/src/components/DataTable/DataTable.mdx#L151-L160)와 [공개 동작](https://github.com/carbon-design-system/carbon/blob/049870581654d0e38b3ad06c6c45bd99a9da8ede/packages/react/src/components/DataTable/DataTable.tsx#L137-L236)에서는 정렬·선택·상세 행·일괄 동작이 한 컴포넌트 안에서 조합된다. [예전 웹사이트 저장소](https://github.com/carbon-design-system/carbon-website/blob/5e9cd1da43c32d3d3b991dc947b427f674da61a8/README.md#L1-L3)는 CMS 이전을 밝히고 있어 현재 메뉴의 근거로 쓰지 않았다.
- **포터리 판단** — 그리드 원리와 Grid API를 양방향으로 연결한다. 시각화는 색·축·범례·정확한 값 읽기와 Chart·Sparkline·Table을 함께 찾는 주제로 제공한다. 차트만 들어 있는 카테고리에서는 [차트의 부가 정보 배치](https://www.carbondesignsystem.com/building-blocks/data-visualization/chart-anatomy)를 찾기 어렵다.

### Google Material 3 · 디자인 값의 역할과 조작 상태가 함께 유지되어야 한다

- **문서** — [Material 3 시작 안내](https://m3.material.io/get-started)는 기반 및 맞춤 설정, 스타일, 컴포넌트를 다룬다. [Material Web 테마](https://material-web.dev/theming/material-theming/)는 기준값·시스템 역할·컴포넌트 토큰이 어떻게 이어지는지 설명한다. 이것은 탐색 메뉴와 다른 분류축이다.
- **저장소** — [채운 버튼의 토큰](https://github.com/material-components/material-web/blob/86a9ab8b346eb38c333f1fa81d870ef52587fc12/tokens/_md-comp-filled-button.scss)에는 상태별 색과 시스템 참조가 있다. [공개 버튼](https://github.com/material-components/material-web/blob/86a9ab8b346eb38c333f1fa81d870ef52587fc12/button/filled-button.ts#L42-L49)은 스타일을 결합하고 [중간 구현](https://github.com/material-components/material-web/blob/86a9ab8b346eb38c333f1fa81d870ef52587fc12/button/internal/filled-button.ts)이 상속하는 [공통 동작](https://github.com/material-components/material-web/blob/86a9ab8b346eb38c333f1fa81d870ef52587fc12/button/internal/button.ts)은 포커스·비활성 처리와 아이콘 위치를 다룬다. [저장소의 유지보수 안내](https://github.com/material-components/material-web/blob/86a9ab8b346eb38c333f1fa81d870ef52587fc12/README.md#L18-L21)를 감안해 최신 M3 전체를 대표하는 구현으로 간주하지 않았다.
- **포터리 판단** — 기본 4·8px 리듬, 아이콘 크기, 보이는 표면, 누름 영역을 따로 설명한다. 버튼 표현이 달라도 키보드·비활성·진행 상태가 보이는지 안내한다. 같은 숫자에 매번 세 단계 별칭을 추가하지 않는다.

### MUI · 컴포넌트 하나로 찾는 것과 엔진 하나를 설치하는 것은 별개다

- **문서** — [Material UI](https://mui.com/material-ui/getting-started/overview/)는 MUI의 React 라이브러리이며 해당 개요가 명시하는 지원 기준은 Material Design 2다. Google Material 3와 구분했다. [MUI Core](https://mui.com/core/)는 제품군이고, [MUI System](https://mui.com/system/getting-started/overview/)은 스타일과 배치 도구다. [Table](https://mui.com/material-ui/react-table/)과 [Data Grid](https://mui.com/x/react-data-grid/)는 HTML 표와 가깝게 유지할 것인지, 대량 데이터 상호작용을 통합할 것인지에 따라 구분된다.
- **저장소** — [Material 패키지](https://github.com/mui/material-ui/blob/059201fb9eff888793d9c1f96e831bae3cf15c7c/packages/mui-material/package.json#L38-L40)가 [System 테마 생성기](https://github.com/mui/material-ui/blob/059201fb9eff888793d9c1f96e831bae3cf15c7c/packages/mui-system/src/createTheme/createTheme.ts)를 제공하는 패키지에 의존한다. [Button](https://github.com/mui/material-ui/blob/059201fb9eff888793d9c1f96e831bae3cf15c7c/packages/mui-material/src/Button/Button.js#L77-L80)은 ButtonBase 위에서 표현을 정의한다. [Table](https://github.com/mui/material-ui/blob/059201fb9eff888793d9c1f96e831bae3cf15c7c/packages/mui-material/src/Table/Table.js#L54-L86)은 기본 table 요소와 컨텍스트를 쓰고, [MUI X Data Grid](https://github.com/mui/mui-x/blob/0b09638dad9a29304c2eb3432126c19eaf9cd83d/packages/x-data-grid/src/DataGrid/useDataGridComponent.tsx#L113-L132)는 키보드 이동, 선택, 편집, 초점, 필터와 정렬을 함께 초기화한다.
- **포터리 판단** — Table 하나로 발견하는 방향을 유지한다. 기본 표·데이터 연산·가상화는 필요한 조합만 선택한다. 정렬을 켠다는 이유로 셀 전체에 방향키 탐색이나 별도의 그리드 역할까지 암묵적으로 적용하지 않는다. 상호작용 모델이 달라지면 키보드와 초점 책임부터 설명한다.

### Primer · 같은 단어라도 사용자의 목적이 다르면 다른 안내가 필요하다

- **문서** — [UI 패턴](https://primer.style/product/ui-patterns/)과 [시나리오 패턴](https://primer.style/product/scenario-patterns/)을 별도로 안내한다. [검색](https://primer.style/product/scenario-patterns/search/)은 조건에 맞는 대상을 찾고 [필터](https://primer.style/product/scenario-patterns/filter/)는 대상 집합을 좁힌다. 둘 다 입력창을 쓸 수 있다.
- **저장소** — [ActionMenu](https://github.com/primer/react/blob/2f986cc5312033fffa0a242eb08feb61e11f0861/packages/react/src/ActionMenu/ActionMenu.tsx)는 AnchoredOverlay와 ActionList의 일부를 사용한다. [DataTable](https://github.com/primer/react/blob/2f986cc5312033fffa0a242eb08feb61e11f0861/packages/react/src/DataTable/DataTable.tsx#L80-L104)은 외부 정렬도 선택할 수 있다. 복합 동작 자체가 컴포넌트일 수 있다.
- **포터리 판단** — 패턴을 여러 컴포넌트가 등장하는 화면으로 정의하면 겹친다. ‘검색 결과에서 선택한 값을 필터가 바뀌어도 유지할까’처럼 여러 화면에 반복해서 적용되는 결정이 기준이다. Primer의 두 패턴 메뉴를 그대로 늘릴 필요는 없다.

### shadcn/ui · 사용자가 편집할 코드의 범위가 중요하다

- **문서** — [레지스트리 항목 유형](https://ui.shadcn.com/docs/registry/registry-item-json)은 UI, 도우미, 여러 파일을 가진 블록 등을 구분한다. [Data Table 안내](https://ui.shadcn.com/docs/components/base/data-table)는 제품별 요구에 따라 Table과 TanStack을 조합하는 절차를 제공한다.
- **저장소** — [기본 표](https://github.com/shadcn-ui/ui/blob/00d00f6a6c64c5854dcfa5be1351d9f00c57383c/apps/v4/registry/bases/base/ui/table.tsx#L6-L31)는 HTML 구성 요소를 노출한다. [가이드 원문](https://github.com/shadcn-ui/ui/blob/00d00f6a6c64c5854dcfa5be1351d9f00c57383c/apps/v4/content/docs/components/base/data-table.mdx#L20-L36)은 단일 데이터 표의 한계를 설명한다. [대시보드 예시의 표](https://github.com/shadcn-ui/ui/blob/00d00f6a6c64c5854dcfa5be1351d9f00c57383c/apps/v4/registry/new-york-v4/blocks/dashboard-01/components/data-table.tsx)에는 해당 화면에서 쓰는 조합이 있다.
- **포터리 판단** — 검색·선택·편집처럼 반복되는 어려운 동작은 재사용할 수 있게 제공한다. 직원 열의 순서·아바타·상태 칩·구매 버튼처럼 제품마다 달라지는 부분은 예시로 남긴다. 예시를 보려고 엔진과 모든 부품을 설치하게 만들지 않는다.

## 2. 포터리의 실제 반례

### 분류만 바꿔도 남는 문제

| 대상 | 기존 안에서 막히는 지점 | 권장 경계 |
| --- | --- | --- |
| Grid·Typography | 원칙과 동명인 컴포넌트가 있어 한쪽만 찾을 수 있다. | 기준값과 반응형 원리는 Foundations, 설치할 API는 Components에 두고 서로 연결한다. |
| 검색·선택·명령 | 입력, 선택, 탐색 중 하나로 고정하면 같은 검색창에서 출발하는 다른 목적을 놓친다. | 자유 문자열, 유효한 ID, 실행할 명령, 적용한 조건을 구별하고 여러 경로에서 같은 API로 연결한다. |
| Table·Chart | 하나의 메뉴에 도달해도 수십 개 기능 중 필요한 지점을 찾아야 한다. | ‘행 상세’, ‘범례’처럼 기능을 검색하면 해당 설명과 선택 모듈로 이동한다. |
| 시각화 | 차트 목록만 남으면 단위·축·범례·정확한 값·대체 표현의 관계를 잃는다. | ‘데이터 시각화’ 주제에서 원칙과 도구와 조합을 한 번에 찾게 한다. 동등한 별도 제품군으로 나눌 필요는 아직 없다. |
| Form·Page Shell | 여러 부품을 쓰므로 패턴으로 옮기면 실행 가능한 코드가 가이드에 묻힌다. | 공개 API가 있는 구현은 컴포넌트로 유지한다. 오류가 난 탭으로 돌아가는 순서 같은 결정은 패턴으로 설명한다. |
| 상품 카드 | 외형별로 패턴을 만들면 프로필·기사·작품 카드가 중복된다. | 사진과 가격의 배치는 예시다. 카드 전체 이동과 내부 구매 동작의 충돌을 해결하는 선택 기준은 패턴 후보다. |
| 레시피·효과·공용 코드 | 세 가지 탐색 메뉴를 설치 유형으로 쓰면 선택 확장의 위치가 모호해진다. | 기존 설치 유형과 ID를 유지하고 관련 기능에서 연결한다. 모션 원칙과 개별 효과의 설치를 분리한다. |
| 관측과 예외 | 문서 분류를 대시보드 전체 메뉴로 쓰면 프로젝트 변경·사용처와 허용한 차이가 묻힌다. | 기준과 선택한 값, 영향받는 화면, 예외 이유를 오갈 수 있게 한다. 관측은 모든 항목에서 접근하는 프로젝트 기능으로 둔다. |

### 등록된 기능과 기능을 찾는 단서

작업 트리의 [등록 원본](../../design-system/components)과 로컬 v0.7.3 Base UI 빌드를 대조했다. UI 100개와 지원 항목 3개의 검색 역할 정보는 원본과 빌드가 일치했다.

| 범위 | 지원 기능 | 검색 역할 | 구성 예시 현황 |
| --- | ---: | ---: | ---: |
| UI 100개 | 213 | 124 | 31개 |
| Table | 38 | 1 | 예시 14건 |
| Chart | 33 | 2 | 예시 46건 |

[Table](../../design-system/components/table/registry-item.json)과 [Chart](../../design-system/components/chart/registry-item.json)의 지원 기능은 합계 71개로 UI 기능 항목의 3분의 1이다. 한 검색 역할은 여러 표현을 담는다. 따라서 개수의 차이를 누락률로 해석할 수 없다. 다만 기능 수가 많은 두 항목은 컴포넌트 이름만 찾아 주는 경험의 한계를 확인하기 좋다. 구성 예시가 없는 69개도 각각 검증 케이스가 있다. 예시가 없다는 사실만으로 보완 대상으로 분류하지 않는다.

### 같은 질문을 두 경로로 보낸 결과

[CLI 검색](../../packages/core/src/find/search.ts)과 [대시보드 목적 검색](../../packages/dashboard/app/catalog.ts)의 결과를 비교했다. CLI는 `design-system`에서 로컬 빌드의 `pottery find --kind component "<질의>" --json`을 실행했다. 대시보드는 `matchingRoles` 함수만 분리해 레지스트리의 이름·제목·역할로 호출했다. 브라우저 전체 검색이나 에이전트 생성 결과로 일반화할 수 없다. 12개 질의는 설계에서 갈리는 사례를 골랐다.

| 질의 | CLI 우선 결과 | 대시보드 목적 검색 | 해석 |
| --- | --- | --- | --- |
| 여러 항목 선택 | Combobox | Combobox | 지원하는 표현이면 일치한다. |
| 직원 여러 명 선택 | Combobox | 없음 | 같은 동작에 대상과 자연어가 붙으면 놓친다. |
| 상품 카드 | Card | 없음 | 구체적인 응용 이름을 알지 못해도 기존 기능에 도달할 필요가 있다. |
| 검색어 추천 | Autocomplete | Autocomplete | 자유 입력의 경로가 구별된다. |
| 명령 실행 | Command | Command | 선택과 실행을 나누는 단서가 작동한다. |
| 검색 결과 전체 선택 | selectionScope | selectionScope | 선택 모듈을 정확히 찾는다. 클릭 이후에도 이 위치를 유지해야 한다. |
| 행 선택 | Table | Table | 항목에서 해당 기능까지 이어지는 경로가 필요하다. |
| 다중 선택 | Combobox | Combobox, Tree, Table | 대상이 없을 때 여러 대안이 유용하다. |
| 표 정렬 | Table | Table, StatGroup | 정렬이 배치 정렬과 데이터 순서 양쪽에 쓰인다. |
| 차트 범례 | ChartContainer | 없음 | 실제 [범례 기능](../../design-system/components/chart/registry-item.json)은 `chart.legend`와 `ChartLegend`다. |
| legend | Chart와 Fieldset 사이 모호함 | Fieldset | 차트 범례와 입력 그룹 제목이 모두 유효한 문맥이다. |
| 검색어 지우기 | 없음 | 없음 | [SearchField](../../design-system/components/filter-bar/spec.md)는 이미 내용을 지울 수 있다. 새 검색 컴포넌트는 필요 없다. |

**찾은 뒤에도 맥락이 끊긴다.** [목적 검색 결과](../../packages/dashboard/app/ContractPanel.tsx)는 역할의 export를 보여 주지만 선택할 때 `choose(item.name)`만 넘긴다. [화면 전환](../../packages/dashboard/app/screens/Components.tsx)은 지원 기능 탭에 초점을 둔다. 예를 들어 `selectionScope`를 찾았어도 해당 기능이 있는 지점까지 자동으로 연결하지 않는다. 또 [스토리 그룹](../../packages/dashboard/app/catalog.ts)은 제목 첫 부분을 그대로 써서 `Data Display`와 `Data display`가 갈린다. 최상위 메뉴를 세 개로 줄이는 것만으로는 둘 다 해결되지 않는다.

## 3. 어떤 대안을 채택할까

| 대안 | 장점 | 치르는 비용 | 판단 |
| --- | --- | --- | --- |
| 기반과 컴포넌트만 두고 조합은 전부 예시에서 설명 | 운영 부담이 작다. | 같은 저장·복구 결정을 여러 예시에서 다시 배워야 한다. | 독립 패턴 문서가 적을 동안 가능한 표시 방식 |
| 세 가지 질문으로 문서를 찾고 기능으로 교차 검색 | 설계 기준, 실행 코드, 선택 이유를 나눠 읽는다. | 같은 설명을 복제하면 금방 서로 달라진다. | **권장**. 원본 하나를 여러 곳에서 연결한다. |
| 세 개의 배타적 설치 유형으로 강제 | 메뉴와 디렉터리가 단순해진다. | Grid·Page Shell·효과의 경계가 깨지고 분류 변경이 설치에 영향을 준다. | 채택하지 않는다. |
| 시각화·고급 기능을 독립 제품군으로 분리 | 전문 영역을 눈에 띄게 할 수 있다. | 같은 기능이 기본형과 고급형으로 갈리고 유지비가 늘어난다. | 우선 주제별 진입점으로 해결한다. |

## 4. 개선 순서와 완료 기준

아래 순서는 기능 탐색과 문서 구조에 한정한다. [컴포넌트 자체의 후속 과제](../component-map.ko.md)와 구분한다.

1. **P0 · 기능에 직접 도달하기.** 기존 등록 정보에서 이름·공개 export·한영 역할·지원 기능 ID와 설명을 연결한다. CLI와 대시보드가 같은 후보 근거를 쓰되 화면에 보여 줄 설명과 개수는 달라도 된다. 정확히 일치하는 코드 이름을 보존하고, 모호한 말은 결과별 선택지를 남긴다. 기능을 특정할 수 있으면 해당 항목으로 이동하고, 모호하면 후보를 함께 보여 준다. 예시와 검증 문구는 지원의 증거로 자동 승격하지 않는다.
2. **P0 · 표시 이름과 식별자 분리.** 기존 설치 ID와 검증 케이스 및 예시 링크를 유지한다. 외부 라이브러리는 제목 기반 탐색으로도 열리게 한다. 제목 대소문자 정리와 관련 주제 연결을 위해 파일을 이동하거나 레지스트리 형식을 강제로 바꾸지 않는다.
3. **P1 · 반복되는 결정만 패턴으로 기록하기.** 우선 검색과 필터, 편집 후 복귀, 데이터 비교를 다룬다. 각 안내에는 선택이 갈리는 지점, 상태 소유자, 취소·실패 후 결과와 관련 API 링크를 담는다. 기존 예시 링크로 충분하면 새 패턴을 만들지 않는다. 독립된 자료가 부족하면 관련 컴포넌트 아래에서 먼저 제공한다.
4. **P1 · 관측을 유지하기.** 기본값에서 벗어난 아이콘 크기나 여백과 입력 손실·초점 단절을 구별한다. 의도한 표현은 이유와 범위를 남겨 관측하고, 동작 문제는 관련 검증 케이스로 연결한다. 모양의 차이를 자동으로 결함이나 새로운 설치 규칙으로 바꾸지 않는다.

구현 시 [기존 목적 검색 테스트](../../packages/dashboard/app/ComponentTokens.test.ts)에 실제로 실패한 조건과 모호한 조건만 보완한다. 역할이 없는 외부 항목도 기존처럼 열리고, 두 언어에서 같은 기능까지 갈 수 있으면 분류 단계는 충분하다. 검색 정확도 점수, 패턴 최소 개수, 전체 화면 재검사를 개발 요건으로 추가하지 않는다.

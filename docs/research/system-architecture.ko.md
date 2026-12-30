# 필요한 동작을 고르고 연결하는 방법

> 기능 탐색을 개편하기 전의 조사와 제안이다. 이후 [적용 결과](../plans/functional-discovery.ko.md)와 [현재 구성 가이드](../composition.ko.md)를 확인할 수 있다.

[세 분류의 한계와 공식 문서·GitHub 구현 대조](architecture-review.ko.md)에서 기능 탐색의 실제 사례와 개선 순서를 확인할 수 있다.

[기능별 컴포넌트와 개선 순서](../component-map.ko.md) · [공통 디자인 기준](../../design-system/FOUNDATIONS.ko.md) · [구성 원칙](../composition.ko.md) · [기능 계약](../components.md)

**먼저 사용자가 작업을 마쳤을 때 무엇이 달라지는지 정한다.** 같은 검색창이라도 결과가 문자열인지, 선택한 사람의 ID인지, 실행한 명령인지에 따라 필요한 동작이 달라진다. 이름을 먼저 알거나 정해진 페이지 구성을 따라야 할 이유가 없다.

이 문서는 현재 제공하는 기능을 바탕으로 조합과 발견 방식을 설계한 제안이다. 새 분류 필드나 패키지를 도입하지 않는다.

## 예시 1 · 검색창에서 무엇을 얻어야 하는가

| 사용자가 원하는 결과 | 시작점 | 선택해서 더할 기능 | 제품이 결정할 부분 |
| --- | --- | --- | --- |
| 돋보기를 눌러 검색창을 열고 검색어를 지우기 | [SearchField](../../design-system/components/filter-bar/spec.md) | 접기, 조건 요약, 명시적 적용 | 지울 때 조회를 다시 할지, 주소에 남길지 |
| 목록에 없는 말도 그대로 입력하기 | [Autocomplete](../../design-system/components/autocomplete/spec.md) | 추천, 일치 방식, 후보별 표현 | 추천 출처와 최종 문자열 |
| 등록된 사람을 한 명 또는 여러 명 고르기 | [Combobox](../../design-system/components/combobox/spec.md) | 아바타, 복수 선택, 이전 요청 취소, 범위 내 일괄 선택 | 허용하는 ID와 선택 범위, 원격 조회 |
| 검색한 명령을 실행하거나 문서로 이동하기 | [Command](../../design-system/components/command/spec.md) | 대화상자, 단축키 안내 | 실행 권한, 이동 대상, 단축키 등록 |
| 여러 조건으로 결과를 좁히기 | [FilterBar](../../design-system/components/filter-bar/spec.md) | 즉시 적용 또는 적용 버튼, 초기화, 요약 | 요청 취소, 주소 동기화, 초기화의 의미 |

자유 입력만 필요하면 일반 입력으로 충분하다. 접히는 검색창만 필요할 때는 `filter-bar`의 `--with only:search`, 늦게 도착한 응답을 걸러내는 기능만 필요할 때는 `combobox`의 `--with only:request`를 쓸 수 있다. 검색 결과는 상품 그리드, 지도, 글 목록, 표 어디에도 연결할 수 있다.

## 예시 2 · 사람을 찾아 배정하고 저장하기

1. **검색** — 제품은 검색어와 서버 조회를 관리한다. Combobox에 표시할 이름과 선택할 ID를 구분한다. 서버가 이미 거른 결과라면 같은 검색어로 다시 걸러내지 않는다. 필요하면 `latestOptions`로 이전 요청을 취소하고 늦은 응답을 무시한다.
2. **선택** — 선택한 ID와 검색어는 서로 다른 값이다. 새 후보를 조회해도 선택한 이름을 잃지 않게 한다. 얼굴 사진을 빼도 이름으로 같은 사람을 선택할 수 있어야 한다.
3. **저장** — 한 곳에서 변경 중인 값과 저장한 값을 관리한다. 저장 전에는 기존 배정을 유지하고 성공한 뒤 갱신하는 방식이 한 예다. 실패하면 선택을 보존하고 [Field](../../design-system/components/field/spec.md)에 재시도할 수 있는 오류를 연결한다. 여러 필드의 오류를 한 번에 찾을 때만 [Error Summary](../../design-system/components/error-summary/spec.md)를 더한다.
4. **이어서 작업** — 표 안에서 편집한다면 [Table](../../design-system/components/table/spec.md)의 행·열 ID별 초안을 활용한다. 표가 유지되는 동안 필터와 페이지를 바꿔도 초안이 남는다. 화면을 떠난 뒤까지 보존할지는 제품이 정한다. 대화상자를 쓴다면 닫은 뒤 호출한 행으로, 그 행이 사라졌다면 다음으로 작업할 수 있는 곳으로 초점을 보낸다.

이 예시에서 표와 대화상자는 선택 사항이다. 상품 주문 페이지에서 배송지를 고를 때도 같은 선택 동작을 쓸 수 있다. 새 주소를 직접 입력하도록 허용한다면 자유 입력 경로를 함께 제공한다.

## 여러 곳에서 공유할 것과 열어 둘 것

| 결정 | 포터리가 재사용할 수 있게 제공 | 제품이 선택하거나 바꾸는 부분 |
| --- | --- | --- |
| 크기와 배치 | 4·8px 기본 리듬, 아이콘·표면·누름 영역의 개별 제어, 부모 간격과 내부 여백 | 구성, 밀도, 사용자 아이콘과 규격, 화면별 배치 |
| 조작 | 요소의 의미, 키보드 동작, 포커스 표시와 상태 전달 | 표현, 동작의 우선순위, 링크 목적지와 명령 |
| 입력 | 이름·설명·오류 연결, 조합 입력, 선택과 입력의 구분 | 허용값, 검증 시점, 업무 규칙, 서버 응답 |
| 화면 전환 | 열기·닫기, 초점 이동과 복귀를 연결하는 수단 | 인라인·패널·페이지 선택, 사라진 호출자를 대신할 위치 |
| 상태 보존 | 구성 요소가 유지하는 값과 초기화 시점의 명시 | 계정·권한·데이터 전환 시 폐기 범위와 영속 저장 |
| 언어와 읽기 방향 | 번역 가능한 기본 문구, 언어·시간대·방향 설정 | 콘텐츠, 표시 지역, 표준시 변환과 기준 날짜 |

공통 동작은 해당 기능을 쓰는 곳에서 공유한다. 정적 카드에는 입력 상태나 포털 관리 코드가 필요 없다. [Button](../../design-system/components/button/spec.md)의 외형만 바꿀 때는 기존 동작과 상태 표시를 살릴 수 있다. `unstyled`로 직접 그릴 때는 사용처가 초점·대기·비활성 표시와 누름 영역도 맡는다.

## 새 기능을 어디에 둘까

- 이미 같은 동작이 있으면 기존 공개 기능을 쓴다. 컴포넌트가 달라도 행·열·슬롯에 원하는 내용을 넣을 수 있다면 그 조합을 먼저 고려한다.
- 같은 동작에 다른 표현이 필요하면 슬롯, 토큰, 로컬 스타일을 쓴다. 상품 사진·가격·구매 링크는 [Card](../../design-system/components/card/spec.md)에서 조합할 수 있다.
- 여러 사용처에 같은 상태 전환이나 오류 복구가 반복된다면 그 부분만 독립적으로 꺼낼 수 있게 한다. 단독 사용과 기존 동작을 유지하고, 선택하지 않은 의존성은 따라오지 않게 한다.
- 특정 제품의 가격 책정·재고·권한·데이터 저장은 해당 제품이 결정한다. 등록된 기능이 맞지 않으면 직접 구현해도 된다.
- 함께 쓰는 방법만 설명하면 충분할 때는 기존 구성 예시를 연결한다. 여러 화면에서 보인다는 이유만으로 새 설치 단위를 추가하지 않는다.

## 스킬과 대시보드가 같은 답을 주려면

현재 103개 등록 항목 모두 지원 기능을 기술한다. UI 100개 모두 `meta.roles`에 한영 검색어가 있고 [대시보드 검색](../../packages/dashboard/app/catalog.ts)도 이를 활용한다. 역할 문구는 기능을 찾는 단서이고 실제 제공 범위는 계약과 공개 API에서 확인한다.

| 찾는 과정 | 제안하는 동작 |
| --- | --- |
| 목적을 입력한다 | ‘검색’처럼 넓은 표현에는 결과별 후보를 함께 보여 준다. ‘직원 여러 명 선택’처럼 조건이 분명하면 맞는 기능을 먼저 보여 준다. 이름으로 바로 찾는 경로도 유지한다. |
| 가능한 범위를 읽는다 | 기존 지원 기능에서 직접 제공·조합 가능·확장 가능·사용처 책임을 구분한다. 선택 모듈이 있는 경우 필요한 설치 범위를 연결한다. |
| 실제 조합을 선택한다 | 스킬은 화면에 맞는 공개 기능만 가져온다. 대시보드는 검증 케이스와 구성 예시를 각각 연결한다. 예시 유무로 사용 가능성을 판단하지 않는다. |
| 적용 결과를 관측한다 | 사용자가 선택한 표현 차이는 맥락과 함께 기록할 수 있다. 키보드로 선택할 수 없거나 입력값을 잃는 경우에는 해당 동작의 검증 케이스를 찾는다. |

## 개선 순서

| 순서 | 개선할 동작 | 작업이 끝났다고 볼 수 있는 기준 |
| --- | --- | --- |
| P0 | 언어·시간대, 오류 연결, 중첩 창과 초점 복귀 | 같은 날짜 입력을 본문과 팝오버 안에서 쓸 때 언어·오류 대상·닫은 뒤 위치를 예측할 수 있다. 공용 도우미의 설치 범위를 확인할 수 있다. |
| P1 | 목적별 탐색과 기능 선택 | 한국어와 영어 모두 자유 입력·목록 선택·명령 실행을 구별한다. 제목이나 대소문자가 달라도 같은 기능에 도달한다. |
| P1 | 상태를 공유하는 기능 연결 | 검색·선택·편집·저장 중 취소와 재시도에서 유지할 값과 지울 값이 분명하다. 표나 모달을 제거해도 독립 기능을 쓸 수 있다. |
| P2 | 다양한 내용과 사용 환경 | 긴 이름, 비어 있는 측정값, 터치 환경의 미리보기, 새 메시지 도착 시 읽던 위치를 상황에 맞게 처리한다. |

[항목별 후속 과제](../component-map.ko.md)는 제품 API와 별개로 관리한다. 기존 사용처와 변경된 기능의 검증 케이스를 재사용한다. 별도 승인 절차나 정기 전수 검사를 추가하지 않는다.

## 지금의 혼선

1. **보이는 메뉴가 구현 구조를 대신하고 있다.** [대시보드의 groupStories](../../packages/dashboard/app/catalog.ts)는 스토리 제목의 첫 부분을 그대로 그룹 이름으로 쓴다. 현재 원본의 `Foundation` 9개에는 Direction·Typography·Pottery Provider와 Sidebar·Kbd·Scroll Area까지 들어 있다. Grid는 별도 Layout에 있다. `Data Display` 11개와 `Data display` 4개도 서로 다른 키다. 번역이나 대소문자 수정만으로도 탐색 구조가 바뀔 수 있다.
2. **기반이 어디까지 영향을 주는지 찾기 어렵다.** [레지스트리 빌드](../../packages/core/src/registry/build.ts)로 생성한 v0.7.3 Base UI 항목 103개에서 구현·공유 참조는 178건, 예시 전용은 65건이다. utils는 99개 항목, Pottery Provider는 38개 항목(UI 37개와 motion-base), Button은 13개 항목에서 직접 참조한다. 이 중 Provider는 experimental이다. 호출자가 많은 만큼 변경 범위를 먼저 설명할 필요가 있다.
3. **지원 기능과 의존성이 혼동될 수 있다.** [Table 등록 정보](../../design-system/components/table/registry-item.json)를 [의존 역할](../../packages/core/src/registry/dependencies.ts)별로 보면 구현·공유 참조는 Pottery Provider, Skeleton, utils, Checkbox다. Avatar·Sparkline·Button 등 10개는 예시에서만 쓴다. 표에 아바타를 넣을 수 있다는 이유로 모든 표에 아바타를 설치하면 이 장점이 사라진다.
4. **표현 유연성과 동작의 일관성은 다르게 관리해야 한다.** 예를 들어 [Dropdown Menu](../../design-system/components/dropdown-menu/dropdown-menu.base-ui.tsx)는 체크·단일 선택·하위 메뉴를 노출한다. [Context Menu](../../design-system/components/context-menu/context-menu.base-ui.tsx)와 [Menubar](../../design-system/components/menubar/menubar.base-ui.tsx)는 노출 범위가 더 좁다. 열리는 방식과 키보드 동작은 각각 살리되, 공통 항목을 조합하는 방법을 먼저 비교할 가치가 있다.

집계는 각 빌드 항목의 `meta.pottery.dependencyRoles.registry`에서 `implementation`과 `shared`의 합집합을 한 번씩 세고 `examples`를 별도로 센 결과다. 선택 기능까지 포함한 직접 관계다. 실제 설치 파일 수, 사용 빈도, 번들 용량은 이 숫자로 추정할 수 없다.

## 다른 시스템에서 채택할 기준

첫 열의 링크는 공식 문서다. 채택할 부분과 위험은 포터리의 배포 방식과 사용 목적을 고려한 판단이다.

| 시스템의 구분 | 포터리에 적용할 장점 | 미리 피할 위험 |
| --- | --- | --- |
| Carbon의 [2x Grid](https://www.carbondesignsystem.com/building-blocks/foundations/2x-grid/overview), [Components](https://www.carbondesignsystem.com/building-blocks/core/components/overview), [Patterns](https://www.carbondesignsystem.com/building-blocks/core/patterns/overview) | 배치 원리, 재사용 가능한 UI, 사용자가 일을 끝내는 흐름을 별도로 찾는다. | 특정 제품의 열 수·밀도·작업 순서가 모든 웹사이트의 기본 제약으로 굳어지는 것을 피한다. |
| Material 3의 [기준값·시스템 역할·컴포넌트 토큰](https://m3.material.io/foundations/design-tokens/overview) | 값이 같아도 역할이 다르면 따로 바꿀 수 있게 한다. 예를 들어 글자색과 아이콘색은 테마에 따라 독립적으로 결정할 수 있다. | 모든 속성에 기계적으로 세 겹의 별칭을 만들면 사용자 테마에서 변경 지점을 찾기 어렵다. 독립적인 변경 이유가 생길 때만 역할을 추가한다. |
| [MUI Core](https://mui.com/core/), [MUI System](https://mui.com/system/getting-started/overview/), [MUI X](https://mui.com/x/introduction/) | 배치 도구와 완성된 UI, 고급 데이터 기능의 진입점을 구분한다. Table은 하나로 찾고 필요한 기능만 고른다. | MUI에서 Core는 제품군 이름이다. 이를 그대로 가져와 기본·고급 표를 따로 만들면 검색과 기능 선택이 갈린다. |
| [Radix Primitives](https://www.radix-ui.com/primitives/docs/overview/introduction), [Themes](https://www.radix-ui.com/themes/docs/overview/getting-started), [조합 지침](https://www.radix-ui.com/primitives/docs/guides/composition), [Base UI](https://base-ui.com/react/overview/about) | 키보드·초점·이벤트 전달을 보존하면서 외형을 교체한다. 현재 사용하는 Base UI의 동작을 재사용한다. | 비슷한 동작 엔진을 한 겹 더 두거나, 외형을 바꿀 때 ref·이벤트·접근 가능한 이름을 잃는 일을 피한다. |
| shadcn/ui의 [레지스트리 유형](https://ui.shadcn.com/docs/registry/registry-item-json)과 [Blocks](https://ui.shadcn.com/blocks) | 설치할 코드, 도우미, 참고용 조합을 구분한다. 사용자는 복사한 소스를 소유한다. | 예시에 보이는 스타일과 의존성이 필수 설치 목록에 섞이지 않게 한다. 프로젝트가 수정한 파일을 분류 변경으로 다시 쓰지 않는다. |
| Primer의 [Foundations](https://primer.style/product/getting-started/foundations/), [Components](https://primer.style/product/components/), [UI Patterns](https://primer.style/product/ui-patterns/), [상태](https://primer.style/product/getting-started/component-status/) | 역할별 탐색과 출시 상태를 따로 보여준다. | 기능이 많은 UI에 높은 안정성을 자동으로 부여하거나 작은 구성 요소를 미완성으로 오해하지 않도록 한다. |

# 포터리 기능별 컴포넌트와 개선 순서

[분류안 검토와 기능 검색 결과](research/architecture-review.ko.md)에서 설계 기준, 구현, 사용 흐름의 경계를 설명한다.

[동작을 고르고 연결하는 방법과 타 시스템 비교](research/system-architecture.ko.md) · [공통 디자인 기준](../design-system/FOUNDATIONS.ko.md) · [조합 안내](composition.ko.md) · [API 성숙도](../design-system/MATURITY.ko.md)

현재 UI는 102개다. [Carbon 비교 후 개선](plans/carbon-controls.ko.md)에서 [AI Label](../design-system/components/ai-label/spec.md)과 [Copy Button](../design-system/components/copy-button/spec.md)을 추가했다. 아래 100개 분류는 두 항목을 추가하기 전의 기록이다.

[P0~P2 적용 내역](plans/independent-controls.ko.md)에서 UI 33개와 공용 모듈 1개를 다뤘다. 이 중 3개는 앞서 개선한 UI 30개와 겹친다. 두 차례에 걸쳐 다룬 UI는 100개 중 60개다. 나머지 40개는 기본 역할을 유지한다. 아래 표는 작업 시작 시점의 분류다.

| 대상 | 개선 반영 | 개선 후 보완 | 보완 우선 | 기본 유지 | 계 |
| --- | ---: | ---: | ---: | ---: | ---: |
| UI | 27 | 3 | 30 | 40 | 100 |
| 공용 모듈과 선택 확장 | 0 | 0 | 1 | 2 | 3 |

대시보드의 [분류 원본](../design-system/discovery.json)은 UI 102개를 11개 그룹에 배치한다. 이 문서의 작업별 묶음은 개선 범위를 설명한다. 현재 검색 방법은 [구성 가이드](composition.ko.md), 분류 적용 내역은 [기능 탐색 기록](plans/functional-discovery.ko.md)을 참고한다.

## 하려는 일에서 찾기

목록에는 중복 집계를 피하기 위해 항목별로 한 번씩 적었다. 여러 곳에서 쓰이는 기능은 작업에 따라 다른 진입점으로도 찾는다. 아래는 문서의 찾아보기이며 설치 단위나 필수 조합을 지정하지 않는다.

| 하고 싶은 일 | 시작점 | 필요할 때 더할 기능 |
| --- | --- | --- |
| 헤더에 로고와 접기 버튼 배치 | [영역을 나누고 간격 맞추기](#영역을-나누고-간격-맞추기) | [동작을 실행하고 묶기](#동작을-실행하고-묶기), [화면 이동](#위치를-찾고-화면-이동하기) |
| 입력하면서 후보를 보고 선택 | [검색하고 조건 좁히기](#검색하고-조건-좁히기) | [선택값 관리](#값을-고르거나-설정-바꾸기), [오류 연결](#입력을-설명하고-제출하기) |
| 날짜 범위를 바꿔 추이 비교 | [날짜와 시간 고르기](#날짜와-시간-고르기) | [기록과 수치 비교하기](#기록과-수치-비교하기), [결과 알림](#진행-상황과-결과-알리기) |
| 표에서 값을 고치고 상세 보기 | [기록과 수치 비교하기](#기록과-수치-비교하기) | [글과 숫자 입력하기](#글과-숫자-입력하기), [보조 창 열기](#내용-펼치기와-보조-창-열기) |
| 상품·기사·작품을 소개하고 원문으로 이동 | [내용을 묶고 설명하기](#내용을-묶고-설명하기) | 일반 링크, [메시지와 출처](#메시지와-출처-보여주기), [언어와 방향](#언어와-읽기-방향-정하기) |

## 주요 개선을 반영한 30개

| 개선 범위 | 항목 |
| --- | --- |
| 배치와 페이지 구성 | Container, Section, Stack, Grid, SimpleGrid, Page Shell |
| 조작 및 정보 표현 | Button, Button Group, Kbd, Badge, Card, Item |
| 입력과 선택 | Radio Group, Combobox, Calendar, Date Picker, Date Range Picker, Time Field, File Upload |
| 탐색과 알림 | Tabs, Pagination, Tree, Sidebar, Command, Stepper, Carousel, Toast |
| 데이터 표현 | Table, Chart, Sparkline |

## 이번에 적용한 순서

| 순서 | 대상 | 설계 범위 |
| --- | --- | --- |
| P0 · 4개 UI와 공용 모듈 1개 | Pottery Provider, Field, Dialog, Popover, utils | 언어·시간대, 입력의 이름과 오류, 포털과 초점의 공통 동작을 확정한다. 공용 코드에서 예시와 선택 기능의 범위를 명시한다. |
| P1 · 입력과 폼 12개 | Number Field, Slider, Select, Autocomplete, Tags Input, Password Field, Date Range Picker, Time Field, Editable, Drag and Drop, Form, Error Summary | 입력 중인 값과 확정값을 나누고 거부·취소·재시도 시 보존할 값을 정한다. |
| P1 · 탐색과 레이어 8개 | Navigation Menu, Toolbar, Overflow, Context Menu, Menubar, Alert Dialog, Drawer, Sheet | 메뉴 항목의 조합과 키보드 이동, 닫은 뒤 초점 복귀를 정리한다. |
| P1 · 화면 상태 3개 | Masked Value, Filter Bar, Page Shell | 레코드·검색 조건·화면 폭이 달라질 때 유지하거나 해제할 상태를 정한다. |
| P2 · 6개 UI | Hover Card, Description List, Stat, Timeline, Message, Message Scroller | 긴 값·빈 값·터치 대안과 읽던 위치 보존을 실제 사용 사례에 맞게 안내한다. |

### 읽는 법

- **개선**은 기능 분리·상태 처리·반응형 조합 등 요청했던 주요 개선이 구현과 공개 명세에 반영된 항목이다. 모든 변경 이력을 세거나 품질을 채점한 결과가 아니다.
- **P0~P2**는 이번에 적용한 순서다. **개선 + P1**은 앞선 개선과 이번 작업에 모두 포함된 항목이다.
- **유지**는 지금 기능을 늘릴 근거가 적은 항목이다. 동작이 단순할수록 조합하기 좋은 경우를 포함한다.
- **API**는 현행 레지스트리의 변경 가능성이다. UI는 beta 85개, experimental 17개다. Table과 Chart의 개선은 beta 상태를 바꾸지 않는다. 이름을 누르면 해당 명세 또는 레지스트리가 열린다.

개선 이력은 [그리드와 간격](plans/grid-spacing.ko.md), [버튼과 조작 영역](plans/icon-target-geometry.ko.md), [내비게이션](plans/navigation-composition.ko.md), [컴포넌트 동작](plans/component-expansion.ko.md), [Table](plans/table-modules.ko.md), [Chart](plans/recharts-integration.ko.md)에서 확인할 수 있다.

## 언어와 읽기 방향 정하기

| 항목 | 개선 현황 | API | 현재 역할과 조합 방법 |
| --- | --- | --- | --- |
| [Pottery Provider](../design-system/components/pottery-provider/spec.md) | P0 | experimental | 명시한 언어·시간대만 중첩 범위에서 덮어쓴다. 페이지 언어를 따르는 항목은 변경 감지기를 공유한다. |
| [Direction](../design-system/components/direction/spec.md) | 유지 | beta | 하위 영역의 읽기 방향을 바꾼다. 번역 언어와 독립적으로 유지한다. |

## 영역을 나누고 간격 맞추기

| 항목 | 개선 현황 | API | 현재 역할과 조합 방법 |
| --- | --- | --- | --- |
| [Page shell](../design-system/components/page-shell/spec.md) | 개선 + P1 | experimental | `separateHeader`로 본문 앞 여백을 조정하고 `closeOnNavigate`로 링크별 메뉴 종료를 결정한다. |
| [Container](../design-system/components/container/spec.md) | 개선 | beta | 최대 너비와 좌우 여백을 분리해 본문과 넓은 영역에 각각 쓸 수 있다. |
| [Section](../design-system/components/section/spec.md) | 개선 | beta | 헤더·본문·푸터의 내부 간격과 바깥 흐름을 따로 조절한다. |
| [Box](../design-system/components/box/spec.md) | 유지 | beta | 안쪽 여백을 지정하는 최소 단위다. 추가 동작을 넣지 않는다. |
| [Grid](../design-system/components/grid/spec.md) | 개선 | beta | 열 체계와 개별 배치를 분리한다. 사용자 지정 트랙도 허용한다. |
| [SimpleGrid](../design-system/components/simple-grid/spec.md) | 개선 | beta | 반복 열의 개수나 원하는 열 너비를 기준으로 배치한다. |
| [Stack](../design-system/components/stack/spec.md) | 개선 | beta | 한 방향 배치에서 축별 간격과 반응형 정렬을 조합한다. |
| [Flex](../design-system/components/flex/spec.md) | 유지 | beta | 정렬·줄바꿈·늘이기의 세부 제어를 맡는다. |
| [Wrap](../design-system/components/wrap/spec.md) | 유지 | beta | 너비에 따라 다음 줄로 넘어가는 항목을 묶는다. |
| [Center](../design-system/components/center/spec.md) | 유지 | beta | 두 축의 가운데 정렬만 필요할 때 사용한다. |
| [Spacer](../design-system/components/spacer/spec.md) | 유지 | beta | 남는 공간을 채운다. 고정 간격은 부모가 소유한다. |
| [Aspect Ratio](../design-system/components/aspect-ratio/spec.md) | 유지 | beta | 콘텐츠와 무관하게 표시 영역 비율을 잡는다. |
| [Separator](../design-system/components/separator/spec.md) | 유지 | beta | 가로·세로 구분선을 제공한다. 그룹마다 선을 요구하지 않는다. |
| [Resizable](../design-system/components/resizable/spec.md) | 유지 | beta | 패널 크기 조절과 접기를 지원한다. |
| [Scroll Area](../design-system/components/scroll-area/spec.md) | 유지 | beta | 스크롤 영역을 독립적으로 제공한다. |

## 동작을 실행하고 묶기

| 항목 | 개선 현황 | API | 현재 역할과 조합 방법 |
| --- | --- | --- | --- |
| [Button](../design-system/components/button/spec.md) | 개선 | beta | 표현·아이콘 위치·표면·누름 영역을 따로 선택한다. 아이콘 버튼도 같은 진입점을 쓴다. |
| [Button Group](../design-system/components/button-group/spec.md) | 개선 | beta | 버튼을 붙이거나 간격을 두고 배치한다. 개별 버튼의 표현을 유지한다. |
| [Toggle](../design-system/components/toggle/spec.md) | 유지 | beta | 누름 상태를 갖는 동작을 표현한다. |
| [Toggle Group](../design-system/components/toggle-group/spec.md) | 유지 | beta | 단일·복수 누름 상태를 묶는다. |
| [Toolbar](../design-system/components/toolbar/spec.md) | P1 | beta | 기존 ToolbarButton과 DropdownMenu를 조합해 더보기 버튼도 화살표로 탐색한다. |
| [Overflow](../design-system/components/overflow/spec.md) | P1 | experimental | `priority`로 노출할 항목을 고른 뒤 각 영역에서 원래 순서를 유지한다. |
| [Dropdown Menu](../design-system/components/dropdown-menu/spec.md) | 유지 | beta | 하위 메뉴·체크·단일 선택을 제공한다. 다른 메뉴와 비교할 동작 기준으로 삼는다. |
| [Context Menu](../design-system/components/context-menu/spec.md) | P1 | beta | 대상별 명령에 `check`, `radio`, `submenu`를 개별 설치한다. 보이는 대체 진입점도 제공할 수 있다. |
| [Menubar](../design-system/components/menubar/spec.md) | P1 | beta | 상단 메뉴에 `check`, `radio`, `submenu`를 개별 설치한다. |
| [Drag and Drop](../design-system/components/drag-drop/spec.md) | P1 | experimental | 버튼과 드래그에서 `applyDragMove`를 공유한다. 이동 허용과 서버 반영은 사용처에서 결정한다. |

## 글과 숫자 입력하기

| 항목 | 개선 현황 | API | 현재 역할과 조합 방법 |
| --- | --- | --- | --- |
| [Input](../design-system/components/input/spec.md) | 유지 | beta | 한 줄 입력을 제공한다. 서식과 비즈니스 규칙은 필요한 곳에서 조합한다. |
| [Textarea](../design-system/components/textarea/spec.md) | 유지 | beta | 여러 줄의 일반 텍스트를 입력한다. |
| [Input Group](../design-system/components/input-group/spec.md) | 유지 | beta | 입력 앞뒤에 단위·아이콘·동작을 결합한다. |
| [Number Field](../design-system/components/number-field/spec.md) | P1 | beta | 지역별 서식을 지정하고 `inputProps.onInput`으로 입력 중 문자열을, `onValueChange`로 숫자를 받는다. |
| [Slider](../design-system/components/slider/spec.md) | P1 | beta | 양끝의 이름과 읽을 단위, 눈금 표시를 독립적으로 설정한다. |
| [Input OTP](../design-system/components/input-otp/spec.md) | 유지 | beta | 자리별 입력과 붙여넣기를 지원한다. |
| [Password field](../design-system/components/password-field/spec.md) | P1 | experimental | 기존 자동완성·표시 전환을 유지한다. 비밀번호 규칙과 서버 오류는 Field에 연결한다. |
| [Tags input](../design-system/components/tags-input/spec.md) | P1 | experimental | `tagKey`로 화면에 보이는 문자열과 중복 판단 기준을 구분한다. |
| [Editable](../design-system/components/editable/spec.md) | P1 | experimental | `onDraftChange`로 초안을 관찰한다. 저장이나 취소로 편집을 마치면 `null`을 받는다. |

## 검색하고 조건 좁히기

| 항목 | 개선 현황 | API | 현재 역할과 조합 방법 |
| --- | --- | --- | --- |
| [Filter bar](../design-system/components/filter-bar/spec.md) | P1 | experimental | `editWhilePending`으로 제출 처리 중에도 다음 조건을 편집한다. 적용된 조건과 URL은 사용처가 관리한다. |
| [Autocomplete](../design-system/components/autocomplete/spec.md) | P1 | beta | `onQueryChange`로 조합 중인 글자를 제외한 검색 요청을 분리한다. 응답 순서는 사용처가 관리한다. |
| [Combobox](../design-system/components/combobox/spec.md) | 개선 | beta | 비동기 요청, 선택 이름 보존, 일괄 선택과 조합 입력을 분리한다. |
| [Command](../design-system/components/command/spec.md) | 개선 | beta | 명령 검색과 모달 표시를 분리한다. |

## 값을 고르거나 설정 바꾸기

| 항목 | 개선 현황 | API | 현재 역할과 조합 방법 |
| --- | --- | --- | --- |
| [Native Select](../design-system/components/native-select/spec.md) | 유지 | beta | 브라우저의 선택 동작을 그대로 사용할 수 있다. |
| [Select](../design-system/components/select/spec.md) | P1 | beta | 현재 옵션 목록에서 선택 항목이 빠져도 `renderValue`로 표시값을 제공한다. |
| [Checkbox](../design-system/components/checkbox/spec.md) | 유지 | beta | 단일 선택과 부분 선택 표시를 제공한다. 트리 전파 정책을 내장할 필요가 없다. |
| [Checkbox Group](../design-system/components/checkbox-group/spec.md) | 유지 | beta | 복수 선택 항목을 그룹으로 관리한다. |
| [Radio Group](../design-system/components/radio-group/spec.md) | 개선 | beta | 단일 선택에 평점 표현을 선택적으로 결합한다. |
| [Switch](../design-system/components/switch/spec.md) | 유지 | beta | 즉시 적용할 설정을 켜고 끈다. |

## 날짜와 시간 고르기

| 항목 | 개선 현황 | API | 현재 역할과 조합 방법 |
| --- | --- | --- | --- |
| [Calendar](../design-system/components/calendar/spec.md) | 개선 | beta | 날짜 선택과 기간 강조를 분리하고 선택 불가 날짜를 다룬다. |
| [Date Picker](../design-system/components/date-picker/spec.md) | 개선 | beta | 직접 입력과 달력 선택을 연결한다. 기간 선택을 강제하지 않는다. |
| [Date Range Picker](../design-system/components/date-range-picker/spec.md) | 개선 + P1 | experimental | `commitOnDismiss`로 바깥을 눌렀을 때 입력값을 반영할지 정한다. Escape는 초안을 취소한다. |
| [Time Field](../design-system/components/time-field/spec.md) | 개선 + P1 | experimental | 입력 그룹에 ID와 설명을 연결한다. 날짜와 시간대에 따른 변환은 사용처에서 처리한다. |

## 입력을 설명하고 제출하기

| 항목 | 개선 현황 | API | 현재 역할과 조합 방법 |
| --- | --- | --- | --- |
| [Label](../design-system/components/label/spec.md) | 유지 | beta | 입력과 이름을 연결한다. 단독 사용을 유지한다. |
| [Field](../design-system/components/field/spec.md) | P0 | beta | `useFieldParts`로 직접 만든 복합 입력의 이름·설명·오류를 연결한다. |
| [Fieldset](../design-system/components/fieldset/spec.md) | 유지 | beta | 관련 항목에 그룹 이름을 준다. 개별 필드 이름을 보존한다. |
| [Form](../design-system/components/form/spec.md) | P1 | beta | `pending`으로 처리 중임을 알리고 같은 폼의 중복 제출을 막는다. |
| [Error summary](../design-system/components/error-summary/spec.md) | P1 | experimental | `revealField`로 오류가 있는 영역을 먼저 연다. 열기에 실패하면 `onRevealError`에서 처리한다. |
| [File Upload](../design-system/components/file-upload/spec.md) | 개선 | beta | 파일 선택·허용 조건·재시도를 나눈다. 전송 방식은 제품이 정한다. |

## 위치를 찾고 화면 이동하기

| 항목 | 개선 현황 | API | 현재 역할과 조합 방법 |
| --- | --- | --- | --- |
| [Navigation Menu](../design-system/components/navigation-menu/spec.md) | P1 | beta | 메뉴를 띄울 위치, 포털 대상, 각 부분의 스타일을 따로 고른다. |
| [Sidebar](../design-system/components/sidebar/spec.md) | 개선 | beta | 그룹·축소 메뉴·좁은 화면으로 전환할 때의 초점 이동을 조합한다. |
| [Tree](../design-system/components/tree/spec.md) | 개선 | beta | 계층 탐색·선택 전파·현재 항목 노출을 분리한다. |
| [Breadcrumb](../design-system/components/breadcrumb/spec.md) | 유지 | beta | 현재 경로와 상위 링크를 제공한다. |
| [Tabs](../design-system/components/tabs/spec.md) | 개선 | beta | 넘치는 탭의 스크롤과 패널 전환을 다룬다. |
| [Pagination](../design-system/components/pagination/spec.md) | 개선 | beta | 좁은 공간에 맞춰 번호 표시와 이동을 조합한다. |
| [Stepper](../design-system/components/stepper/spec.md) | 개선 | beta | 단계 전환 시 초점과 오류 문구를 다룬다. |
| [Carousel](../design-system/components/carousel/spec.md) | 개선 | beta | 슬라이드 탐색과 모션을 제어하고 비활성 콘텐츠를 구분한다. |

## 내용 펼치기와 보조 창 열기

| 항목 | 개선 현황 | API | 현재 역할과 조합 방법 |
| --- | --- | --- | --- |
| [Collapsible](../design-system/components/collapsible/spec.md) | 유지 | beta | 한 영역의 열림을 제어한다. 목록이나 차트에 독립적으로 넣는다. |
| [Accordion](../design-system/components/accordion/spec.md) | 유지 | beta | 여러 영역을 펼치고 접는다. 단일 영역에는 Collapsible을 쓸 수 있다. |
| [Popover](../design-system/components/popover/spec.md) | P0 | beta | `portalContainer`와 `positionerProps`로 표시할 영역과 기준점·경계 처리를 나눈다. |
| [Dialog](../design-system/components/dialog/spec.md) | P0 | beta | 포털 대상과 열고 닫을 때의 초점 위치를 따로 지정한다. |
| [Alert Dialog](../design-system/components/alert-dialog/spec.md) | P1 | beta | 확인 창이 열릴 영역을 지정하고 취소·확인 후 초점을 받을 요소를 정한다. |
| [Sheet](../design-system/components/sheet/spec.md) | P1 | beta | 측면 패널을 표시할 영역과 닫을 때의 초점 복귀 위치를 정한다. |
| [Drawer](../design-system/components/drawer/spec.md) | P1 | beta | 패널을 표시할 영역을 지정한다. 제스처 외에 닫기 동작을 함께 제공할 수 있다. |
| [Hover Card](../design-system/components/hover-card/spec.md) | P2 | beta | 터치·키보드로 열 수 있는 링크를 유지하면서 미리보기 위치와 포털 대상을 정한다. |
| [Tooltip](../design-system/components/tooltip/spec.md) | 유지 | beta | 짧은 힌트와 표시 지연을 제어한다. 조작부의 이름은 독립적으로 제공한다. |

## 진행 상황과 결과 알리기

| 항목 | 개선 현황 | API | 현재 역할과 조합 방법 |
| --- | --- | --- | --- |
| [Skeleton](../design-system/components/skeleton/spec.md) | 유지 | beta | 데이터가 오기 전 공간을 예약한다. |
| [Spinner](../design-system/components/spinner/spec.md) | 유지 | beta | 짧은 대기 상태를 표시한다. 상태 안내의 중복을 피한다. |
| [Progress](../design-system/components/progress/spec.md) | 유지 | beta | 진행 중인 작업의 완료 정도를 나타낸다. |
| [Alert](../design-system/components/alert/spec.md) | 유지 | beta | 화면 안에 남는 상태 메시지에 쓴다. |
| [Toast](../design-system/components/toast/spec.md) | 개선 | beta | 알림 위치·수명과 키보드 접근을 조합한다. |
| [Empty](../design-system/components/empty/spec.md) | 유지 | beta | 빈 상태의 설명과 다음 행동을 받는다. |

## 내용을 묶고 설명하기

| 항목 | 개선 현황 | API | 현재 역할과 조합 방법 |
| --- | --- | --- | --- |
| [Typography](../design-system/components/typography/spec.md) | 유지 | beta | 제목·본문·인라인 코드의 표현을 공유한다. 문서의 제목 단계는 사용처가 정한다. |
| [Card](../design-system/components/card/spec.md) | 개선 | beta | 표면·영역별 스타일·동작 배치를 분리한다. 임의의 미디어와 본문을 받는다. |
| [Item](../design-system/components/item/spec.md) | 개선 | beta | 목록과 개별 행의 아이콘·내용·동작을 따로 조합한다. |
| [Badge](../design-system/components/badge/spec.md) | 개선 | beta | 짧은 상태 표시와 조작 가능한 칩의 역할을 나눈다. |
| [Avatar](../design-system/components/avatar/spec.md) | 유지 | beta | 이미지와 대체 표현을 제공한다. |
| [Kbd](../design-system/components/kbd/spec.md) | 개선 | beta | 키 하나와 단축키 묶음을 구분한다. 검색 버튼과 독립적으로 쓴다. |
| [Code Block](../design-system/components/code-block/spec.md) | 유지 | beta | 코드 표시와 복사를 지원한다. |
| [Description list](../design-system/components/description-list/spec.md) | P2 | experimental | `empty`와 `actions`로 항목별 빈 값과 동작을 같은 값 영역에 표시한다. |
| [Masked value](../design-system/components/masked-value/spec.md) | P1 | experimental | `disclosureKey`가 바뀌면 이전 레코드의 공개 상태와 늦게 도착한 허용 결과를 무효화한다. |

## 기록과 수치 비교하기

| 항목 | 개선 현황 | API | 현재 역할과 조합 방법 |
| --- | --- | --- | --- |
| [Table](../design-system/components/table/spec.md) | 개선 | beta | 기본 표에 행 모델·TanStack 연동·편집·가상화를 선택한다. 기본 표와 데이터 표는 같은 항목에서 찾는다. |
| [Chart](../design-system/components/chart/spec.md) | 개선 | beta | 12개 유형과 축·범례·구간·선택을 조합한다. Recharts의 직접 사용 경로도 유지한다. |
| [Sparkline](../design-system/components/sparkline/spec.md) | 개선 | beta | 선·막대·강조·커서를 선택한다. 작은 그래프에 Recharts 설치를 요구하지 않는다. |
| [Stat](../design-system/components/stat/spec.md) | P2 | experimental | 비교 기간 문구, 값이 없을 때의 표시, 보조 시각 자료를 독립적으로 지정한다. |
| [Meter](../design-system/components/meter/spec.md) | 유지 | beta | 이미 측정한 값을 범위 안에 표시한다. |
| [Timeline](../design-system/components/timeline/spec.md) | P2 | experimental | 최신순·과거순·입력 순서를 선택한다. 시각이 미정인 항목의 문구를 따로 지정한다. |

## 메시지와 출처 보여주기

| 항목 | 개선 현황 | API | 현재 역할과 조합 방법 |
| --- | --- | --- | --- |
| [Message](../design-system/components/message/spec.md) | P2 | beta | 본문에 첨부, 출처, 동작을 독립적으로 조합한다. |
| [Message Scroller](../design-system/components/message-scroller/spec.md) | P2 | beta | 메시지 키를 유지하고 `historyKey`를 갱신해 이전 기록을 추가할 때 읽던 위치를 보존한다. |
| [Bubble](../design-system/components/bubble/spec.md) | 유지 | beta | 메시지 한 단위의 정렬과 내용을 맡는다. |
| [Attachment](../design-system/components/attachment/spec.md) | 유지 | beta | 파일 정보와 업로드 진행을 표시한다. |
| [Marker](../design-system/components/marker/spec.md) | 유지 | beta | 출처를 표시하고 원문으로 이동한다. 대화 외의 본문에서도 쓸 수 있다. |
| [Trace](../design-system/components/trace/spec.md) | 유지 | beta | 진행 단계와 기록을 표시한다. 세부 정보가 없으면 의미 없는 조작을 추가하지 않는다. |

## 공용 코드와 선택 확장

| 항목 | 개선 현황 | API | 현재 역할과 조합 방법 |
| --- | --- | --- | --- |
| [utils](../design-system/components/utils/registry-item.json) | P0 | stable | 포털에서 사용할 영역을 지정한다. 예시와 선택 모듈에만 필요한 도우미는 기본 설치에서 제외한다. |
| [Motion base](../design-system/components/motion-base/spec.md) | 유지 | experimental | 모션 선택 시 동작 줄이기와 재생 정책을 공유한다. 일반 UI에는 강제하지 않는다. |
| [Effects](../design-system/components/effects/registry-item.json) | 유지 | experimental | WebGL 효과를 선택한 경우에만 필요한 런타임이다. 개별 효과와 구분한다. |

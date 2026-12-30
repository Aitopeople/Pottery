# Pottery 데모와 템플릿 확장 검토

2026-12-13 · 코드 기준 `118796c` · Studio 데모는 검증 후 제거했다. 실험 단계 템플릿 3종과 확장 검토 기록은 유지한다.

## 먼저 무엇을 만들까

**첫 검증 대상은 프로젝트 탐색 → 작업 처리 → 결과 확인이다.** 기준 커밋의 12개 템플릿은 목록, 상세, 두 대시보드, 입력, 마법사, 대기열, 설정, 구성원, 인증, 결제, 상태 화면까지 제공한다. 같은 작업을 다른 화면에서 이어갈 때 검색 조건, 포커스, 집계가 일치하는지 보여 주는 완결된 제품 예시가 부족하다. [기존 확장 계획](0.4.0%20이후%20테이블과%20템플릿%20확장%20계획.md)의 후보를 이 흐름으로 검증한다.

## 외부 자료에서 확인한 점

다음은 비교 관찰이다. 외부 스킬과 구현 코드를 데모의 의존성이나 평가 기준으로 넣지 않는다.

| 자료 | 관찰 | Pottery에서 검증할 질문 |
| --- | --- | --- |
| [Spectrum](https://spectrum.adobe.com/getting-started/introduction)과 [React Aria](https://react-aria.adobe.com/dnd) | 여러 환경에 걸친 상태 표현, 드래그의 키보드·스크린 리더 경로 | 포인터로 카드를 옮기지 못해도 상태를 바꾸고 결과를 들을 수 있는가? |
| [Untitled UI](https://www.untitledui.com/react/application-ui) | 활동 내역, 달력, 파일 업로드, 메시지, 편집기를 여러 구성으로 제공한다. | 같은 데이터와 컴포넌트로 업무별 정보 밀도와 읽기 순서를 조절할 수 있는가? |
| [Astryx](https://astryx.atmeta.com/templates) | 받은편지함, 칸반, 갤러리, 분석, 대화 시작과 진행 중 화면을 구별한다. | 어디까지 기존 목록의 표현 변경으로 해결하고, 어떤 업무에 별도 상태 관리가 필요한가? |
| [Carbon](https://www.carbondesignsystem.com/building-blocks/core/components/data-table/guidelines) | 선택에 따라 일괄 작업이 등장하며 선택 모드를 끝내는 방법이 있다. | 필터·페이지 변경 뒤 화면 밖의 레코드까지 수정되는 일을 막을 수 있는가? |

## 확장 순서와 경계

| 순서 | 검증할 후보 | Pottery 출발점 | 정식 템플릿으로 분리할 조건 |
| --- | --- | --- | --- |
| 1 | 프로젝트 갤러리와 통합 검색 | [목록](https://github.com/Aitopeople/Pottery/blob/7788014250ab629dbb0830b5be7a0c00e265acbd/design-system/templates/list-page/template.ko.md), Card, Command, Empty | 표지·문서·작업별 탐색과 주소 복원이 서로 다른 두 업무에서 반복될 때 |
| 1 | 받은편지함과 연속 상세 | [상세](https://github.com/Aitopeople/Pottery/blob/7788014250ab629dbb0830b5be7a0c00e265acbd/design-system/templates/detail-page/template.ko.md), Sheet, Badge | 읽음, 다음 항목, 목록 복귀를 하나의 흐름으로 유지해야 할 때 |
| 1 | 일정과 날짜별 할 일 | Calendar, DatePicker, Item, Form | 날짜 탐색·일정 편집·다른 화면의 마감 표시가 반복될 때. 시간대와 반복 일정은 별도 과제 |
| 2 | 칸반과 작업 목록 전환 | [대기열](https://github.com/Aitopeople/Pottery/blob/7788014250ab629dbb0830b5be7a0c00e265acbd/design-system/templates/queue-page/template.ko.md), Card, NativeSelect, Toast | 같은 레코드를 여러 열 사이에서 옮기며 실패 후 복원과 이동 후 포커스가 필요할 때 |
| 2 | 문서와 활동 내역 | Textarea, Dialog, Timeline | 편집 보존·충돌 해결 또는 시간순 변경 추적이 독립 업무로 확인될 때 |
| 3 | 미디어 자료실, AI 대화와 결과 패널, 캔버스 | FileUpload, MessageScroller, Trace, Resizable | 실제 파일 수명, 취소·재시도, 좌표·실행 취소 같은 규칙을 확정한 뒤 검토 |

홈과 리포트는 기존 [개요](https://github.com/Aitopeople/Pottery/blob/7788014250ab629dbb0830b5be7a0c00e265acbd/design-system/templates/dashboard-overview/template.ko.md)·[비교](https://github.com/Aitopeople/Pottery/blob/7788014250ab629dbb0830b5be7a0c00e265acbd/design-system/templates/dashboard-comparison/template.ko.md)를 먼저 조합한다. 테이블은 기존 Table과 DataTable을 유지한다. 여러 상태를 흉내 내기 위해 화면별로 데이터를 복사하지 않는다.

## 첫 확장 결과

로컬 설치 기준으로 [프로젝트 갤러리](https://github.com/Aitopeople/Pottery/blob/7788014250ab629dbb0830b5be7a0c00e265acbd/design-system/templates/card-grid/template.ko.md), [받은편지함](https://github.com/Aitopeople/Pottery/blob/7788014250ab629dbb0830b5be7a0c00e265acbd/design-system/templates/inbox-page/template.ko.md), [통합 검색](https://github.com/Aitopeople/Pottery/blob/7788014250ab629dbb0830b5be7a0c00e265acbd/design-system/templates/unified-results/template.ko.md)을 더해 총 15종이다. 세 화면은 실험 단계다. 데모의 일정 화면은 기존 Calendar와 DatePicker를 조합해 날짜 선택과 마감일을 연결했다.

## 디자인 완성도와 안정성

- **첫 화면**에서 오늘 할 일, 기한과 관련 프로젝트를 찾게 한다. 소개 문구나 장식이 첫 작업을 아래로 밀면 그 부분을 줄인다. 프로젝트 표지가 없어도 이름과 상태로 구분한다.
- **일관된 조작**을 위해 각 화면의 제목과 주 작업은 PageShell, 필터는 해당 결과의 도구 영역에 둔다. 긴 한국어 이름, 영어 복수형, 빈 값, 날짜 경계에서 레이블과 수치가 일치해야 한다.
- **좁은 화면**에서 비교표 외에는 가로로 이동하지 않고 업무를 끝내야 한다. 검색 → 상세 → 뒤로 → 원래 항목, 대화상자 취소 → 트리거, 상태 이동 → 변경한 작업을 키보드와 터치로 확인한다.
- **화면 간 일관성**은 작업 한 건을 변경해 홈·목록·프로젝트·리포트의 분모와 합계를 원본에서 다시 계산한다. 저장 실패를 성공으로 알리지 않고, 입력을 되살릴 수 있어야 한다.
- **효과와 성능**은 기능이 먼저다. 차트·편집기·장식 효과는 해당 경로가 열릴 때만 불러오는 방안을 비교한다. 동작 줄이기에서 모든 정보와 진행 상태를 확인한다. 초기 번들, 첫 작업까지의 시간, 긴 목록의 입력 반응은 실측 전까지 미확인이다.
- **검증 범위**는 동일한 예제 데이터로 한국어·영어, 밝게·어둡게, 360px 터치, 글자 두 배, 키보드, 빈 상태와 복구를 포함한다. Chromium에서 가장 먼저 확인하고 WebKit·Firefox는 별도 결과로 보고한다. 디자인 승인은 사람에게 남긴다.

## 현재 근거와 한계

기존 로컬 대시보드에서 Chromium으로 개별 스토리 600개를 열어 초기 응답 누락·빈 화면·브라우저 오류를 찾지 못했다. 138개 상호작용 전체, 새 데모의 화면 전환과 다른 브라우저까지 보증하지 않는다. 기존 앱의 `order-table.tsx`에 있는 [Drift 교육용 사례](../../dashboard.md)는 데모 경로와 구분한다.

공개 자료는 위 비교에만 쓴다. 구현·리뷰에는 프로젝트의 Pottery 스킬과 명세를 쓰고, 외부 자료를 읽은 세션에서 만든 결과는 독립적인 Pottery 생성 성능 수치로 쓰지 않는다.

# Carbon 비교 후 조합 개선

[Carbon React](https://react.carbondesignsystem.com/?path=/docs/getting-started-welcome--welcome) 문서 139개를 조사한 뒤 사용 빈도, 잘못된 출처 표시, 초점과 초안 손실을 기준으로 순서를 잡았다. 이전 [33개 UI 개선](independent-controls.ko.md) 위에 추가한다. 단계는 구현 순서이며 각 모듈은 별도로 고를 수 있다.

| 단계 | 공개할 동작 | 완료를 판단하는 사례 |
| --- | --- | --- |
| P0.1 | AI 출처 표시, 선택형 설명과 복원, 요청 식별 | 표 한 셀과 편집 필드에 각각 표시한다. 수정 중 최신 초안을 유지하며 지난 요청이 현재 값을 덮지 않는다. |
| P0.2 | 비차단 경고, 교체 가능한 분량 계산, 총계 없는 페이지 이동, 페이지 크기와 이동 | 경고와 제출 차단을 구분한다. 총계 없이 다음으로 이동하고 마지막에서 멈춘다. |
| P0.3 | 닫기 요청과 탭 초점 복귀, 헤더 공간 관찰, 선택 기반 도구 모음 | 취소와 마지막 탭을 처리한다. 폭에 따른 표시를 사용처가 결정한다. 일괄 처리에서 실패한 대상만 다시 선택할 수 있다. |
| P1 | 복사와 코드 표시, 링크, 진행 상태, 입력·파일·선택 정책, 조합 예시 | 공용 동작을 독립 설치한다. 직접 입력, 필터, 보조 명령, 예외 복구를 조합으로 찾아볼 수 있다. |
| P2 | 구역별 밀도와 표면, 긴 경로·가이드·작업 패널 등 | 배치와 안내를 선택할 수 있게 하고 입력별 복제나 앱 전체 강제 설정은 피한다. |

## AI 표시의 기준

- [Carbon AI Label](https://www.carbondesignsystem.com/building-blocks/core/components/ai-label/guidelines)에서 값에 가까운 표시, 설명과 수정 후 원본 복원을 참고했다. 수정하면 원문 그대로라는 강조는 해제하고 AI 초안에서 출발했다는 이력은 구분해 남길 수 있다.
- [Atlassian 생성 표시](https://atlassian.design/rovo-ui/generative-border)처럼 생성 중 신호는 작업이 끝나면 종료한다. 색·효과·아이콘 없이도 글자로 구분하고 장식이나 고유 브랜드 색을 강제하지 않는다.
- [Cloudscape 출력 표시](https://cloudscape.design/patterns/genai/output-label/)와 [재생성](https://cloudscape.design/gen-ai/patterns/response-regeneration/)을 참고해 생성 중지, 새 제안, 원문 복원, 적용을 구분한다. 설명을 열어도 값이나 승인 상태는 바뀌지 않는다.
- [Pajamas](https://design.gitlab.com/patterns/ai-human-interaction/)와 [Fluent](https://fluent2.microsoft.design/responsible-AI/)의 투명성 원칙을 참고한다. 근거·시각·한계는 확인된 것만 제공한다. 실행 권한과 검토, 저장 및 법적 고지 판단은 제품이 맡는다. 라벨은 규정 준수의 보증이 아니다.

## 확인 범위

가까운 테스트에서 상태 전이와 실패 복구를 확인하고 변경된 대표 예시만 일반 브라우저 조건으로 살핀다. 대시보드와 스킬은 기존 검색·명세·예시·설치 미리보기를 공유한다. 새 상시 검증 단계와 전체 화면 재검사는 추가하지 않는다.

## 적용한 기능과 선택 방법

| 목적 | 진입점 | 사용처에서 정하는 부분 |
| --- | --- | --- |
| 값별 AI 고지 | [AILabel](../../design-system/components/ai-label/spec.md), explanation, revision | 사실에 맞는 문구, 설명 근거, 전송 취소, 검토·저장 권한 |
| 입력 피드백 | FieldWarning, FieldCount, countText | 경고와 제출 오류, 계산 단위와 입력 제한 |
| 결과 탐색 | Pagination, PageSize, PageJump | 커서와 페이지 번호 대응, 다음 페이지 여부, 범위 표시 |
| 작업 전환 | useTabDismiss, useHeaderSpace, useBatchActions | 닫기 승인, 어떤 요소를 옮길지, 실패 ID와 서버의 전체 선택 처리 |
| 재사용 | [CopyButton](../../design-system/components/copy-button/spec.md), CodeBlock, Link, ErrorBoundary | 복사할 수 있는 원문, 라우터, 실패한 구역 재시도 |
| 값 표현 | Progress, FileUpload, Combobox, DatePicker, DateRangePicker | 진행 단위, 파일별 상태, 선택 항목 정렬, 날짜 해석 |
| 지역별 표현 | LayoutScope, HeadingScope, Tooltip | 기본 조작 높이, 배경, 문서 계층과 닫힘 지연 |

[페이지 이동](https://react.carbondesignsystem.com/?path=/docs/components-pagination--overview), [닫기 탭](https://react.carbondesignsystem.com/?path=/docs/components-tabs--overview), [머리말](https://react.carbondesignsystem.com/?path=/docs/components-pageheader--overview), [일괄 작업](https://react.carbondesignsystem.com/?path=/docs/components-datatable-batch-actions--overview), [입력 집계](https://react.carbondesignsystem.com/?path=/docs/components-textarea--overview)가 주요 P0 참고 사례다.

### 조합 예시와 의도적인 경계

- AI 표시는 셀의 설명 버튼과 필드의 편집 예시에서 확인한다. 원본 복원은 마지막으로 적용한 제안으로 돌아간다. 서버에 다시 요청하는 동작과 분리된다. 요청 취소 시 실행 중인 네트워크 호출은 사용처가 중단한다. 이력 저장이나 법적 판별은 포함하지 않는다.
- [대시보드](../dashboard.md)에서 초기 상태를 정하고, 선택한 기능이 모두 단독 설치를 지원하면 기본 컴포넌트 없이 미리 볼 수 있다. 실제 추가 전에는 명령에서 파일과 의존성만 확인한다.
- 분할 버튼, 펼칠 수 있는 경로, 기능 설명과 단계별 패널은 기존 부품으로 구성했다. 카드·목록·트리의 선택, 이동과 내부 실행은 각각 적합한 링크와 컨트롤을 사용한다. 수치 직접 입력은 Slider와 NumberField를 같은 확정값에 연결하고 비어 있는 초안은 그대로 둔다.
- 자유 입력에는 Autocomplete, 목록의 실제 값을 고를 때는 Combobox를 사용한다. 페이지 로딩 상태, 원격 업로드 재시도, 여러 모달의 순서와 승인 정책은 제품마다 다르다. 일괄 작업 모듈은 명시적인 ID 목록용이다. 원격 검색 전체를 선택할 때는 Table의 matching과 서버의 범위·권한 판단을 유지한다.
- 표면별 입력 복제, 자동으로 고정되는 헤더, 전역 밀도 강제, 일괄적인 온보딩이나 장식 효과는 도입하지 않았다.

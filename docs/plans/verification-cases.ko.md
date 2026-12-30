# 수동 검토 228건의 전환 목록

> 계획 수립 당시의 항목과 검증 범위를 보존한 기록이다. 현재 목록은 [컴포넌트 현황](../component-map.ko.md), 표의 공용 API는 [Table 명세](../../design-system/components/table/spec.md)를 참고한다.

[검사 범위와 개선 계획](verification-scope.ko.md) · [실제 적용 결과](verification-progress.ko.md) · [기존 집계](component-contract-results.ko.md)

2026-12-28에 기본 레지스트리의 `evidence.kind = manual`을 기준으로 분류했다. 제안 목록이며 실행 결과와 승인 기록은 포함하지 않는다. 적용 시 각 `registry-item.json`에서 유지하고 이 표는 당시의 기준선으로만 남긴다.

- ID를 누르면 원본의 전제·행동·기대값과 대상 파일을 볼 수 있다. 같은 기능의 자동 근거 ID는 재사용을 조사할 첫 후보이다. 모든 기대값이 겹친다고 가정하지 않는다. '없음'은 같은 지원 기능에 연결된 자동 근거가 없다는 뜻이다. 다른 기능의 검사와 아직 연결하지 않은 테스트도 찾는다.
- 단위는 값·이벤트·접근성 속성, 상호작용은 실제 키 입력·선택·복구, 브라우저는 배치·화면 조건·렌더링을 우선한다. 실제 크기나 가림은 브라우저로만 판정한다.
- ①과 ②가 함께 있으면 자동 확인과 맥락 판단을 분리한다. ②는 해당 조건이 달라지거나 기존 근거가 부족할 때만 연다. 제품의 의도나 예외 승인 결정은 이 표와 별도로 관리한다.
- 단계 1은 시범, 2는 나머지 UI와 공용 모듈, 3은 레시피와 시각 효과다. 같은 검사 절차를 여러 대상이 공유한다. 실행은 대상·조건·입력·동작이 같을 때 한 번으로 묶는다.

## UI 컴포넌트 103건

| 원본과 케이스 ID | 단계 | 자동 검사 | 자동화할 판정 | 추가 검토 조건 | 같은 기능의 자동 근거 ID |
|---|---:|---|---|---|---|
| [accordion.review-panels](../../design-system/components/accordion/registry-item.json) | 2 | 상호작용 | 단일·복수 열기 후 aria-expanded와 실제 패널 표시를 대조 | — | accordion.unit · accordion.keyboard |
| [alert.review-notice](../../design-system/components/alert/registry-item.json) | 2 | 브라우저 | ① 아이콘의 접근성 트리 노출과 상태 문구를 검사 | ② **에이전트** 색을 제거해도 안내의 의미와 긴급도가 전달되는지 | alert.unit |
| [alert-dialog.review-decision](../../design-system/components/alert-dialog/registry-item.json) | 2 | 상호작용 | 열기→Tab 순환→취소 후 확인 콜백 0회와 초점 복귀 확인 | — | alert-dialog.unit · alert-dialog.keyboard |
| [aspect-ratio.review-proportions](../../design-system/components/aspect-ratio/registry-item.json) | 2 | 브라우저 | 부모 폭 두 구간에서 콘텐츠 박스 가로세로 비와 지정값 비교 | — | 없음 |
| [attachment.review-file](../../design-system/components/attachment/registry-item.json) | 2 | 단위 | 확장자 없는 파일과 동명이인 파일을 두고 삭제된 ID 한 개만 비교 | — | attachment.unit |
| [autocomplete.review-suggestions](../../design-system/components/autocomplete/registry-item.json) | 2 | 상호작용 | 결과 0개→재입력→방향키 이동 후 입력값과 활성 옵션 확인 | — | autocomplete.unit · autocomplete.keyboard |
| [avatar.review-fallback](../../design-system/components/avatar/registry-item.json) | 2 | 단위 | 이미지 오류와 장식 모드에서 접근 가능한 이름과 중복 노출 확인 | — | avatar.unit |
| [badge.review-label](../../design-system/components/badge/registry-item.json) | 2 | 브라우저 | 긴 레이블의 잘림과 옆 요소 침범을 360px과 최소 너비에서 측정 | — | 없음 |
| [box.review-insets](../../design-system/components/box/registry-item.json) | 2 | 브라우저 | 여백 경계 전후 계산된 padding과 자식 영역 비교 | — | 없음 |
| [breadcrumb.review-path](../../design-system/components/breadcrumb/registry-item.json) | 2 | 상호작용 | 현재 페이지 표시와 상위 링크 탭 순서 및 링크 목적지 확인 | — | breadcrumb.unit |
| [bubble.review-alignment](../../design-system/components/bubble/registry-item.json) | 2 | 브라우저 | 긴 URL의 줄바꿈과 좌우 정렬 및 부모 가로 넘침 측정 | — | 없음 |
| [button.controls](../../design-system/components/button/registry-item.json) | 2 | 브라우저 | ① 이름 유무와 비활성 클릭·키 입력의 콜백 0회 및 좁은 폭 잘림 검사 | ② **에이전트** 아이콘이나 문구를 교체한 경우 의도한 동작을 식별할 수 있는지 | button.busy · button.retry |
| [button-group.review-actions](../../design-system/components/button-group/registry-item.json) | 2 | 상호작용 | 서로 다른 두 동작의 호출 횟수와 비활성 상태 확인 | — | 없음 |
| [calendar.review-days](../../design-system/components/calendar/registry-item.json) | 2 | 상호작용 | 월 경계를 넘어 이동한 초점 날짜와 비활성 날짜의 선택 불가 확인 | — | calendar.unit |
| [card.frame](../../design-system/components/card/registry-item.json) | 1 | 브라우저 | ① 영역 생략·높이 변경 후 텍스트 잘림과 버튼의 사용 가능 영역을 측정 | ② **에이전트** 특수 배경이나 의도한 겹침이 바뀌었을 때 내용의 가독성 | 없음 |
| [card.rows](../../design-system/components/card/registry-item.json) | 1 | 브라우저 | 두 열의 대응 영역 좌표와 한 열·사용자 영역의 자연 높이를 별도 비교 | — | card.focus |
| [card.action-owner](../../design-system/components/card/registry-item.json) | 1 | 브라우저 | ① 밝은·어두운 배경에서 키와 포인터로 각각 눌러 호출 대상·횟수·초점과 가림 측정 | ② **에이전트** 이미지나 초점 스타일 변경 시 가장 밝은 영역에서도 초점이 구분되는지 | card.slot-precedence · card.preserve-input · card.focus |
| [carousel.review-slides](../../design-system/components/carousel/registry-item.json) | 2 | 상호작용 | 마지막 항목에서 다음 동작 후 반복 여부별 인덱스와 초점 확인 | — | carousel.unit |
| [center.review-alignment](../../design-system/components/center/registry-item.json) | 2 | 브라우저 | 서로 다른 부모 크기에서 지정 축의 중심 좌표 차이 측정 | — | 없음 |
| [chart.review-series](../../design-system/components/chart/registry-item.json) | 2 | 브라우저 | ① 계열명·값을 입력 데이터와 대조하고 좁은 폭에서 레이블의 가림 측정 | ② **에이전트** 색상·범례·축 표현 변경 시 각 계열을 혼동 없이 찾을 수 있는지 | chart.unit · chart.keyboard |
| [checkbox.review-selection](../../design-system/components/checkbox/registry-item.json) | 1 | 단위 | mixed 노출과 스페이스 키 전후 aria-checked 및 값 변경을 한 흐름에서 대조 | — | checkbox.unit · checkbox.keyboard |
| [checkbox-group.review-choices](../../design-system/components/checkbox-group/registry-item.json) | 2 | 단위 | 한 항목 변경 전후 다른 선택값 집합의 불변성 확인 | — | checkbox-group.unit · checkbox-group.keyboard |
| [code-block.review-code](../../design-system/components/code-block/registry-item.json) | 2 | 브라우저 | 긴 코드의 마지막 문자까지 내부 스크롤하고 문서 가로 넘침 검사 | — | code-block.unit |
| [collapsible.review-disclosure](../../design-system/components/collapsible/registry-item.json) | 2 | 상호작용 | 접기 전후 트리거 상태와 닫힌 자식의 탭 순서 제외 확인 | — | collapsible.unit · collapsible.keyboard |
| [combobox.review-selection](../../design-system/components/combobox/registry-item.json) | 2 | 상호작용 | 검색→키보드 확정 후 선택 값·표시값을 비교 | — | combobox.unit · combobox.keyboard |
| [command.review-commands](../../design-system/components/command/registry-item.json) | 2 | 상호작용 | 필터링 후 실행된 명령 ID와 비활성 명령 호출 0회 확인 | — | command.unit · command.keyboard |
| [container.review-width](../../design-system/components/container/registry-item.json) | 2 | 브라우저 | 부모 너비와 max-width를 기준으로 실제 폭과 좌우 여백 비교 | — | 없음 |
| [context-menu.review-commands](../../design-system/components/context-menu/registry-item.json) | 2 | 상호작용 | 열기→Escape 후 메뉴 닫힘과 콜백 0회 확인 | — | context-menu.unit · context-menu.keyboard |
| [data-table.pending](https://github.com/Aitopeople/Pottery/blob/bf435891a630248caf6bd2bde5bba8b82c3c88c4/design-system/components/data-table/registry-item.json) | 1 | 브라우저 | 지연 응답을 제어해 요청 전·대기·응답 후 행 ID 순서와 정렬 표시 대조 | — | data-table.sort-request |
| [data-table.columns](https://github.com/Aitopeople/Pottery/blob/bf435891a630248caf6bd2bde5bba8b82c3c88c4/design-system/components/data-table/registry-item.json) | 1 | 브라우저 | ① 열 너비 변경 후 헤더 연결과 셀 좌우 좌표·조작 접근성 확인 | ② **에이전트** 고정 열이나 병합 구조가 바뀌면 헤더와 값의 시각적 대응 확인 | data-table.select |
| [date-picker.review-date](../../design-system/components/date-picker/registry-item.json) | 2 | 상호작용 | 달력에서 키보드로 선택 후 표시 날짜와 제출값 비교 | — | date-picker.unit · date-picker.keyboard |
| [date-range-picker.review-range](../../design-system/components/date-range-picker/registry-item.json) | 2 | 상호작용 | 잘못된 범위 입력→양 끝 수정 후 오류 해제와 제출값 확인 | — | date-range-picker.unit · date-range-picker.keyboard |
| [description-list.review-terms](../../design-system/components/description-list/registry-item.json) | 2 | 브라우저 | dt·dd 관계와 긴 값 줄바꿈 및 누락 항목의 위치 검사 | — | description-list.unit |
| [dialog.layout](../../design-system/components/dialog/registry-item.json) | 1 | 상호작용 | 확대와 좁은 폭에서 제목·마지막 버튼까지 초점 이동·가림·닫기·복귀 확인 | — | 없음 |
| [direction.review-reading-order](../../design-system/components/direction/registry-item.json) | 2 | 브라우저 | LTR과 RTL에서 논리적 시작과 끝 좌표 반전 확인 | — | 없음 |
| [drag-drop.review-move](../../design-system/components/drag-drop/registry-item.json) | 2 | 브라우저 | 허용·금지 출발점별 이동 결과와 항목 ID 순서 대조 | — | drag-drop.unit · drag-drop.keyboard |
| [drawer.review-panel](../../design-system/components/drawer/registry-item.json) | 2 | 상호작용 | 열기→닫기 후 바깥 컨트롤 조작과 초점 복귀 확인 | — | drawer.unit · drawer.keyboard |
| [dropdown-menu.review-commands](../../design-system/components/dropdown-menu/registry-item.json) | 2 | 상호작용 | 중첩 메뉴에서 Escape로 한 단계만 닫히고 비활성 명령은 실행되지 않는지 확인 | — | dropdown-menu.unit · dropdown-menu.keyboard |
| [editable.review-edit](../../design-system/components/editable/registry-item.json) | 2 | 상호작용 | 저장 거절 후 오류 노출→다시 편집→재시도 성공 확인 | — | editable.unit · editable.keyboard |
| [empty.review-content](../../design-system/components/empty/registry-item.json) | 2 | 상호작용 | 액션 유무에 따라 초점 가능한 요소 목록 대조 | — | empty.unit |
| [error-summary.review-errors](../../design-system/components/error-summary/registry-item.json) | 2 | 상호작용 | 오류 요약의 두 링크를 눌러 연결된 필드의 초점 ID 확인 | — | error-summary.unit · error-summary.keyboard |
| [field.review-feedback](../../design-system/components/field/registry-item.json) | 2 | 단위 | 정상·오류 상태의 accessible name과 설명 및 오류 연결 대조 | — | field.unit |
| [fieldset.review-group](../../design-system/components/fieldset/registry-item.json) | 2 | 단위 | legend 이름과 비활성 자식의 편집 차단 검사 | — | 없음 |
| [file-upload.review-files](../../design-system/components/file-upload/registry-item.json) | 2 | 단위 | 정상·과대 파일 동시 입력 후 허용 ID와 거절 사유 확인 | — | file-upload.unit |
| [filter-bar.review-filters](../../design-system/components/filter-bar/registry-item.json) | 2 | 브라우저 | 요청 실패→재시도 시 전송된 필터와 대기 상태 비교 | — | filter-bar.unit · filter-bar.keyboard |
| [flex.review-distribution](../../design-system/components/flex/registry-item.json) | 2 | 브라우저 | 자식과 부모의 좌표로 실제 남은 공간 분배를 설정값과 비교 | — | 없음 |
| [form.review-submission](../../design-system/components/form/registry-item.json) | 2 | 상호작용 | 오류 제출→필드 수정→재제출의 오류 상태와 제출 횟수 확인 | — | form.keyboard |
| [grid.review-tracks](../../design-system/components/grid/registry-item.json) | 2 | 브라우저 | 부모 너비 경계 전후 계산된 열 수·열 폭·행열 간격 비교 | — | grid.unit |
| [hover-card.review-preview](../../design-system/components/hover-card/registry-item.json) | 2 | 상호작용 | 트리거에 초점 진입·이탈 시 정보 영역 표시와 닫힘 확인 | — | hover-card.unit |
| [input.review-entry](../../design-system/components/input/registry-item.json) | 2 | 단위 | 편집·읽기 전용·비활성별 입력 후 최종 값 비교 | — | input.unit · input.keyboard |
| [input-group.review-affixes](../../design-system/components/input-group/registry-item.json) | 2 | 상호작용 | 접근 가능한 입력 이름과 옆 버튼의 독립된 초점 순서 확인 | — | input-group.unit |
| [input-otp.review-digits](../../design-system/components/input-otp/registry-item.json) | 2 | 상호작용 | 붙여넣기와 자리 수정 후 각 슬롯·실제 값·최대 길이 비교 | — | input-otp.unit · input-otp.keyboard |
| [item.review-parts](../../design-system/components/item/registry-item.json) | 2 | 브라우저 | ① 좁은 폭과 방향 전환 후 의미 순서·가림·DOM 순서 검사 | ② **에이전트** 미디어 배치를 바꿀 때 실제 읽기 흐름이 의도와 일치하는지 | 없음 |
| [kbd.review-keys](../../design-system/components/kbd/registry-item.json) | 2 | 단위 | 표시한 키 문자열의 순서 및 탭 정지점 부재 검사 | — | 없음 |
| [label.review-association](../../design-system/components/label/registry-item.json) | 2 | 상호작용 | 레이블 활성화 후 연결된 입력의 초점 또는 선택 상태 확인 | — | 없음 |
| [marker.review-source](../../design-system/components/marker/registry-item.json) | 2 | 상호작용 | 탭 진입과 Enter 후 지정한 목적지 및 초점 확인 | — | marker.unit |
| [masked-value.review-disclosure](../../design-system/components/masked-value/registry-item.json) | 2 | 단위 | 대기·거절·실패 동안 민감한 테스트 값이 DOM과 접근성 이름에 없는지 확인 | — | masked-value.unit · masked-value.keyboard |
| [menubar.review-menus](../../design-system/components/menubar/registry-item.json) | 2 | 상호작용 | 가로 이동과 하위 메뉴 전환 시 활성 항목과 비활성 명령 호출 검사 | — | menubar.unit · menubar.keyboard |
| [message.review-content](../../design-system/components/message/registry-item.json) | 2 | 단위 | 작성자와 본문 및 액션 대상 ID를 두 메시지 간 대조 | — | message.unit |
| [message-scroller.review-scroll](../../design-system/components/message-scroller/registry-item.json) | 2 | 브라우저 | 위로 스크롤하고 메시지 추가 후 기준 문장의 화면 내 y좌표 유지 확인 | — | message-scroller.unit |
| [meter.review-measurement](../../design-system/components/meter/registry-item.json) | 2 | 브라우저 | 한도 미만·초과 값의 막대 폭 상한과 레이블 잘림 측정 | — | meter.unit |
| [native-select.review-choice](../../design-system/components/native-select/registry-item.json) | 2 | 단위 | 선택 변경 후 FormData와 표시 옵션의 값을 비교 | — | native-select.unit |
| [navigation-menu.review-links](../../design-system/components/navigation-menu/registry-item.json) | 2 | 상호작용 | 메뉴 열림·닫힘 전후 링크의 탭 순서와 초점 복귀 검사 | — | navigation-menu.unit |
| [number-field.review-numeric](../../design-system/components/number-field/registry-item.json) | 2 | 단위 | 증감 단위와 양 끝 경계값 및 직접 입력의 유효성 확인 | — | number-field.unit · number-field.keyboard |
| [overflow.review-excess](../../design-system/components/overflow/registry-item.json) | 2 | 브라우저 | 너비 축소 전후 접근 가능한 액션 ID 집합을 펼친 메뉴까지 합쳐 대조 | — | overflow.unit · overflow.keyboard |
| [page-shell.resize](../../design-system/components/page-shell/registry-item.json) | 2 | 상호작용 | 중첩과 전체 폭에서 본문·제목·마지막 동작의 초점 접근과 가림 검사 | — | page-shell.order |
| [pagination.review-pages](../../design-system/components/pagination/registry-item.json) | 2 | 단위 | 첫 페이지·마지막 페이지·빈 결과에서 이동 가능 범위와 현재 페이지 비교 | — | pagination.unit |
| [password-field.review-visibility](../../design-system/components/password-field/registry-item.json) | 2 | 상호작용 | 표시 전환 전후 비밀번호 값과 비활성 상태 불변 확인 | — | password-field.unit · password-field.keyboard |
| [popover.review-anchor](../../design-system/components/popover/registry-item.json) | 2 | 상호작용 | 화면 모서리에서 열고 내용의 접근 범위 및 닫은 후 초점 복귀 확인 | — | popover.unit · popover.keyboard |
| [pottery-provider.review-locale](../../design-system/components/pottery-provider/registry-item.json) | 2 | 단위 | 고정된 시각을 중첩된 언어·시간대 제공자로 렌더링해 표시값 대조 | — | pottery-provider.unit |
| [progress.review-completion](../../design-system/components/progress/registry-item.json) | 2 | 단위 | 미정과 완료 상태의 aria-valuenow 유무와 퍼센트 표기 확인 | — | progress.unit |
| [radio-group.review-choice](../../design-system/components/radio-group/registry-item.json) | 2 | 상호작용 | 방향키 입력 후 단일 선택 및 비활성 항목 선택 불가 확인 | — | radio-group.unit · radio-group.keyboard |
| [resizable.review-panes](../../design-system/components/resizable/registry-item.json) | 2 | 상호작용 | 키보드로 양 끝까지 이동한 크기와 비활성 구분선의 불변성 측정 | — | resizable.unit |
| [scroll-area.review-overflow](../../design-system/components/scroll-area/registry-item.json) | 2 | 브라우저 | 양 축 끝까지 내부 스크롤한 뒤 마지막 항목 노출과 바깥 문서 폭 확인 | — | scroll-area.unit · scroll-area.keyboard |
| [section.review-spacing](../../design-system/components/section/registry-item.json) | 2 | 브라우저 | 부모 간격과 구획 padding을 하나씩 바꿔 계산값의 독립성 확인 | — | 없음 |
| [select.review-option](../../design-system/components/select/registry-item.json) | 2 | 상호작용 | 선택 후 재열기 시 선택값과 초점·가림 검사 | — | select.unit · select.keyboard |
| [separator.review-orientation](../../design-system/components/separator/registry-item.json) | 2 | 단위 | 구분선 방향·역할과 불필요한 탭 정지점 부재 검사 | — | 없음 |
| [sheet.review-edge](../../design-system/components/sheet/registry-item.json) | 2 | 상호작용 | 지정 가장자리 좌표와 닫힌 후 초점 및 바깥 조작 확인 | — | sheet.unit · sheet.keyboard |
| [sidebar.review-navigation](../../design-system/components/sidebar/registry-item.json) | 2 | 상호작용 | 넓고 좁은 화면에서 보이는 목적지로 탭 이동하고 초점 가림 검사 | — | sidebar.unit |
| [simple-grid.review-columns](../../design-system/components/simple-grid/registry-item.json) | 2 | 브라우저 | 최소 열 너비 경계 전후 열 수가 줄고 자식이 잘리지 않는지 측정 | — | 없음 |
| [skeleton.review-placeholder](../../design-system/components/skeleton/registry-item.json) | 2 | 단위 | 로딩 도형에 불필요한 대화형 역할과 탭 정지점이 없는지 확인 | — | skeleton.unit |
| [slider.review-bounds](../../design-system/components/slider/registry-item.json) | 2 | 상호작용 | 각 손잡이를 끝까지 이동하고 개별 경계값과 접근 가능한 현재값 대조 | — | slider.unit · slider.keyboard |
| [spacer.review-remaining-space](../../design-system/components/spacer/registry-item.json) | 2 | 브라우저 | 부모 너비 축소 시 간격이 먼저 줄고 형제 영역이 보존되는지 측정 | — | 없음 |
| [spinner.review-activity](../../design-system/components/spinner/registry-item.json) | 2 | 단위 | 모션 감소에서 상태 이름 또는 외부 로딩 안내가 유지되는지 확인 | — | 없음 |
| [stack.wrapping](../../design-system/components/stack/registry-item.json) | 2 | 브라우저 | 부모 크기와 정렬 변경 전후 항목 순서·축·간격 비교 | — | 없음 |
| [stat.review-comparison](../../design-system/components/stat/registry-item.json) | 2 | 단위 | 값 누락·0·음수 기준별 비교값과 생략 여부 대조 | — | stat.unit |
| [stepper.review-steps](../../design-system/components/stepper/registry-item.json) | 2 | 브라우저 | ① 현재·완료·오류 단계의 이름과 활성화 가능 여부 및 콜백 검사 | ② **에이전트** 오류와 완료의 시각적 표시가 바뀌면 두 상태를 구분할 수 있는지 | stepper.unit |
| [switch.review-setting](../../design-system/components/switch/registry-item.json) | 2 | 상호작용 | 활성·비활성 상태에서 스페이스 입력 후 checked 변경 여부 대조 | — | switch.unit · switch.keyboard |
| [table.review-structure](../../design-system/components/table/registry-item.json) | 2 | 상호작용 | 좁은 폭에서 헤더와 셀 연결 및 상세 행 키보드 접근 확인 | — | table.unit · table.keyboard |
| [tabs.review-panels](../../design-system/components/tabs/registry-item.json) | 1 | 상호작용 | 선택과 패널 일치 및 비활성 탭 선택 차단을 확인하고 초점 허용 여부는 별도 검증 | — | tabs.unit · tabs.keyboard |
| [tags-input.review-tags](../../design-system/components/tags-input/registry-item.json) | 2 | 상호작용 | 한도 도달→삭제→재입력 후 태그 집합과 포커스 확인 | — | tags-input.unit · tags-input.keyboard |
| [textarea.review-multiline](../../design-system/components/textarea/registry-item.json) | 2 | 상호작용 | 여러 줄 입력 후 줄바꿈 보존과 커서 위치·내부 스크롤 확인 | — | textarea.unit · textarea.keyboard |
| [time-field.review-time](../../design-system/components/time-field/registry-item.json) | 2 | 상호작용 | 시각 표기·분 단위 변경 후 표시값과 실제 선택값 대조 | — | time-field.unit · time-field.keyboard |
| [timeline.review-events](../../design-system/components/timeline/registry-item.json) | 2 | 단위 | 입력 순서·시간순 설정 및 누락된 작성자별 이벤트 ID 순서 대조 | — | timeline.unit |
| [toast.review-notification](../../design-system/components/toast/registry-item.json) | 1 | 상호작용 | ① 가상 시계와 실제 키 이동으로 알림 영역·액션 도달·종료 확인 | ② **사람** 알림 전달 방식이나 타이밍 변경 시 실제 화면 낭독기에서 발화 및 조작 시간 확인 | toast.unit |
| [toggle.review-pressed](../../design-system/components/toggle/registry-item.json) | 2 | 상호작용 | ① 두 번 활성화해 이름과 aria-pressed 상태 전환 확인 | ② **사람** 발화까지 보장할 때 대상 화면 낭독기로 상태가 실제로 전달되는지 확인 | toggle.unit · toggle.keyboard |
| [toggle-group.review-selection](../../design-system/components/toggle-group/registry-item.json) | 2 | 상호작용 | 단일·복수 정책과 필수 선택 설정별 눌림 집합 대조 | — | toggle-group.unit · toggle-group.keyboard |
| [toolbar.review-controls](../../design-system/components/toolbar/registry-item.json) | 2 | 상호작용 | 방향키 이동과 활성화 후 초점 가림 및 비활성 콜백 0회 확인 | — | toolbar.unit · toolbar.keyboard |
| [tooltip.review-hint](../../design-system/components/tooltip/registry-item.json) | 2 | 상호작용 | 키보드 진입과 Escape 후 설명 연결과 트리거 초점 유지 검사 | — | tooltip.unit |
| [trace.review-steps](../../design-system/components/trace/registry-item.json) | 2 | 상호작용 | 긴 단계와 실패 단계의 펼침 후 연결된 제목과 상태 및 상세 초점 접근 확인 | — | trace.unit |
| [tree.review-hierarchy](../../design-system/components/tree/registry-item.json) | 2 | 상호작용 | 선택한 하위 가지를 닫은 뒤 포커스가 접근 가능한 노드에 남는지 확인 | — | tree.unit · tree.keyboard |
| [typography.review-text](../../design-system/components/typography/registry-item.json) | 2 | 브라우저 | ① 시맨틱 역할과 좁은 폭의 글자 잘림·가로 넘침·줄바꿈 측정 | ② **에이전트** 서체나 조판 변경 시 의도한 위계와 단어 가독성 확인 | 없음 |
| [wrap.review-lines](../../design-system/components/wrap/registry-item.json) | 2 | 브라우저 | 줄바꿈 전후 DOM 순서와 줄별 위치·간격 비교 | — | 없음 |

## 공용 모듈 5건

| 원본과 케이스 ID | 단계 | 자동 검사 | 자동화할 판정 | 추가 검토 조건 | 같은 기능의 자동 근거 ID |
|---|---:|---|---|---|---|
| [effects.still](../../design-system/components/effects/registry-item.json) | 2 | 브라우저 | WebGL 비활성 상태에서 지정한 대체 콘텐츠 노출과 핵심 링크 조작 확인 | — | effects.verify-canvas |
| [motion-base.playback](../../design-system/components/motion-base/registry-item.json) | 2 | 단위 | 제어 가능한 시계로 일시 정지·재개·모션 감소 시 재생 상태와 전환 종료 검사 | — | motion-base.verify-preference |
| [utils.verify-image](../../design-system/components/utils/registry-item.json) | 2 | 단위 | 색상 모드 변경 시 선택된 자산 URL과 대체 경로 비교 | — | 없음 |
| [utils.verify-ime](../../design-system/components/utils/registry-item.json) | 2 | 단위 | ① 조합 시작·갱신·확정 순서와 Enter 제출 횟수를 합성 이벤트로 검사 | ② **사람** IME 분기나 지원 환경 변경 시 실제 한글 입력기에서 중복 제출 여부 확인 | 없음 |
| [utils.verify-focus](../../design-system/components/utils/registry-item.json) | 2 | 상호작용 | 가려진 패널의 컨트롤에 초점 이동 후 스크롤 및 가림 상태 확인 | — | 없음 |

## 레시피 42건

| 원본과 케이스 ID | 단계 | 자동 검사 | 자동화할 판정 | 추가 검토 조건 | 같은 기능의 자동 근거 ID |
|---|---:|---|---|---|---|
| [art-stage.reduced](../../design-system/recipes/art-stage/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | art-stage.unit · art-stage.keyboard |
| [art-stage.review-motion](../../design-system/recipes/art-stage/registry-item.json) | 3 | 브라우저 | ① 캔버스 크기·대체 노출·조작 가능 여부를 좁은 폭에서도 비교 | ② **에이전트** 구도가 바뀔 때 대체 화면에도 작품의 핵심 정보가 남는지 | art-stage.unit · art-stage.keyboard |
| [edge-glint.reduced](../../design-system/recipes/edge-glint/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | edge-glint.unit |
| [edge-glint.review-motion](../../design-system/recipes/edge-glint/registry-item.json) | 3 | 브라우저 | 초점과 명시적 활성화 시 이동 횟수와 완료 후 잔상·버튼 상태 확인 | — | edge-glint.unit |
| [marquee.reduced](../../design-system/recipes/marquee/registry-item.json) | 1 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | marquee.unit · marquee.keyboard |
| [marquee.review-motion](../../design-system/recipes/marquee/registry-item.json) | 1 | 상호작용 | 링크에 초점이 갈 때 이동 정지와 복제본의 탭 제외 및 액션 도달 확인 | — | marquee.unit · marquee.keyboard |
| [motion-config.reduced](../../design-system/recipes/motion-config/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | motion-config.unit · motion-config.keyboard |
| [motion-config.review-motion](../../design-system/recipes/motion-config/registry-item.json) | 3 | 브라우저 | 지정한 모션 설정이 하위 애니메이션에 반영되고 최종 상태에 도달하는지 확인 | — | motion-config.unit · motion-config.keyboard |
| [motion-highlight.reduced](../../design-system/recipes/motion-highlight/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | motion-highlight.unit · motion-highlight.keyboard |
| [motion-highlight.review-motion](../../design-system/recipes/motion-highlight/registry-item.json) | 3 | 상호작용 | 선택 항목과 강조 위치를 대조하고 좁은 폭의 초점·텍스트 가림 측정 | — | motion-highlight.unit · motion-highlight.keyboard |
| [number-roll.reduced](../../design-system/recipes/number-roll/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | number-roll.unit · number-roll.keyboard |
| [number-roll.review-motion](../../design-system/recipes/number-roll/registry-item.json) | 3 | 브라우저 | 값 변경 전후 최종 숫자·단위와 접근성 이름 및 넘침 측정 | — | number-roll.unit · number-roll.keyboard |
| [parallax-depth.reduced](../../design-system/recipes/parallax-depth/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | parallax-depth.unit · parallax-depth.keyboard |
| [parallax-depth.review-motion](../../design-system/recipes/parallax-depth/registry-item.json) | 3 | 브라우저 | ① 스크롤 구간별 장식 이동량과 본문·조작 위치의 독립성 확인 | ② **에이전트** 장식이 달라지면 주요 정보가 가려지지 않는지 | parallax-depth.unit · parallax-depth.keyboard |
| [route-transition.reduced](../../design-system/recipes/route-transition/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | route-transition.unit · route-transition.keyboard |
| [route-transition.review-motion](../../design-system/recipes/route-transition/registry-item.json) | 3 | 상호작용 | 경로 변경 뒤 새 제목으로 초점이 이동하고 이전 내용이 조작되지 않는지 확인 | — | route-transition.unit · route-transition.keyboard |
| [scene-expand.reduced](../../design-system/recipes/scene-expand/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | scene-expand.unit · scene-expand.keyboard |
| [scene-expand.review-motion](../../design-system/recipes/scene-expand/registry-item.json) | 3 | 브라우저 | ① 시작·중간·끝에서 미디어와 제목 영역 및 마지막 조작 도달 확인 | ② **에이전트** 크롭이 달라질 때 표현하려는 대상이 여전히 보이는지 | scene-expand.unit · scene-expand.keyboard |
| [scene-horizontal.reduced](../../design-system/recipes/scene-horizontal/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | scene-horizontal.unit · scene-horizontal.keyboard |
| [scene-horizontal.review-motion](../../design-system/recipes/scene-horizontal/registry-item.json) | 3 | 상호작용 | 키보드 이동 후 선택된 마지막 항목의 화면 진입과 다음 구획 이탈 확인 | — | scene-horizontal.unit · scene-horizontal.keyboard |
| [scene-shader.reduced](../../design-system/recipes/scene-shader/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | scene-shader.unit · scene-shader.keyboard |
| [scene-shader.review-motion](../../design-system/recipes/scene-shader/registry-item.json) | 3 | 브라우저 | ① 구간별 진행값 전달과 캔버스 상태 및 대체 콘텐츠 확인 | ② **에이전트** 표현이 달라지면 단계별 정보와 시각 변화의 대응 확인 | scene-shader.unit · scene-shader.keyboard |
| [scene-stack.reduced](../../design-system/recipes/scene-stack/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | scene-stack.unit · scene-stack.keyboard |
| [scene-stack.review-motion](../../design-system/recipes/scene-stack/registry-item.json) | 3 | 브라우저 | ① 스크롤 지점별 활성 카드·포인터 적중·초점 가림 확인 | ② **에이전트** 겹침 변경 후에도 현재 카드를 구분할 수 있는지 | scene-stack.unit · scene-stack.keyboard |
| [scene-steps.reduced](../../design-system/recipes/scene-steps/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | scene-steps.unit · scene-steps.keyboard |
| [scene-steps.review-motion](../../design-system/recipes/scene-steps/registry-item.json) | 3 | 브라우저 | ① 현재 단계와 효과 입력값의 대응 및 본문 노출 확인 | ② **에이전트** 단계별 작품이나 설명이 바뀔 때 문맥 대응 확인 | scene-steps.unit · scene-steps.keyboard |
| [scene-text-scrub.reduced](../../design-system/recipes/scene-text-scrub/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | scene-text-scrub.unit · scene-text-scrub.keyboard |
| [scene-text-scrub.review-motion](../../design-system/recipes/scene-text-scrub/registry-item.json) | 3 | 브라우저 | ① 문장 전체와 읽기 순서 및 구간별 색상 대비·가림 확인 | ② **에이전트** 표현 변경 시 강조된 부분과 나머지 본문의 가독성 | scene-text-scrub.unit · scene-text-scrub.keyboard |
| [scroll-progress.reduced](../../design-system/recipes/scroll-progress/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | 없음 |
| [scroll-progress.review-motion](../../design-system/recipes/scroll-progress/registry-item.json) | 3 | 브라우저 | 처음·중간·끝의 실제 스크롤 비율과 막대 진행값 비교 | — | 없음 |
| [scroll-reveal.reduced](../../design-system/recipes/scroll-reveal/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | scroll-reveal.unit · scroll-reveal.keyboard |
| [scroll-reveal.review-motion](../../design-system/recipes/scroll-reveal/registry-item.json) | 3 | 브라우저 | 스크롤 전후 내용의 가시성과 초점 진입 시 즉시 노출 확인 | — | scroll-reveal.unit · scroll-reveal.keyboard |
| [scroll-scene.reduced](../../design-system/recipes/scroll-scene/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | scroll-scene.unit · scroll-scene.keyboard |
| [scroll-scene.review-motion](../../design-system/recipes/scroll-scene/registry-item.json) | 3 | 상호작용 | 키·휠로 단계 이동 후 마지막 단계에서 스크롤을 빠져나갈 수 있는지 확인 | — | scroll-scene.unit · scroll-scene.keyboard |
| [section-tone-shift.reduced](../../design-system/recipes/section-tone-shift/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | section-tone-shift.unit · section-tone-shift.keyboard |
| [section-tone-shift.review-motion](../../design-system/recipes/section-tone-shift/registry-item.json) | 3 | 브라우저 | ① 구획 전환 전후 색상과 대비 및 초점 가림 측정 | ② **에이전트** 배경이나 이미지 변경 시 경계 프레임의 가독성 | section-tone-shift.unit · section-tone-shift.keyboard |
| [split-text.reduced](../../design-system/recipes/split-text/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | split-text.unit |
| [split-text.review-motion](../../design-system/recipes/split-text/registry-item.json) | 3 | 브라우저 | 분할 전후 한글·기호 원문과 접근성 트리의 단일 노출 및 줄 잘림 대조 | — | split-text.unit |
| [spotlight-card.reduced](../../design-system/recipes/spotlight-card/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | spotlight-card.unit · spotlight-card.keyboard |
| [spotlight-card.review-motion](../../design-system/recipes/spotlight-card/registry-item.json) | 3 | 브라우저 | ① 포인터 진입·이탈 뒤 강조 상태와 조작 가능 영역 비교 | ② **에이전트** 밝은 영역이 바뀔 때 텍스트와 초점의 식별 가능성 | spotlight-card.unit · spotlight-card.keyboard |
| [tilt-card.reduced](../../design-system/recipes/tilt-card/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | tilt-card.unit |
| [tilt-card.review-motion](../../design-system/recipes/tilt-card/registry-item.json) | 3 | 브라우저 | 포인터·터치별 각도 범위와 이탈 후 복원 및 실제 버튼 적중 확인 | — | tilt-card.unit |

## 시각 효과 78건

| 원본과 케이스 ID | 단계 | 자동 검사 | 자동화할 판정 | 추가 검토 조건 | 같은 기능의 자동 근거 ID |
|---|---:|---|---|---|---|
| [aurora.reduced](../../design-system/effects/aurora/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | aurora.unit |
| [aurora.review-layer](../../design-system/effects/aurora/registry-item.json) | 3 | 브라우저 | 두 크기에서 셰이더 컴파일·주요 매개변수 반영·출력 경계와 의도하지 않은 잘림 검사 | — | aurora.unit |
| [aurora-volume.reduced](../../design-system/effects/aurora-volume/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | aurora-volume.unit |
| [aurora-volume.review-layer](../../design-system/effects/aurora-volume/registry-item.json) | 3 | 브라우저 | 두 크기에서 셰이더 컴파일·주요 매개변수 반영·출력 경계와 의도하지 않은 잘림 검사 | — | aurora-volume.unit |
| [bloom.reduced](../../design-system/effects/bloom/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | bloom.unit |
| [bloom.review-layer](../../design-system/effects/bloom/registry-item.json) | 3 | 브라우저 | 두 크기에서 셰이더 컴파일·주요 매개변수 반영·출력 경계와 의도하지 않은 잘림 검사 | — | bloom.unit |
| [chromatic.reduced](../../design-system/effects/chromatic/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | chromatic.unit |
| [chromatic.review-layer](../../design-system/effects/chromatic/registry-item.json) | 3 | 브라우저 | 두 크기에서 셰이더 컴파일·주요 매개변수 반영·출력 경계와 의도하지 않은 잘림 검사 | — | chromatic.unit |
| [cursor-light.reduced](../../design-system/effects/cursor-light/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | cursor-light.unit |
| [cursor-light.review-layer](../../design-system/effects/cursor-light/registry-item.json) | 3 | 브라우저 | 두 크기에서 셰이더 컴파일·주요 매개변수 반영·출력 경계와 의도하지 않은 잘림 검사 | — | cursor-light.unit |
| [dither.reduced](../../design-system/effects/dither/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | dither.unit |
| [dither.review-layer](../../design-system/effects/dither/registry-item.json) | 3 | 브라우저 | 두 크기에서 셰이더 컴파일·주요 매개변수 반영·출력 경계와 의도하지 않은 잘림 검사 | — | dither.unit |
| [dot-field.reduced](../../design-system/effects/dot-field/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | dot-field.unit |
| [dot-field.review-layer](../../design-system/effects/dot-field/registry-item.json) | 3 | 브라우저 | 두 크기에서 셰이더 컴파일·주요 매개변수 반영·출력 경계와 의도하지 않은 잘림 검사 | — | dot-field.unit |
| [flow-field.reduced](../../design-system/effects/flow-field/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | flow-field.unit |
| [flow-field.review-layer](../../design-system/effects/flow-field/registry-item.json) | 3 | 브라우저 | 두 크기에서 셰이더 컴파일·주요 매개변수 반영·출력 경계와 의도하지 않은 잘림 검사 | — | flow-field.unit |
| [fluted-glass.reduced](../../design-system/effects/fluted-glass/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | fluted-glass.unit |
| [fluted-glass.review-layer](../../design-system/effects/fluted-glass/registry-item.json) | 3 | 브라우저 | 두 크기에서 셰이더 컴파일·주요 매개변수 반영·출력 경계와 의도하지 않은 잘림 검사 | — | fluted-glass.unit |
| [gradient-map.reduced](../../design-system/effects/gradient-map/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | gradient-map.unit |
| [gradient-map.review-layer](../../design-system/effects/gradient-map/registry-item.json) | 3 | 브라우저 | 두 크기에서 셰이더 컴파일·주요 매개변수 반영·출력 경계와 의도하지 않은 잘림 검사 | — | gradient-map.unit |
| [grain.reduced](../../design-system/effects/grain/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | 없음 |
| [grain.review-layer](../../design-system/effects/grain/registry-item.json) | 3 | 브라우저 | 두 크기에서 셰이더 컴파일·주요 매개변수 반영·출력 경계와 의도하지 않은 잘림 검사 | — | 없음 |
| [grain-gradient.reduced](../../design-system/effects/grain-gradient/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | grain-gradient.unit |
| [grain-gradient.review-layer](../../design-system/effects/grain-gradient/registry-item.json) | 3 | 브라우저 | 두 크기에서 셰이더 컴파일·주요 매개변수 반영·출력 경계와 의도하지 않은 잘림 검사 | — | grain-gradient.unit |
| [halftone.reduced](../../design-system/effects/halftone/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | halftone.unit |
| [halftone.review-layer](../../design-system/effects/halftone/registry-item.json) | 3 | 브라우저 | 두 크기에서 셰이더 컴파일·주요 매개변수 반영·출력 경계와 의도하지 않은 잘림 검사 | — | halftone.unit |
| [light-trails.reduced](../../design-system/effects/light-trails/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | light-trails.unit |
| [light-trails.review-layer](../../design-system/effects/light-trails/registry-item.json) | 3 | 브라우저 | 두 크기에서 셰이더 컴파일·주요 매개변수 반영·출력 경계와 의도하지 않은 잘림 검사 | — | light-trails.unit |
| [line-waves.reduced](../../design-system/effects/line-waves/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | line-waves.unit |
| [line-waves.review-layer](../../design-system/effects/line-waves/registry-item.json) | 3 | 브라우저 | 두 크기에서 셰이더 컴파일·주요 매개변수 반영·출력 경계와 의도하지 않은 잘림 검사 | — | line-waves.unit |
| [liquid-metal.reduced](../../design-system/effects/liquid-metal/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | liquid-metal.unit |
| [liquid-metal.review-layer](../../design-system/effects/liquid-metal/registry-item.json) | 3 | 브라우저 | 두 크기에서 셰이더 컴파일·주요 매개변수 반영·출력 경계와 의도하지 않은 잘림 검사 | — | liquid-metal.unit |
| [mesh-gradient.reduced](../../design-system/effects/mesh-gradient/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | mesh-gradient.unit |
| [mesh-gradient.review-layer](../../design-system/effects/mesh-gradient/registry-item.json) | 3 | 브라우저 | 두 크기에서 셰이더 컴파일·주요 매개변수 반영·출력 경계와 의도하지 않은 잘림 검사 | — | mesh-gradient.unit |
| [metaballs.reduced](../../design-system/effects/metaballs/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | metaballs.unit |
| [metaballs.review-layer](../../design-system/effects/metaballs/registry-item.json) | 3 | 브라우저 | 두 크기에서 셰이더 컴파일·주요 매개변수 반영·출력 경계와 의도하지 않은 잘림 검사 | — | metaballs.unit |
| [neon.reduced](../../design-system/effects/neon/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | neon.unit |
| [neon.review-layer](../../design-system/effects/neon/registry-item.json) | 3 | 브라우저 | 두 크기에서 셰이더 컴파일·주요 매개변수 반영·출력 경계와 의도하지 않은 잘림 검사 | — | neon.unit |
| [overprint.reduced](../../design-system/effects/overprint/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | overprint.unit |
| [overprint.review-layer](../../design-system/effects/overprint/registry-item.json) | 3 | 브라우저 | 두 크기에서 셰이더 컴파일·주요 매개변수 반영·출력 경계와 의도하지 않은 잘림 검사 | — | overprint.unit |
| [paper-texture.reduced](../../design-system/effects/paper-texture/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | paper-texture.unit |
| [paper-texture.review-layer](../../design-system/effects/paper-texture/registry-item.json) | 3 | 브라우저 | 두 크기에서 셰이더 컴파일·주요 매개변수 반영·출력 경계와 의도하지 않은 잘림 검사 | — | paper-texture.unit |
| [pixelate.reduced](../../design-system/effects/pixelate/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | pixelate.unit |
| [pixelate.review-layer](../../design-system/effects/pixelate/registry-item.json) | 3 | 브라우저 | 두 크기에서 셰이더 컴파일·주요 매개변수 반영·출력 경계와 의도하지 않은 잘림 검사 | — | pixelate.unit |
| [plasma-volume.reduced](../../design-system/effects/plasma-volume/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | plasma-volume.unit |
| [plasma-volume.review-layer](../../design-system/effects/plasma-volume/registry-item.json) | 3 | 브라우저 | 두 크기에서 셰이더 컴파일·주요 매개변수 반영·출력 경계와 의도하지 않은 잘림 검사 | — | plasma-volume.unit |
| [pointer-stir.reduced](../../design-system/effects/pointer-stir/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | pointer-stir.unit |
| [pointer-stir.review-layer](../../design-system/effects/pointer-stir/registry-item.json) | 3 | 브라우저 | 두 크기에서 셰이더 컴파일·주요 매개변수 반영·출력 경계와 의도하지 않은 잘림 검사 | — | pointer-stir.unit |
| [progressive-blur.reduced](../../design-system/effects/progressive-blur/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | progressive-blur.unit |
| [progressive-blur.review-layer](../../design-system/effects/progressive-blur/registry-item.json) | 3 | 브라우저 | 두 크기에서 셰이더 컴파일·주요 매개변수 반영·출력 경계와 의도하지 않은 잘림 검사 | — | progressive-blur.unit |
| [reveal.reduced](../../design-system/effects/reveal/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | 없음 |
| [reveal.review-layer](../../design-system/effects/reveal/registry-item.json) | 3 | 브라우저 | 두 크기에서 셰이더 컴파일·주요 매개변수 반영·출력 경계와 의도하지 않은 잘림 검사 | — | 없음 |
| [ripple.reduced](../../design-system/effects/ripple/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | ripple.unit |
| [ripple.review-layer](../../design-system/effects/ripple/registry-item.json) | 3 | 브라우저 | 두 크기에서 셰이더 컴파일·주요 매개변수 반영·출력 경계와 의도하지 않은 잘림 검사 | — | ripple.unit |
| [shape-capsule.reduced](../../design-system/effects/shape-capsule/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | shape-capsule.unit |
| [shape-capsule.review-layer](../../design-system/effects/shape-capsule/registry-item.json) | 3 | 브라우저 | 두 크기에서 셰이더 컴파일·주요 매개변수 반영·출력 경계와 의도하지 않은 잘림 검사 | — | shape-capsule.unit |
| [shape-circle.reduced](../../design-system/effects/shape-circle/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | shape-circle.unit |
| [shape-circle.review-layer](../../design-system/effects/shape-circle/registry-item.json) | 3 | 브라우저 | 두 크기에서 셰이더 컴파일·주요 매개변수 반영·출력 경계와 의도하지 않은 잘림 검사 | — | shape-circle.unit |
| [shape-ring.reduced](../../design-system/effects/shape-ring/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | shape-ring.unit |
| [shape-ring.review-layer](../../design-system/effects/shape-ring/registry-item.json) | 3 | 브라우저 | 두 크기에서 셰이더 컴파일·주요 매개변수 반영·출력 경계와 의도하지 않은 잘림 검사 | — | shape-ring.unit |
| [shape-rounded-box.reduced](../../design-system/effects/shape-rounded-box/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | shape-rounded-box.unit |
| [shape-rounded-box.review-layer](../../design-system/effects/shape-rounded-box/registry-item.json) | 3 | 브라우저 | 두 크기에서 셰이더 컴파일·주요 매개변수 반영·출력 경계와 의도하지 않은 잘림 검사 | — | shape-rounded-box.unit |
| [silk.reduced](../../design-system/effects/silk/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | silk.unit |
| [silk.review-layer](../../design-system/effects/silk/registry-item.json) | 3 | 브라우저 | 두 크기에서 셰이더 컴파일·주요 매개변수 반영·출력 경계와 의도하지 않은 잘림 검사 | — | silk.unit |
| [starfield.reduced](../../design-system/effects/starfield/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | starfield.unit |
| [starfield.review-layer](../../design-system/effects/starfield/registry-item.json) | 3 | 브라우저 | 두 크기에서 셰이더 컴파일·주요 매개변수 반영·출력 경계와 의도하지 않은 잘림 검사 | — | starfield.unit |
| [svg-mask.reduced](../../design-system/effects/svg-mask/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | svg-mask.unit |
| [svg-mask.review-layer](../../design-system/effects/svg-mask/registry-item.json) | 3 | 브라우저 | 두 크기에서 셰이더 컴파일·주요 매개변수 반영·출력 경계와 의도하지 않은 잘림 검사 | — | svg-mask.unit |
| [swirl.reduced](../../design-system/effects/swirl/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | swirl.unit |
| [swirl.review-layer](../../design-system/effects/swirl/registry-item.json) | 3 | 브라우저 | 두 크기에서 셰이더 컴파일·주요 매개변수 반영·출력 경계와 의도하지 않은 잘림 검사 | — | swirl.unit |
| [text-mask.reduced](../../design-system/effects/text-mask/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | text-mask.unit |
| [text-mask.review-layer](../../design-system/effects/text-mask/registry-item.json) | 3 | 브라우저 | 두 크기에서 셰이더 컴파일·주요 매개변수 반영·출력 경계와 의도하지 않은 잘림 검사 | — | text-mask.unit |
| [tone.reduced](../../design-system/effects/tone/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | tone.unit |
| [tone.review-layer](../../design-system/effects/tone/registry-item.json) | 3 | 브라우저 | 두 크기에서 셰이더 컴파일·주요 매개변수 반영·출력 경계와 의도하지 않은 잘림 검사 | — | tone.unit |
| [trail.reduced](../../design-system/effects/trail/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | trail.unit |
| [trail.review-layer](../../design-system/effects/trail/registry-item.json) | 3 | 브라우저 | 두 크기에서 셰이더 컴파일·주요 매개변수 반영·출력 경계와 의도하지 않은 잘림 검사 | — | trail.unit |
| [vignette.reduced](../../design-system/effects/vignette/registry-item.json) | 3 | 브라우저 | 모션 감소에서 지속 움직임이 멈추고 선언한 핵심 텍스트·대체 이미지·필수 액션이 유지되는지 확인 | — | vignette.unit |
| [vignette.review-layer](../../design-system/effects/vignette/registry-item.json) | 3 | 브라우저 | 두 크기에서 셰이더 컴파일·주요 매개변수 반영·출력 경계와 의도하지 않은 잘림 검사 | — | vignette.unit |

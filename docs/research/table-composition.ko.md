# Table 구조와 장기 유지보수 검토

## 결론

포터리의 기본 표는 네이티브 HTML을 유지한다. 사용처가 데이터 동작을 원하면 같은 Table에 행과 열 정의를 전달한다. 한 카탈로그 항목에서 세 가지 작성 방법을 발견할 수 있다. 표의 용도나 미리보기의 외형에 맞춰 컴포넌트를 교체할 필요가 없다.

| 작성 방법 | 상태의 주체 | 추천 기준 |
| --- | --- | --- |
| 직접 작성한 자식 | 사용처 | 임의의 병합, 비정형 제목, 정적인 정보 |
| 행과 열 정의 | TanStack과 포터리의 기본 렌더러 | 정렬, 행 선택, 열 이동과 편집, 가상화 등 미리 구현된 동작 |
| 행과 열 정의 및 자식 함수 | 엔진이 행 순서와 선택을 계산하고 사용처가 마크업을 작성 | 다단 머리글이나 하단 합계를 직접 구성하면서 정렬과 선택을 공유할 때 |

[shadcn/ui](https://ui.shadcn.com/docs/components/base/data-table)는 데이터 표마다 요구 사항이 다르므로 기본 요소를 조합하는 가이드를 제공한다. [Nuxt UI](https://ui.nuxt.com/docs/components/table)는 Table 하나에 TanStack을 연결한다. [MUI](https://mui.com/material-ui/react-table/)는 네이티브 요소에 대응하는 Table과 구조적 제약이 더 큰 Data Grid를 분리한다. 공식 사례에서 단일 표준 API를 도출할 수는 없다. 포터리는 Nuxt UI처럼 하나의 이름으로 기능을 찾게 하고, shadcn/ui처럼 마크업을 직접 선택할 수 있도록 한다.

[WAI-ARIA 표 패턴](https://www.w3.org/WAI/ARIA/apg/patterns/table/)은 가능하면 네이티브 표를 권장한다. 표 안 버튼과 체크박스는 각각 독립적으로 초점을 받는다. [그리드 패턴](https://www.w3.org/WAI/ARIA/apg/patterns/grid/)은 내부 초점과 방향키 이동에 별도의 설계가 필요하다. 현재 표는 네이티브 표다. 향후 셀 범위 선택, 복사와 붙여넣기, 행과 열을 가로지르는 편집이 핵심 요구가 되면 별도 그리드 상호작용을 검토한다.

## 구현 검토

- [구조](../../design-system/components/table/table-parts.tsx)는 HTML 의미, 표 내부 스크롤, 고정 셀, 초점 노출과 말줄임을 담당한다. 직접 작성한 자식으로는 엔진 훅을 호출하지 않는다.
- [행 엔진](../../design-system/components/table/table-engine.ts)은 [TanStack Table](https://tanstack.com/table/latest/docs/framework/react/quick-start)과 포터리 데이터 타입을 연결한다. 사용처는 TanStack 내부 행 객체를 다루지 않는다. 정렬 비교값, 서버가 제공한 순서, 식별자와 선택 범위를 유지한다.
- [공개 API](../../design-system/components/table/table.tsx)는 렌더러를 선택한다. 함수 자식은 정렬된 행과 동작을 받아 제목, 본문, 합계와 피드백을 구성한다. 자동 렌더러에 의존하는 옵션을 함께 넘기면 타입 검사에서 알려준다.
- [설치와 사양](../../design-system/components/table/spec.md)은 하나다. 관리할 지원 기능 19개, 검증 케이스 21개, 구성 예시 9개를 [레지스트리](../../design-system/components/table/registry-item.json)에 연결했다.

## 장기 비용과 다음 판단

1. 기본 설치에도 TanStack Table과 Virtual이 포함된다. 기본 구조만 필요한 화면은 `@/components/ui/table-parts`에서 Table과 요소들을 가져오면 된다. 통합 모듈은 엔진을 정적으로 가져온다. 설치 비용과 실제 실행 비용을 구분하고 번들 예산에 문제가 생기면 설치 분리를 검토한다.
2. 함수 자식은 가상화, 열 크기 변경 UI, 편집 입력을 자동 생성하지 않는다. 직접 작성한 내용에 이런 기능이 반복적으로 필요해지면 작은 동작 단위로 추출한다. 화면별 스타일과 사업 규칙을 새 공통 옵션으로 계속 추가하지 않는다.
3. 가상 표의 상세 행을 열면 전체 목록을 렌더링한다. 화면 밖의 행은 브라우저 내 찾기로 검색하기 어렵다. 대규모 원격 목록은 서버 검색과 페이지 공급을 함께 검토한다. 전체 검색 결과 선택 시 서버가 검색 범위와 실행 권한을 검증해야 한다.
4. 열 설정 저장은 사용처가 요청한 경우에만 켠다. 사용자와 스키마가 다른 표에 같은 저장 키를 쓰지 않는다. 데이터 편집과 실행 명령은 예시에서만 모의 처리한다.
5. 기존 `data-table` 설치본은 `table`로 가져오기 경로와 이름을 바꿔야 한다. 새 설치에는 별도 DataTable 항목이 없다. [이행 단계](../plans/data-table.ko.md)와 기존 기능의 검증 기준을 함께 관리한다.

## 외부 사례와 포터리의 선택

| 참고한 공식 자료 | 확인한 설계 | 포터리에 적용한 판단 |
| --- | --- | --- |
| [Material UI Table](https://mui.com/material-ui/react-table/) | HTML 표에 가까운 구조와 데이터 중심 그리드를 구분한다. | 공통 구조를 유지하고 반복 동작은 행 모델에 맡긴다. |
| [TanStack Table의 열 정의](https://tanstack.com/table/latest/docs/guide/column-defs) | 비교할 값이 있는 열과 버튼처럼 표시만 하는 열을 구분한다. | 그래프는 마지막 수치로 정렬하고 제어 열에는 정렬을 연결하지 않는다. |
| [Carbon Data Table](https://carbondesignsystem.com/components/data-table/usage/) | 선택, 상세 행, 행 작업, 일괄 작업을 구분한다. | 선택과 펼침은 별도 ID 목록으로 관리하고 실행 가능 여부는 사용처가 정한다. |
| [React Aria Table](https://react-aria.adobe.com/Table) | 정렬 상태와 변경 요청, 셀 내부 초점 이동을 명시한다. | 서버 응답 전 표시 순서를 유지하고 키보드로 조작할 때 대상과 초점을 확인한다. |
| [Ant Design Table](https://ant.design/components/table/) | 여러 열의 정렬 우선순위와 상세 행을 지원한다. | 현재 포터리의 단일 정렬과 상세 행이 제공하는 범위를 분리해 설명한다. |

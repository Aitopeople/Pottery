# 그리드와 간격 개선 기록

포터리의 기본값은 출발점이다. 같은 선에 맞춰야 하는 요소와 의도적으로 벗어날 요소를 제작자가 정한다. 검사는 실제 공간 부족과 추가 열 생성을 보여 주며 특정 열 수, 8의 배수나 페이지 구성을 요구하지 않는다.

## 조사와 설계 판단

| 참고 자료 | 확인한 구조 | 포터리의 결정 |
| --- | --- | --- |
| Carbon [2x Grid 개요](https://www.carbondesignsystem.com/building-blocks/foundations/2x-grid/overview) · [가이드](https://www.carbondesignsystem.com/building-blocks/foundations/2x-grid/guidelines) | 8px 단위, 고정 폭과 유동 폭의 조합, 4·8·16열로 분할하며 12열도 다룬다. 열 간격과 콘텐츠의 시작선을 따로 고려한다. | 기존 4·8·12열을 유지하고, 16열과 비대칭 오프셋을 옵션으로 제공한다. 좁은 화면에 16열을 일괄 적용하면 간격만으로 폭이 소진될 수 있다. |
| Carbon [그리드 코드](https://www.carbondesignsystem.com/building-blocks/foundations/2x-grid/code) · [MDN subgrid](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Grid_layout/Subgrid) | CSS Grid를 사용한다. subgrid는 상위에서 차지한 구간의 선을 하위 요소에 전달한다. | 기존 GridItem에 열 공유를 선택적으로 적용한다. 독립적인 그리드도 중첩할 수 있다. |
| Carbon [간격 개요](https://www.carbondesignsystem.com/building-blocks/foundations/spacing/overview) · [간격 코드](https://www.carbondesignsystem.com/building-blocks/foundations/spacing/code) | 2~160px의 단계형 간격, 부모 Stack이 형제 사이의 간격을 담당한다. | 기존 2·4·8·12·16·24·32·48·64px와 의미 토큰을 보존한다. 40·80·96·160px는 필요할 때 CSS 길이나 제품 토큰으로 지정할 수 있다. |
| [MUI Grid](https://mui.com/material-ui/react-grid/) | 가로 배치와 행·열 간격을 다루며 여러 행을 차지하는 배치에는 CSS Grid를 안내한다. | 논리적 시작 열과 행 점유 수를 독립 설정한다. CSS 배치가 읽기 순서를 바꾸지 않으므로 문서 순서는 별도로 유지한다. |
| [Chakra SimpleGrid](https://chakra-ui.com/docs/components/simple-grid) | 최소 셀 너비를 지정하면 auto-fit과 minmax를 사용한다. | 기존 auto-fill을 유지한다. 항목이 적을 때 너비를 나눠 쓰는 auto-fit을 추가한다. |

Carbon의 16열 전환점인 66rem을 이식하지 않았다. 포터리 기본 테마의 뷰포트 전환점은 48rem과 64rem이다. Grid의 `container` 모드는 지역 너비 42rem과 56rem에 반응하며 기존 기본값은 1·2·12열이다. 너비는 그리드 경계에서 측정하므로 화면과 패널이 같은 시점에 전환될 필요가 없다.

## P0 · 관측과 호환성

- 이전 정적 분석은 12를 넘는 열 수를 알 수 없었다. 이제 숫자 열 수와 시작 열을 함께 읽는다. 시작 열 + 점유 열 수 − 1이 실제 열 수를 넘으면 해당 구간을 표시한다. 숫자 `containerSpan`은 호환성을 위해 계속 12분율이다. 16열에서 6은 8칸이며 `span={6}`은 6칸이다.
- 브라우저 검사에서 기존에는 퍼센트 간격을 픽셀처럼 읽고 좌우 패딩까지 사용 가능한 폭으로 계산했다. 수정 후에는 쓰기 방향에 따른 콘텐츠 폭을 사용한다. 예를 들어 너비 200px인 4열 그리드에서 34% 간격 세 개는 204px이다. 계산되지 않은 복합식은 추측하지 않는다.
- 대시보드의 실제 배치에서 설정 열 수와 계산된 열 수, 반응형 기준, 양쪽 안 여백, 행·열 간격 및 실제 자식 사이 거리를 구분한다. auto-fit에서 폭이 0인 열은 남아 있으므로 폭이 있는 열 수도 구분한다. 동적 표현식은 소스 편집 시 보존한다.

## P1 · 배치 조합

[Grid](../../design-system/components/grid/spec.md)의 `start`는 1부터 시작하는 논리적 열 번호다. `auto`는 자동 배치로 돌아간다. `span="full"`은 마지막 명시적 선까지 채운다. `rowSpan`은 여러 행을 차지한다. `subgrid`를 선택하면 감싸는 요소가 차지하는 구간에서 하위 열을 정렬한다. 지원 범위를 넘는 수나 비균등한 폭은 CSS 템플릿으로 표현할 수 있다. 임의 템플릿의 열 수를 모르는 경우에는 직접 span을 지정한다.

[SimpleGrid](../../design-system/components/simple-grid/spec.md)에서 최소 너비가 12rem이고 간격이 16px인 경우, 680px 영역에 216px짜리 열 세 개가 들어간다. 항목이 한 개일 때 auto-fill은 216px을 배정하고 auto-fit은 680px을 배정했다. 마지막 행만 덜 찬 경우 위 행에서 사용한 열은 유지된다.

## P2 · 공간의 소유자

| 조절 대상 | 입력 | 기준 |
| --- | --- | --- |
| 페이지나 패널 가장자리 | [Container](../../design-system/components/container/spec.md) 및 [PageShell](../../design-system/components/page-shell/spec.md)의 gutter | 자동 여백, 토큰, CSS 길이, 반응형 조합 |
| 같은 부모 아래의 요소 | gap, rowGap, columnGap, sectionGap | 축과 구간별 조절. 중첩 패딩과 자식의 바깥 여백이 더해지는지 관측한다. |
| 일반 섹션 간격 | 공간 속성의 section | layout.section-gap. 기본 3rem |
| 화면에 따라 변하는 간격 | 공간 속성의 fluid-section 또는 gap-section 유틸리티 | spacing.section. 기본 4~8rem |
| 지역 너비에 따라 변하는 간격 | 쿼리 컨테이너 내부에서 clamp(0.5rem, 2cqi, 2rem) 등 | 지역 너비 기준. 반응형 전환점만 교체하면 vw의 기준은 여전히 화면이다. |

## P3 · 증거와 범위

- 설치본의 열 수와 span을 각각 1~16으로 바꾼 256쌍에서 Chromium의 열 수와 코드 진단을 대조했다. 범위를 넘는 120쌍을 모두 구분했다.
- 360·543·544·671·672·768·895·896·1024·1280px에서 하위 열, 반응형 시작 열 초기화, 행 점유, 빈 열과 여백을 검사했다. 헤더·필터·본문이 같은 유동 여백을 사용하는지도 확인했다.
- 한국어 예시 SharedLines는 화면 폭 360·740·1190px에서 4·8·16열로 바뀌었고 각 폭에서 수평 넘침은 0px였다.
- 실제 대시보드에서 패널 폭 1,022px, 설정·계산 열 수 16, 행 간격 16px, 열 간격 15.33px를 확인했다. 같은 예시에서 LTR과 RTL을 전환해도 날짜와 본문의 논리적 시작선 차이는 0px였다.
- 최종 설치본의 Grid, SimpleGrid, Container, PageShell 예시 31개에 기본 조건 10개와 추가 조건 1건을 적용했다. 실제 브라우저 200% 확대, 320px, 한국어, 고대비, 동작 줄이기 등을 포함한 311회에서 자동 검사 오류와 경고가 없었다. 전체 시스템의 다른 화면이나 모든 CSS 조합까지 검증한 결과는 아니다.
- [구현 스킬](../../skills/pottery-build/references/layout.md)은 선택 기준을 설명한다. 별도 필수 절차나 런타임 의존성을 추가하지 않았다.

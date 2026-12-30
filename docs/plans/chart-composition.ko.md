# 포터리 차트 고도화

[8개 원문과 기존 구현 비교](../research/chart-composition.ko.md)를 바탕으로 Recharts를 유지한다. 제품에서 기존 ChartContainer, chartColors와 원본 Recharts 컴포넌트를 계속 사용한다. 선택한 기능만 설치할 수 있게 하고 UI에 카드나 용도별 틀을 강제하지 않는다.

## 추가 조사에서 결정한 사항

- [MUI 조합](https://mui.com/x/react-charts/composition/), [데이터](https://mui.com/x/react-charts/dataset/), [축](https://mui.com/x/react-charts/axis/), [누적](https://mui.com/x/react-charts/stacking/), [기준 표식](https://mui.com/x/react-charts/references/)을 비교했다. 기간 키와 화면 문구는 분리한다. 도형과 좌표는 Recharts에 남기고 주변 설명은 HTML로 흐르게 한다. 음수는 부호별 누적, 다른 단위는 축과 표에 각각 연결한다.
- [MUI 범례](https://mui.com/x/react-charts/legend/), [강조](https://mui.com/x/react-charts/highlighting/), [툴팁](https://mui.com/x/react-charts/tooltip/), [Carbon 범례 설정](https://charts.carbondesignsystem.com/api/interfaces/legendoptions), [툴팁 설정](https://charts.carbondesignsystem.com/api/interfaces/tooltipoptions)을 확인했다. 범례 클릭은 숨김과 단독 보기 중 선택하게 한다. 포인터나 키보드 강조는 선택을 바꾸지 않는다. 화면에서 숨긴 계열도 원본 데이터에는 남긴다.
- [MUI 확대](https://mui.com/x/react-charts/zoom-and-pan/), [범위 선택](https://mui.com/x/react-charts/brush/), [키보드](https://mui.com/x/react-charts/accessibility/), [성능](https://mui.com/x/react-charts/performance/), [Recharts 키보드 지원](https://github.com/recharts/recharts/wiki/Recharts-and-accessibility)을 확인했다. 축 위를 지나갈 때마다 원본 표를 갱신하지 않는다. 탐색 범위는 시작·끝 키로 공유하고 키보드와 터치로 바꿀 수 있게 한다. 화면 낭독기의 화살표 전달 여부와 관계없이 값에 접근할 수 있도록 한다.
- [Carbon 공통 옵션](https://charts.carbondesignsystem.com/api/interfaces/basechartoptions), [축 옵션](https://charts.carbondesignsystem.com/api/interfaces/axisoptions), [옵션 가이드](https://charts.carbondesignsystem.com/options)를 확인했다. 선택 상태, 대체 표와 도구 배치는 독립적으로 지정한다. 차트에 넣지 않은 정보는 대시보드가 추측하지 않는다.

## 작업 순서와 완료 조건

| 단계 | 변경 | 확인할 동작 |
| --- | --- | --- |
| P0 | 계열 키, 이름, 색, 단위, 표시 형식, 결측 표현과 기존 API 연결 | 색이 재정렬로 바뀌지 않고 0과 결측이 구분된다. 기존 막대 예제가 작동한다. |
| P1 | 배치, 범례, 값 목록, 툴팁과 대체 정보 분리 | 상하좌우 배치와 좁은 영역에서의 전환, 긴 라벨과 키보드 탐색을 확인한다. |
| P2 | 범위·색상 척도와 기준선, 혼합·누적·분포·비율 구성, 테이블용 작은 그래프 | 음수, 작은 항목, 일정한 값, 구간 누락을 확인한다. 작은 그래프 단독 설치에는 Recharts가 없다. |
| P3 | 강조, 가시성, 선택, 범위 변경 및 연결된 표, 복구 가능한 상태 | 계열이나 행의 순서가 달라져도 동일한 키로 연결한다. 표시 범위와 선택을 복원한다. |
| 통합 | 계약, 한영 대시보드, 스킬, 명세, 의존성과 번들 | 기능, 검증, 예시를 서로 연결한다. 기본 설치와 기능 추가를 비교하고 변경 화면만 검사한다. |

## 측정 방법

소스 기준으로 동일한 Vite 설정과 잠금 파일을 쓴다. `pnpm exec node design-system/scripts/performance/source.mjs <새 폴더> chart-empty chart-base chart-mini chart-legend`에서 빈 앱을 빼고 초기 JS의 gzip 바이트를 비교한다. 변경 전 빈 앱 67,573 B, 막대 차트 175,032 B. CSS는 모든 소스를 함께 스캔하므로 이 수치로 개별 설치 비용을 추정하지 않는다. 일상 개발에 새 성능 게이트를 추가하지 않는다.

## 적용 결과

- [Chart 명세](../../design-system/components/chart/spec.md)와 [설치 계약](../../design-system/components/chart/registry-item.json)에 기본 계열 정의와 9개 선택 기능을 등록했다. `pottery add chart --with frame,legend,tooltip`은 값 목록까지 가져온다. 선택 기능에 없는 Recharts 도형과 주석은 직접 조합한다. 예제 11개는 비교와 추세, 구성과 분포, 탐색과 복구로 나눴다.
- [Sparkline 명세](../../design-system/components/sparkline/spec.md)의 두 SVG 표현은 `pottery add sparkline`으로 따로 설치한다. 작업 제어 표에서 같은 범위를 사용한다. [스킬 참고 자료](../../skills/pottery-build/references/charts.md)는 사용자 구성을 유지하면서 설치할 기능을 고르는 방법을 설명한다.
- 동일 조건의 최종 JS 측정에서 빈 앱을 제외한 막대 차트는 107,459 B로 변화가 없다. Sparkline은 551 B, 기본 범례 단독 렌더링은 2,177 B다. 둘 다 초기 JS에 Recharts가 없었다. 범례만 렌더링하더라도 Chart 항목 자체를 설치하면 Recharts 패키지 의존성은 남는다.
- 대표 14개 화면 143회 검사 후 범례와 연결된 5개 화면 53회를 다시 검사했다. 클릭 직전 호버가 없어도 그래프에서 시각을 선택하도록 보완했다. 설치된 예제에서 첫 터치, 확대, 표에서 키보드로 선택 해제, 초기화를 회귀 테스트로 남겼다.
- 대시보드의 차트 정보는 명시한 계열·색·단위·축·결측 설명, 설정한 범례 위치, 값 목록이나 표의 감지 여부를 표시한다. 표시된 원본 수치의 정확성이나 사용자 정의 그래프의 의미를 자동 판정하지 않는다. 범위 확대는 행 키 기반이다. 휠이나 제스처로 임의의 수치 축을 확대하는 기능은 포함하지 않는다.

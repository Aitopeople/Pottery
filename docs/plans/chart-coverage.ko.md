# Recharts 12개 유형과 Sparkline 확장

[앞선 구현](chart-composition.ko.md)을 이어서 설치된 Recharts 3.11.3의 공개 차트 12개를 기준으로 삼는다. 기존 미리보기에는 LineChart, BarChart, PieChart, ScatterChart, ComposedChart가 있다. 기본 엔진과 가져오기 경로를 유지한다. 목록은 조합의 출발점이며 제품 용도에 제한을 두지 않는다.

| 순서 | 구현할 기능과 예제 | 완료 조건 |
| --- | --- | --- |
| P0 | 공통 숫자 처리, AreaChart 기본·누적·비율·구간, 선의 곡선·계단·예측과 신뢰대, 가로·그룹·비율·범위 막대, 기본 파이·외부 라벨·반원·동심원 | 실제값과 예측값을 구분하고 0인 합계와 결측을 보존한다. 범위의 시작과 끝을 읽을 수 있다. |
| P1 | 버블과 사분면, 복수 계열 산점도, 영역·선·막대 혼합, RadarChart, RadialBarChart, FunnelChart, Treemap | 각 축과 비율의 기준을 적고 그래프와 같은 데이터로 값 목록을 제공한다. |
| P2 | Sankey와 SunburstChart, 선택 설치 가능한 흐름·계층 변환 | 항목 정렬과 관계없이 키로 연결한다. 잘못된 링크와 순환을 거부하고 부모 합계를 자식으로부터 계산한다. |
| P3 | Sparkline의 영역·곡선·계단, 극값·기준선·방향색, 툴팁·선택과 MiniBar 조합 | 기본 선은 Recharts를 불러오지 않는다. 빈 구간을 건너지 않고 마우스·터치·키보드로 유효한 관측값을 찾는다. |
| 통합 | 기능·검증·구성 예시를 연동하고 대시보드와 영문 스킬에 동일한 가져오기 경로와 사용 조건을 안내 | 한국어 이름, 실제 데이터 도형, 좁은 폭과 확대, 선택 설치와 초기 JS를 점검한다. |

## 구현 경계

- 차트 종류는 Recharts에서 직접 가져와 ChartContainer에 넣는다. 모든 그래프를 가져오는 런타임 맵을 만들지 않는다. 재사용 가능한 데이터 변환과 Sparkline 확장은 별도 파일에서 가져온다.
- 선과 영역의 경로, 누적, 마커, 기준선, 레이블과 축은 Recharts 원래 속성을 사용한다. 데이터 해석과 대체 정보는 별도로 선택한다.
- [Recharts API](https://recharts.github.io/en-US/api/), [그래프 예제](https://recharts.github.io/en-US/examples/), [Recharts 소스](https://github.com/recharts/recharts/tree/main/src/chart)를 설치된 타입과 대조한다. [기존 정보 배치 조사](../research/chart-composition.ko.md)의 직접 라벨, 단위, 범례, 출처 기준은 선택적으로 적용한다.
- 성능 기준은 같은 빈 앱을 제외한 초기 gzip JS로 기본 막대 107,459 B, Sparkline 551 B다. 새 예제의 전체 비용과 소비자 번들을 구분한다. 변경된 화면과 테이블 사용처만 검증하며 전수 검사를 개발 과정에 추가하지 않는다.

## 구현과 측정 결과

P0부터 P3까지 적용했다. [Chart 명세](../../design-system/components/chart/spec.md)에 차트 유형별 구성 예시를, [Sparkline 명세](../../design-system/components/sparkline/spec.md)에 독립 모듈의 입력과 동작을 기록했다. [구현 스킬](../../skills/pottery-build/references/charts.md)도 같은 경로를 사용한다.

| 대상 | 추가한 선택 모듈 | 설치 예 |
| --- | --- | --- |
| Chart | parts로 구성비와 구간 계산, flow로 연결 키 변환, hierarchy로 하위 합계 계산 | `pottery add chart --with parts` |
| Sparkline과 MiniBar | shape로 선과 영역, marks로 기준선·극값·방향색, cursor로 탐색과 선택 | `pottery add sparkline --with marks,cursor` |

기본 ChartContainer와 Recharts에서 가져온 도형만으로도 각 유형을 그릴 수 있다. 도우미는 선택 사항이다. 잘못된 흐름·계층은 변환 단계에서 예외로 전달한다. 합계가 0인 비례 그래프나 변환 실패 시 보여 줄 상태는 제품이 결정한다. 예측선과 신뢰구간 예제는 주어진 값을 표시하며 통계 추정은 호출자가 담당한다.

### 번들

동일한 잠금 파일과 Vite 8.4.1로 생성한 빈 앱의 초기 gzip JS 67,573 B를 제외했다. [측정 스크립트](../../design-system/scripts/performance/source.mjs)에 새 출력 폴더와 `chart-empty chart-base chart-mini chart-mini-interactive chart-legend`를 전달한다. 기본 막대 수치는 다른 11개 도형의 개별 비용을 대표하지 않는다.

| 예제 | 이전 | 적용 후 | Recharts 포함 |
| --- | ---: | ---: | --- |
| 기본 막대 | 107,459 B | 107,459 B | 예 |
| 독립 범례 | 2,177 B | 2,177 B | 아니요 |
| 기본 Sparkline | 551 B | 611 B | 아니요 |
| Sparkline 곡선 영역과 극값, 탐색 | — | 1,820 B | 아니요 |

### 검증 범위

- P0 11개, P1 6개, P2 2개의 새 차트 화면에 일반 조건 10개를 적용했다. 버블의 범례와 점 모양을 맞추고 생키 노드에 이름을 붙인 뒤 두 화면과 Sparkline 6개, 테이블 JobControls를 같은 조건으로 확인했다. 두 실행 모두 오류와 경고가 없었다.
- 설치본 브라우저 테스트에서 12개 유형의 360px 도형 표시, 키보드 초점, 결측 건너뛰기, 터치 선택, 기존 표 연동을 확인했다. 마우스 탐색과 대시보드의 예제 전환도 별도로 확인했다.
- 일반 조건은 실제 브라우저 200% 확대, 320px, 터치, 한국어, 의사 번역, 명암, 모션 등을 포함한다. 전체 화면 검사나 모든 Recharts 속성 조합을 포괄하지 않는다.

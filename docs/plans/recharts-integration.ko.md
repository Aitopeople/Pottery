# 포터리에서 Recharts의 공개 기능을 온전히 사용하는 계획

[12종 도입과 이전 측정 결과](chart-coverage.ko.md)를 기준으로 P0부터 P4까지 반영했다. 차트와 자식 컴포넌트는 `recharts`에서 직접 가져온다. 포터리의 크기, 테마, 범례, 툴팁, 값 목록, 탐색 기능은 각각 선택한다. 아래 계획의 검토 항목과 실제 확인한 범위를 구별한다.

## 원본 동작을 보완하는 선택 모듈

| 순서 | 설계 | 완료 기준 |
| --- | --- | --- |
| P0 | cursor는 크기 관리자가 교체되는 영역 밖에서 고유 키로 현재 항목을 보관한다. | 크기 전환과 정렬 뒤 같은 항목에서 탐색을 이어 간다. 필터로 사라진 키는 다른 수치로 바꾸지 않는다. |
| P1 | motion은 공개 AnimationControllerProvider에 연결한다. 실행 단위로 완료·취소를 분리한다. | 중단된 실행이 새 결과를 덮지 않는다. 모션 축소로 건너뛴 경우에도 수치를 바로 표시한다. |
| P2 | navigation은 기존 버튼에 방향키, 처음·끝, 복귀를 연결한다. | 폴더의 하위 항목과 상위 복귀, 흐름의 노드와 개별 링크에 키보드로 접근한다. |
| P3 | 선택 설치, 명세, 영문 스킬, 한영 대시보드와 검증 근거를 동기화한다. | 기본 차트와 Sparkline의 초기 비용을 대조하고 변경된 예시에서 실제 입력을 확인한다. |

### 적용 결과

세 모듈은 각각 설치할 수 있다. 예를 들어 `pottery add chart --with only:cursor`로 탐색 위치만 설치한다. 기존 엔진을 쓰는 프로젝트는 `only:cursor,motion,navigation`에서 필요한 이름만 남긴다. 원본 Recharts의 비공개 상태를 읽거나 키 입력을 합성하지 않는다.

- [useChartCursor](../../design-system/components/chart/chart-cursor.ts)는 차트 외부에서 현재 키와 표시 위치를 연결한다. PersistentCursor에서 화요일 24회를 선택하고 크기 조절 주체와 요일 순서를 바꿔도 화요일이 유지됐다. 왼쪽 키로 수요일 21회로 이동했다. 필터로 현재 키가 사라지면 조작부를 잠시 숨길 수 있다. 원본 툴팁 내부 인덱스 자체는 크기 관리자를 교체하면 초기화된다.
- [createChartMotion](../../design-system/components/chart/chart-motion.ts)은 공개 AnimationControllerProvider에 연결한다. 동일한 ID를 재사용해도 실행 번호로 완료·중단·실패를 구별한다. MotionUpdates에서 연속 갱신 세 번에 중단 두 건, 완료 한 건이 추가됐다. 모션 축소 시 실행이 없어도 값이 18에서 24로 바뀌었다. 화면의 집계에는 최초 크기 측정으로 교체된 실행도 포함된다.
- [useChartNavigation](../../design-system/components/chart/chart-navigation.ts)은 기존 버튼의 클릭과 초점 이동을 구분한다. FolderMap과 FolderRings는 전체 경로로 같은 ID의 다른 가지를 구분한다. FlowLinks에서는 공급원·사용처·연결을 방향키로 탐색하고 Enter로 고정한 뒤 Esc로 해제했다. 원본 도형의 탐색 기능이 제한된 경우 연결한 컨트롤이 키보드 경로를 제공한다.
- [단위 검사](../../design-system/components/chart/chart-bridge.test.tsx)와 [설치본 브라우저 검사](../../packages/dashboard/server/installed.slow.test.ts)를 추가했다. 변경된 예시 5개를 10조건씩 확인했고, 경로와 배치 수정 후 해당 예시 3개를 다시 검사했다. 자동 검사 오류·경고는 없었다. 46개 예시 전체를 반복 실행하지 않았다.

### 선택 비용

[빌드 예시](../../design-system/scripts/performance/source.mjs)를 Vite 8.4.1과 동일 잠금 파일로 비교했다. 빈 앱의 초기 gzip JS 67,573 B를 제외하면 기본 막대 107,715 B, 독립 범례 2,193 B, 독립 툴팁 826 B, Sparkline 611 B, 확장 Sparkline 1,820 B로 모두 이전과 같다. 탐색 입력 예시는 빈 앱 대비 414 B, 버튼 이동 예시는 377 B다. 애니메이션 관측을 더한 막대는 기본 막대 대비 298 B 늘었다. 각각 다른 빌드에서 측정했으며 합산 추정치로 사용하지 않는다.

## 후속 작업 — 원본과 교차 검증한 결과 반영

| 단계 | 작업과 완료 기준 |
| --- | --- |
| P0 | 전체 행과 표시 구간을 구별한다. B–D에서 C, 이동 후 D를 읽는다. 같은 이벤트에서 선택과 숨김을 두 번 바꾸거나 구간을 두 번 이동한 결과가 개별 조작과 같다. |
| P1 | 복수·조건부 자식을 허용한다. 대체 정보가 추가될 때 그래프 초점을 보존한다. 퍼널은 각 단계, 이중 링과 거품은 각 계열의 값에 키보드로 접근한다. |
| P2 | 직접 지정한 색을 존중한다. 좌표 기준, 애니메이션 중단과 모션 축소, 크기 소유자 전환을 명세와 스킬에 설명한다. |
| P3 | 선언의 사용 중단 표시를 감지하고 지원 기능·검증 근거를 대시보드에 연결한다. 선택 설치, 실제 브라우저, 동일 빌드의 초기 크기를 대조한다. |

### 후속 확인 결과

- [툴팁](../../design-system/components/chart/chart-tooltip.tsx)은 원본 payload를 우선한다. 복제된 단일 행에는 고유한 rowKey를 사용한다. 전달한 데이터가 목록과 일치하지 않으면 다른 행을 표시하지 않는다. 합산·계층·링크는 resolve를 사용한다. 인덱스만 제공하는 기존 호출은 표시 행을 넘기거나 전체 행과 range를 함께 넘긴다. 인덱스 하나로 확대 시작점을 알아낼 수는 없다.
- [동작 단위 테스트](../../design-system/components/chart/chart-linked.test.tsx)와 브라우저 재현에서 동시 선택은 B·C, 같은 항목 두 번 토글은 빈 선택, x와 y를 숨기면 v만 남고 두 칸 이동하면 C–E가 됐다. 외부 제어 시 요청은 순서대로 전달하며 렌더링할 값은 호출자가 결정한다. [공통 상태 처리](../../design-system/components/chart/chart-update.ts)는 선택 모듈에서만 가져온다.
- [표면과 초점](../../design-system/components/chart/chart-native.test.tsx)은 대체 정보 추가 시 기존 SVG와 탐색 중인 B를 유지했다. 크기 관리자를 교체하면 새 SVG에 초점을 복원하지만 내부 탐색은 A부터 다시 시작했다. 고정할 값은 바깥에 ID로 보관한다. 직접 지정한 눈금색 #ea1177을 기본 테마에서도 확인했다. 축·격자·툴팁별로 기본 스타일을 생략할 수 있다.
- [설치본 테스트](../../packages/dashboard/server/installed.slow.test.ts)는 퍼널 500→375→240→180, 동심원 휴대폰 42%와 55%, 거품 범례에서 달리기를 고른 뒤 3.8→5.4 km를 확인한다. 한국어 대시보드에서 구간을 확대하고 다음으로 이동하면 방문·주문 툴팁이 수요일 21·5에서 목요일 30·8로 함께 바뀌었다.
- [원본 애니메이션 안내](https://recharts.github.io/en-US/guide/animations/)와 같이 모션 축소를 따르려면 auto를 사용한다. 원본과 포터리 모두 빠른 갱신에서 시작과 종료 횟수가 다를 수 있다. 종료 이벤트에 저장·선택 확정을 의존하지 않는다. 범주 역변환은 막대의 중앙을 기준으로 삼고, 좌표계에 맞는 레이아웃 훅을 고른다.

같은 Vite 8.4.1, 잠금 파일, 빈 앱 차감 방식으로 다시 측정했다. 기본 막대의 초기 gzip JS는 107,488→107,715 B(+227 B), 독립 툴팁은 687→826 B(+139 B)다. 범례 2,193 B, 계산 예시 78 B, 기본·확장 Sparkline 611 B와 1,820 B는 동일하다. 모든 예시를 스캔한 공통 CSS는 30,206→30,248 B다. 선택 설치 시 레지스트리 파일 수와 실제 번들 비용은 별개다.

후속 검사에서 디자인 시스템 30개, 설치·대시보드·스킬 관련 48개, 설치본 브라우저 3개 테스트가 통과했다. 차트 44개 예시의 443회 검사에서 오류와 경고가 없었다. 원본 대조 애니메이션 12조건은 최종 도형의 위치와 크기가 일치했다. 화면 검사는 Chromium 기반으로 실행했다. 전체 기기·모든 중간 프레임이나 모든 조합에 대한 보증은 아니다.

## 최초 적용 결과와 확인 범위

| 단계 | 반영한 내용 | 확인한 범위 |
| --- | --- | --- |
| P0 | `responsive`에 원본 설정과 ref를 전달하거나 `false`로 내부 컨테이너를 생략한다. `unstyled`, `keepPlot`, 툴팁의 `resolve`와 대체 표시를 분리했다. | [설치본 대조](../../packages/dashboard/server/installed.slow.test.ts)에서 360px 기준 12종의 보이는 path·rect 수를 같은 원본 구성과 비교했다. 두 링, 방사형, 거품, 구간 막대는 툴팁의 값과 단위도 검사했다. |
| P1 | `NativeLayers`에 패턴·기준 영역·오차·라벨을 조합했다. 척도 범례와 불균등 구간 계산을 따로 제공한다. | [배치 검사](../../packages/dashboard/server/layout.slow.test.ts)에서 설정한 범례 위치와 좁은 화면에서 관측한 위치, 하단 값 목록을 구별했다. 정보 존재 여부만으로 데이터 동등성을 판정하지 않는다. |
| P2 | 일시 강조, 복수 선택, 계층 이동, 구간 제어를 분리했다. | `LinkedBrush`의 확대·이동·초기화에서 두 차트의 항목 수가 5→3→3→5로 유지된다. 동기화하는 차트에는 전체 데이터를 주고 별도 목록에만 구간을 적용한다. `FolderMap`과 `FolderRings`는 키보드로 진입·복귀하며 초점을 복원한다. |
| P3 | [예시](../../design-system/components/chart/chart.stories.tsx) 14개를 추가해 총 44개로 늘렸다. 게이지부터 달력 히트맵까지 응용 10종을 포함한다. | 통계·시세 예시는 준비된 값의 시각화 범위를 보여 준다. 내보내기·인쇄·고밀도 표본 추출은 데이터 형식과 필요한 정밀도에 따라 호출자가 선택한다. 공통 의존성은 추가하지 않았다. |
| P4 | [선택 모듈 16개](../../design-system/components/chart/registry-item.json)에 독립 설치 경로를 추가했다. | [설치 테스트](../../packages/cli/src/add.test.ts)에서 새 프로젝트, 이후 기본 차트 추가, 기존 모듈과 사용자 수정본 보호를 확인했다. 기존 `--with` 사용법도 유지한다. |

새 프로젝트에서 계산만 쓰려면 `pottery add chart --with only:parts,flow,hierarchy`, UI만 쓰려면 `pottery add chart --with only:legend,tooltip`으로 설치한다. `only:`는 이미 설치한 엔진을 제거하지 않는다. 조합 방법은 [명세](../../design-system/components/chart/spec.md)와 [스킬 참고 문서](../../skills/pottery-build/references/charts.md)에 정리했다.

차트 예시 44개에 기본 10조건과 태그별 3회를 적용했다. 총 443회에서 자동 검사 오류와 경고는 없었다. 기본 조건에는 실제 브라우저 200% 확대, 320px, 360px·768px 터치, 한국어, 가상 번역, 다크 모드, 높은 대비, 모션 축소가 포함된다. 추가 조건은 밀도 2회와 키보드 흐름 1회다. 자동 검사와 별도로 대표 화면의 정보 배치와 상호작용을 확인했다. 전체 제품이나 모든 차트의 키보드 흐름에 같은 결과를 적용하지 않는다.

### 공개 API 대조

잠금 파일과 소비자 설치본은 모두 3.11.3이다. [개발용 대조 도구](../../design-system/scripts/recharts-api.mjs)로 런타임 110개를 원본 직접 사용 101개, 호출자 구성 5개, 사용 중단 예정 4개로 분류했다. 타입 전용 내보내기 197개를 별도로 수집했다. 고급 차트 팩토리는 소비자가 원본에서 직접 가져와 데이터 타입에 맞게 생성한다. 전역 `Global` 설정을 포터리가 바꾸지 않는다. 신규 코드에서 `Cell`과 `Customized`는 가능한 경우 사용자 도형과 직접 자식으로 대체한다. `CartesianAxis`는 `XAxis`와 `YAxis`로, `useChartLayout`과 타입 `LayoutType`은 좌표계별 훅과 타입으로 대체한다.

업그레이드 직전 `node design-system/scripts/recharts-api.mjs > before.json`으로 기록한다. 업그레이드 뒤 `node design-system/scripts/recharts-api.mjs before.json > after.json`으로 이름, 타입 목록과 선언 모듈의 변경을 찾는다. 일반 빌드나 화면에 포함하지 않는다. `coverage`의 검사 링크는 해당 테스트의 단언 범위에만 적용된다. 선언 파일의 속성 후보는 상속 타입 전체를 포함하지 않는다. 후속 실험에서 공개 훅 26개를 호출하고 대표 이벤트와 애니메이션을 비교했다. 각 차트에 적용 가능한 모든 조합을 전수 검사하지는 않았다.

### 최초 번들 측정

[측정 스크립트](../../design-system/scripts/performance/source.mjs)로 같은 빈 앱의 초기 gzip JS 67,573 B를 뺐다. 아래는 각각 별도로 빌드한 값으로 모듈을 같이 사용할 때의 합산값과 다를 수 있다. CSS는 빈 앱을 포함해 모두 30,206 B였다.

| 구성 | 이전 | 이번 | 차이 |
| --- | ---: | ---: | ---: |
| 원본 반응형 막대 | — | 97,679 B | — |
| 포터리 기본 막대 | 107,459 B | 107,488 B | +29 B |
| 독립 범례 | 2,177 B | 2,193 B | +16 B |
| 독립 툴팁 | — | 687 B | — |
| 부분 계산 예시 | — | 78 B | — |
| 기본 Sparkline | 611 B | 611 B | 0 B |
| 영역·극값·탐색 Sparkline | 1,820 B | 1,820 B | 0 B |

기본 막대와 원본의 차이는 9,809 B다. 포터리 기본 막대에는 대체 정보 펼침과 테마를 포함한 공통 컨테이너가 들어간다. 이 수치는 이번 변경 증가분과 구분한다.

## 완료의 정의

1. 설치된 3.11.3의 패키지 루트에서 확인한 런타임 항목 110개를 아래에 분류했다. 구현 시 타입 전용 export, 컴포넌트별 속성, 이벤트, 자식 조합, 훅의 적용 범위를 추가로 대조한다. 항목 개수를 기능 완성률로 쓰지 않는다.
2. 각 기능에 **원본 직접 사용 / 포터리 선택 기능 / 호출자 구성 / 원본 제약 / 사용 중단 예정** 중 경로를 기록한다. 검증 상태는 별도로 **확인 / 차이 발견 / 미확인**으로 남긴다. 공식 지원 범위에서 포터리가 가로막는 동작과 미분류 항목이 없어야 한다. 원본에서 재현되는 제약은 우회 방법과 함께 공개한다.
3. 직접 경로에서는 사용자가 `recharts`에서 차트와 자식을 가져온다. 포터리는 원본 props, ref, 콜백, 사용자 도형, 타입 추론, 테마와 이벤트를 유지한다. 모든 차트를 한 파일에서 불러오는 런타임 분기나 원본 속성을 복제한 거대 옵션 객체는 만들지 않는다.
4. 공통 기능은 기존 import와 기본 사용법을 유지하면서 하나씩 선택한다. 원본 Tooltip과 포터리 범례, 포터리 툴팁과 원본 Legend, 두 기능을 모두 빼고 직접 라벨만 쓰는 세 구성도 성립해야 한다.
5. 동일 데이터의 도형, 값, 툴팁, 범례, 선택 상세, 표가 같은 항목과 단위를 가리킨다. 시각적 변형은 허용하며 자동 판정은 증명 가능한 동작 오류에 한정한다.

## P0 — 원본 호환성과 실제 오류부터 해결

### P0.1 기준선과 차이 기록

- [설치 명세](../../design-system/components/chart/registry-item.json)의 범위는 `^3.11.3`이다. 현재 잠금 버전과 실제 설치 버전을 결과에 남긴다. 정식 [API](https://recharts.github.io/en-US/api/)와 설치된 공개 타입을 사용하고, 충돌하면 해당 버전에서 재현한 결과를 표시한다.
- 개발용 비교 예제에서 동일한 데이터·크기·언어로 원본과 포터리를 각각 렌더링한다. 기존 12종 예제를 재사용하고 표시 수치, 콜백 대상, 선택 키, 키보드 경로, 사용자 지정 스타일을 비교한다. 픽셀 일치를 요구하지 않는다.
- 버전 변경 시에만 공개 export 및 관련 props의 추가·삭제·타입 변경을 대조하고 영향받는 항목의 검증 상태를 갱신한다. 내부 파일 경로, 비공개 상태, 특정 DOM 클래스에 데이터 해석을 의존시키지 않는다.

### P0.2 크기와 스타일 결정권

- [ChartContainer](../../design-system/components/chart/chart.tsx)의 기존 100% 너비, 기본 240px 높이, 접근 가능한 이름과 대체 정보는 유지한다. 내부 [ResponsiveContainer](https://recharts.github.io/en-US/api/ResponsiveContainer/)의 공개 타입에서 children을 제외한 설정 전달 경로를 제공한다. 너비·높이·aspect·min/max·초기 크기·debounce·onResize와 ref를 포함한다.
- 제안 인터페이스는 기본 반응형, 원본 컨테이너 설정 제공, 내부 컨테이너 생략의 세 경로다. 생략 시 사용자가 고정 크기나 차트 자체의 [반응형 설정](https://recharts.github.io/en-US/guide/sizes/)을 사용할 수 있다. 동일 크기를 서로 다른 곳에서 관측하지 않는다. 명시적 설정, 기존 height, 기본값 순으로 우선한다.
- 현재 강제 색상과 14rem 미만 그래프 숨김 동작을 점검한다. 기본 테마를 유지하되 사용자 테마·직접 축 스타일·작은 화면의 대체 방식 선택이 가능해야 한다. 대체 정보 없이 그래프를 숨기지 않는다.
- 완료 기준은 동적 크기 변경, 숨김 탭 재표시, 초기 렌더, 좁은 컨테이너, 사용자 테마에서 원본 대비 추가 잘림·중복 이벤트·스타일 덮어쓰기가 없는 것이다.

### P0.3 원본 데이터와 공통 표시 연결

- [ChartTooltip](../../design-system/components/chart/chart-tooltip.tsx)의 기존 행 배열 경로는 유지한다. [원본 Tooltip](https://recharts.github.io/en-US/api/Tooltip/)의 공개 content 인자로부터 항목을 직접 전달하거나 호출자 해석 함수를 주입할 수 있게 한다. 축, 개별 도형, 계층, 노드·링크를 구분한다. 문자열 경로를 숫자로 변환하거나 내부 인덱스 문자열을 직접 분해하지 않는다.
- [chartValue](../../design-system/components/chart/chart-series.ts)와 [ChartValues](../../design-system/components/chart/chart-values.tsx)는 기존 숫자 포맷을 유지한다. 선택적으로 값 접근자, 구간·단위·비율·증감·분자와 분모·사용자 렌더링을 지원한다. 숫자 0, 결측, 빈 합계, 역전된 구간을 구분한다. 포맷된 화면 문자열을 계산에 재사용하지 않는다.
- 식별자는 행 키, 계열 키, 축 ID, 계층 경로 또는 링크 ID를 필요한 만큼 사용한다. 같은 이름의 항목, 같은 두 노드 사이의 복수 링크, 정렬·필터·구간 변경 뒤에도 다른 값을 표시하지 않는다. 해석이 불가능할 때는 명시적인 원본 콘텐츠나 대체 정보로 돌아간다.
- 회귀 예제는 RadialProgress의 숫자 인덱스와 progress를 장르·달성률로, DoubleRing을 기간·항목·비율로, BubbleQuadrants를 계열·시간·거리·횟수로 표시한다. RangeBars와 ForecastBand는 양 끝값과 단위를 보존한다. 한국어와 영어로 확인한다.

### P0.4 접근 경로와 관측 정확도

- FunnelStages의 첫 단계 고정, FlowLinks의 키보드 툴팁 부재, DoubleRing과 BubbleQuadrants의 일부 계열 탐색, StorageTreemap과 SunburstLevels의 그래프 초점 부재를 원본 대조군과 비교한다. 탐색 가능한 목록·표·범례가 같은 값과 액션을 제공한다면 중복 초점을 추가하지 않는다. 보기 전용 수치와 선택·이동 가능한 액션을 구분한다.
- [검사기](../../packages/dashboard/runtime/inspect.js)에는 설정상 범례 위치와 현재 배치를 따로 기록한다. 실제 위치는 컨테이너 크기 변경 뒤 갱신한다. 직접 라벨, 값이 있는 범례, 하단 목록, 표를 선언하거나 탐지할 수 있게 한다. 포착한 정보의 존재와 전체 데이터 동등성 판단을 구분한다.
- 완료 기준은 880px 우측 범례가 360px에서 아래로 이동할 때 검사기에도 두 값이 정확히 보이고, 생키 하단 목록과 트리맵 수치 범례가 인식되는 것이다. 알 수 없는 사용자 UI는 미확인 상태로 둔다.

## P1 — 독립적인 표현과 정보 배치

기존 [ChartFrame](../../design-system/components/chart/chart-frame.tsx)과 [ChartLegend](../../design-system/components/chart/chart-legend.tsx)의 슬롯부터 사용한다. 단순 원본 옵션은 예제로 설명한다. 여러 유형에서 반복되는 계산과 동작만 선택 모듈 후보로 둔다.

| 작업 | 선택 가능한 조합 | 완료 기준 |
| --- | --- | --- |
| 축·눈금 | 범주, 시간, 숫자, 로그, 역방향, 이중 축, 긴 레이블과 직접 눈금 | 도형과 해당 축의 단위가 일치한다. 비교 막대의 0 기준과 추세선의 확대 범위를 구분한다. |
| 라벨·주석 | Label, LabelList, ReferenceLine, ReferenceArea, ReferenceDot, ErrorBar, 사용자 좌표 훅 | 끝점, 합계, 목표, 예측, 사건 설명이 크기·축 변경 뒤에도 올바른 값에 붙는다. |
| 범례와 색상 | 기존 범례, 직접 라벨, 크기·연속값·임계 구간 범례, 패턴·색상·마커 | 재정렬·숨김 뒤 동일 항목의 표시가 유지된다. 범례의 기호와 실제 도형이 일치한다. |
| 정보 배치 | 제목·기간·단위, KPI·비교 기준, 도구, 선택 상세, 출처·갱신일 | 제목만 있는 차트, 그래프만 있는 구성, 측면 값 목록, 하단 상세, 표 연동을 별도로 사용할 수 있다. |
| 테마 | Recharts 원본 테마, 포터리 토큰, 사용자 스타일, 패턴, 그라데이션 | 여러 그래프를 같이 그려도 SVG 정의가 충돌하지 않는다. 좁은 폭과 어두운 테마에서 정보를 구분한다. |

배치 예시로 추세는 끝점과 단위, 구성비는 합계와 항목별 값, 탐색은 구간과 선택 상세, 계층은 경로와 상위 대비 비율을 우선해 본다. 출처와 갱신일은 실제 값이 있을 때만 보여 준다. 카드, 색상, 범례 위치와 업종을 고정하지 않는다.

## P2 — 상호작용과 데이터 갱신

1. [표시 여부](../../design-system/components/chart/chart-visibility.ts), [선택](../../design-system/components/chart/chart-selection.ts), [구간](../../design-system/components/chart/chart-range.ts)과 일시적 강조, 툴팁 열림을 분리한다. 단일·복수 선택, 외부 제어, 포커스와 터치, 해제·복원 정책을 개별 선택한다.
2. 원본이 지원하는 조합은 syncId와 syncMethod를 우선한다. 길이·간격이 다른 시계열은 도메인 키 매칭과 일치하지 않을 때의 정책을 명시한다. 제어 상태와 네이티브 동기화가 서로 중복 갱신하지 않게 한다.
3. Brush의 양 끝 인덱스와 기존 구간 훅의 끝 제외 슬라이스를 변환한다. 확대·이동·초기화·표 선택을 따로 조합한다. 복수 선택이나 드래그 영역 선택은 별도 기능으로 분류하고 버튼·목록으로도 같은 결과에 접근할 수 있게 한다.
4. 갱신, 정렬, 데이터 삭제, 실시간 추가, 모션 축소에서 선택과 포커스가 엉뚱한 지점으로 옮겨가지 않는지 확인한다. 기본 애니메이션을 사용자 선택 없이 일괄 변경하지 않는다.
5. 링크의 출발·도착별 강조, 계층 진입·상위 복귀, 경로 표시를 각각 선택하게 한다. Treemap의 원본 계층 탐색과 Sunburst의 호출자 데이터 교체를 구분한다.

## P3 — 12종별 조합 검증과 확장 예시

아래 표의 첫 번째 열은 현재 [구성 예시](../../design-system/components/chart/chart.stories.tsx)를 가리킨다. 앞 단계에서 고친 기능을 같은 예제에서 재확인하고 부족한 경계만 추가한다. 축과 항목은 설치된 3.11.3의 기본 Tooltip이 허용하는 모드다. 원본이 허용하지 않는 모드는 명시적인 사용자 구현으로 구분한다.

| 유형과 대표 예제 | 모드 | 추가로 확인할 세부 기능 | 유형별 완료 조건 |
| --- | --- | --- | --- |
| LineChart · LinkedTemperatures | 축 | 곡선, 점, 결측, 오차, 시계열, 동기화 | 다른 간격·중복 라벨에서도 같은 시간의 표와 툴팁이 일치한다. |
| BarChart · RangeBars | 축·항목 | 가로 그룹, 부호 누적, 배경, 최소 크기, 모서리, 구간·합계 라벨 | 막대 하나와 축 전체를 구별하고 합계·0·구간 양 끝이 맞는다. |
| AreaChart · PercentArea | 축 | baseValue, 누적 방식, 결측, 그라데이션, 범위 | 0인 합계와 결측을 왜곡하지 않고 누적과 범위의 의미를 구분한다. |
| ComposedChart · ForecastBand | 축 | 두 축, 도형 순서, 혼합 단위, 실측·예측·신뢰대 | 같은 X에서 단위와 예측 구간을 분리하고 선택한 축을 정확히 따른다. |
| PieChart · DoubleRing | 항목 | 반원, 동심원, 간격, 최소각, 중앙값, 외부 라벨 | 같은 항목의 기간을 구분한다. 작은 조각도 실제 비율을 읽을 수 있다. |
| ScatterChart · BubbleQuadrants | 항목 | XYZ, 크기 범례, 사용자 심볼, 추세선, 오차, 영역 선택 | 계열별 같은 인덱스를 혼동하지 않고 각 축과 크기 단위를 전달한다. |
| RadarChart · RadarProfiles | 축 | 각도·반지름축, 다각형과 원형 격자, 눈금, 범위 | 축별 척도와 계열을 비교할 수 있고 긴 항목명이 잘리지 않는다. |
| RadialBarChart · RadialProgress | 축·항목 | 방향, 트랙, 각도, 목표, 중앙 요약 | 안팎 순서가 바뀌어도 장르와 수치가 일치하고 내부 필드명이 노출되지 않는다. |
| FunnelChart · FunnelStages | 항목 | 정방향·역방향, 마지막 도형, 라벨, 단계 선택 | 전체 대비·직전 대비·이탈량을 구별한다. 분모 0과 단계별 키보드 경로를 확인한다. |
| Treemap · StorageTreemap | 항목 | nest, 여백, 콘텐츠, 경로, 상위 복귀 | 동명 하위 항목을 구분하며 복귀 시 해당 상위 항목으로 초점이 돌아온다. |
| Sankey · FlowLinks | 항목 | 정렬, 노드 정렬 기준, 곡률, 맞춤 링크, 경로 강조 | 노드 합과 개별 흐름을 구분하고 동일 출발·도착의 복수 링크를 식별한다. |
| SunburstChart · SunburstLevels | 항목 | 링 간격, 각도, 계층 색상, 중앙 상세, 하위 탐색 | 경로, 상위·전체 대비 비율, 깊이가 다른 가지와 빈 하위 목록을 확인한다. |

### 확장 순서

- 첫 묶음은 게이지·불릿·워터폴·히스토그램이다. 원본 도형과 사용자 계산을 분리하고 목표값, 구간 집계, 누적 시작점의 정확성을 확인한다.
- 다음 묶음은 박스플롯·캔들스틱·간트·롤리팝·스트림그래프·달력 히트맵이다. 기존 ActivityHeatmap과 Sparkline을 재사용할 수 있는지 먼저 본다. 통계·금융 데이터 계산은 제공 범위를 명시한다.
- 내보내기, 이미지·인쇄·표 데이터, 고밀도 표본 추출은 별도 선택 기능의 필요성과 비용을 먼저 측정한다. 지도·네트워크 엔진 도입과 다른 차트 라이브러리의 전 기능 복제는 이번 호환성 완료 조건에서 제외한다.

## P4 — 설치 독립성과 유지 관리

**의존성 경계는 P0에서 정하고 각 기능을 추가할 때 지킨다.** P4에서 빈 프로젝트 설치와 갱신 경로를 종합 확인한다.

- 이전 실측에서 빈 프로젝트의 `chart --with parts`, `flow`, `hierarchy`, `legend`는 기본 Chart를 포함해 Recharts, react-is, Base UI, Lucide를 요청했다. 모듈별 번들 비용과 패키지 설치 비용을 따로 기록한다.
- 순수 계산은 React·Recharts 없는 설치 단위, 독립 범례와 값 표현은 차트 엔진 없는 UI 설치 단위로 제공하는 경로를 설계한다. 기본 Chart는 원본 엔진을 유지한다. 기존 `chart --with …`와 import는 호환하고 공통 소스의 복제와 파일 소유권 충돌을 방지한다.
- 새 프로젝트, 기존 Chart에 기능 추가, 독립 모듈을 먼저 설치한 뒤 Chart 추가, 사용자 수정본이 있는 갱신을 확인한다. 자동 덮어쓰기와 기존 선택 모듈의 의도치 않은 제거를 막는다.
- [성능 측정 스크립트](../../design-system/scripts/performance/source.mjs)로 같은 잠금 파일·빌드 도구·빈 앱 차감 방식에서 비교한다. 앞선 초기 gzip JS는 기본 막대 107,459 B, 독립 범례 2,177 B, 기본 Sparkline 611 B, 확장 예제 1,820 B였다. 새 측정은 원본 단독, 기본 Chart, 선택 기능별 추가분, CSS, 설치 패키지를 구분한다. 비용이 증가하면 유입 경로와 원인을 검토한다. 선택하지 않은 어댑터나 다른 엔진이 기본 번들에 들어오지 않아야 한다.
- Sparkline과 MiniBar는 기존 독립 설치를 유지한다. 표 안에 대량으로 사용하는 경우 Recharts와 탐색 모듈을 자동으로 불러오지 않는다.

## 단계마다 함께 반영할 곳

| 대상 | 반영할 내용 |
| --- | --- |
| [명세](../../design-system/components/chart/spec.md)와 [레지스트리](../../design-system/components/chart/registry-item.json) | Capabilities에 원본 경로·공통 기능·선택 의존성을 구별하고, Verification Cases에 구체적인 실패 조건과 근거를 연결한다. Examples는 응용 사례이며 지원 한계로 해석하지 않는다. 포터리가 내보내지 않는 원본 심볼을 포터리 export로 등록하지 않는다. |
| [영문 스킬](../../skills/pottery-build/references/charts.md) | 설치된 엔진과 공개 API 확인 → 원본 직접 조합 → 필요한 공통 모듈만 선택 → 미지원 시 사용자 구현과 대체 경로 안내 순서로 갱신한다. 템플릿, 임의의 컬러 수 상한, 전수 검사를 강제하지 않는다. |
| [대시보드](../../packages/dashboard/app/ContractPanel.tsx)와 [검사 화면](../../packages/dashboard/app/screens/Inspect.tsx) | 원본 지원과 선택 설치, 적용 가능한 툴팁 모드, 실제 예제, 검증 근거와 미확인을 한국어·영어로 구분한다. 축·단위·기호·배치·동등 정보는 필요한 설명만 수집한다. 원본 레코드와 민감한 값은 수집하지 않는다. |
| [설치본 테스트](../../packages/dashboard/server/installed.slow.test.ts) | 기존 도형 표시 검사에 수치 의미와 상호작용 검증을 추가한다. 원본에서도 같은 제약이 있는지 확인한 뒤 차이를 기록한다. |

## 검증 비용과 진행 순서

- **P0.1 → P0.2 → P0.3 → P0.4 → P1 → P2 → P3 → P4** 순으로 진행한다. 각 단계의 기능, 테스트, 명세, 스킬, 대시보드 변경을 함께 마무리한다. 앞 단계에서 검증한 입력이 같으면 같은 검사를 되풀이하지 않는다.
- 계산만 수정하면 관련 단위 테스트를 사용한다. 단일 예제는 해당 예제만, 공통 표시 변경은 해당 모드와 영향받는 호출자를 확인한다. 공유 컨테이너·엔진 변경 시 12종 대표 비교를 한 번 실행한다. 전체 제품 화면 검사를 매번 추가하지 않는다.
- 브라우저는 변경된 범위에서 마우스·터치·실제 키보드와 초점, 좁은 폭, 실제 브라우저 200% 확대, 필요 언어와 테마를 확인한다. 극한 글자 크기는 별도 관측으로 둔다. 잘못된 값, 접근할 수 없는 유일한 액션, 사라진 필수 정보와 허용 가능한 스타일 차이를 구분한다.
- 기능 완료 시 저장소 [검증 절차](../../CONTRIBUTING.md#finishing-a-feature)에 따라 빌드·관련 타입·테스트·소비자 확인을 실행한다. 결과에 새 검증, 재사용한 근거, 남은 제약과 범위를 기록한다.

## 부록 — 3.11.3 런타임 항목별 작업 배정

소비자 프로젝트에서 패키지 루트의 런타임 이름을 수집한 목록이다. 공개 문서에 없는 항목은 지원 수준부터 판별한다. 아래 배정은 검증 계획이며 110개 모두의 동작을 확인했다는 의미는 아니다.

| 분류 | 단계 | 확인 사항 | 대상 |
| --- | --- | --- | --- |
| 차트 (12) | P0–P3 | 기존 12개 실제 예제로 원본과 비교 | `LineChart`, `BarChart`, `AreaChart`, `ComposedChart`, `PieChart`, `ScatterChart`, `RadarChart`, `RadialBarChart`, `FunnelChart`, `Treemap`, `Sankey`, `SunburstChart` |
| 크기와 표면 (5) | P0 | 크기를 정하는 주체를 하나로 유지하고 사용자 레이어 순서를 보존 | `ResponsiveContainer`, `Surface`, `Layer`, `ZIndexLayer`, `DefaultZIndexes` |
| 툴팁과 범례 (8) | P0–P1 | 원본 콘텐츠와 포터리 렌더러를 서로 교체 | `Tooltip`, `DefaultTooltipContent`, `Legend`, `DefaultLegendContent`, `useActiveTooltipCoordinate`, `useActiveTooltipDataPoints`, `useActiveTooltipLabel`, `useIsTooltipActive` |
| 계열 도형 (9) | P1 | 원본 속성, 데이터 접근자, 이벤트, 사용자 도형 그대로 사용 | `Line`, `Bar`, `BarStack`, `Area`, `Pie`, `Scatter`, `Radar`, `RadialBar`, `Funnel` |
| 축과 격자 (8) | P1 | 여러 축의 ID와 단위 일치, 사용자 눈금 보존 | `CartesianGrid`, `XAxis`, `YAxis`, `ZAxis`, `PolarAngleAxis`, `PolarRadiusAxis`, `PolarGrid`, `getNiceTickValues` |
| 라벨과 주석 (7) | P1 | 구간, 지점, 오차, 직접 라벨의 위치를 데이터와 대조 | `Text`, `Label`, `LabelList`, `ReferenceLine`, `ReferenceArea`, `ReferenceDot`, `ErrorBar` |
| 기본 SVG 도형 (8) | P1 | 사용자 그래픽의 클리핑, 크기 변경, 이벤트 확인 | `Cross`, `Curve`, `Dot`, `Polygon`, `Rectangle`, `Sector`, `Symbols`, `Trapezoid` |
| 테마와 채우기 (13) | P1 | 기본 테마와 사용자 테마의 우선순위, 같은 페이지 내 정의 충돌 확인 | `RechartsThemeProvider`, `useRechartsTheme`, `autoPalette`, `autoTheme`, `darkPalette`, `darkTheme`, `lightPalette`, `lightTheme`, `emptyTheme`, `gradients`, `patterns`, `linearGradient`, `pattern` |
| 크기·배치 훅 (7) | P1 | 도표 안쪽 좌표로 주석과 부가 정보 정렬 | `useChartHeight`, `useChartWidth`, `useMargin`, `useOffset`, `usePlotArea`, `useCartesianChartLayout`, `usePolarChartLayout` |
| 좌표·탐색 (15) | P2 | 축 ID, 역변환, 스냅, 구간 선택과 동기화 | `Brush`, `getRelativeCoordinate`, `useCartesianScale`, `useXAxisDomain`, `useYAxisDomain`, `useXAxisScale`, `useYAxisScale`, `useXAxisInverseScale`, `useYAxisInverseScale`, `useXAxisInverseDataSnapScale`, `useYAxisInverseDataSnapScale`, `useXAxisInverseTickSnapScale`, `useYAxisInverseTickSnapScale`, `useXAxisTicks`, `useYAxisTicks` |
| 애니메이션·데이터 갱신 (9) | P2 | 정렬과 갱신 도중 값의 동일성, 모션 축소, 종료 처리 확인 | `AnimationControllerProvider`, `AreaRevealShape`, `LineDrawShape`, `CSSTransitionAnimation`, `JavascriptAnimation`, `interpolate`, `matchAppend`, `matchByDataKey`, `matchByIndex` |
| 고급 확장 (5) | P3 | 공식 지원 범위 조사 후 직접 사용 예시 또는 제한 기록. 전역 설정은 자동 변경하지 않음 | `createCentricChart`, `createHorizontalChart`, `createRadialChart`, `createVerticalChart`, `Global` |
| 사용 중단 예정 (4) | P0 | 기존 사용자 호환만 확인하고 신규 예제는 대체 경로 안내 | `Cell`, `Customized`, `CartesianAxis`, `useChartLayout` |

## 대조 자료

- [Recharts 예제](https://recharts.github.io/en-US/examples/)와 [Tooltip 모드 설명](https://github.com/recharts/recharts/wiki/Tooltip-event-type-and-shared-prop)을 실제 설치 타입 및 동작과 대조한다.
- [기존 비교 조사](../research/chart-composition.ko.md)에 문서별 관찰 내용과 포터리에 적용할 때의 판단 기준을 정리했다.

### MUI X Charts

| 관련 단계 | 참고 문서 | 검토할 내용 |
| --- | --- | --- |
| P0 | [소개](https://mui.com/x/react-charts/) · [빠른 시작](https://mui.com/x/react-charts/quickstart/) · [전체 예제](https://mui.com/x/react-charts/examples/) | 기본 사용법에서 복합 구성으로 확장하는 과정 |
| P0 | [데이터셋](https://mui.com/x/react-charts/dataset/) · [툴팁](https://mui.com/x/react-charts/tooltip/) · [접근성](https://mui.com/x/react-charts/accessibility/) | 데이터 식별, 축과 항목별 값 표시, 키보드 탐색 |
| P1 | [구성 요소 조합](https://mui.com/x/react-charts/composition/) · [축](https://mui.com/x/react-charts/axis/) · [범례](https://mui.com/x/react-charts/legend/) · [기준선](https://mui.com/x/react-charts/references/) | 그래프 안팎의 정보 배치와 좌표 공유 |
| P2 | [강조와 동기화](https://mui.com/x/react-charts/highlighting/) · [영역 선택](https://mui.com/x/react-charts/brush/) · [확대와 이동](https://mui.com/x/react-charts/zoom-and-pan/) | 차트 간 상태 공유와 독립적인 탐색 |
| P3 | [막대](https://mui.com/x/react-charts/bars/) · [누적](https://mui.com/x/react-charts/stacking/) · [파이](https://mui.com/x/react-charts/pie/) · [산점도](https://mui.com/x/react-charts/scatter/) · [레이더](https://mui.com/x/react-charts/radar/) | 유형별 변형, 라벨, 계열 비교 방식 |
| P3–P4 | [내보내기](https://mui.com/x/react-charts/export/) · [성능](https://mui.com/x/react-charts/performance/) | 선택 기능의 범위와 렌더링 비용 |

### Carbon Design System과 Carbon Charts

| 관련 단계 | 참고 문서 | 검토할 내용 |
| --- | --- | --- |
| P0–P1 | [차트 구조](https://www.carbondesignsystem.com/building-blocks/data-visualization/chart-anatomy) · [축과 라벨](https://www.carbondesignsystem.com/building-blocks/data-visualization/axes-and-labels) | 제목, 단위, 눈금, 결측 구간과 주석의 위치 |
| P1 | [색상 팔레트](https://www.carbondesignsystem.com/building-blocks/data-visualization/color-palettes) · [범례](https://www.carbondesignsystem.com/building-blocks/data-visualization/legends) | 데이터 의미에 따른 색상과 기호, 직접 라벨, 좁은 화면의 범례 배치 |
| P2–P3 | [대시보드](https://www.carbondesignsystem.com/building-blocks/data-visualization/dashboards) · [차트 유형](https://carbondesignsystem.com/data-visualization/chart-types/) | 현황 전달과 탐색 목적에 따른 정보 우선순위와 구성 예시 |
| P0–P2 | [옵션 개요](https://charts.carbondesignsystem.com/options) · [공통 설정](https://charts.carbondesignsystem.com/api/interfaces/basechartoptions) · [축](https://charts.carbondesignsystem.com/api/interfaces/axisoptions) · [범례](https://charts.carbondesignsystem.com/api/interfaces/legendoptions) · [툴팁](https://charts.carbondesignsystem.com/api/interfaces/tooltipoptions) | 디자인 지침이 구현 옵션으로 어떻게 나뉘는지 비교 |

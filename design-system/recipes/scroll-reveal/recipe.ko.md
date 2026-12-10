# 스크롤 등장

첫 화면 아래의 블록이 스크롤해 들어오는 동안 떠오르며 나타나고 그대로 머문다. 뷰 타임라인 위의 CSS 규칙
하나다. 스크립트도 리스너도 없고, 요소 자신의 스타일에는 숨김이 없다.

## 동작 방식

`animation-timeline: view()`가 `from`이 `opacity: var(--motion-reveal-opacity)`와
`translate: 0 var(--motion-offset-reveal)`인 키프레임을 움직인다. `to`는 없다. 끝 상태는 요소 자신의 스타일이다.

- **키프레임에서만 숨긴다.** `animation-timeline`을 지원하지 않거나(규칙이 `@supports` 안에 있다), 타임라인이
  비활성이거나, 인쇄할 때는 요소가 쓴 그대로 보인다.
- **화면에 다 들어오면 다 보인다.** `animation-range`는 요소가 스크롤 영역에 완전히 들어오는 `entry 100%` 안에서
  끝난다. Tab이 버튼을 겨우 보일 만큼 스크롤해도 그 카드는 불투명하다. 키가 큰 블록은 스크롤 영역의 40%만큼
  들어오면 끝나고(`entry min(100%, 40svh)`), 그 앞의 `entry 100%`는 그 자리의 `min()`을 거부하는 엔진용이다.
- **순서와 Firefox.** shorthand가 타임라인을 초기화하므로 `animation` shorthand를 먼저, `animation-timeline`을
  뒤에 쓴다. shorthand의 `1ms`는 스크롤 타임라인에서도 0초 애니메이션을 건너뛰는 Firefox를 위한 것이다.
- 이징은 `linear`다. 읽는 사람의 스크롤이 시계다. `opacity`와 `translate`만 애니메이션한다.

## Props

| Prop | 값 | 기본값 | 하는 일 |
| --- | --- | --- | --- |
| `as` | `div`, `section`, `article`, `li`, `figure`, `aside` | `div` | 그릴 요소 |
| `className` 등 | | | HTML 요소가 받는 모든 것 |

## 동작

| 조건 | 일어나는 일 |
| --- | --- |
| `animation-timeline` 미지원 | 애니메이션이 없다. 블록이 제자리에 보인다 |
| 동작 줄이기 | 토큰이 `opacity: 1`과 `0px`이 된다. 애니메이션은 붙어 있지만 아무것도 바꾸지 않는다 |
| 키보드 포커스나 앵커 이동 | 블록이 화면에 다 들어오므로 다 보인다 |
| 인쇄 | 애니메이션이 없다 |
| 로드할 때 이미 화면 안 | 진행도만큼 보이고, 다 들어와 있으면 다 보인다 |

## 쓰는 곳

- 마케팅 페이지 첫 화면 아래의 기능 카드, 후기, 그림.
- 블록마다 한 번. 목록이나 표의 줄마다 쓰지 않는다.

## 쓰지 않을 때

- 첫 화면의 제목, 리드 문단, 주 행동. 누가 스크롤하기 전에 페이지가 하는 말이다.
- 앱 화면(대시보드, 폼, 표, 설정)과 하루에도 여러 번 훑는 줄(M1).
- 같은 요소의 `opacity`나 `translate`에 `transition`을 함께 걸거나 `opacity-0` 클래스를 줄 때. 타임라인이 돌지
  않는 곳에서 블록이 숨는다.
- 스크롤되지 않는 `overflow: hidden` 래퍼 안. `view()`는 가장 가까운 스크롤 컨테이너에 붙는다. 넘침을 자르려면
  `overflow: clip`을 쓴다.

## 메타데이터

`surface: marketing`, `weight: light`, `loops: false`, `scroll: true`, `needs: []`.

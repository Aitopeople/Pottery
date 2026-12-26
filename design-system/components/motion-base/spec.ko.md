# 모션 베이스

모든 모션 레시피(`design-system/recipes/README.md`)의 바탕이다. 동작 줄이기 여부, 스스로 움직이는 요소를
지금 재생할지, 일시정지 컨트롤, 레시피가 읽는 모션 토큰, 스프링 타이밍을 제공한다. `registry:lib` 항목으로
`src/lib/motion.ts`에 설치되고 `@/lib/motion`으로 가져온다. npm 의존성은 없다.

## 사용

- 레시피와 효과를 쓰는 섹션 안에서 쓴다: 스크롤 등장, 마키, 포인터 조명 카드, 씬. 동작 줄이기는
  `useReducedMotionPreference`로 읽고, 반복 애니메이션은 `usePlayback`으로 멈추고, 5초 넘게 스스로
  움직이는 것 옆에는 `<PauseToggle>`을 둔다.
- 코어 컴포넌트에는 쓰지 않는다. 코어 컴포넌트는 Base UI 데이터 속성과 모션 토큰으로 CSS 애니메이션을
  하고, 토큰이 이미 동작 줄이기에서 대체값으로 바뀐다. 훅을 쓰면 렌더만 늘어난다.
- 레시피에서 `matchMedia("(prefers-reduced-motion: reduce)")`를 직접 읽지 않는다. 제품과 대시보드
  미리보기가 설정하는 `data-motion="reduce"`를 놓친다.

## 내보내는 것

| 이름 | 하는 일 |
| --- | --- |
| `useReducedMotionPreference(ref?)` | `prefers-reduced-motion: reduce`이거나, `ref` 요소·조상·`<body>`·`<html>`에 `data-motion="reduce"`가 있으면 true. `ref`가 없으면 페이지 전체를 읽는다. `useSyncExternalStore`로 구독한다 |
| `readReducedMotion(el?)` | 같은 판단을 React 밖(이벤트 핸들러, effect)에서 한 번 한다 |
| `useFinePointerPosition(ref, apply)` | 정밀 포인터가 머무는 동안 입력·스크롤·크기 변경을 프레임당 한 번씩 읽는다. 콜백은 요소와 로컬 CSS 픽셀 좌표 및 크기를 받는다. 추적 종료 시 좌표는 `null`이다. 텍스트와 컨트롤은 움직이지 않는다. |
| `usePlayback(ref, { paused?, rootMargin? })` | 요소가 화면 안에 있고(IntersectionObserver), 탭이 보이고, 동작 줄이기가 아니고, `paused`가 아니면 true |
| `<PauseToggle>`, `pauseLabels` | 하나뿐인 일시정지 컨트롤(일시정지 컨트롤 참고) |
| `spring.gentle`, `spring.snappy` | Motion의 `transition` 형태로 쓴 스프링 타이밍 |
| `instant` | `{ duration: 0 }`. 동작 줄이기에서 스프링이 바뀌는 값 |
| `springFor(name, reduced)`, `useSpring(name, ref?)` | 스프링, 동작 줄이기에서는 `instant` |

## 동작 줄이기

- **읽는 곳**: `prefers-reduced-motion: reduce` 미디어 쿼리, 그리고 요소 자신·조상·`<html>`의
  `data-motion="reduce"`. 값이 `reduce`일 때만 인정한다. 모션 토큰 CSS와 효과 런타임도 같은 곳을 읽으므로
  훅, 토큰, 캔버스의 판단이 어긋나지 않는다.
- **구독**: 페이지의 모든 훅이 미디어 쿼리 리스너 하나와 `<html>`에 붙인 `MutationObserver` 하나(하위
  트리, `attributeFilter: ["data-motion"]`)를 함께 쓴다. 첫 구독자가 만들고 마지막 구독자가 없앤다. `ref`가
  있으면 요소가 붙은 뒤 값을 한 번 더 읽는다.
- **서버와 하이드레이션**: 서버 스냅숏은 `true`다. 서버 HTML이 최종 상태가 되고(내용 먼저), 하이드레이션
  렌더도 그와 같다. 하이드레이션 뒤에 실제 값을 받는다. 레시피는 그때 모션을 더하고, 그 전에 내용을
  숨기지 않는다.
- **알려진 한계**: `data-motion` 속성을 바꾸지 않고 요소를 `data-motion="reduce"` 하위 트리로 옮기면 다음
  변경까지 알아채지 못한다. 요소를 옮기지 말고 속성을 바꾼다.

## 재생

- `usePlayback`은 서버에서, 그리고 요소가 처음 보일 때까지 false다. false가 되면 레시피는 반복을 멈추고
  마지막 프레임을 유지한다. 처음으로 되돌리지 않는다.
- `<PauseToggle pressed onPressedChange>`와 `usePlayback(ref, { paused })`에 같은 상태를 연결한다.
  복귀할 때도 사용자의 선택을 유지하려면 화면을 떠나도 남는 상위 컴포넌트에 장면별로 보관하고 반복을
  시작하기 전에 복원한다. 훅은 선택을 저장하지 않는다. 버튼은 본문이나 고정 버튼과 겹치지 않게 둔다.
- WebGL을 쓸 수 없거나 동작 줄이기가 켜져도 캔버스 없이 본문과 링크를 쓸 수 있게 한다. 재생할 수 없는
  장면의 버튼은 숨긴다. 화면을 떠난 뒤에 비동기 로딩이 끝나는 경우에도 이벤트 리스너와 GPU 자원을 해제한다.
- IntersectionObserver가 없으면 화면 안에 있는 것으로 본다. 나머지 세 조건은 그대로 적용한다.

## 일시정지 컨트롤

`<PauseToggle>`은 여기 있다(`pause-toggle.tsx`, `@/lib/pause-toggle`로 설치). `<EffectCanvas>`도 모션
기반에서 가져다 쓰므로, 레시피와 효과 캔버스가 같은 모양과 같은 문구의 컨트롤 하나를 쓴다. Base UI Toggle에
`aria-pressed`가 있고, 이름은 두 상태 모두 "Pause animation" / "애니메이션 일시정지", 일시정지 중 툴팁은
"Play animation" / "애니메이션 재생"이다. 효과 런타임이 모션 기반에 의존하고 그 반대는 아니므로, 스크롤
등장만 하는 레시피는 WebGL 코드를 설치하지 않는다.

## 토큰

`tokens/definitions.json`의 다른 모션 토큰 옆에 추가했다. 모두 동작 줄이기 값이 있어서 토큰 빌드가
`prefers-reduced-motion` 블록과 `[data-motion="reduce"]` 아래에 쓴다.

| 토큰 | 값 | 동작 줄이기 | 용도 |
| --- | --- | --- | --- |
| `--motion-offset-reveal` | 24px | 0px | 스크롤 등장 요소가 제자리로 올라오는 거리 |
| `--motion-reveal-opacity` | 0 | 1 | 등장이 시작하는 불투명도. 동작 줄이기에서 1이므로 내용을 가리지 않는다 |
| `--motion-parallax` | 1 | 0 | 장식용 패럴랙스 레이어 속도에 곱하는 배율 |
| `--motion-magnet` | 6px | 0px | 자석 효과 요소가 포인터를 따라가는 최대 거리 |
| `--motion-tilt` | 6 | 0 | 틸트 카드가 기우는 최대 각도(도): `calc(var(--motion-tilt) * 1deg)` |

`--motion-reveal-opacity`의 대체값이 0이 아니라 1인 이유: 시작 불투명도이므로 "움직임 없음"을 뜻하는 값은
최종값이다.

## 스프링

| 이름 | 형태 | 용도 |
| --- | --- | --- |
| `spring.gentle` | `{ type: "spring", visualDuration: 0.5, bounce: 0.15 }` | 등장 요소나 카드가 제자리에 안착할 때 |
| `spring.snappy` | `{ type: "spring", visualDuration: 0.25, bounce: 0.1 }` | 포인터를 따라갈 때: 자석, 틸트 |

CSS 토큰이 아니라 상수다. 스프링은 Motion의 물리 설정이라 스타일시트가 쓸 수 있는 값이 아니다.
`useSpring`과 `springFor`는 동작 줄이기에서 `instant`를 돌려준다. `PotteryMotionConfig` 아래에서는 Motion도
변형 애니메이션을 스스로 건너뛴다.

## 여기에 없는 것

`<PotteryMotionConfig>`(`useReducedMotionPreference`의 값을 `reducedMotion`으로 넘기는 Motion의
`MotionConfig`)는 `motion` 패키지가 필요한데 베이스에는 npm 의존성이 없다. Motion이 필요한 첫 레시피와 함께
그 레시피 항목(`needs: ["motion"]`)으로 나가고, 두 번째 레시피가 필요로 할 때 공용 항목으로 옮긴다.

## 접근성

- 동작 줄이기는 느린 애니메이션이 아니라 레이아웃이다. `usePlayback`은 false, 스프링은 즉시 끝나고,
  레시피는 최종 상태를 그린다.
- 5초 넘게 스스로 움직이는 것은 `<PauseToggle>`을 보여 준다(WCAG 2.2.2). 키보드: `Enter`와 `Space`로
  바꾸고, 상태는 `aria-pressed`가 전한다.

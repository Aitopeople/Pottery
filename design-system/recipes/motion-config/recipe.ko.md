# 모션 설정

`PotteryMotionConfig`는 모션 바탕의 동작 줄이기 설정을 `reducedMotion`으로 넘기는 Motion의 `MotionConfig`다.
Motion으로 움직이는 레시피(`split-text`, `number-roll`, `motion-highlight`)는 모두 이 아래에서 그리며, 직접 쓰는
Motion 코드도 이 아래에 둔다.

## 동작 방식

`useReducedMotionPreference(scope)`가 `prefers-reduced-motion: reduce`와 `scope` 요소, 그 조상, `<html>`의
`data-motion="reduce"`를 읽는다. 참이면 Motion에 `"always"`를, 거짓이면 `"never"`를 넘긴다. `"user"`를 쓰지
않는 이유는 Motion이 미디어 쿼리만 읽고, 대시보드 미리보기와 제품이 거는 `data-motion`을 놓치기 때문이다.
`"always"`에서 Motion은 transform과 레이아웃 애니메이션을 스스로 건너뛴다. 불투명도와 색은 계속 바뀌므로
그것은 레시피가 같은 훅으로 정한다.

서버와 하이드레이션 렌더에서 훅은 "줄임"을 돌려준다. 그래서 첫 HTML이 최종 상태다.

## Props

| Prop | 값 | 기본값 | 하는 일 |
| --- | --- | --- | --- |
| `scope` | ref | | `<html>` 말고 `data-motion`을 읽을 요소. 레시피는 자기 루트를 넘긴다 |
| `transition`, `nonce` 등 | | | `reducedMotion`을 뺀 `MotionConfig`의 나머지 props |

## 동작

| 조건 | 일어나는 일 |
| --- | --- |
| 동작 줄이기(시스템 또는 `data-motion="reduce"`) | `reducedMotion="always"`: transform과 레이아웃 애니메이션이 곧바로 끝난다 |
| 페이지를 연 채로 `data-motion`이 바뀜 | 새 값으로 다시 그린다 |
| 서버와 하이드레이션 렌더 | 줄인 것으로 본다. 페이지가 반응하기 전에는 아무것도 움직이지 않는다 |

## 쓰는 곳

- Pottery 프로젝트의 모든 Motion 코드 바깥. Motion 레시피는 이미 자기 것을 그린다. 레이아웃에 하나 더 두어도
  되며, Drift의 `motion-config-reduced`가 이것을 찾는다.

## 쓰지 않을 때

- Motion을 쓰지 않을 때. CSS 레시피와 코어 컴포넌트는 모션 토큰을 읽고, 토큰은 동작 줄이기에서 이미 꺼진다.
- 모션을 강제로 켜려고(`reducedMotion="never"`를 직접) 할 때. 동작 줄이기는 읽는 사람의 선택이다.

## 메타데이터

`surface: app`, `weight: light`, `loops: false`, `needs: ["motion"]`.

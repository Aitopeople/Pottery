# 페이지 전환

앱의 다른 페이지로 옮기면 이전 페이지가 흐려지며 사라지고 새 페이지가 몇 픽셀 떠오르며 나타나고, 포커스가 새
페이지의 제목으로 간다. 브라우저의 View Transitions를 React 19.3의 `<ViewTransition>`으로 쓰고, 이전 React와
React 밖의 페이지 변경을 위한 헬퍼가 있다.

## 동작 방식

`<RouteTransition routeKey>`는 레이아웃에서 라우트 내용을 감싼다. 라우트를 키로 한 React의
`<ViewTransition>`을 `enter="pottery-route-in"`, `exit="pottery-route-out"`, `default="none"`으로 `div` 하나에
씌운다. 트랜지션 안에서 키가 바뀌면 React가 스냅숏을 찍고 페이지를 바꾼 뒤 두 뷰 전환 클래스를 애니메이션한다.
화면의 다른 것은 끼지 않는다.

- **트랜지션 안에서만.** React는 `startTransition`, Action, `useDeferredValue`, Suspense 표시 안의 갱신에만 뷰
  전환을 돌린다. React 트랜지션을 쓰는 라우터(React 19.3의 React Router, Next.js App Router)는 더 할 것이 없다.
  평범한 `setState`나 `flushSync`는 페이지를 바로 바꾼다.
- **모션.** 이전 페이지는 `duration-fast`로 흐려지고, 새 페이지는 `duration-normal`로 나타나며
  `--motion-offset-enter`(4px)만큼 떠오른다. 둘 다 `ease-out`이다. 사라지는 쪽이 나타나는 쪽보다 짧고(M3),
  전환이 도는 동안 페이지가 입력을 받지 않으므로 전체가 `duration-slow`를 넘지 않는다.
- **동작 줄이기.** React는 동작 줄이기에서 뷰 전환을 끄지 않는다. 떠오름이 `--motion-offset-enter` 토큰이고
  동작 줄이기에서 0이므로 교차 페이드만 남는다. 불투명도는 움직임이 아니다(M6). 의사 요소
  (`::view-transition-*`)는 `<html>`에서만 상속받으므로 여기서는 `<html>`에 붙인 `data-motion="reduce"`만 통한다.
  시스템 설정은 언제나 통한다.
- **포커스.** 라우트가 바뀐 뒤 레이아웃 이펙트에서 새 페이지의 `h1`(또는 `focus`)로 포커스를 옮긴다.
  `preventScroll`이다. 스크롤 복원은 라우터의 일이다. 포커스를 받을 수 없는 요소에는 `tabindex="-1"`을 붙인다.
  이 요소에는 `data-route-focus`도 붙어 포커스 링이 그려지지 않는다. 페이지가 시작하는 곳을 알릴 뿐 컨트롤이
  아니기 때문이다. 직접 지정한 링크나 버튼은 링이 그대로다. 맞는 것이 없으면 페이지 틀이 포커스를 받는다. 첫
  렌더는 포커스를 건드리지 않는다.
- **CSS.** 키프레임 두 개와 규칙 두 개가 `<style>` 하나에 있고, React가 `<head>`에 한 번만 올린다.

### React 19.3 이전

`routeTransition(update, { types, focus })`는 `update`(상태 변경, 라우터 호출)를 `document.startViewTransition`
안에서 `flushSync`로 바로 커밋한다. 도는 동안 `<html>`에 `data-pottery-route-transition`을 붙여 같은 페이드와
떠오름을 페이지 전체(`::view-transition-*(root)`)에 적용하고, `<RouteTransition>`이 없으면 CSS를 `<head>`에
넣는다. DOM이 바뀌자마자(`updateCallbackDone`) `main h1`(없으면 `main`)으로 포커스를 옮긴다. View Transitions가
없으면 갱신하고 포커스만 옮긴다. 프로미스는 전환이 끝나거나 건너뛰어지면 resolve된다.

## Props

| 구성 요소 | Prop | 값 | 기본값 | 하는 일 |
| --- | --- | --- | --- | --- |
| `RouteTransition` | `routeKey` | 문자열 | | 지금 라우트. 키가 바뀌면 새 페이지다 |
| | `focus` | 선택자, `(page) => element` | `h1` | 라우트가 바뀐 뒤 포커스가 갈 곳 |
| | `className` 등 | | | `div`가 받는 모든 것. 틀은 블록이다 |
| `routeTransition()` | `update` | 함수 | | 페이지를 바꾸는 일 |
| | `types` | 문자열 배열 | `[]` | `:active-view-transition-type()`에 쓸 뷰 전환 타입 |
| | `focus` | 선택자, 함수 | `main h1`, 없으면 `main` | 포커스가 갈 곳 |

## 동작

| 조건 | 일어나는 일 |
| --- | --- |
| 첫 렌더, 서버 렌더 | 페이지가 멈춰 있고 포커스는 그대로다 |
| 트랜지션 안에서 라우트가 바뀜 | 이전 페이지가 사라지고 새 페이지가 떠오르며 나타난다. 포커스가 그 제목으로 간다 |
| 트랜지션 밖에서 라우트가 바뀜 | 새 페이지가 바로 보이고 포커스가 옮겨 간다 |
| 동작 줄이기(시스템, 또는 `<html>`의 `data-motion="reduce"`) | 교차 페이드만 |
| View Transitions 없음(오래된 엔진) | 새 페이지가 바로 보이고 포커스가 옮겨 간다 |
| 뒤로 가기와 앞으로 가기 | 대개 애니메이션되지 않는다. `popstate`는 동기로 끝나야 한다. 포커스는 옮겨 간다 |

## 쓰는 곳

- 앱이나 여러 페이지로 된 마케팅 사이트의 라우트 출구를 감싸는 레이아웃에 한 번.
- 라우터의 트랜지션과 함께. React Router의 `<ViewTransition>` 방식, Next.js App Router의 링크.

## 쓰지 않을 때

- 페이지 안의 탭, 필터, 정렬, 페이지 넘김. 새 페이지가 아니라 상태 변화이고, 거기서 포커스를 컨트롤 밖으로
  옮기면 안 된다.
- React Router의 예전 `viewTransition` prop이나 `useViewTransitionState`와 함께. 둘을 섞으면 두 애니메이션이 모두
  끊긴다.
- 같은 페이지에 더 긴 두 번째 애니메이션과 함께(라우트 출구를 감싼 Motion `AnimatePresence`).
- 페이지 이동을 늦추려고. 전환은 `duration-slow`를 넘지 않고, 아무것도 전환을 기다리지 않는다.

## 메타데이터

`surface: app`, `weight: light`, `loops: false`, `needs: []`. `<RouteTransition>`은 React 19.3이 필요하고,
`routeTransition()`은 어떤 React에서도 동작한다.

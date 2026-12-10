# 몰입형 페이지의 인터랙션·스크롤 기법: 구현과 검증 (조사일 2026-12-10)

> 범위: Pottery opt-in 레시피(`scroll-reveal`, `parallax-layer`, `route-transition`, split text, number ticker, magnetic/tilt)와 `pottery verify`·Drift 검사를 설계하기 위한 구현·테스트 수준 노트.
> 읽은 소스(얕은 클론, 빌드·실행 안 함):
> - `motiondivision/motion` @ `a0edfa4` (2026-12-08, 패키지 버전 15.0.2), `packages/framer-motion/src`, `packages/motion-dom/src`, `packages/motion-utils/src`
> - `darkroomengineering/lenis` @ `5d74a65` (2026-12-09, `lenis` 1.3.30)
> - Pottery 저장소: `packages/dashboard/server/verify.ts`, `design-system/dist/tokens.css`, `design-system/devices.ts`, `packages/core/src/drift/rules.ts`, `skills/pottery-motion/SKILL.md`
> - `node_modules/@base-ui/utils@0.5.0/useScrollLock.mjs`, `node_modules/playwright-core@1.65.2` (`types/protocol.d.ts`, `types/types.d.ts`, `lib/coreBundle.js`)
> 클론 위치: `C:/Users/user/AppData/Local/Temp/claude/s/911083696533/scratchpad/interaction/{motion,lenis-src}`
> 추론은 **[inf]**로 표시했다. 이번 세션에서 직접 열지 않고 기존 지식으로 쓴 플랫폼 사실은 **[미확인]**으로 표시했다.

---

## 0. 한눈에 보는 결론

1. **CSS 스크롤 기반 애니메이션은 2026-10 Baseline이 됐다.** Chrome 115, Safari 26, Firefox 159(2026-10-27)가 지원한다. 그래서 `scroll-reveal`과 `parallax-layer`는 JS 없이 CSS `@utility` 하나로 만들 수 있다. 핵심 규칙은 둘이다. 첫째, **숨긴 상태는 keyframe의 `from`에만 두고 요소의 기본 스타일은 늘 보이는 상태로 둔다.** 둘째, **`animation-range`는 `entry 100%` 안에서 끝낸다**(요소가 뷰포트에 다 들어오면 다 드러나 있어야 한다).
2. **React 19.3(2026-09-09)에서 `<ViewTransition>`이 stable이 됐다.** React Router는 19.3 이상에서 이 방식을 권장하고 기존 `viewTransition` prop을 deprecated로 돌렸다. Next.js는 아직 `experimental.viewTransition`이다. React는 reduced motion을 **자동으로 끄지 않는다**. `route-transition` 레시피는 CSS 쪽에서 토큰으로 처리해야 한다.
3. **Motion의 `MotionConfig` 기본값은 `reducedMotion: "never"`다**(`MotionConfigContext.tsx:73`). `"user"`로 바꿔도 transform·layout 애니메이션만 즉시 끝날 뿐 **`useScroll`/`useTransform`으로 style에 묶은 스크롤 연동 값은 그대로 움직인다**. Pottery의 `data-motion="reduce"`도 Motion과 Lenis 모두 모른다. Pottery가 연결 hook을 줘야 한다.
4. **Lenis는 wheel/touch에 `passive:false` 리스너를 달고 `preventDefault()`한다**(`virtual-scroll.ts:5`). reduced motion에서는 `lerp=1`로 1:1 추적하지만 가로채기 자체는 계속된다. Base UI 스크롤 잠금은 보통 `<body>`에 `overflow:hidden`을 거는데, Lenis `autoToggle`은 `<html>`만 본다 **[inf]**. 그래서 Dialog를 열고 닫을 때 `lenis.stop()/start()`를 명시적으로 호출하고 팝업 스크롤 영역에 `data-lenis-prevent`를 붙여야 한다.
5. **현재 `verify.ts`의 `SETTLE`은 스크롤 타임라인 애니메이션을 "실행 중"으로 보고 매번 1.5초 deadline까지 기다릴 것이다 [inf].** 스크롤 기반 애니메이션은 시간이 아니라 스크롤 위치의 함수라서 `finished`가 resolve되지 않는다. `a.timeline === document.timeline`으로 거르는 한 줄을 고쳐야 한다.
6. 검증의 기본 원리: **스크롤 기반은 위치만 정하면 결정적이고**(`scrollTo({behavior:"instant"})` 후 rAF 2번), **rAF/타이머 기반은 `page.clock`으로 통제하며**, **CSS·WAAPI 시간 기반 애니메이션은 `page.clock`이 통제하지 못한다**(WAAPI pause/currentTime이나 CDP `Animation.*`를 쓴다).

---

## 1. CSS 스크롤 기반 애니메이션

### 1.1 문법 요약
- `animation-timeline: scroll(<scroller> <axis>)`에서 scroller는 `nearest`(기본) | `root` | `self`이고, axis는 `block`(기본) | `inline` | `x` | `y`다. 진행도는 스크롤 컨테이너의 스크롤 위치 0→max다.
- `animation-timeline: view(<axis> <inset>)`는 subject 요소가 가장 가까운 스크롤 컨테이너의 scrollport를 통과하는 정도를 쓴다.
- 이름 있는 타임라인: `scroll-timeline: --name block;`, `view-timeline: --name block;`. 쓰는 쪽은 `animation-timeline: --name`이다.
- `animation-range: <start> <end>`. 범위 이름은 `cover | contain | entry | exit | entry-crossing | exit-crossing`이고 퍼센트나 길이 오프셋을 붙인다(예: `entry 0% entry 100%`).
- `timeline-scope: --name`: 이름은 기본적으로 선언한 요소의 자손에게만 보인다. 형제 subtree에서 쓰려면 공통 조상에 `timeline-scope`를 올린다 [미확인: 세부 가시성 규칙은 spec을 다시 볼 것].

```css
/* 아티클 스크롤러 밖(헤더)에 있는 진행 막대 */
.page     { timeline-scope: --article; }
.article  { overflow-y: auto; scroll-timeline: --article block; }
.progress { animation: grow-x 1ms linear both; animation-timeline: --article; transform-origin: 0 50%; }
@keyframes grow-x { from { scale: 0 1; } }
```

### 1.2 브라우저 지원 (2026-12 기준)
| 엔진 | 상태 | 근거 |
|---|---|---|
| Chrome/Edge | 115+ (2023-07) | MDN·web.dev(검색 요약) |
| Safari | 26.0+ (2025-09). 26.5에서 view timeline 0%/100% 근처의 진행도 오류와 `animation-play-state: paused` 미작동을 고쳤다 | [WebKit Safari 26.0](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/), [Safari 26.5 notes](https://developer.apple.com/documentation/safari-release-notes/safari-26_5-release-notes) (검색 요약) |
| Firefox | **159 (2026-10-27)에서 기본 활성화.** 150에 `animation-range`, 151에 timeline-range-name이 들어왔다 | [Firefox 159 notes](https://developer.mozilla.org/en-US/Firefox/Releases/159) (열람 확인) |
| Baseline | **"newly available" (2026-10)**. MDN `animation-timeline` 페이지 배너: "Since October 2026" | [MDN animation-timeline](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/animation-timeline) (열람 확인) |

- **Firefox는 스크롤 타임라인에서도 0이 아닌 `animation-duration`이 있어야 적용한다**(MDN 주석, 검색 요약). MDN 예제도 `1ms`를 쓴다. 그래서 레시피는 shorthand에 `1ms`를 넣는다.
- Safari 26.5 이전(26.0–26.4)에는 경계값 오차가 있다. 그래서 "끝 상태가 정확히 opacity 1"이라는 검사는 `≥ 0.99` 허용오차로 한다 **[inf]**.
- **scroll-*triggered* 애니메이션**(`timeline-trigger`, `animation-trigger`)은 Chrome 145에 들어간다는 공지가 있다(2025-12 블로그). 스크롤 위치에서 **시간 기반** 애니메이션을 시작시키므로 Pottery duration 토큰을 그대로 쓸 수 있다. 다만 Chromium 전용이라 IntersectionObserver 폴백이 필요하다. — [Chrome blog](https://developer.chrome.com/blog/scroll-triggered-animations)
  ```css
  .reveal-once { timeline-trigger: --t view() contain / cover; animation: fade-up var(--transition-duration-slow) var(--ease-out) both; animation-trigger: --t play-forwards play-backwards; }
  ```

### 1.3 Gotchas
1. **`animation` shorthand가 `animation-timeline`을 `auto`로 되돌린다.** shorthand는 timeline을 reset-only로 포함한다. 그래서 `animation-timeline`을 **뒤에** 선언하거나 더 높은 specificity로 걸어야 한다(MDN, WWDC25 세션). Tailwind에서 `animate-foo [animation-timeline:view()]`처럼 두 클래스로 나누면 출력 CSS의 순서를 Tailwind 정렬 규칙에 맡기게 된다 **[inf: 순서를 보장할 수 없다]**. → **반드시 한 `@utility` 안에서 shorthand → timeline → range 순으로 쓴다.**
2. **`overflow: hidden`이나 `overflow-x: hidden`은 스크롤 컨테이너를 만든다.** `view()`/`scroll(nearest)`는 가장 가까운 스크롤 컨테이너를 잡는다. 가로 넘침을 막으려고 래퍼에 `overflow-x:hidden`을 두면 타임라인이 그 래퍼(실제로는 세로로 스크롤되지 않음)에 붙는다. 그러면 비활성 타임라인이 되거나 진행도가 고정된다 **[inf]**. → `overflow-x: clip`을 쓴다(clip은 스크롤 컨테이너를 만들지 않는다). Drift 후보.
3. **타임라인이 비활성(스크롤 불가 등)이면 효과가 적용되지 않고 기본 스타일이 보인다**(currentTime unresolved) [미확인: spec 동작, 엔진별로 재확인 필요]. 그래서 "기본 스타일 = 보이는 상태" 원칙이 폴백까지 지켜 준다.
4. **range를 너무 길게 잡으면 다 보이는 요소가 반투명하다.** `cover 30%`로 끝내면 높이 h인 작은 요소는 뷰포트 아래쪽에 완전히 들어와도(=`entry 100%`) 아직 30% 지점에 이르지 않았을 수 있다. Tab으로 포커스해 브라우저가 최소한으로 스크롤해 보여 주면, **포커스된 요소가 반투명한 채 멈춘다** **[inf: 기하 계산상 0.3(H+h) > h면 발생]**. → reveal은 `entry 0% entry 100%`(또는 그 안쪽)로 끝낸다.
5. **fullPage 스크린샷·인쇄·찾기.** fill `both`이므로 뷰포트 아래의 요소는 `from` 상태(숨김)다. Playwright `fullPage` 스크린샷이 스크롤 없이 뷰포트 밖을 캡처하면 빈 영역으로 찍힐 수 있다 **[inf]**. 인쇄도 같은 위험이 있다 → `@media print { animation: none }`.
6. **Playwright `screenshot({animations:"disabled"})`는 스크롤 기반 애니메이션을 cancel할 것이다 [inf].** `coreBundle.js:23112-23127`은 `getComputedTiming().endTime`이 `Number.isFinite`일 때만 `finish()`하고 나머지는 `cancel()`한다. 진행도 기반 타임라인의 endTime은 퍼센트(CSSNumericValue)라서 finite number가 아니고 → cancel → 기본 스타일이 보인다. "기본 스타일이 보이는 상태"라는 원칙과 맞물리면 안전한 쪽으로 동작한다.
7. **keyframe 안의 `var()`는 요소의 custom property로 풀린다.** 그래서 토큰 값이 `data-motion="reduce"` 조상 아래에서 바뀌면 keyframe도 바뀐다 [미확인: Chrome은 "responsive keyframes"를 지원. Safari·Firefox도 지원하지만 세 엔진에서 다시 확인할 것]. Pottery M6(reduced motion은 토큰이 처리)가 이 성질에 기대므로 verify의 `full` 세트(3엔진)에서 한 번 확인해야 한다.
8. **subject 자신을 translate하면?** view 진행도는 레이아웃 박스 기준이라 transform이 되먹임되지 않는다고 알려져 있다 [미확인]. parallax는 **컨테이너에 이름 있는 view-timeline을 두고 자식을 움직이는** 구조로 이 문제를 피한다.
9. **스크롤 기반 애니메이션은 compositor에서 돈다**(opacity/transform/translate/scale 한정). CPU 4x 스로틀에서도 부드러워야 정상이다. 이 성질 자체가 검사 대상이 된다(6.8절).

### 1.4 Tailwind v4 통합
- **임의 속성**: `[animation-timeline:view()]`, `[animation-range:entry_0%_entry_100%]`(공백은 `_`). 다만 Pottery Drift의 `arbitrary-value`(error)에 걸릴 가능성이 크고 위의 순서 문제도 있다 → 레시피 CSS의 `@utility`로 감싸 호출부에서는 `scroll-reveal` 클래스만 쓰게 한다.
- **`@utility`**: 안에 `@supports`와 `@media`를 중첩할 수 있다. 변형(`md:scroll-reveal`)도 자동으로 붙는다.
- **함수형 utility**: `@utility parallax-* { --parallax-depth: --value(number); }` → `parallax-1`, `parallax-2` [미확인: v4 `--value()` 문법. 문서로 다시 확인].
- **변형**: `supports-[animation-timeline:view()]:…`, `not-supports-[…]:…`가 v4에 있다 [미확인]. 그래도 레시피 내부에서 `@supports`를 직접 쓰는 편이 Drift 검사가 단순하다.
- **`motion-safe:`/`motion-reduce:`는 쓰지 않는다.** media query만 보고 `data-motion="reduce"`를 무시한다. pottery-motion 스킬도 `motion-reduce:`를 "Delete it; use the tokens"로 정했다.
- **토큰 추가 제안**(`packages/core/src/tokens` 생성기 → `tokens.css`). 기존 `--motion-offset-enter: 4px`는 팝업용이라 스크롤 reveal에는 너무 작다.
  ```css
  :root {
    --motion-offset-reveal: 24px;   /* scroll-reveal 이동량 */
    --motion-reveal-opacity: 0;     /* reveal 시작 불투명도 */
    --motion-parallax: 48px;        /* parallax 최대 이동량(깊이 1 기준) */
    --motion-magnet: 6px;           /* magnetic 최대 이동량 */
  }
  @media (prefers-reduced-motion: reduce) { :root { --motion-offset-reveal: 0px; --motion-reveal-opacity: 1; --motion-parallax: 0px; --motion-magnet: 0px; } }
  [data-motion="reduce"] { --motion-offset-reveal: 0px; --motion-reveal-opacity: 1; --motion-parallax: 0px; --motion-magnet: 0px; }
  ```
  `tokens.css:232-234`의 기존 두 줄에 이어 붙이는 형태다. reduce에서 opacity까지 1로 두는 이유: 스크롤 연동 페이드는 전정 자극이 아니지만, "숨김 상태가 존재하지 않는다"가 더 강한 보장이기 때문이다 **[inf: 설계 판단]**.

### 1.5 최소 구현: `scroll-reveal`
```css
/* registry recipe: styles/scroll-reveal.css */
@keyframes pottery-reveal {
  /* `to`는 생략: 끝 상태 = 요소 자신의 스타일(= 보이는 상태) */
  from {
    opacity: var(--motion-reveal-opacity);
    translate: 0 var(--motion-offset-reveal);
  }
}

@utility scroll-reveal {
  @supports (animation-timeline: view()) {
    animation: pottery-reveal 1ms linear both;  /* 1) shorthand 먼저. 1ms는 Firefox용, Chrome은 무시 */
    animation-timeline: view();                  /* 2) shorthand 뒤에 */
    animation-range: entry 0% entry 100%;        /* 3) 다 들어오면 다 드러남 */
  }
  @media print {
    animation: none;
  }
}
```
보장하는 것:
- **미지원 엔진·JS 없음·비활성 타임라인**: 기본 스타일만 남는다 → 보인다.
- **reduced motion**(media 또는 `data-motion`): `from`이 `opacity:1; translate:0 0px`가 되어 애니메이션은 붙어 있어도 no-op이다(M6과 일치).
- **포커스·앵커 점프**: 요소가 완전히 보이면 진행도가 100%다 → 완전히 드러난다.
- `easing: linear`인 이유: 스크롤 연동은 손의 움직임이 곧 시간축이라 이징이 "늦게 따라오는" 느낌을 준다 **[inf]**. M3의 easing 토큰은 시간 기반에만 적용한다고 스킬에 적어 둘 것.
- 쓰지 말 것: `opacity-0` 같은 **기본 상태 숨김** 클래스, `transition`과 섞기(같은 속성을 transition과 애니메이션이 함께 건드림), 반복되는 행·리스트 아이템마다 쓰기(M1).

### 1.6 최소 구현: `parallax-layer`
```css
/* registry recipe: styles/parallax.css */
@keyframes pottery-parallax {
  from { translate: 0 calc(var(--parallax-depth, 1) * var(--motion-parallax)); }
  to   { translate: 0 calc(var(--parallax-depth, 1) * var(--motion-parallax) * -1); }
}

/* 컨테이너: 타임라인을 정의하고 움직이는 레이어가 이웃을 덮지 않게 자른다 */
@utility parallax-scene {
  view-timeline: --pottery-scene block;
  overflow: clip;              /* hidden이 아니라 clip: 스크롤 컨테이너를 만들지 않는다 */
  position: relative;
}

/* 장식 레이어: 이동량만큼 위아래로 미리 키워 가장자리 빈틈을 막는다 */
@utility parallax-layer {
  position: absolute;
  inset-inline: 0;
  inset-block: calc(var(--parallax-depth, 1) * var(--motion-parallax) * -1);
  @supports (animation-timeline: view()) {
    animation: pottery-parallax 1ms linear both;
    animation-timeline: --pottery-scene;
    animation-range: cover;    /* 뷰포트를 지나가는 전 구간 */
  }
}
@utility parallax-* { --parallax-depth: --value(number); }
```
```tsx
<section className="parallax-scene min-h-[60vh]">
  <img className="parallax-layer parallax-2 object-cover" src={hero} alt="" aria-hidden />
  <div className="relative">{/* 텍스트·CTA는 움직이지 않는다 */}</div>
</section>
```
- 규칙: **텍스트와 컨트롤은 parallax하지 않는다**(읽기·포커스 대상이 움직이면 안 된다). 장식 이미지에만 쓰고, 이미지는 `alt=""`로 둔다.
- reduced motion: `--motion-parallax: 0px` → 이동 0, `inset-block` 0. 레이어가 정확히 컨테이너를 채운다.
- 미지원: 레이어는 위아래로 확장된 채 정지해 있고 `overflow: clip`이 잘라 준다.

---

## 2. View Transitions

### 2.1 플랫폼 상태
- **Same-document**(`document.startViewTransition`): Chrome 111, Safari 18, **Firefox 144로 Baseline newly available(2025-10)**. Firefox 144 첫 구현에는 **view transition types가 없다**. — [web.dev](https://web.dev/blog/same-document-view-transitions-are-now-baseline-newly-available)(검색 요약)
- **Cross-document**(`@view-transition { navigation: auto }`): Chrome 126, Safari 18.2. **Firefox는 2026-12 기준 미지원 또는 부분 지원**(caniuse가 144+를 "partial"로 표시하는데, Mozilla 버그에 따르면 SPA만 된다는 뜻). Limited availability다. — [caniuse](https://caniuse.com/cross-document-view-transitions), [Chrome docs](https://developer.chrome.com/docs/web-platform/view-transitions/cross-document)
- cross-document 핵심(Chrome docs 열람 확인):
  - 양쪽 페이지가 모두 `@view-transition { navigation: auto; types: … }`로 opt-in해야 하고, same-origin일 때만 된다.
  - Chrome은 4초가 넘는 내비게이션의 전환을 `TimeoutError`로 건너뛴다.
  - `pageswap`/`pagereveal` 이벤트에서 `e.viewTransition`을 확인하고 `skipTransition()`이나 `types.add()`를 쓴다. types는 새 페이지로 자동으로 넘어가지 않는다.
  - `pagereveal` 리스너는 `<head>`의 parser-blocking classic script에 둔다.
  - `<link rel="expect" blocking="render" href="#id">`는 측정하면서 신중히 쓴다.

### 2.2 React 통합
**React 19.3(2026-09-09)에서 `<ViewTransition>`이 stable이 됐다.** `import { ViewTransition, addTransitionType } from "react"`. — [React 19.3](https://react.dev/blog/2026/09/09/react-19-3), [reference](https://react.dev/reference/react/ViewTransition) (둘 다 열람. reference 페이지의 sandbox는 아직 canary 버전을 고정해 두었으니 설치 버전을 확인할 것)

- props: `name`(공유 요소에만. 앱 전체에서 동시에 하나만), `enter`/`exit`/`update`/`share`/`default`(`"auto" | "none" | className | {[type]: className, default}`), 이벤트 `onEnter/onExit/onShare/onUpdate(instance, types)`(cleanup을 반환).
- **발동 조건**: `startTransition` 안의 업데이트, `<Suspense>` reveal, `useDeferredValue`만 발동한다. 평범한 `setState`나 **중간의 `flushSync`는 전환을 건너뛴다.**
- enter/exit는 boundary가 어떤 DOM 노드보다 앞에 있을 때만 발동한다(위에 `<div>`가 있으면 깨진다).
- React가 직접 `startViewTransition`을 호출한다. "You should never do that yourself."
- **reduced motion은 자동으로 처리하지 않는다**: "React doesn't automatically disable animations for this case." → CSS로 처리한다.
- 라우터: React는 진행 중인 Navigation(Navigation API)을 기다린다. 레거시 `popstate`는 동기로 끝나야 하므로 **뒤로가기 애니메이션은 건너뛴다.** 라우터가 React에 막혀 있으면 `useLayoutEffect`에서 풀어 줘야 한다.

**React 19.3 미만**(또는 React 밖의 DOM 갱신): `document.startViewTransition` + `flushSync`.
```ts
// registry recipe: lib/route-transition.ts  (React < 19.3 또는 비-React 상태 변경용)
import { flushSync } from "react-dom";

export function motionReduced(): boolean {
  // Pottery 규약: 미디어 쿼리 또는 <html data-motion="reduce">
  // (::view-transition 의사 요소는 html에서 상속하므로 html에 걸린 속성만 의미가 있다)
  return matchMedia("(prefers-reduced-motion: reduce)").matches ||
    document.documentElement.closest('[data-motion="reduce"]') !== null;
}

type Options = { types?: string[]; focus?: () => HTMLElement | null };

export function routeTransition(update: () => void, { types = [], focus }: Options = {}): Promise<void> {
  const commit = () => flushSync(update);
  const land = () => {
    const el = focus?.() ?? document.querySelector<HTMLElement>("main h1, main");
    if (el) { if (!el.hasAttribute("tabindex")) el.tabIndex = -1; el.focus({ preventScroll: true }); }
  };
  if (!("startViewTransition" in document)) { commit(); land(); return Promise.resolve(); }
  let vt: ViewTransition;
  try {
    // 객체 형태(types)는 Chrome 125+/Safari 18.2+. Firefox 144 초기 구현엔 types가 없다.
    vt = document.startViewTransition({ update: commit, types });
  } catch {
    vt = document.startViewTransition(commit);   // [inf] 객체 인자를 거부하는 엔진용
  }
  vt.updateCallbackDone.then(land, land);        // DOM이 바뀐 직후 포커스(스냅샷 뒤의 실제 DOM)
  return vt.finished.catch(() => undefined);     // 건너뛴 전환은 reject될 수 있다
}
```
- **reduced motion에서 전환을 아예 건너뛰지 않는 이유**: 크로스페이드(opacity)는 M6이 허용하는 움직임이다. 위치나 크기를 바꾸는 group morph만 토큰으로 꺼 버린다.
  ```css
  /* recipe CSS: 이동/변형은 --motion-slide(1 → reduce 0)를 곱해 끈다 */
  ::view-transition-group(*) {
    animation-duration: calc(var(--transition-duration-normal) * var(--motion-slide));
    animation-timing-function: var(--ease-in-out);
  }
  ::view-transition-old(*), ::view-transition-new(*) {
    animation-duration: var(--transition-duration-fast);   /* 크로스페이드는 유지 */
  }
  ```
  `calc(<time> * <number>)`는 유효하다. `data-motion="reduce"`가 `<html>`이 아닌 subtree에만 걸려 있으면 의사 요소에 닿지 않는다 **[inf: 의사 요소 트리는 documentElement에서 상속]**. → 레시피 문서에 "html에 둘 것"을 명시한다.
- **포커스 관리**: 전환 중에도 실제 DOM은 이미 새 상태다. `updateCallbackDone` 이후 새 `<h1 tabindex=-1>`에 `focus({preventScroll:true})`를 하고 `document.title`을 갱신한다. 스크롤 복원은 라우터가 맡는다. 전환이 도는 동안 의사 요소 오버레이가 클릭을 받아 페이지가 사실상 비대화형이 된다 **[미확인]** → `duration-normal`(200ms)을 넘기지 않는다(M9).
- **React 19.3 이상에서의 `route-transition`**: 헬퍼를 쓰지 않고 레이아웃에 boundary 하나만 둔다.
  ```tsx
  import { ViewTransition } from "react";
  export function RouteFrame({ children }: { children: React.ReactNode }) {
    return <ViewTransition default="none" enter="pottery-route-in" exit="pottery-route-out" update="none">{children}</ViewTransition>;
  }
  // 방향: startTransition(() => { addTransitionType("nav-forward"); navigate(to) })
  ```
  `enter`/`exit` 클래스의 CSS는 `::view-transition-new(.pottery-route-in)` 같은 class 선택자로 위 토큰 규칙을 따른다. 포커스는 라우트 컴포넌트의 `useLayoutEffect`에서 처리한다 **[inf]**.

### 2.3 라우터 통합
- **React Router**(열람 확인, [how-to](https://reactrouter.com/how-to/view-transitions)):
  - React/ReactDOM 19.3 이상이면 레이아웃 라우트에서 `<ViewTransition><main><Outlet/></main></ViewTransition>`처럼 감싼다.
  - 라우터가 상태 업데이트를 이미 `React.startTransition`으로 감싸므로 Link·NavLink·Form·`useNavigate`·`useSubmit`이 모두 자동으로 발동한다. `useTransitions={false}`로 두면 안 된다.
  - 레거시 `<Link viewTransition>`, `navigate(to,{viewTransition:true})`, `useViewTransitionState`, NavLink의 `isTransitioning`·`.transitioning`은 **deprecated**다. 두 방식을 섞으면 애니메이션이 끊긴다.
  - popstate(Back/Forward)는 애니메이션되지 않을 수 있다.
  - 문서가 권장하는 reduced motion CSS는 `animation: none !important`다. Pottery는 위의 토큰 곱 방식으로 대체한다.
- **Next.js**(16.2 문서, 검색과 unpkg 문서 열람):
  - `experimental: { viewTransition: true }`는 여전히 "experimental, not recommended for production"이다. App Router가 React canary를 번들하므로 `<ViewTransition>`을 바로 쓸 수 있다.
  - Link·`router.push/replace`는 transition이다.
  - `<Link transitionTypes={['nav-forward']}>`가 있다. 플래그가 필요한지는 문서마다 다르다. 브라우저 뒤로/앞으로에는 type이 붙지 않는다.
  - 권장 CSS: reduce에서 `animation-duration: 0s !important`. — [Next guide](https://nextjs.org/docs/app/guides/view-transitions)
- **Motion**: `motion/react-animate-view`의 `AnimateView`가 React `ViewTransition`을 감싸 Motion transition으로 enter/exit/share/update를 돌린다(`framer-motion/src/components/AnimateView/index.tsx`). React에 `ViewTransition`이 없으면 쓸 수 없다(`index.tsx:43`).

---

## 3. Motion (motion.dev) — 스크롤 연동과 제스처

### 3.1 `useScroll`이 네이티브 ScrollTimeline에 매핑되는 방식 (소스 확인)
- `framer-motion/src/value/use-scroll.ts`:
  - `canAccelerateScroll(target, offset)`: target이 **없고** offset도 없으면 `supportsScrollTimeline()`(`window.ScrollTimeline` 존재 여부)이다. target이 **있으면** `supportsViewTimeline()`이면서 offset이 ViewTimeline 범위로 바뀌어야 한다.
  - 가속이 가능하면 `scrollYProgress.accelerate = { bind: bindAccelerate, factory, keyframes:[0,1], times:[0,1], duration:1 }`가 붙는다.
  - 가속 여부와 별개로 `scroll()` 콜백이 motion value를 갱신하는 JS 경로도 함께 돈다(`start()`). JS에서 `.get()`이나 `useMotionValueEvent`를 쓰는 코드를 위한 경로다.
- `useTransform(scrollYProgress, [0, 1], [0, -100])`(배열 입력·배열 출력, clamp 유지, mixer 없음)은 `accelerate`를 이어받는다. 이때 times와 keyframes를 끝값으로 패딩한다(`use-transform.ts:220-252`). **함수형 transformer, `clamp:false`, custom mixer는 가속이 끊긴다.**
- `VisualElement.bindValue`(`motion-dom/src/render/VisualElement.ts:510-524`): 값에 `accelerate.bind`가 있고 키가 `acceleratedValues`(`opacity`, `clipPath`, `filter`, `transform`)에 들어 있으며 HTMLElement면, `bindAccelerate`가 **WAAPI 애니메이션을 만들어 `animation.timeline = new ScrollTimeline/ViewTimeline`에 붙인다**(`accelerate.ts`, `get-timeline.ts`). 독립 transform(x, y, scale)은 `TransformAnimation.ts`의 transform group으로 합쳐져 compositor 스크롤 타임라인에 올라간다(`group.isScrolling = true`, `TransformAnimation.ts:1169`).
- offset 매핑(`offset-to-range.ts`): `["start end", "end start"]`처럼 **픽셀 0, 컨테이너 비율 0이나 1**인 지점만 `entry-crossing N%`/`exit-crossing N%`로 바뀐다. **px나 vw/vh 오프셋은 JS 폴백**이다.
- 폴백 경로: `scrollInfo`가 컨테이너에 일반 `scroll` 리스너와 window `resize`를 달고(`track.ts:82,87`) 프레임마다 측정한다. passive 옵션은 명시하지 않았다. scroll 이벤트는 원래 취소할 수 없어 hijack은 아니다.
- **테스트 관점**: 가속 경로는 브라우저 시계와 compositor 위에서 돈다 → `page.clock`의 영향을 받지 않는다. 대신 스크롤 위치만으로 결정된다.

### 3.2 `MotionConfig reducedMotion` — 끄는 것과 끄지 않는 것 (소스 확인)
- **기본값은 `"never"`**다(`framer-motion/src/context/MotionConfigContext.tsx:73`). Motion을 그냥 쓰면 OS 설정을 무시한다.
- `"user"`일 때 `VisualElement.shouldReduceMotion = matchMedia("(prefers-reduced-motion: reduce)")`(`VisualElement.ts:438-442`)이고, 그러면:
  - **positionalKeys**(`width, height, top, left, right, bottom` + 모든 transform 키 x/y/z/scale/rotate/skew…)의 애니메이션이 `{type:false}`, 즉 즉시 끝난다(`visual-element-target.ts:154-166`).
  - **layout 애니메이션**이 즉시 끝난다(`create-projection-node.ts:846-851`).
  - **opacity, backgroundColor, filter 등은 계속 애니메이션된다**(공식 문서도 같다).
- **끄지 못하는 것**:
  1. `style={{ y: useTransform(scrollYProgress, …) }}` 같은 **스크롤 연동 값.** "애니메이션"이 아니라 값 바인딩이라 reduce 분기를 타지 않는다. 문서도 parallax는 `useReducedMotion`으로 MotionValue 자체를 넘기지 말라고 권한다.
  2. `useSpring`, `useMotionValue`로 pointermove에 직접 묶은 효과(magnetic, tilt).
  3. `animate()` 명령형 호출 중 element 없는 값 애니메이션 [inf].
  4. **`data-motion="reduce"`.** Motion은 media query만 본다.
- `useReducedMotion()`은 **초기값만 읽는다**(`useState(prefersReducedMotion.current)`. 소스 주석 "TODO See if people miss automatically updating"). 설정을 실시간으로 바꿔도 리렌더되지 않는다. `VisualElement`도 mount 시점에 결정한다 **[inf: 446행 부근, 갱신 경로를 확인하지 못함]**.
- **Pottery 연결 hook 제안**:
  ```tsx
  // registry recipe: lib/use-motion-preference.ts
  export function useReducedMotionPreference(ref?: React.RefObject<Element | null>) {
    const subscribe = React.useCallback((cb: () => void) => {
      const mq = matchMedia("(prefers-reduced-motion: reduce)");
      mq.addEventListener("change", cb);
      const mo = new MutationObserver(cb);
      mo.observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ["data-motion"] });
      return () => { mq.removeEventListener("change", cb); mo.disconnect(); };
    }, []);
    const get = () => matchMedia("(prefers-reduced-motion: reduce)").matches ||
      (ref?.current ?? document.documentElement).closest('[data-motion="reduce"]') !== null;
    return React.useSyncExternalStore(subscribe, get, () => false);
  }
  // 프로젝트 루트(Motion을 이미 쓰는 경우만, M7)
  export function PotteryMotionConfig({ children }: { children: React.ReactNode }) {
    const reduce = useReducedMotionPreference();
    return <MotionConfig reducedMotion={reduce ? "always" : "never"}>{children}</MotionConfig>;
  }
  ```
  subtree 전체에 MutationObserver를 거는 비용이 걱정되면 `data-motion`을 `<html>`에만 두도록 규약화한다 **[inf]**.

### 3.3 번들 크기 (motion.dev 문서 열람)
| 진입점 | 크기(문서 기준, gzip 추정) |
|---|---|
| `motion` 컴포넌트 | 약 33kb (애니메이션과 제스처를 동기 로드) |
| `m` + `LazyMotion` 초기 | 5kb 남짓 |
| `domAnimation` | +약 24kb (animate, variants, exit, tap/hover/focus. pan/drag/layout 없음) |
| `domMax` | +약 38kb (pan, drag, layout 포함) |
| `domDrag` / `domLayout` | domMax에서 각각 layout / drag를 뺀 조합 |
| `useAnimate` mini (`motion/react-mini`) | 약 3.3kb (WAAPI 전용) |
- `useScroll`/`useTransform`은 hook이라 `m`과 함께 써도 features 번들이 필요 없다. 크기는 문서에 없다 **[inf: 수 kb]**. 패키지 exports(`motion/package.json`): `./react`, `./react-m`, `./react-mini`, `./react-animate-view`, `./mini` 등.
- `LazyMotion strict`는 `motion.*`를 섞으면 throw한다. features에 `() => import("./features").then(r => r.default)`를 넘기면 비동기로 로드한다.
- **권장 [inf]**: Pottery 레시피는 **CSS 우선**이다(scroll-reveal, parallax, magnetic 모두 CSS 변수만으로 된다). Motion 변형은 `pottery info`의 `project.packages.motion`이 not null일 때만 제공하고(M7), `m` + `LazyMotion features={domAnimation}`을 기본으로 한다.

### 3.4 magnetic / tilt / cursor 패턴
**기본형: CSS 변수 + 토큰(라이브러리 없음).** JS는 포인터 좌표를 -1..1로 정규화해 쓰기만 하고, 움직임의 양과 reduce 처리는 토큰이 맡는다.
```tsx
// registry recipe: components/magnetic.tsx
export function Magnetic({ children }: { children: React.ReactElement }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const rect = React.useRef<DOMRect | null>(null);
  const onEnter = () => { rect.current = ref.current!.getBoundingClientRect(); };     // 이동마다 측정하지 않는다
  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !rect.current) return;                         // 터치·펜은 무시
    const r = rect.current;
    ref.current!.style.setProperty("--mx", String(((e.clientX - r.left) / r.width) * 2 - 1));
    ref.current!.style.setProperty("--my", String(((e.clientY - r.top) / r.height) * 2 - 1));
  };
  const onLeave = () => { ref.current!.style.removeProperty("--mx"); ref.current!.style.removeProperty("--my"); };
  return <span ref={ref} className="magnetic" onPointerEnter={onEnter} onPointerMove={onMove} onPointerLeave={onLeave}>{children}</span>;
}
```
```css
@utility magnetic {
  display: inline-block;
  @media (hover: hover) and (pointer: fine) {
    translate: calc(var(--mx, 0) * var(--motion-magnet)) calc(var(--my, 0) * var(--motion-magnet));
    transition: translate var(--transition-duration-fast) var(--ease-out);
  }
}
```
- `(hover:hover) and (pointer:fine)`은 Motion의 `hover` 키워드와 같은 정의다(`motion-dom/src/scope/media.ts`). reduce에서는 `--motion-magnet: 0px`라 아무것도 움직이지 않는다.
- **tilt**는 `rotateX/rotateY`를 쓴다 → **M4(opacity, scale, translate만) 위반**이다. 레시피로 내려면 스킬에 명시적 예외(`--motion-tilt: 6deg` → reduce 0deg, 장식 카드에만)를 넣거나 레시피에서 뺀다 **[inf: 정책 결정 필요]**.
- **커스텀 커서**: 네이티브 커서를 숨기지 않는다(`cursor:none` 금지 — 저시력 사용자, 확대 사용자). 따라다니는 점은 rAF 루프이므로 `pointer:fine`이 아니거나 reduce면 마운트하지 않는다. 포커스 링을 가리지 않게 `pointer-events:none`을 준다 **[inf]**.
- **Motion을 이미 쓰는 프로젝트**(M7): `useMotionValue` → `useSpring(x, { visualDuration: 0.15, bounce: 0 })`처럼 duration 토큰과 맞추고(`pottery find --value 150ms`), `style={fine && !reduce ? { x: sx, y: sy } : undefined}`로 MotionValue 자체를 조건부로 넘긴다. v15 소스에는 `useScopeMotion(ref, setup, { matchMedia: { fine: "hover", calm: "!reducedMotion" } })`(`use-scope-motion.ts`, `scope/media.ts`)가 있어 조건이 바뀌면 scope를 cancel하고 인라인 스타일을 복원한다. media 키워드는 `reducedMotion | motion | hover | touch | dark | light | portrait | landscape`이고 `!`로 부정한다 [inf: `!reducedMotion` 조합의 동작은 소스 주석 기준이며 실행해 보지 않음]. 이것도 `data-motion`을 모른다.
- Motion의 `hover()` 제스처는 `pointerType === "touch"`를 걸러 낸다(`motion-dom/src/gestures/hover.ts:28`).

---

## 4. Lenis (소스 확인, v1.3.30)

### 4.1 API 요약
```ts
import Lenis from "lenis"; import "lenis/dist/lenis.css";   // CSS 필수(SKILL.md: 빠뜨리는 것이 가장 흔한 고장 원인)
const lenis = new Lenis({
  autoRaf: true,                 // 기본 false(코어). <ReactLenis>는 기본 true
  smoothWheel: true, syncTouch: false, lerp: 0.1, duration: undefined, easing: undefined,
  anchors: false,                // true면 같은 path의 #hash 링크 클릭을 가로채 scrollTo
  autoToggle: false,             // wrapper(html)의 overflow를 transitionend로 감지해 stop/start
  allowNestedScroll: false,      // true: 중첩 스크롤러는 네이티브, 'smooth': 중첩에도 Lenis 인스턴스 자동 생성
  prevent: (node) => false,      // true면 그 노드 경로에서는 가로채지 않는다
  stopInertiaOnNavigate: false,  // 다른 path로 가는 내부 링크 클릭 시 관성 정지
  respectReducedMotion: true,    // 기본 true
});
lenis.stop(); lenis.start();     // 정지 중 wheel/touch → preventDefault, .lenis-stopped → overflow: clip
lenis.lock(); lenis.unlock();    // 1.3.30: 제스처만 막고 scrollTo·키보드·스크롤바는 허용
lenis.reset();                   // 1.3.30: 진행 중인 glide를 멈추고 페이지에 동기화(라우터가 스크롤하기 직전에)
lenis.scrollTo(target, { offset, immediate, lock, duration, easing, force, onComplete });
lenis.prefersReducedMotion;      // getter
```
- 이벤트: `virtual-scroll.ts:5` `listenerOptions = { passive: false }`로 `wheel`, `touchstart`, `touchmove`, `touchend`를 `eventsTarget`(기본 window)에 단다. smooth 경로에서는 `event.preventDefault()` 후 `scrollTo(targetScroll + delta)`로 매 프레임 `wrapper.scrollTo({top, behavior:'instant'})`를 호출한다(`lenis.ts:383-389, 671`). 즉 **진짜 네이티브 스크롤 위치를 움직이는 가상 스크롤**이라 sticky, CSS 스크롤 타임라인, IntersectionObserver, find-in-page가 모두 동작한다.
- `data-lenis-prevent`(`-wheel`, `-touch`, `-vertical`, `-horizontal`)가 붙은 노드가 이벤트 경로에 있으면 아무것도 하지 않고 네이티브에 넘긴다(`lenis.ts:566-578`). CSS가 그 노드에 `overscroll-behavior: contain`을 준다(`lenis.css`). form field와 contenteditable도 네이티브다(README).

### 4.2 `respectReducedMotion` (기본 true)
- `lenis.ts:944-955`: reduce면 programmatic `scrollTo`는 `immediate=true`(점프)이고, 사용자 입력은 `lerp=1`, `duration/easing=undefined`로 바뀐다 → **1:1 추적**. `matchMedia`를 실시간으로 읽는다(README: "picked up live without a reload").
- **주의**: reduce에서도 **wheel 가로채기(preventDefault → scrollTo)는 계속된다.** 사용자 체감은 네이티브와 거의 같지만 아래가 다르다 **[inf]**.
  - OS나 브라우저의 스크롤 가속, 관성 프로파일(특히 trackpad 관성은 Lenis가 delta를 그대로 받는다)
  - Chrome 자체의 wheel smooth scrolling 대신 즉시 이동
  - `data-motion="reduce"`는 모른다 → 브리지: `new Lenis({ respectReducedMotion: true })`만으로는 부족하다. 래퍼에서 `useReducedMotionPreference()`가 true면 **Lenis를 아예 마운트하지 않는** 쪽이 더 단순하고 확실하다.

### 4.3 `syncTouch`
- 기본 false다. 터치는 네이티브 스크롤이고 Lenis는 값만 동기화한다(`isScrolling='native'`).
- true면 터치도 preventDefault하고 Lenis가 관성(`touchInertiaExponent`, `syncTouchLerp`)을 흉내 낸다. iOS<16에서 이상 동작이 알려져 있고(README Limitations), 네이티브 고무줄과 관성 감각을 잃는다.
- **Pottery 권장: false 고정 [inf].**

### 4.4 모달·중첩 스크롤러·Base UI 스크롤 잠금
- **Base UI `useScrollLock`**(`@base-ui/utils/useScrollLock.mjs`):
  - `getViewportScroller(html, body)`는 `<html>`이 overflow 요소면 html, 아니면 **body**를 고른다.
  - 안정적인 `scrollbar-gutter`가 지원되면 그 요소에 `overflow:hidden`만 걸고, 아니면 html은 `overflow:hidden|scroll`, body는 `position:relative; height:100dvh; overflow:hidden`으로 바꾸고 `data-base-ui-scroll-locked`를 붙인다.
  - 잠금은 `setTimeout(0)` 뒤에 걸린다(`ScrollLocker.acquire`).
- **Lenis와의 충돌 [inf: 두 소스를 읽고 내린 추론, 실행해 보지 않음]**:
  1. Lenis `autoToggle`은 **`rootElement`(=`<html>`)의 overflow**와 html의 `transitionend`만 본다(`lenis.ts:359-381`). 기본 html(overflow visible)에서는 Base UI가 **body**를 잠그므로 autoToggle이 반응하지 않는다.
  2. Lenis가 정지하지 않으면 window의 wheel 리스너가 계속 `preventDefault()`하고 `window.scrollTo`를 호출한다. `overflow:hidden`이어도 프로그램 스크롤은 막히지 않는다 → **모달 뒤 페이지가 움직이고**, 모달 안 스크롤 영역은 wheel이 막혀 **스크롤되지 않는다.**
  3. Lenis가 `stop()`되어 있어도 `data-lenis-prevent`나 `allowNestedScroll`이 없는 중첩 스크롤러는 wheel이 preventDefault돼 스크롤되지 않는다(`isPrevented` 검사가 `isStopped` 검사보다 먼저라서, prevent가 붙은 노드만 빠져나간다: `lenis.ts:599-640`).
- **레시피 처방**:
  ```tsx
  // registry recipe: components/smooth-scroll.tsx (opt-in, 아래 4.6 조건을 만족할 때만)
  export function SmoothScroll({ children }: { children: React.ReactNode }) {
    const reduce = useReducedMotionPreference();
    if (reduce) return <>{children}</>;                          // reduce면 마운트하지 않는다
    return (
      <ReactLenis root options={{ anchors: true, stopInertiaOnNavigate: true,
        prevent: (n) => n.closest?.("[data-base-ui-portal], [role=dialog], [role=listbox], [data-scroll-area-viewport]") != null }}>
        <LenisScrollLockBridge />{children}
      </ReactLenis>
    );
  }
  function LenisScrollLockBridge() {
    const lenis = useLenis();
    React.useEffect(() => {
      if (!lenis) return;
      const html = document.documentElement, body = document.body;
      const locked = () => /hidden|clip/.test(getComputedStyle(html).overflowY) || /hidden|clip/.test(getComputedStyle(body).overflowY);
      const sync = () => (locked() ? lenis.stop() : lenis.start());
      const mo = new MutationObserver(sync);
      mo.observe(html, { attributes: true, attributeFilter: ["style", "data-base-ui-scroll-locked"] });
      mo.observe(body, { attributes: true, attributeFilter: ["style"] });
      return () => mo.disconnect();
    }, [lenis]);
    return null;
  }
  ```
  - 셀렉터(`data-base-ui-portal` 등)는 Pottery 컴포넌트의 실제 속성을 확인해 고칠 것 **[inf]**. `stop()` 시 `.lenis-stopped { overflow: clip }`이 html에 걸리는데, 이것이 Base UI의 잠금 해제·복원과 충돌하지 않는지 verify flow로 확인한다(6.6절의 `modal-scroll` 검사).
- **앵커**: `anchors:true`면 같은 path의 `#hash` 클릭을 가로채 `scrollTo('#id')`한다. 이때 `scroll-margin-top`과 sticky 헤더 offset은 `anchors: { offset: -64 }`로 따로 줘야 할 수 있다 **[inf: Lenis가 scroll-margin을 읽는지 확인하지 않음]**. 해시 이동 후 **포커스는 옮기지 않는다** → 스킵 링크(`#main`)는 레시피에서 `prevent`하거나 `onComplete`에서 `focus({preventScroll:true})`한다.
- **라우터**: 1.3.30의 `reset()`을 라우터가 스크롤 위치를 정하기 직전(같은 task)에 부르고, `popstate`에서도 부른다(lenis SKILL.md 238-254행).
- 그 밖: `scroll-behavior: smooth`를 전역으로 두지 않는다(Lenis는 `behavior:'instant'`로 우회하지만 다른 코드가 충돌한다). iframe 위에서는 smooth가 멈춘다(`.lenis-smooth iframe { pointer-events:none }`). Safari는 60fps 상한, 저전력 모드는 30fps(README).

### 4.5 테스트 관점
- `autoRaf`는 rAF를 쓴다 → `page.clock.install()` 후에는 Lenis도 가짜 시계로 움직인다. `runFor(1000)`으로 glide를 끝까지 결정적으로 진행시킬 수 있다 **[inf]**.
- reduce 조건(`reducedMotion:"reduce"` context)에서 Lenis는 1:1이다 → wheel 600 후 1~2프레임 안에 `scrollY`가 +600이어야 한다.

### 4.6 언제 쓰지 않는가 (Pottery 기준 [inf])
- **기본값으로는 넣지 않는다.** 대시보드, 폼, 문서, 백오피스는 M1(빈도) 원칙상 스크롤 이징이 필요 없다.
- 스크롤이 WebGL이나 캔버스 렌더링과 프레임 단위로 동기화돼야 하는 마케팅 페이지에만 opt-in으로 쓴다. CSS 스크롤 타임라인만 쓰는 페이지는 **필요 없다**(네이티브 스크롤 그대로 compositor에서 돈다).
- 중첩 스크롤러가 많은 화면(테이블, ScrollArea, Combobox 목록)에서는 쓰지 않는다. iframe 임베드가 많아도, 가상화 리스트가 있어도 쓰지 않는다.

---

## 5. Split text와 number ticker

### 5.1 접근 가능한 구조
```tsx
// registry recipe: components/split-text.tsx
type By = "word" | "char";
export function SplitText({ text, by = "word", locale }: { text: string; by?: By; locale: string }) {
  const words = React.useMemo(() => [...new Intl.Segmenter(locale, { granularity: "word" }).segment(text)], [text, locale]);
  const graphemes = React.useMemo(() => new Intl.Segmenter(locale, { granularity: "grapheme" }), [locale]);
  let i = 0;
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="break-keep" data-split={by}>
        {words.map((w, k) =>
          !w.isWordLike ? w.segment /* 공백·문장부호는 텍스트 노드 그대로: 줄바꿈 기회 보존 */ :
          by === "word" ? <span key={k} className="split-piece" style={{ "--i": i++ } as React.CSSProperties}>{w.segment}</span> :
          <span key={k} className="inline-block whitespace-nowrap">{/* 단어 래퍼: 글자 사이 줄바꿈 금지 */}
            {[...graphemes.segment(w.segment)].map((g, j) => <span key={j} className="split-piece" style={{ "--i": i++ } as React.CSSProperties}>{g.segment}</span>)}
          </span>,
        )}
      </span>
    </>
  );
}
```
```css
@utility split-piece {
  display: inline-block;                 /* transform은 non-replaced inline에 적용되지 않는다 */
  animation: pottery-reveal var(--transition-duration-slow) var(--ease-out) both;
  animation-delay: calc(var(--i) * 30ms * var(--motion-slide));   /* reduce: 지연 0 [inf: 30ms 스태거는 토큰화 필요] */
}
```
- **sr-only 전문 + aria-hidden 조각**이 가장 견고하다. 제목이면 `<h1><SplitText …/></h1>`로 감싸 heading 이름 = 전문이 되게 한다. 일반 span에는 `aria-label`을 붙일 수 없다(ARIA prohibited) → sr-only 방식을 쓴다.
- 부작용 **[inf]**:
  - 복사할 때 sr-only 텍스트와 보이는 조각이 함께 복사될 수 있다.
  - 브라우저 번역은 sr-only 전문은 잘 번역하지만 조각난 aria-hidden 쪽은 단어별로 번역하거나 아예 건너뛴다.
  - find-in-page는 보이는 텍스트를 이어 붙여 찾으므로 대체로 동작한다.
- Pottery 기존 검사와의 관계: `verify.ts` `CLIPPED`가 sr-only(1px clip)를 이미 제외한다(`verify.ts:308`).

### 5.2 한국어 분할
- **`Intl.Segmenter('ko', {granularity:'word'})`는 어절(띄어쓰기) 단위로 나눈다.** Node 22.23 ICU 실측 결과:
  ```
  "포터리는 디자인 시스템이에요. Pottery 2.0, 한국어!" →
  [포터리는✓][ ][디자인✓][ ][시스템이에요✓][.][ ][Pottery✓][ ][2.0✓][,][ ][한국어✓][!]   (✓ = isWordLike)
  ```
  조사(는, 이에요)는 앞말에 붙어 남는다 → `word-break: keep-all`의 줄바꿈 단위와 일치한다. 브라우저 ICU 데이터에 따라 다를 수 있다 **[inf]**.
- **글자 단위는 `granularity:'grapheme'`**: NFD 한글(`'한글'.normalize('NFD')`, 코드 유닛 6개)도 grapheme 2개로 나오고, `👍🏽`도 1개로 나온다(실측). `str.split('')`이나 `[...str]`은 NFD 자모와 이모지 수식자를 쪼갠다 → Drift 후보.
- **줄바꿈 보존**:
  - 단어 조각을 inline-block으로 만들고 사이의 공백을 **텍스트 노드로 남겨 두면** keep-all 줄바꿈이 원문과 같다 **[inf]**.
  - 글자 조각을 inline-block으로 만들면, atomic inline 사이에 줄바꿈 기회가 생겨 **어절 중간에서 줄이 바뀐다** **[inf: CSS Text의 atomic inline 처리]** → 단어 래퍼에 `white-space: nowrap`(위 코드).
  - Tailwind `break-keep` = `word-break: keep-all`이다. 긴 URL 같은 토큰을 위해 `overflow-wrap: anywhere`(Tailwind `wrap-anywhere`)를 함께 검토한다.
  - Latin은 글자 분할 시 커닝과 합자가 깨진다(조각 경계에서 shaping이 끊긴다) **[inf]**.
- **줄 단위 분할**(줄마다 마스크 reveal):
  - 줄은 폰트, 너비, 언어, `textScale`에 따라 바뀐다 → **렌더 중에 계산하지 않는다.**
  - `await document.fonts.ready` 뒤에 단어 조각의 `offsetTop`으로 묶고, ResizeObserver로 다시 묶는다.
  - 묶음은 DOM 구조를 바꾸지 않고 `--line` 변수만 쓴다. 그러면 hydration mismatch와 레이아웃 변경이 없다 **[inf: 설계안]**.

### 5.3 CLS와 폰트
- 분할 마크업은 텍스트만으로 결정되는 순수 함수다 → SSR에서 같은 DOM이 나온다. **마운트 후에 DOM을 갈아 끼우는 방식**(GSAP SplitText처럼 effect에서 innerHTML을 교체)은 hydration 불일치와 깜빡임 위험이 있다.
- 애니메이션은 transform과 opacity뿐이다 → layout-shift로 집계되지 않는다(transform 변화는 CLS 대상이 아니다 [미확인: web.dev CLS 문서의 "transform 변경은 shift가 아님"]).
- 폰트 교체(FOUT)는 줄바꿈을 바꾸므로 CLS의 실제 원인이 된다 → `font-display`와 메트릭 override(`size-adjust`)는 폰트 레시피 쪽에서 처리한다. 애니메이션 시작은 `document.fonts.ready` 이후로 둔다(verify `SETTLE`도 `document.fonts.ready`를 기다린다, `verify.ts:273`).

### 5.4 Number ticker
```tsx
// registry recipe: components/number-ticker.tsx
export function NumberTicker({ value, locale, format }: { value: number; locale: string; format?: Intl.NumberFormatOptions }) {
  const fmt = React.useMemo(() => new Intl.NumberFormat(locale, format), [locale, format]);
  const final = fmt.format(value);
  const live = React.useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotionPreference(live);
  React.useEffect(() => {
    const el = live.current!; if (reduce) return;
    let raf = 0;
    const io = new IntersectionObserver(([e], obs) => {
      if (!e.isIntersecting) { el.textContent = fmt.format(0); return; } // 처음부터 보이면 0으로 되돌리지 않는다(아래)
      obs.disconnect();
      const t0 = performance.now(), dur = 1000;                          // M9: 2s 미만, [inf] 토큰화 필요
      const tick = (t: number) => {
        const p = Math.min(1, (t - t0) / dur), eased = 1 - (1 - p) ** 3;
        el.textContent = fmt.format(Math.round(value * eased));          // React 리렌더 없이 텍스트만
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
    // 마운트 시점에 이미 보이는 수치는 애니메이션하지 않는다(최종값 → 0으로 깜빡이는 것 방지)
    const r = el.getBoundingClientRect();
    if (r.top < innerHeight && r.bottom > 0) return;
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [value, fmt, reduce]);
  return (
    <span className="inline-grid tabular-nums">
      <span className="sr-only">{final}</span>
      <span aria-hidden="true" className="invisible [grid-area:1/1]">{final}</span>   {/* 최종 너비 예약 → 폭 변화로 인한 shift 없음 */}
      <span aria-hidden="true" ref={live} className="[grid-area:1/1] text-end">{final}</span>
    </span>
  );
}
```
- SSR과 JS 없음에서는 최종값이 보인다. 스크린리더는 최종값만 읽는다(`aria-live` 금지: 프레임마다 읽힌다).
- `font-variant-numeric: tabular-nums` + 최종값 너비 예약으로 뒤 콘텐츠가 밀리지 않는다.
- 포맷은 `Intl.NumberFormat(locale)`이다. Drift `locale-free-format`, `formatted-number-prop`와 일관된다.
- CSS `@property --n` + `counter()` 티커는 천 단위 구분자와 로케일 포맷이 없어 큰 수에는 쓰지 않는다 **[inf]**.
- `setInterval`로 숫자를 올리는 구현은 M8과 M9에 어긋난다.

---

## 6. Playwright로 결정적으로 테스트하기

### 6.0 무엇이 무엇을 통제하나
| 애니메이션 종류 | 시계 | 결정적으로 만드는 법 |
|---|---|---|
| CSS scroll/view timeline | 스크롤 위치 | `scrollTo({top, behavior:"instant"})` + rAF 2번 → `getComputedStyle` |
| Motion 가속(WAAPI+ScrollTimeline) | 스크롤 위치 | 위와 같다 |
| CSS transition/animation, WAAPI(시간 기반) | 브라우저 document timeline (**`page.clock`이 통제하지 않음**) | `getAnimations()`의 `pause()` + `currentTime`, CDP `Animation.setPlaybackRate`/`seekAnimations`, 스크린샷 `animations:"disabled"` |
| rAF/타이머 루프(Lenis, ticker, Motion JS 경로) | `page.clock`이 가짜로 만듦: `Date`, `setTimeout/Interval`, `requestAnimationFrame`, `requestIdleCallback`, `performance`, `Event.timeStamp` | `page.clock.install()` → `runFor(ms)` / `pauseAt` / `fastForward` |
| Motion 전부 | `MotionGlobalConfig.useManualTiming = true`면 WAAPI를 쓰지 않고 JS로 돈다(`motion-dom/.../supports/waapi.ts` 주석). `skipAnimations`/`instantAnimations`도 있다 | 프리뷰가 앱의 Motion 인스턴스에 플래그를 세팅해야 한다 [inf] |
- `page.clock` 문서(열람 확인): `install`은 다른 clock 호출보다 **먼저** 해야 한다(순서가 어긋나면 undefined behavior). `runFor`는 "fires all timers and animation frames"다. CSS와 WAAPI 언급은 없다. — [playwright.dev/docs/clock](https://playwright.dev/docs/clock)
- **함정**: clock을 `pauseAt`하면 페이지 안의 `await new Promise(requestAnimationFrame)`이 영원히 멈춘다 → 정지 상태에서는 `page.clock.runFor(32)`로 프레임을 진행시킨다.

### 6.1 공통 헬퍼
```ts
// tests/helpers/motion.ts
import type { Page } from "playwright";

export const frames = (page: Page, n = 2) =>
  page.evaluate((n) => new Promise<void>((r) => { const step = (k: number) => (k ? requestAnimationFrame(() => step(k - 1)) : r()); step(n); }), n);

export async function scrollToY(page: Page, y: number | "bottom") {
  await page.evaluate((y) => window.scrollTo({ top: y === "bottom" ? document.documentElement.scrollHeight : y, behavior: "instant" }), y);
  await frames(page, 2); // compositor 기반 스크롤 애니메이션의 computed style 반영을 기다린다 [inf: 2프레임이면 충분한지 엔진별 확인]
}

export const listAnimations = (page: Page) =>
  page.evaluate(() => document.getAnimations().map((a) => {
    const fx = a.effect as KeyframeEffect | null;
    return {
      name: (a as CSSAnimation).animationName ?? (a as CSSTransition).transitionProperty ?? a.id,
      timeline: a.timeline?.constructor.name,          // DocumentTimeline | ScrollTimeline | ViewTimeline
      playState: a.playState,
      progress: fx?.getComputedTiming().progress ?? null,
      iterations: fx?.getTiming().iterations,
      duration: fx?.getTiming().duration,
      target: fx?.target ? fx.target.tagName.toLowerCase() + (fx.target.id ? "#" + fx.target.id : "") : null,
      pseudo: fx?.pseudoElement ?? null,               // "::view-transition-group(root)" 등
    };
  }));

/** 시간 기반 애니메이션을 특정 시점에 고정: 10% 속도 대신 특정 프레임 스냅샷 */
export const freezeTimeAnimationsAt = (page: Page, ms: number) =>
  page.evaluate((ms) => {
    for (const a of document.getAnimations()) if (a.timeline === document.timeline) { a.pause(); a.currentTime = ms; }
  }, ms);
```
- CDP 대안(Chromium): `const cdp = await page.context().newCDPSession(page); await cdp.send("Animation.enable"); await cdp.send("Animation.setPlaybackRate", { playbackRate: 0.1 });` — DevTools "10% 속도"를 그대로 재현한다(pottery-motion "Check it"). `Animation.seekAnimations({ animations: ids, currentTime })`의 id는 `Animation.animationStarted` 이벤트로 받는다.

### 6.2 reduced motion
```ts
const ctx = await browser.newContext({ reducedMotion: "reduce" });  // verify는 이미 condition.motion으로 이렇게 한다(verify.ts:390)
await page.emulateMedia({ reducedMotion: "reduce" });             // 테스트 도중 전환: 실시간 반응 확인
await page.evaluate(() => document.documentElement.setAttribute("data-motion", "reduce")); // 토큰 경로 2
```
- 실시간 전환 검사가 유용한 이유: Lenis는 실시간으로 반응하지만 Motion `useReducedMotion`은 초기값만 읽는다(3.2절). 전환 후 동작이 다르면 Pottery 브리지 hook이 필요하다는 증거다.

### 6.3 스크롤 스크립팅
```ts
// (a) 결정적 점프: 상태 스토리용
await scrollToY(page, 1200);
// (b) 실제 입력: hijack·관성 검사용. mouse.wheel은 스크롤 완료를 기다리지 않는다(API 문서)
await page.mouse.move(640, 450);                      // 휠은 포인터 아래 스크롤러로 간다
await page.mouse.wheel(0, 600);
await page.waitForFunction(() => new Promise((r) => {  // 3프레임 연속 정지하면 settle
  let last = scrollY, still = 0;
  const f = () => { still = scrollY === last ? still + 1 : 0; last = scrollY; still >= 3 ? r(true) : requestAnimationFrame(f); };
  requestAnimationFrame(f);
}), null, { timeout: 3000 });
// (c) 키보드: body에 포커스가 있을 때
await page.locator("body").click({ position: { x: 5, y: 5 } }); // 또는 document.activeElement.blur()
await page.keyboard.press("PageDown"); await page.keyboard.press("End"); await page.keyboard.press("Home");
// (d) 요소로: 역할·이름으로 찾는다(verify flow 규약)
await page.getByRole("heading", { name: "가격" }).evaluate((el) => el.scrollIntoView({ block: "start", behavior: "instant" }));
```
- `scrollend` 이벤트(Chrome 114, Firefox 109, Safari 26.x [미확인])로 기다릴 수도 있지만, Lenis는 프레임마다 instant scrollTo를 해서 scrollend가 여러 번 날 수 있다 **[inf]** → 위의 "3프레임 정지"가 더 견고하다.

### 6.4 스크롤 하이재킹 검사
```ts
// 1) 싸고 엔진 무관: 합성 cancelable 이벤트가 preventDefault되는가
const hijack = await page.evaluate(() => {
  const at = document.elementFromPoint(innerWidth / 2, innerHeight / 2) ?? document.body;
  const w = new WheelEvent("wheel", { deltaY: 100, bubbles: true, cancelable: true, composed: true });
  at.dispatchEvent(w);
  return { wheelPrevented: w.defaultPrevented };
});
// 2) Chromium: 비-passive wheel/touch 리스너 목록(어디서 등록했는지까지)
const cdp = await page.context().newCDPSession(page);
const nonPassive = [];
for (const expr of ["window", "document"]) {
  const { result } = await cdp.send("Runtime.evaluate", { expression: expr });
  const { listeners } = await cdp.send("DOMDebugger.getEventListeners", { objectId: result.objectId!, depth: -1, pierce: true });
  for (const l of listeners)
    if (/^(wheel|mousewheel|touchstart|touchmove)$/.test(l.type) && !l.passive)
      nonPassive.push({ on: expr, type: l.type, node: l.backendNodeId, at: `${l.scriptId}:${l.lineNumber}:${l.columnNumber}` });
}
// 3) 실제 결과: reduce 조건에서는 네이티브와 같아야 한다
const y0 = await page.evaluate(() => scrollY);
await page.mouse.move(640, 450); await page.mouse.wheel(0, 600); /* settle (6.3 b) */
const moved = (await page.evaluate(() => scrollY)) - y0;   // 문서 높이가 충분하면 ≈ 600
```
- CDP 타입(`playwright-core/types/protocol.d.ts:6037-6105`): `EventListener { type, useCapture, passive, once, scriptId, lineNumber, columnNumber, handler?, originalHandler?, backendNodeId? }`, 파라미터 `{ objectId, depth?, pierce? }`.
- 해석 **[inf]**:
  - Chrome은 window/document/body의 touch·wheel 리스너를 기본 passive로 취급한다(intervention). 그래서 **`passive:false`가 보이면 명시적 opt-out**이다.
  - React 17+는 루트에 wheel·touchstart·touchmove를 passive로 단다.
  - Lenis는 `passive:false` 4개를 단다.
  - 지도, 캔버스 줌, 캐러셀 드래그는 정당한 예외다 → 요소 범위(`backendNodeId`)가 루트가 아니면 warn, window/document/html/body면 error.
- `moved`가 600보다 많이 작거나 settle이 300ms를 넘으면 가로채기나 가짜 관성이다. full 조건에서는 Lenis 레시피만 예외로 허용하고, reduce 조건에서는 예외가 없다.

### 6.5 Focus not obscured (WCAG 2.4.11 AA)
```ts
export const FOCUS_OBSCURED = `(() => {
  const el = document.activeElement;
  if (!el || el === document.body) return null;
  const r = el.getBoundingClientRect();
  if (r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) return "out of view";
  const pts = [[.5,.5],[.15,.15],[.85,.15],[.15,.85],[.85,.85]].map(([x,y]) => [
    Math.min(Math.max(r.left + r.width*x, 0), innerWidth-1), Math.min(Math.max(r.top + r.height*y, 0), innerHeight-1)]);
  const covered = pts.filter(([x,y]) => { const h = document.elementFromPoint(x,y); return !(h && (h === el || el.contains(h))); });
  if (covered.length === pts.length) {                     // 2.4.11: 완전히 가려지면 실패(2.4.12는 일부도 실패)
    const h = document.elementFromPoint(pts[0][0], pts[0][1]);
    return "covered by " + (h ? h.tagName.toLowerCase() + (h.getAttribute("data-pottery-name") ? "[" + h.getAttribute("data-pottery-name") + "]" : "") : "nothing");
  }
  let o = 1; for (let n = el; n; n = n.parentElement) o *= +getComputedStyle(n).opacity;   // 애니메이션 중인 값이 computed에 반영된다
  if (o < 0.99) return "opacity " + o.toFixed(2);         // elementFromPoint는 opacity를 무시하므로 따로 잰다
  if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return "not visible";
  return null;
})()`;
// 사용: input:keyboard 조건에서 Tab을 N번 누르며 매번 평가
for (let i = 0; i < 40; i++) { await page.keyboard.press("Tab"); await frames(page, 2); const f = await page.evaluate(FOCUS_OBSCURED); if (f) findings.push(f); }
```
- sticky 헤더 + 앵커/포커스 스크롤 → `scroll-padding-top`이 없으면 "covered by header"가 잡힌다. 1.3절 4번(range가 너무 김)은 "opacity 0.7"로 잡힌다.

### 6.6 CPU 스로틀, Long Animation Frames, CLS
```ts
const cdp = await page.context().newCDPSession(page);
await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });   // 1 = 없음, 4 = 4배 느림(protocol.d.ts:7304)
await page.evaluate(() => {
  const w = window as any; w.__loaf = []; w.__cls = 0; w.__shifts = [];
  new PerformanceObserver((l) => { for (const e of l.getEntries() as any[]) w.__loaf.push({
    d: Math.round(e.duration), b: Math.round(e.blockingDuration),
    scripts: (e.scripts ?? []).slice(0, 3).map((s: any) => `${s.invoker} ${s.sourceURL}:${s.sourceCharPosition} ${Math.round(s.duration)}ms`) }); })
    .observe({ type: "long-animation-frame", buffered: true });         // Chrome 123+ [미확인 버전]
  new PerformanceObserver((l) => { for (const e of l.getEntries() as any[]) if (!e.hadRecentInput) {
    w.__cls += e.value; w.__shifts.push(e.sources?.map((s: any) => s.node?.nodeName)); } })
    .observe({ type: "layout-shift", buffered: true });
});
// 위에서 아래까지 실제 휠로 스크롤
const h = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
await page.mouse.move(640, 450);
for (let y = 0; y < h; y += 400) { await page.mouse.wheel(0, 400); await frames(page, 3); }
const { loaf, cls } = await page.evaluate(() => ({ loaf: (window as any).__loaf, cls: (window as any).__cls }));
await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
```
- 판정 제안 **[inf: 임계값은 실측 후 조정]**: 스크롤 중 LoAF `duration ≥ 100ms`가 1개 이상이면 warn, `blockingDuration` 합이 300ms를 넘으면 warn. CLS ≥ 0.1이면 error, 0.05~0.1이면 warn. 스크롤은 `hadRecentInput`을 세우지 않으므로 스크롤 중 일어난 shift도 집계된다 [미확인: web.dev CLS 정의].
- 스크롤 타임라인(compositor)은 메인 스레드를 4배 느리게 해도 LoAF가 생기지 않아야 한다. JS 폴백 parallax(Motion의 px 오프셋, scroll 이벤트 + `getBoundingClientRect`)는 여기서 드러난다.
- `longtask`(50ms+) 엔트리는 원인 스크립트 정보가 빈약하다. LoAF의 `scripts[]`가 더 쓸모 있다.

### 6.7 JS 없는 렌더링
```ts
const ctx = await browser.newContext({ javaScriptEnabled: false });
const page = await ctx.newPage(); await page.goto(ssrUrl);
const hidden = await page.evaluate(() => [...document.querySelectorAll("main *")].filter((el) => {
  if (!el.textContent?.trim() || el.closest("[aria-hidden=true], .sr-only")) return false;
  const s = getComputedStyle(el); return s.opacity === "0" || s.visibility === "hidden";
}).slice(0, 5).map((el) => el.tagName));
```
- Pottery 프리뷰는 클라이언트 렌더링이다(`#root` 자식을 기다림, `verify.ts:403`) → **스토리에는 적용할 수 없고 SSR된 `pages`에만 적용한다.** 스토리에서 같은 위험("JS가 와야 보임")을 잡는 정적 대응은 Drift 규칙이다(7.3절).
- 스토리용 동적 대체: 모든 애니메이션을 `cancel()`한 뒤(=기본 스타일) 텍스트를 가진 요소의 opacity와 visibility를 확인한다. "기본 상태가 보인다"를 직접 검증하는 셈이다.

### 6.8 View transition 검사
```ts
// flow에서 내비게이션을 클릭한 직후(전환 진행 중)
const vt = (await listAnimations(page)).filter((a) => a.pseudo?.startsWith("::view-transition"));
// reduce 조건: group 애니메이션 duration이 0이어야 한다(old/new 크로스페이드는 허용)
const moving = vt.filter((a) => a.pseudo!.startsWith("::view-transition-group") && (a.duration as number) > 0);
// 끝난 뒤: 포커스가 body가 아니고 가려지지 않았는지
await page.waitForFunction(() => document.getAnimations().every((a) => !(a.effect as KeyframeEffect)?.pseudoElement?.startsWith("::view-transition")));
const focusOk = await page.evaluate(() => document.activeElement !== document.body);
```
- 진행 중인 VT의 의사 요소 애니메이션은 `document.getAnimations()`에 `effect.pseudoElement = "::view-transition-group(name)"`으로 나타난다 [미확인: 엔진별 확인].

### 6.9 `verify.ts`의 `SETTLE` 수정 (구체적 버그 후보)
- 현재(`packages/dashboard/server/verify.ts:272-289`): `running = getAnimations().filter(a => (a.pending || a.playState === "running") && iterations !== Infinity)` → `Promise.allSettled(running.map(a => a.finished))`를 1.5초 deadline과 race한다.
- 스크롤 타임라인 애니메이션은 뷰포트 밖이나 중간 진행도에서 `playState === "running"`이고 `finished`는 진행도가 끝에 닿을 때까지 resolve되지 않는다 → **스크롤 레시피가 있는 스토리는 SETTLE마다 1.5초씩 낭비한다 [inf: 실측 필요]**(flow가 있으면 2번).
- 수정안:
  ```js
  const running = document.getAnimations().filter((a) =>
    a.timeline === document.timeline &&                         // 시간 기반만 기다린다
    (a.pending || a.playState === "running") &&
    a.effect && a.effect.getTiming().iterations !== Infinity);
  ```

---

## 7. 제안: 최소 verify 검사, Drift 패턴, flow의 `scroll` 단계

### 7.1 스토리 표시와 조건
- 몰입형 레시피 스토리는 `tags: ["immersive"]`(또는 `devices.ts`의 기존 `only:` 메커니즘처럼 `only: "immersive"`)로 표시한다. 비싼 검사는 여기에만 돈다.
- `devices.ts` 추가 제안: `oneAxis`에 `{ cpu: "slow", only: "immersive" }`(Chromium, CDP 4x)를 넣고, `POTTERY_AXES`에 `{ motion: "attr" }`(media는 no-preference, `<html data-motion="reduce">`)를 넣는다. 후자는 토큰과 브리지 hook이 속성 경로에서도 같은 결과를 내는지 본다. immersive 스토리만 대상이다.

### 7.2 검사 목록 (이름 / 단언 / 비용)
| # | 이름 | 단언 | 비용(스토리·조건당, [inf] 추정) | 대상 |
|---|---|---|---|---|
| 0 | (인프라) `SETTLE` 타임라인 필터 | 6.9절 | 비용 감소(최대 −3s) | 전체 |
| 1 | `reveal-complete` | 위→아래로 0.8×뷰포트씩 점프. 각 위치에서 **뷰포트 안에 완전히 들어온 모든 텍스트·컨트롤 요소의 유효 opacity ≥ 0.99, translate/scale이 항등(±1px)**. 끝까지 간 뒤 맨 위로 돌아와 다시 확인한다(IO 기반 reveal의 되돌림 확인). `motion:reduce`/`attr`에서는 **스크롤하지 않은 상태에서도 문서 전체 요소의 opacity가 1**이다 | 스텝 수 × ~30ms. 긴 페이지는 1~2s | immersive |
| 2 | `scroll-hijack` | 6.4절의 (1) 합성 wheel `defaultPrevented === false`, (2) window/document/html/body에 비-passive wheel/touch 리스너 0개(Chromium), (3) `reduce`에서 wheel 600 → 3프레임 안에 ±2px. full 조건의 Lenis 레시피는 (1)(2)를 warn으로 낮추고 (3)은 1s 안에 도달하면 통과 | ~300ms | immersive(1·2는 전체에 싸게 적용 가능) |
| 3 | `keyboard-scroll` | `input:keyboard`에서 PageDown·Space·End·Home이 scrollY를 바꾼다. End 뒤에 `scrollY ≥ max−2` | ~200ms | immersive |
| 4 | `focus-in-view` | `input:keyboard`에서 Tab 최대 40회. 각 포커스가 6.5절 `FOCUS_OBSCURED`를 통과한다(완전 가림, opacity < 0.99, 뷰포트 밖 → error) | Tab당 ~20ms | 페이지·immersive. 키보드 축이 이미 `locked` |
| 5 | `motion-static-under-reduce` | `reduce`/`attr`에서 스크롤 위치 0, 중간, 끝 세 곳과 시간 0, 1s(clock) 두 시점에 요소별 `translate/scale/rotate/transform` computed 값을 비교한다. **스크롤 자체 말고는 변하지 않는다**(opacity 변화는 허용) | ~400ms | immersive |
| 6 | `loops-pausable` (M9) | `getAnimations()` 중 시간 기반이면서 `iterations === Infinity`이거나 `duration ≥ 2000ms`인 것은 `role=progressbar|status`의 자손이 아니면 같은 섹션에 일시정지 컨트롤(`button[aria-pressed]` 또는 `[data-pottery-pause]`)이 있어야 한다. reduce에서는 자동 시작한 루프가 없어야 한다 | ~50ms | 전체 |
| 7 | `split-text-name` | `[data-split]` 조상 heading의 접근 가능한 이름(`getByRole('heading',{name})`)이 보이는 텍스트(공백 정규화)와 같다. `aria-hidden` 조각 바깥에 sr-only 전문이 있다 | ~30ms | split text가 있는 스토리 |
| 8 | `view-transition` | flow 내비게이션 뒤: (a) reduce에서 `::view-transition-group` duration = 0, (b) 전환이 끝난 뒤 `activeElement ≠ body`이고 4번을 통과, (c) 전환 시간 ≤ `duration-slow` + 100ms | ~300ms | route-transition 스토리 |
| 9 | `scroll-perf` | `cpu:slow` 조건에서 6.6절: LoAF ≥100ms → warn, CLS ≥0.1 → error, ≥0.05 → warn | 3~6s | immersive, `full` 세트 또는 `--changed` |
| 10 | `no-js-content` | SSR `pages`만: `javaScriptEnabled:false`로 `main`의 텍스트 요소가 opacity 0이나 hidden이 아니다 | 페이지 로드 1회 | pages |
| 11 | `modal-scroll` | Lenis 레시피가 있는 페이지: Dialog를 연다 → 팝업 위에서 wheel → 팝업 `scrollTop`이 늘고 `window.scrollY`는 그대로다 → 닫은 뒤 wheel이 다시 페이지를 움직인다 | ~600ms | smooth-scroll 레시피 |
- 스크린샷 규칙: flow의 마지막이 `scroll`이면 `fullPage:false`(그 상태 = 뷰포트)로 찍는다. 그 외 immersive 스토리의 fullPage 스크린샷은 `animations:"disabled"`로 찍는다(1.3절 6번에 따라 스크롤 애니메이션이 cancel되어 기본 상태 = 전부 보임) **[inf]**.
- 모든 검사의 finding 형식은 기존 `VerifyFinding { kind, severity, message, nodes }`이다. `kind`에 `"motion" | "scroll" | "focus" | "perf"`를 추가한다.

### 7.3 Drift 패턴 (정적)
| 규칙 id(제안) | 잡는 것 | 수준 |
|---|---|---|
| `animation-timeline-order` | CSS에서 같은 규칙 안에 `animation-timeline`이 `animation:` shorthand보다 **앞**에 있음. className에 `animate-*`와 `[animation-timeline:…]`가 함께 있음(순서 비보장) | error |
| `scroll-hidden-base` | `scroll-reveal`(또는 `animation-timeline`을 가진 utility)과 `opacity-0`/`invisible`/`translate-y-*` 기본 숨김 클래스를 같은 요소에 씀 | error |
| `reveal-range-too-long` | reveal용 `animation-range`의 끝이 `entry 100%`보다 뒤(`cover N%`(N>0), `contain …`, `exit …`) | warn |
| `overflow-hidden-scroller` | `scroll-reveal`/`parallax-*` 조상 후보 파일(레이아웃)에 `overflow-x-hidden`/`overflow-hidden` → `overflow-x-clip`/`overflow-clip`을 제안 | warn |
| `non-passive-scroll-listener` | `addEventListener('wheel' \| 'touchmove' \| 'touchstart' \| 'mousewheel', …, { passive: false })`, 또는 그 핸들러 안의 `preventDefault()`. `onWheel` React prop 안의 `preventDefault()`(React는 passive로 달아 경고만 나고 동작하지 않음 [inf]) | error(예외 사유 필수) |
| `lenis-config` | `new Lenis(`/`<ReactLenis`에서 `respectReducedMotion: false`, `syncTouch: true`, `lenis.css` import 없음, 전역 `scroll-behavior: smooth`와 공존 | error / warn |
| `motion-config-reduced` | `motion` 패키지 사용 + 루트에 `reducedMotion` 없는 `MotionConfig`나 `MotionConfig` 자체가 없음(기본 `"never"`) | warn |
| `scroll-linked-motion-value` | `useScroll`/`useTransform` 결과가 `style={{ x\|y\|scale\|rotate… }}`에 바로 들어가고, 같은 컴포넌트에 `useReducedMotion`/`useReducedMotionPreference` 분기가 없음 | warn |
| `manual-view-transition` | React 19.3 이상 프로젝트에서 `document.startViewTransition(` 직접 호출(React 문서: 직접 호출하지 말 것). `<19.3`에서는 `flushSync` 없이 호출 | warn |
| `view-transition-name-static` | `.map(` 안에서 고정 문자열 `viewTransitionName`/`view-transition-name`/`<ViewTransition name="…">`(중복 이름) | error |
| `naive-text-split` | 보이는 문자열에 `.split('')`, `Array.from(str)`, `[...str]`로 글자를 분할 → `Intl.Segmenter` grapheme 사용 제안. `.split(' ')`도 warn(문장부호 처리) | warn |
| `split-without-sr-text` | `aria-hidden` 조각 묶음이 있는데 형제·부모에 `sr-only` 전문이 없음 | error |
| `pointer-effect-ungated` | `onPointerMove`/`onMouseMove`에서 transform이나 CSS 변수를 쓰는 코드가 `pointerType` 검사도 `(pointer: fine)` 게이트도 없음 | warn |
| `timer-counter` | `setInterval`/`setTimeout`으로 숫자·텍스트를 갱신하는 루프(M8) | warn |
| 기존 재사용 | `transition-all`, `motion-reduce:`(M6), 원시 ms·cubic-bezier, `locale-free-format`(ticker), `hardcoded`(raw px 이동량 → `--motion-*` 토큰) | 기존 수준 |

### 7.4 flow의 `scroll` 단계
현재 `FlowStep` 유니온(`verify.ts:320-326`)은 `click | fill | select | press | waitFor`이다. 추가 제안:
```ts
export type ScrollTarget =
  | "top" | "bottom"
  | { y: number }                          // px (결정적이지만 뷰포트·텍스트 배율 축마다 의미가 달라진다)
  | { progress: number }                   // 0..1, 문서 스크롤 비율: 축에 무관하게 안정적
  | { role: string; name: FlowName };      // 기존 규약대로 역할·접근 이름으로 찾은 요소의 시작으로

export type FlowStep =
  | /* 기존 5종 */
  | { scroll: { to: ScrollTarget; by?: "jump" | "wheel" | "keyboard"; within?: { role: string; name: FlowName } } };
```
- 실행(`runFlow`에 분기 추가):
  ```ts
  } else if ("scroll" in step) {
    const { to, by = "jump", within } = step.scroll;
    const scroller = within ? page.getByRole(within.role, { name: toName(within.name) }) : null;
    if (by === "jump") {
      if (typeof to === "object" && "role" in to) {
        await page.getByRole(to.role, { name: toName(to.name) }).evaluate((el) => el.scrollIntoView({ block: "start", behavior: "instant" }), undefined, options);
      } else {
        const fn = (el: Element | null, t: any) => {
          const s = el ?? document.scrollingElement!; const max = s.scrollHeight - s.clientHeight;
          const top = t === "top" ? 0 : t === "bottom" ? max : "progress" in t ? max * t.progress : t.y;
          s.scrollTo({ top, behavior: "instant" });
        };
        scroller ? await scroller.evaluate(fn, to) : await page.evaluate(([t]) => fn(null, t), [to]);
      }
    } else if (by === "wheel") {
      // 대상까지의 거리를 400px 단위로 실제 휠 입력: hijack·관성까지 포함해 사람처럼
      /* 목표 y를 계산 → 매 틱 후 settle(6.3 b) → 목표에 닿거나 진척이 멈추면 종료, 멈추면 finding */
    } else {
      /* keyboard: PageDown/End/Home으로 목표 방향 이동 */
    }
    await page.evaluate(SETTLE);   // 6.9 수정본: 시간 기반만 기다리고 프레임 2개
  }
  ```
  - 기본은 `jump`다(결정적). `wheel`은 hijack이 섞인 실제 경로를 상태로 남기고 싶을 때 쓴다. 터치 조건(`input:touch`)에서 `wheel`은 CDP `Input.dispatchTouchEvent` 스와이프로 바꾸거나 `jump`로 강등한다 **[inf]**.
  - 진척이 멈추면(스크롤 잠김, 하이재킹) 기존 flow처럼 `kind:"flow"` finding을 내고 그 상태에서 검사를 계속한다("멈춘 곳이 스크린샷에 보인다"는 현 설계와 일치, `verify.ts:343-346`).
  - `describeStep`: `scroll to bottom`, `scroll to heading “가격” (wheel)`.
- 스토리 예:
  ```tsx
  /** 가격 섹션까지 내려온 상태: 카드가 모두 드러나 있다. */
  export const AtPricing = {
    tags: ["immersive"],
    render: () => <Landing />,
    flow: () => [{ scroll: { to: { role: "heading", name: sample({ en: "Pricing", ko: "가격" }) } } }],
  };
  /** 끝까지 휠로 내려온 상태: 하이재킹 없이 바닥에 닿는다. */
  export const ScrolledToEnd = { tags: ["immersive"], render: () => <Landing />, flow: () => [{ scroll: { to: "bottom", by: "wheel" } }] };
  /** 모달 안 목록 스크롤: 뒤 페이지는 그대로다. */
  export const DialogListScrolled = {
    render: () => <Landing />,
    flow: () => [
      { click: { role: "button", name: sample({ en: "See all plans", ko: "요금제 전체 보기" }) } },
      { scroll: { to: "bottom", by: "wheel", within: { role: "dialog", name: sample({ en: "Plans", ko: "요금제" }) } } },
    ],
  };
  ```
- 이것만으로 1, 4, 5, 8, 11번 검사가 "스크롤된 상태"에서 그대로 돈다. 별도 하네스 없이 기존 검사(overflow, clipped, axe, 스크린샷)도 그 상태에서 실행된다.

### 7.5 pottery-motion 스킬 보강 제안 (요지)
- M10 **스크롤 연동은 위치의 함수**: `scroll-reveal`/`parallax-layer` utility만 쓴다. 숨긴 상태는 keyframe에만 두고, range는 `entry 100%` 안에서 끝낸다. `linear`가 맞다(easing 토큰 예외).
- M11 **입력을 가로채지 않는다**: wheel·touch `passive:false` 금지. smooth scroll은 레시피(Lenis)로만 쓰고, reduce면 마운트하지 않는다. 모달·중첩 스크롤러 브리지를 반드시 함께 둔다.
- M12 **포인터 효과는 `(hover:hover) and (pointer:fine)` + 토큰**이다. 텍스트와 컨트롤 자체를 parallax하거나 tilt하지 않는다.
- "Check it"에 추가: `motion:reduce`뿐 아니라 immersive 스토리의 `reveal-complete`, `focus-in-view` 결과를 본다. 스크롤 상태 스토리를 하나 이상 만든다.

---

## 8. 출처

**플랫폼·문서 (이번 세션 열람)**
- MDN `animation-timeline`(Baseline 2026-10, shorthand reset-only): https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/animation-timeline
- Firefox 159 개발자 노트(스크롤 기반 애니메이션 기본 활성화): https://developer.mozilla.org/en-US/Firefox/Releases/159
- Chrome, scroll-triggered animations(Chrome 145): https://developer.chrome.com/blog/scroll-triggered-animations
- Chrome, cross-document view transitions: https://developer.chrome.com/docs/web-platform/view-transitions/cross-document
- React 19.3 발표: https://react.dev/blog/2026/09/09/react-19-3
- React `<ViewTransition>` 레퍼런스: https://react.dev/reference/react/ViewTransition
- React Router view transitions: https://reactrouter.com/how-to/view-transitions
- Next.js 16.2 view transitions 가이드: https://unpkg.com/next@16.2.7/dist/docs/01-app/02-guides/view-transitions.md (공식: https://nextjs.org/docs/app/guides/view-transitions)
- Motion bundle size: https://motion.dev/docs/react-reduce-bundle-size
- Motion accessibility: https://motion.dev/docs/react-accessibility
- Playwright clock: https://playwright.dev/docs/clock

**검색 요약으로만 확인(원문 미열람)**
- WebKit Safari 26.0: https://webkit.org/blog/17333/webkit-features-in-safari-26-0/ / 스크롤 애니메이션 가이드: https://webkit.org/blog/17101/a-guide-to-scroll-driven-animations-with-just-css/
- Safari 26.5 release notes: https://developer.apple.com/documentation/safari-release-notes/safari-26_5-release-notes
- web.dev 2026-10 플랫폼 소식: https://web.dev/blog/web-platform-10-2026 , InfoQ: https://infoq.com/news/2026/12/firefox-159-scroll-animations
- Same-document VT Baseline: https://web.dev/blog/same-document-view-transitions-are-now-baseline-newly-available
- caniuse cross-document VT: https://caniuse.com/cross-document-view-transitions
- Next.js viewTransition config: https://nextjs.org/docs/app/api-reference/config/next-config-js/viewTransition

**소스 (로컬 클론·node_modules)**
- motion @ a0edfa4: `packages/framer-motion/src/value/use-scroll.ts`, `value/use-transform.ts`, `render/dom/scroll/{index,attach-animation,track}.ts`, `render/dom/scroll/utils/{get-timeline,offset-to-range,can-use-native-timeline}.ts`, `context/MotionConfigContext.tsx`, `utils/reduced-motion/*.ts`, `components/AnimateView/*`, `animation/hooks/use-scope-motion.ts`; `packages/motion-dom/src/animation/waapi/{accelerate.ts,utils/accelerated-values.ts,supports/waapi.ts,transforms/TransformAnimation.ts}`, `render/VisualElement.ts`, `animation/interfaces/visual-element-target.ts`, `projection/node/create-projection-node.ts`, `scope/{index,media}.ts`, `gestures/hover.ts`; `packages/motion-utils/src/global-config.ts`
- lenis @ 5d74a65: `packages/core/src/{lenis.ts,virtual-scroll.ts,types.ts}`, `packages/core/lenis.css`, `README.md`, `skills/lenis/SKILL.md`, `packages/react/src/{provider.tsx,types.ts}`
- Base UI: `node_modules/.pnpm/@base-ui+utils@0.5.0_…/node_modules/@base-ui/utils/useScrollLock.mjs`
- Playwright 1.65.2: `playwright-core/types/protocol.d.ts`(DOMDebugger.EventListener 6037행, getEventListeners 6084행, setCPUThrottlingRate 7304행), `types/types.d.ts`(screenshot `animations` 13656행), `lib/coreBundle.js`(animations disabled 구현 23112행)

**[미확인] 기존 지식(다음 조사 때 원문 확인)**
- CDP DOMDebugger: https://chromedevtools.github.io/devtools-protocol/tot/DOMDebugger/ · Emulation: https://chromedevtools.github.io/devtools-protocol/tot/Emulation/ · Animation: https://chromedevtools.github.io/devtools-protocol/tot/Animation/
- Long Animation Frames: https://developer.chrome.com/docs/web-platform/long-animation-frames
- CLS: https://web.dev/articles/cls
- `Element.checkVisibility`: https://developer.mozilla.org/en-US/docs/Web/API/Element/checkVisibility
- `Intl.Segmenter`: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Segmenter
- Playwright `mouse.wheel`: https://playwright.dev/docs/api/class-mouse#mouse-wheel · `emulateMedia`: https://playwright.dev/docs/api/class-page#page-emulate-media
- WCAG 2.4.11 Focus Not Obscured: https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum · 2.3.3 Animation from Interactions: https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions · 2.2.2 Pause, Stop, Hide: https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide

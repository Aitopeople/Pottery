# Motion base

What every motion recipe builds on (`design-system/recipes/README.md`): whether motion is reduced, whether
something that moves on its own should run, the pause control, the motion tokens recipes read and spring
timings. A `registry:lib` item, installed to `src/lib/motion.ts` and imported as `@/lib/motion`. It has no npm
dependency.

## Usage

- Use it inside recipes and effects-driven sections: a scroll reveal, a marquee, a pointer-lit card, a
  scene. Read reduced motion from `useReducedMotionPreference`, gate loops with `usePlayback`, render
  `<PauseToggle>` beside anything that moves on its own for more than 5 s.
- Do not use it in core components. They animate with CSS on Base UI's data attributes and the motion
  tokens, which already fall back under reduced motion; a hook would only add a render.
- Do not read `matchMedia("(prefers-reduced-motion: reduce)")` by hand in a recipe: it misses
  `data-motion="reduce"`, which products and the dashboard preview set.

## Exports

| Export | What it does |
| --- | --- |
| `useReducedMotionPreference(ref?)` | True under `prefers-reduced-motion: reduce`, or with `data-motion="reduce"` on `ref`'s element, an ancestor, `<body>` or `<html>`. Without `ref` it reads the page. Subscribes with `useSyncExternalStore` |
| `readReducedMotion(el?)` | The same test, once, outside React (in an event handler or an effect) |
| `useFinePointerPosition(ref, apply)` | While a fine pointer hovers, read input, scroll and resize once per frame. The callback receives the element and local CSS pixel coordinates and size, then null when tracking ends. Keep text and controls stationary. |
| `usePlayback(ref, { paused?, rootMargin? })` | True when the element is in view (IntersectionObserver), the tab is visible, motion is not reduced and `paused` is not set |
| `<PauseToggle>`, `pauseLabels` | The one pause control (see Pause control) |
| `spring.gentle`, `spring.snappy` | Spring timings in Motion's `transition` shape |
| `instant` | `{ duration: 0 }`: what a spring becomes under reduced motion |
| `springFor(name, reduced)`, `useSpring(name, ref?)` | A spring, or `instant` under reduced motion |

## Reduced motion

- **Sources**: the `prefers-reduced-motion: reduce` media query, and `data-motion="reduce"` on the element,
  an ancestor or `<html>`. Only the value `reduce` counts. These are the sources the motion tokens' CSS and
  the effects runtime read, so a hook, a token and a canvas never disagree.
- **Subscription**: one media query listener and one `MutationObserver` on `<html>` (subtree,
  `attributeFilter: ["data-motion"]`) serve every hook on the page. The first subscriber creates them and
  the last removes them. With a `ref`, the value is read again once the element is attached.
- **Server and hydration**: the server snapshot is `true`, so the server HTML is the final state (content
  first) and the hydration render matches it. After hydration the hook takes the real value; a recipe adds
  its motion then, never hides content before it.
- **Known limit**: moving an element into a `data-motion="reduce"` subtree without changing any
  `data-motion` attribute is not seen until the next change. Set the attribute; do not reparent.

## Playback

- `usePlayback` is false on the server and until the element is first seen. A recipe stops its loop when it
  turns false and keeps the last frame; it does not reset.
- Pass the same state to `<PauseToggle pressed onPressedChange>` and `usePlayback(ref, { paused })`.
  To keep a user's choice when they come back, hold it per scene above the route and restore it before
  starting the loop. The hook does not store it. Keep the control clear of text and sticky actions.
- When WebGL is unavailable or motion is reduced, keep the content and links usable without the canvas.
  Hide controls for unavailable scenes. On unmount, release listeners and GPU resources even if an
  asynchronous scene finishes loading after the user leaves.
- Without IntersectionObserver the element counts as in view; the other three conditions still apply.

## Pause control

`<PauseToggle>` lives here (`pause-toggle.tsx`, installed as `@/lib/pause-toggle`), and `<EffectCanvas>`
imports it from the motion base, so recipes and effect canvases render one control with one look and one set of
labels: a Base UI Toggle with `aria-pressed`, named "Pause animation" / "애니메이션 일시정지" in both states,
with "Play animation" / "애니메이션 재생" as its tooltip while paused. The effects runtime depends on the motion
base, not the other way round, so a recipe that only reveals on scroll installs no WebGL code.

## Tokens

Added to `tokens/definitions.json` next to the other motion tokens. Each has a reduced-motion value that the
token build writes into the `prefers-reduced-motion` block and under `[data-motion="reduce"]`.

| Token | Value | Reduced | For |
| --- | --- | --- | --- |
| `--motion-offset-reveal` | 24px | 0px | How far a scroll reveal travels up into place |
| `--motion-reveal-opacity` | 0 | 1 | The opacity a reveal starts from. 1 under reduced motion, so a reveal never hides content |
| `--motion-parallax` | 1 | 0 | Multiplier on the rates of decorative parallax layers |
| `--motion-magnet` | 6px | 0px | The farthest a magnetic element follows the pointer |
| `--motion-tilt` | 6 | 0 | The most a tilt card rotates, in degrees: `calc(var(--motion-tilt) * 1deg)` |

`--motion-reveal-opacity` falls back to 1, not 0: it is a starting opacity, and the value that means "no
motion" is the final one.

## Springs

| Name | Shape | For |
| --- | --- | --- |
| `spring.gentle` | `{ type: "spring", visualDuration: 0.5, bounce: 0.15 }` | A reveal or a card settling into place |
| `spring.snappy` | `{ type: "spring", visualDuration: 0.25, bounce: 0.1 }` | Following the pointer: magnet, tilt |

They are constants, not CSS tokens: a spring is a physics setting for Motion, not a value a stylesheet can
use. `useSpring` and `springFor` return `instant` under reduced motion. Under `PotteryMotionConfig`, Motion
also skips transform animations by itself.

## What is not here

`<PotteryMotionConfig>` (Motion's `MotionConfig` with `reducedMotion` from `useReducedMotionPreference`)
needs the `motion` package, and the base has no npm dependency. It ships with the first recipe that needs
Motion, in that recipe's item (`needs: ["motion"]`), and moves to a shared item when a second one needs it.

## Accessibility

- Reduced motion is a layout, not a slower animation: under it `usePlayback` is false and springs are
  instant; recipes render their final state.
- Anything that moves on its own for more than 5 s shows `<PauseToggle>` (WCAG 2.2.2). Keyboard: `Enter`
  and `Space` flip it; `aria-pressed` carries the state.

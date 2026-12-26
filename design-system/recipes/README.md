# Recipes

A recipe is a small, installable piece of motion or interaction that is not a component: a scroll scene, a
text reveal, a marquee, a pointer-lit card. Recipes are where the Motion library and scroll techniques are
allowed (`skills/pottery-motion`); core components stay on CSS. Shader layers are effects
(`design-system/effects/README.md`); a recipe may use them.

This file is the contract the recipe work is built against: the folder, the registry metadata, the shared
motion base, `ScrollScene` and the scene recipes. Change it only together with everything that reads it.

## Playback and input recovery

Keep the heading and a skip destination in the document. A pinned stage that cannot fit its
content switches to list layout (`data-unpinned="overflow"`). On resize it checks the stage again.
Reduced motion unpins immediately. Test short viewports with text at 200%, RTL focus in both
directions, and a return from another route. Tilt and spotlight release the pointer on cancellation,
blur and reduced motion. Keep the actual links and buttons on the stationary surface.
A scene id also identifies the canvas pause choice in the current tab.

## Principles

| Principle | What it means |
| --- | --- |
| Content first | The server HTML is the final state. A reveal hides only what is below the fold after hydration, and only in a keyframe's `from` |
| Never take the input | Native scroll only: no wheel or touch listener that is not passive, no JS snapping, no scroll-jacking library. Keyboard scrolling and Tab keep working |
| Reduced motion is a layout, not a slower animation | Under reduced motion a scene unpins and lists its steps in their final state; loops stop |
| Pause what moves on its own | Anything that moves by itself for more than 5 s shows a pause control by default (WCAG 2.2.2) |
| Read scroll once | Shaders read `scrollY` once per frame from the effects runtime. CSS scroll timelines drive only `transform`, `opacity` and `filter` of DOM layers. Nothing reads styles or layout in a frame loop |
| Marketing surfaces | Scenes and decorative recipes are for landing, product, campaign, portfolio, sign-in and empty-state pages. App screens use state-change motion only |

## Folder

```
design-system/recipes/<name>/
  <name>.tsx              the recipe (more files when needed)
  <name>.stories.tsx      default, reduced motion and, for scenes, scroll stories with a `scroll` flow step;
                          tags: ["immersive"]
  recipe.md / recipe.ko.md
  registry-item.json
```

Installed to `<components.dir>/recipes/<name>.tsx`, imported as `@/components/ui/recipes/<name>`.

## registry-item.json

```jsonc
{
  "name": "scene-expand",
  "title": "Scene: expand",
  "description": "A card's media grows to fill the stage as the page scrolls",
  "i18n": { "ko": { "description": "스크롤하면 카드 속 미디어가 무대 전체로 커진다" } },
  "registryDependencies": ["motion-base", "effects", "reveal"],
  "files": [{ "path": "scene-expand.tsx", "target": "recipes/scene-expand.tsx", "type": "registry:ui" }],
  "meta": {
    "maturity": { "base-ui": "experimental" },
    "recipe": {
      "surface": "marketing",     // "marketing" | "app"
      "weight": "heavy",          // "light" | "heavy": a canvas, a loop or a pinned scene is heavy
      "loops": false,             // moves on its own for more than 5 s
      "scroll": true,             // reads scroll; the maturity gate then wants a story with a `scroll` flow step
      "needs": []                 // allowed: [] | ["motion"]
    }
  }
}
```

`title`, `description` and `i18n.ko.description` are required (`find` and `info` show them). The build fails on
any npm dependency outside `needs`' allowed values (`motion` only).

Every recipe and effect has `recipe.md` + `recipe.ko.md` (or `effect.md` + `effect.ko.md`) with a section
`## When not to use` / `## 쓰지 않을 때`, a story tagged `immersive`, and a story named `ReducedMotion` that
renders under `data-motion="reduce"` (the maturity gate, `design-system/MATURITY.md`).

## The motion base (`motion-base`, a registry:lib item → `@/lib/motion`)

| Export | Contract |
| --- | --- |
| `useReducedMotionPreference()` | True for `prefers-reduced-motion: reduce` or an ancestor with `data-motion="reduce"`. Subscribes with `useSyncExternalStore`; the server snapshot renders the final state |
| `useFinePointerPosition(ref, apply)` | CSS pixel coordinates on pointer movement, scroll and resize while hovered. The callback receives the host and a local point, or null when the response ends |
| `usePlayback(ref)` | True when the element is in view, the tab is visible, motion is not reduced and the user has not paused |
| `<PotteryMotionConfig>` | Wraps Motion's `MotionConfig` with `reducedMotion` from the hook. Recipes that use Motion render under it |
| `<PauseToggle>` | Defined here (`@/lib/pause-toggle`) and rendered by effect canvases too: Base UI Toggle, `aria-pressed`, en/ko labels |
| Tokens | `--motion-offset-reveal` (24px), `--motion-reveal-opacity` (0), `--motion-parallax` (1), `--motion-magnet` (6px), `--motion-tilt` (6, degrees); springs `spring.gentle` / `spring.snappy` as constants from `@/lib/motion`. Under reduced motion each takes its no-motion value: offsets, parallax, magnet and tilt 0, reveal opacity 1, springs `{ duration: 0 }` |

## `ScrollScene`

```tsx
<ScrollScene id="launch" length="300vh">
  <SceneStage>                                    {/* position: sticky; top: 0; height: 100svh */}
    <EffectCanvas scene="launch" poster="still">…</EffectCanvas>
    <SceneLayer range={[0, 0.4]} from={{ opacity: 1, y: 0 }} to={{ opacity: 0, y: "-8vh" }}>
      <h2>…</h2>
    </SceneLayer>
  </SceneStage>
  <SceneSteps>                                    {/* optional: step content that scrolls past the stage */}
    <SceneStep id="one">…</SceneStep>
  </SceneSteps>
</ScrollScene>
```

| Part | Contract |
| --- | --- |
| Progress for shaders | The runtime shares one scene measurement per scroll position and refreshes it on layout changes. Content above the scene can move it without resizing it. `<EffectCanvas scene>` gets it as `Ctx.progress` and `scroll` bindings |
| Progress for DOM | `SceneLayer` writes a CSS scroll-driven animation on a `view-timeline` named after the scene: only `transform`, `opacity`, `filter`. Where scroll timelines are missing, the same values come from the runtime's scroll value through one style write per frame |
| Steps | The current step is the one whose center last crossed the stage's center; `data-step` on the scene, and `onStep` |
| Reduced motion | No sticky stage; layers render at their `to` (or final step) state, one after another; canvases show their end still |
| Keyboard | Focusable content inside steps or a horizontal track scrolls its position into view when focused |
| Lengths | `length` in `vh`/`svh`; steps decide it when present |

## Scene recipes

| Recipe | Built from |
| --- | --- |
| `scene-expand` | The `reveal` effect (a rounded box growing to the full stage) plus a `SceneLayer` that moves the title back. No `clip-path` animation |
| `scene-stack` | Sticky cards; cards behind scale down and darken through `SceneLayer` (scale and a token overlay's opacity) |
| `scene-horizontal` | Vertical progress drives a track's `translateX`; items are focusable and scroll into view on focus |
| `scene-steps` | A sticky visual and step text; each step selects a preset of effect props, interpolated between steps |
| `scene-text-scrub` | Words go from a muted token to the text token by progress; the accessible name is the sentence as written |
| `scene-shader` | Progress drives effect props directly (an aurora's height, ripple, a ramp's offset) |
| `section-tone-shift` | Effect palette and background tokens interpolate to the next section's at the boundary |
| `parallax-depth` | Three decorative DOM layers move at different rates; text and controls never move |

## Interaction recipes

`scroll-reveal`, `scroll-progress`, `marquee`, `spotlight-card`, `tilt-card`, `split-text`, `number-roll`,
`motion-highlight`, `route-transition`, `motion-sheet`, `motion-reorder`, `edge-glint`.

## The page's own picture

`art-stage` hands a drawing a 2D or WebGL2 context and keeps the size, clock, pause, reduced motion, context loss and
fallback. It is the one place for a canvas that is not a stack of effects; what it draws is the page's choice.

Use `edge-glint` for one decorative sweep on focus, a fine hover or an explicit change of `active`. Keep the real focus indicator. A `marquee` containing actions uses one stationary list. Do not clone links. For a stack, only the card itself takes input. On a short viewport, let oversized steps scroll naturally and keep the actual focused control in view.

`tilt-card` is allowed only on marketing surfaces, for a decorative picture: fine pointer only, off under
reduced motion, at most `--motion-tilt` degrees, and only the picture (`TiltCardMedia`) tilts; the card, its
text and its controls stay flat (`pottery-motion` M4 has the exception).

# Scroll scene

A tall section whose stage stays pinned while the page scrolls past it. Its progress (0–1) moves DOM layers,
selects steps and drives effects, without ever taking the input: native scrolling, the keyboard and Tab keep
working. The scene recipes (`scene-expand`, `scene-stack`, `scene-horizontal`, `scene-steps`,
`scene-text-scrub`, `scene-shader`, `section-tone-shift`, `parallax-depth`) are built from it.

```tsx
<ScrollScene id="launch" onStep={(id) => track(id)}>
  <SceneStage>
    <EffectCanvas scene="launch" className="absolute inset-0">…</EffectCanvas>
    <SceneLayer range={[0, 0.4]} from={{ y: 0 }} to={{ y: "-8vh", scale: 0.9 }}>
      <h2>…</h2>
    </SceneLayer>
  </SceneStage>
  <SceneSteps>
    <SceneStep id="plan">…</SceneStep>
    <SceneStep id="ship">…</SceneStep>
  </SceneSteps>
</ScrollScene>
```

## How progress gets around

| To | How | Read per frame |
| --- | --- | --- |
| DOM layers | `SceneLayer` runs a CSS scroll-driven animation on the scene's `view-timeline` (`--scene-<id>`), over `range` as `contain` (pinned) or `cover` (passing) percentages. Only `transform`, `opacity` and `filter` | nothing |
| DOM layers, no scroll timelines | The scene writes `--scene-progress` on its root, one style write per frame, from the effects runtime's scroll value; each layer computes the same values from it in CSS | `scrollY`, once, through the runtime |
| Shaders | The scene registers its root with the effects runtime (`registerScene(id, el, mode)`); `<EffectCanvas scene={id}>` gets `Ctx.progress` and `scroll` bindings | `scrollY`, once, in the runtime |
| Steps | Step centers are measured on mount, resize and when the scene changes size; each frame compares the scroll position with them | `scrollY`, once, through the runtime |

## Parts

| Part | Props | What it does |
| --- | --- | --- |
| `ScrollScene` | `id`, `length` (`"200vh"`), `mode` (`pin` \| `pass`), `onStep(id, index)` | The root. Sets `data-step`, `data-layout` (`scene` \| `list`) and `data-mode`; registers with the effects runtime |
| `SceneStage` | | `position: sticky; top: 0; height: 100svh` |
| `SceneLayer` | `range` (`[0, 1]`), `from`, `to`, `rest` (`to`), `as` | Moves its children: `x`, `y` (px or any CSS length), `scale`, `rotate` (deg), `opacity`, `blur`, `brightness`, `saturate`. Only the groups either end names are animated |
| `SceneSteps` / `SceneStep` | `id` | Step content that scrolls past the stage; the steps set the scene's length. The current step is the last whose center crossed the stage's center (`data-current`) |
| `useScene()` | | The scene's id, layout, steps, current step, the progress at which each step becomes current, and `scrollToProgress` |
| `scrollToSceneProgress(root, p)` | | Scrolls the page to a scene's progress: for focus handling in recipes |

`mode="pass"` has no stage: progress runs from the scene entering at the bottom to leaving at the top, for
sections that move as they pass (`parallax-depth`, `section-tone-shift`).

## Behaviour

| Condition | What happens |
| --- | --- |
| Reduced motion (and the server's HTML) | `data-layout="list"`: the stage unpins, layers that are the stage's children flow one after another, every layer sits at its `rest` state (`to` unless it says `from`), the steps follow as a plain list, `data-step` is the last step. Canvases show their end still (the runtime holds `Ctx.progress` and `scroll` bindings at 1) |
| Keyboard focus inside a step | The page scrolls so that step's center meets the stage's center: the stage shows what has focus. Pointer focus never scrolls |
| No `animation-timeline` | Layers follow `--scene-progress` instead, one style write per frame |
| Input | One passive `scroll` and `resize` listener; no wheel, touch or key listener, no snapping |

## Metadata

`surface: marketing`, `weight: heavy`, `loops: false`, `scroll: true`, `needs: []`.

## When not to use

- On app screens. A pinned stage holds the reader's place on the page; in an app that is a list, a form or a
  table they came to use. App screens use state-change motion only (Drift `scene-in-app`).
- For content the reader must not miss. Everything in a scene is in the document and reaches assistive
  technology, but a reader who scrolls fast sees a step for a moment. Put the essentials in the step text.
- To animate `clip-path`, colors, sizes or anything but `transform`, `opacity` and `filter`: those repaint or
  relayout every frame. A full-stage reveal is the `reveal` effect.
- Twice in a row. Two pinned scenes back to back read as a page that will not scroll.

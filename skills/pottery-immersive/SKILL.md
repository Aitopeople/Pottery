---
name: pottery-immersive
description: Use when a page in a Pottery project should impress, explain or tell a story with a shader background, a drawn scene, a scroll scene or a pointer response, or when someone asks to make any screen flashy, dramatic or animated. For a new page load pottery-direction first. Decides what an effect is for, stacks catalog layers within the page budget, and fixes what the filmstrip shows.
user-invocable: false
metadata:
  pottery-kind: knowledge
  pottery-info-schema: 1
---

# Immersive

> Spectacle is spent, not sprinkled: one moment per viewport, inside the budget, and proven by the filmstrip.

The page's direction comes first (`pottery-direction` D7): on a new page open the lists, the looks and the catalog only after its direction is chosen, for how to make it. An effect is a shader layer inside `<EffectCanvas>`; a recipe is an installable piece of scroll or pointer motion. `pottery find --kind effect <purpose>` and `pottery find --kind recipe <purpose>` find them.

## Rules

- **I1** Judge by purpose: an effect carries the page's idea, explains something or answers an action, on any page. Where people repeat a task all day it costs attention, so on such a screen say the cost in one sentence, offer a lighter option, and build it if the person still wants it, with contrast, pause and reduced motion intact. Drift `scene-in-app` then needs their reason.
- **I2** One focus. A viewport has one lead: a picture of the page's own (I11), or one canvas with at most one T2 layer. The rest is quiet DOM motion, or still.
- **I3** Stack bottom to top: generator (one to three, blended), warp, color mapping, shape or mask, finish once, interaction. Layers are flat siblings (Drift `effect-nesting`), hidden with `visible={false}`, never `opacity={0}`. Build the stack for the picture you chose: [the looks](references/looks.md) show how layers combine, and [the catalog](references/catalog.md) has every prop.
- **I4** The layers in a canvas cost 6 at most (T1 = 1, T2 = 3, T3 = 5), and the canvases on screen together 8. A page holds at most 2 WebGL contexts, a canvas at most 3 passes and a viewport one T2 layer (Drift `effect-page-budget`). T3 only when the person asks for it in words.
- **I5** Text over an effect sits on a surface or a scrim from a surface token, and `text-over-effect` passes along the whole filmstrip in both themes. Text an effect draws stays in the page as real text too, and the first screen's text is never hidden and then revealed. An effect that draws light without a light-theme treatment sits on a surface dark in both themes.
- **I6** Choose the tool by the job: the catalog, `defineEffect`, or a library such as three, gsap or lenis when the project has it, the person asks or it does the job better. Say why, check its license, load it only on its pages, dispose of it on unmount, and give it a reduced-motion still, a pause past five seconds, a fallback without WebGL and keyboard scrolling. No bare WebGL context (Drift `raw-webgl`).
- **I7** Color props take token variables only (Drift `effect-color-literal`). Posters, masks, images and fonts are files or packages in the project, nothing fetched at runtime (Drift `effect-remote-asset`).
- **I8** Tag the story `immersive`, run `pottery verify`, read the filmstrip, fix what it shows, run it again.
- **I9** Try it with a failed asset, reduced motion and a short window, by keyboard and touch in both directions. The next action stays reachable and the scene releases scroll. [Live checks](references/live-checks.md) has the cases.
- **I11** A picture of the page's own needs no user decision: draw it in SVG, in `ArtStage` (`pottery add art-stage`) or with a library (I6). Give it a `fallback` that shows the same picture, let what it does come from real values or a control beside it, and keep its words in the page. One to a page; it counts as a WebGL context.

## The stack

```tsx
<EffectCanvas poster="still" className="absolute inset-0 -z-10">
  <FlowField warp={{ bind: "scroll", to: [0.8, 2] }} />
  <Swirl amount={{ bind: "pointer", axis: "x", to: [-0.2, 0.2] }} />
  <GradientMap stops={[{ color: "--color-surface-inverse", at: 0 }, { color: "--color-primary", at: 1 }]} />
  <Grain amount={0.06} />
</EffectCanvas>
```

The canvas sits behind the content (`relative isolate` on the section), which stays ordinary DOM. A page that tells a story as it scrolls uses one `ScrollScene` with one canvas, native scrolling and no snapping.

When the catalog lacks a look, [custom effects](references/custom-effects.md) has the steps. Once the direction is chosen, `landing-moment`, `landing-event` and `landing-demo` show how a pinned scene, a fallback and a control are done. Take the how, not the idea, the order or the look.

## Check it

`pottery verify` writes `.pottery/verify/<story>/filmstrip.png` at several times and scroll positions, in the default, dark, reduced-motion and 360px touch conditions. Every frame has a picture and passes contrast, and the reduced-motion row holds all the content. A scene drawn by a library is not measured: try its pause, fallback and cleanup by hand.

## Before you finish

| Look for | Fix |
| --- | --- |
| An effect that would fit any product | Tie it to the fact, or drop it (I1) |
| A library with no still, pause, fallback or cleanup | Add and try them (I6) |
| The filmstrip passes while scroll or focus is trapped | Cross the last scene by Tab and touch (I9) |

---
name: pottery-immersive
description: Use when building or testing Pottery art, shaders, interactive effects or scroll scenes.
user-invocable: false
metadata:
  pottery-kind: knowledge
  pottery-info-schema: 1
---

# Immersive

> Choose the medium for the idea and measure the resources it actually uses.

## Rules

- **I1** Consider repeated-task cost. For `scene-in-app` offer a lighter alternative and follow `pottery-review` R2 before suppression.
- **I2** Keep the task legible across layers. Use native scrolling for `ScrollScene` and keep controls outside the canvas.
- **I3** Compose flat sibling layers from generators through warp, color, mask, finish and interaction. Hide with `visible={false}`. Look up only the needed prop in the [catalog](references/catalog.md) or see [custom effects](references/custom-effects.md).
- **I4** Check `effect-page-budget`. Budget 6 per canvas, 8 visible total (T1/2/3 cost 1/3/5), two WebGL contexts per page, three passes per canvas and one visible T2. Reserve T3 for explicit requests.
- **I5** Keep real text visible in the DOM from the start. Test `text-over-effect` throughout both themes and use a token surface or scrim as needed.
- **I6** Use the catalog, `defineEffect` or a suitable licensed library, avoiding `raw-webgl`. Load locally, dispose on unmount, support keyboard scrolling, reduced motion and a non-WebGL fallback. Apply `pottery-motion` M9 to all engines.
- **I7** Use color token variables and local assets for effects.
- **I8** Tag stories `immersive`. Inspect `filmstrip.png` from `pottery verify` and manually check external libraries.
- **I9** Test asset failure, short windows, reduced motion, keyboard and touch in both directions per [live checks](references/live-checks.md).
- **I11** Draw freely in SVG or `ArtStage` (`pottery add art-stage`). Provide equivalent fallback content for dynamic art. Plain SVG consumes no WebGL context.

## Before you finish

| Look for | Fix |
| --- | --- |
| Scroll trapped | Restore access to the next action. |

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

See [layer examples](references/looks.md) when useful.

```tsx
<EffectCanvas poster="still">
  <FlowField />
  <Swirl amount={0.15} />
  <Grain amount={0.06} />
</EffectCanvas>
```

## Rules

- **I1** Assess actual input and reading cost. A `scene-in-app` suggestion can stay visible. Follow `pottery-review` R2 for suppression.
- **I2** Use native scrolling for `ScrollScene`. Semantic controls may overlay the artwork or sit alongside it. For an interactive canvas provide a name, linked instructions, visible focus and keyboard access to the same actions.
- **I3** In `EffectCanvas`, use sibling layers and `visible={false}` to hide them. A possible sequence is generator, warp, color, mask, finish and interaction. Look up the needed prop in the [catalog](references/catalog.md) or see [custom effects](references/custom-effects.md).
- **I4** Treat `effect-page-budget` as a suggestion unless the project enforces it. Check actual frame cost against the project’s `effectBudget`.
- **I5** Keep essential text readable in the DOM even if effects fail. Content revealed by interaction can appear on demand. Check `text-over-effect` in each supported theme and use a surface or scrim as needed.
- **I6** Use a catalog effect, `defineEffect`, a custom renderer or a suitable licensed library. Dispose resources, keep keyboard scrolling and provide reduced motion and a fallback. Apply `pottery-motion` M9 to all engines.
- **I7** Prefer theme-aware colors. Use local assets or configured `effectOrigins`.
- **I8** Tag previews `immersive` and inspect affected `filmstrip.png` from `pottery verify` and changed external libraries. Check pause controls in normal motion and essential content under reduced motion. Preserve intended masks and crops.
- **I9** Test asset failure, short windows, reduced motion, keyboard and touch in both directions per [live checks](references/live-checks.md).
- **I11** Draw freely in SVG or `ArtStage` (`pottery add art-stage`). Provide equivalent fallback content for dynamic art. Plain SVG consumes no WebGL context.

## Before you finish

| Look for | Fix |
| --- | --- |
| Scroll trapped | Restore access to the next action. |

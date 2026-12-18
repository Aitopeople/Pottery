# Light trails

Points of light travel along a fan of curves. The paths stay in place, so the moving highlights and their tails show direction. The phase wraps outside both ends of the image.

## Props

| Prop | Range | Default | Purpose |
| --- | --- | --- | --- |
| `colors` | 1–6 tokens | graphic-1, info, graphic-3 | A ramp across the fan |
| `count` | 3–24 | 14 | Number of paths |
| `width` | 0.5–4 | 1.2 | Stroke in CSS pixels |
| `bend` | 0–1 | 0.65 | Curvature. Binds to pointer, scroll or intro |
| `tail` | 0.05–0.65 | 0.3 | Tail length as a fraction of the width |
| `speed` | 0–2 | 0.45 | Automatic motion. Zero stops the clock |
| `progress` | 0–1 | 0 | Phase offset. Binds to scroll or intro |

## Budget

One T1 generator pass. Inverting the fan maps each fragment to two neighboring paths regardless of the count. The seed fixes each light's starting phase. Very dense paths merge in a short canvas.

## Accessibility

The reduced-motion frame is at 1300 ms. A moving example keeps the canvas pause control reachable. Keep labels and actions in the DOM outside the fan. Use a surface behind any overlapping text.

## Use it

Place `<LightTrails />` inside a section's `EffectCanvas`. For scroll control set `speed={0}` and bind `progress`. A full cycle ends at the same phase as it starts.

## When not to use

Avoid it for status, charts or task progress. Use a labeled progress indicator there. Use LineWaves for moving lines without traveling highlights.

## Sources

Pottery's own analytic fan, seeded by `noise.hash`. No external assets or runtime packages.

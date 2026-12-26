# Chromatic aberration

Split the red and blue channels radially like a lens, or by a constant offset along one direction. Use a source with sharp edges to judge the effect.

## What it does to what is below

Green stays on the source pixel. Red and blue sample equal distances in opposite directions. The output uses the greatest coverage of the three. `amount={0}` returns the source texel unchanged.

In `radial` mode the offset grows as `amount × r^falloff` in aspect-correct space. At `center` it is zero, even with zero falloff. In `directional` mode the offset is the same everywhere. The angle controls the sampling axis, with 0° horizontal and 90° vertical. Both use the canvas's short side as the unit.

## Props

| Prop | Range | Default | Bindable | What it does |
| --- | --- | --- | --- | --- |
| `amount` | 0–0.04 | 0.008 | `scroll`, `intro`, `pointer`, `scroll-velocity` | Channel displacement relative to the short side |
| `mode` | `radial`, `directional` | `radial` | — | Lens or uniform split |
| `angle` | −180–180 | 0 | — | Angle in degrees in directional mode |
| `falloff` | 0–4 | 1.5 | — | How the offset grows from the center: 0 even, 1 linear, higher stays near the corners |
| `center` | 0–1 each | `[0.5, 0.5]` | — | Where the offset is zero, in canvas uv |

## Budget

T1 gather, two passes with a generator. Two filtered reads and one exact texel fetch per pixel when active. No clock of its own. A `scroll-velocity` binding settles at rest. Check combined cost when using a heavy field.

## Accessibility

Decorative: the canvas is `aria-hidden` unless it has a `label`. Strong aberration blurs edges and can tire
the eyes: keep it at the edges (a `falloff` above 1) and away from text. Under reduced motion bound values
take their resting or end value, so nothing moves.

## Use it

- At a low `amount` over a starfield or a sharp field for a lens feel: `starfield` + `chromatic` with scroll
  speed driving it is the plan's "starfield warp" look.
- Bound to `scroll-velocity`, so fringes open on a fast scroll and close at rest.

## When not to use

- On a canvas that already has a gather: two gathers in one canvas cost a third pass and the 3-pass budget.
- A canvas whose background already approaches the T1 limit.
- Over text or UI drawn into the canvas: color fringes make letters hard to read.
- As a constant strong effect on a large hero: it reads as broken rather than styled.

## Sources

Written for Pottery: lateral chromatic aberration modelled as a radial, per-channel offset that grows toward
the edges, the usual screen-space approximation.

- Chromatic aberration (lateral color fringing): https://en.wikipedia.org/wiki/Chromatic_aberration

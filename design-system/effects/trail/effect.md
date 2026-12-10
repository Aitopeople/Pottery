# Trail

The pointer paints a stroke of token color over the layers below, and the stroke fades away with time. A history
layer: each frame reads its own previous frame.

## What it draws

Each frame: read what is below now and the trail's previous frame, move the previous frame toward what is below by
`exp(−dt/τ)` with τ = `fade` (dt from the clock, so the stroke takes the same time to fade at 30, 60 or 120 fps),
then paint the capsule from the last pointer position to this one on top, `width` px wide with an edge feathered
by `softness`. Where what is below moves, the trail also carries its motion for about τ, a short echo.

Nothing is painted without a fine pointer: on touch and under reduced motion the trail shows what is below
unchanged.

Split: a history layer with a cpu step. Techniques: feedback buffer with time-based decay, capsule distance.

## Props

| Prop | Range | Default | Bindable | What it does |
| --- | --- | --- | --- | --- |
| `color` | a token variable | `--color-primary` | — | The stroke's color |
| `width` | 2–200 | 28 | `scroll`, `intro` | Stroke width in CSS px |
| `fade` | 50–5000 | 700 | — | τ: ms for the stroke to fade to 37 % |
| `softness` | 0–1 | 0.6 | — | How far the stroke's edge feathers inward |

## Budget

History, tier T2, opt-in: the layers below render to a texture, the trail keeps its own ping-pong pair of
buffers, and the screen pass shows it (three passes in all, the most a canvas may have). It has a cpu step, so the
canvas runs its frame loop continuously while it is on screen: 60 fps on a fine pointer, 30 elsewhere. The plan sets the feedback
buffer at 128² RGBA16F; it renders at the canvas's render size here, so a sharp stroke stays sharp, at the cost
of a full-size buffer pair.

## Accessibility

Pointer-only and decorative: keyboard and touch users see the layers below unchanged; nothing may depend on the
stroke. Off under reduced motion.

## Use it

- A playful hero or an empty state where the pointer leaves a mark on a quiet field.
- With a soft, wide brush and a long fade for a calm, watercolor feel.

## When not to use

- With another T2 layer in the viewport (`liquid-metal`, `fluted-glass`): the budget allows one, and a trail uses
  all three passes.
- Over text or UI: the stroke covers them while it fades.
- For drawing people need to keep (a signature, a sketch): the stroke fades by design; use a canvas drawing
  component.

## Sources

Written for Pottery: a feedback buffer with exponential, time-based decay (rather than a per-frame factor, which
fades faster at higher frame rates) and a capsule for each pointer step; no code was copied.

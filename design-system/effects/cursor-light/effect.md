# Cursor light

A soft light that sits on the pointer and fades in while the pointer is over the canvas: the pointer binding,
packaged as a layer. It brightens what is below, like a torch over a dark surface, and glows faintly where nothing
is.

## What it draws

A pool of light around the pointer, in the token color, converted to linear RGB. It falls off like a gaussian and
ends at `radius` px, so its edge can be followed by eye. It multiplies what is
below by `1 + 1.5 × light` and adds `0.25 × light` on top (a multiply alone leaves a near-black surface black),
and a faint glow where the canvas is empty. The light's position follows the
runtime's smoothed pointer; its strength eases in and out with a 220 ms time constant (`1 − exp(−dt/τ)`, by time,
not frames) as the pointer enters and leaves, and while it fades out it stays where the pointer left.

With `follow={false}` it is a still light at `position`, whose `strength` takes any binding. Without a fine
pointer (touch) or under reduced motion there is no pointer: the light rests at `position` with `idle` ×
`strength`, 0 by default, so it draws nothing.

Split: a pointwise layer with a cpu step. Techniques: windowed gaussian falloff, exponential smoothing.

## Props

| Prop | Range | Default | Bindable | What it does |
| --- | --- | --- | --- | --- |
| `color` | a token variable | `--color-decor-glow` | — | The light's color. The glow token is made for a point of light: deep in the light theme, bright in the dark one. A `*-subtle` or `*-soft` token turns dark in the dark theme, and a dark light adds nothing |
| `radius` | 20–1200 | 260 | `scroll`, `intro` | Where the light ends, in CSS px |
| `strength` | 0–2 | 0.9 | `pointer`, `scroll`, `intro` | Brightness |
| `follow` | boolean | `true` | — | Sit on the pointer; `false` holds the light at `position` |
| `position` | vec2 | `[0.5, 0.6]` | `pointer`, `scroll`, `intro` | Where the light rests, in uv (y up) |
| `idle` | 0–1 | 0 | — | Strength at rest with no pointer, as a fraction; above 0 touch screens see the light too |

## Budget

Pointwise, tier T1, folded into the screen pass (no pass of its own): one square root and one exponential per pixel. Its cpu step
runs once per frame, so the canvas runs its frame loop continuously while it is on screen: 60 fps on a fine
pointer, 30 elsewhere. Off screen or in a hidden tab it stops.

## Accessibility

Pointer-only and decorative: keyboard and touch users see the section as it is, so nothing may depend on the
light (no hidden content revealed by it). It is off under reduced motion unless `idle` is above 0. Text over a
lit area must still meet contrast with the light at its brightest.

## Use it

- Over a dark field or a dot grid on a hero or a product section: a torch that invites the pointer.
- With `follow={false}` and a scroll binding: a light that comes up as a section enters.

## When not to use

- To reveal content (a spotlight that shows hidden text): keyboard and touch users never see it.
- On a light surface: a light-colored gaussian barely shows; use it on dark.
- On app screens: a light following the pointer distracts from work.

## Sources

Written for Pottery: a gaussian light with exponential smoothing of the pointer; no code was copied.

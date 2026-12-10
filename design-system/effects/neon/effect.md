# Neon

A lit glass tube along a shape's outline: a white-hot core, a colored halo, and an optional buzz that dims the
tube now and then. It reads any shape layer through `shape`: a heading's letters (`text-mask`), a logo
(`svg-mask`), a ring or a rounded frame.

## What it draws

From the shape's signed distance `d` (`p_shape(c)`): the tube is the band `|d| < width / 2` along the outline
(or the whole shape when `width` is 0), antialiased with `sdf.aastep`. Outside it, a halo falls off as two
exponentials (a tight one for the glow near the glass, a wide one for the light in the air) and reaches nothing at
twice `glow`. The core burns toward white, the halo keeps the token color; light adds in linear RGB. The buzz is a
deterministic hash of 15 steps a second and the seed: in a few steps the tube dims, so two canvases with different
seeds do not flicker together.

Split: a generator that reads a shape. Techniques: signed distance glow.

## Props

| Prop | Range | Default | Bindable | What it does |
| --- | --- | --- | --- | --- |
| `shape` | a shape layer's id | — | — | The outline the tube follows. Without one it draws nothing |
| `color` | a token variable | `--color-primary` | — | The halo's color; the core is this color mixed toward white |
| `width` | 0–48 | 3 | — | Tube width in CSS px; 0 lights the whole shape |
| `glow` | 2–80 | 22 | `scroll`, `intro`, `pointer` | Halo radius in CSS px; it reaches nothing at twice this. Keep the shape's `pad` at least twice this |
| `intensity` | 0–3 | 1 | `scroll`, `intro`, `pointer` | Brightness; 0 is off |
| `flicker` | 0–1 | 0.15 | — | How often and how deep the tube dims; 0 is steady |

## Budget

Generator, tier T1, one pass with the shape it reads (folded in, no pass of its own). It reads `time` for the buzz, so
the canvas runs its frame loop at 30 fps even with `flicker={0}` (the compiler sees that the code reads time, not
that the value makes it idle). Under reduced motion the clock stops on the still.

## Light theme

Neon is light on dark. On a light surface the halo reads as a tint and the white core disappears; put it on a
surface that is dark in both themes. `bg-surface-inverse` turns light in the dark theme, so the stories draw the
wall in the canvas: `--color-surface-inverse` in the light theme and `--color-surface` in the dark one (`c.dark`).

## Accessibility

The text or logo stays in the DOM through `text-mask` or `svg-mask`. A flicker of 15 steps a second is under the
three-flashes-a-second threshold only because each dip is short and rare; keep `flicker` at 0.3 or below and
never make the whole section flash. The canvas runs for more than 5 seconds, so the pause control appears.

## Use it

- A sign on a dark hero or a night-themed launch: a heading or logo in neon.
- A ring or frame (`shape-ring`, `shape-rounded-box`) with a second tube in another color.

## When not to use

- On a light surface: the effect needs darkness around it.
- Behind or over body text: the halo lowers contrast for a glow's width around the tube.
- For a state (on/off, error): color and glow alone carry no meaning for everyone; use the component's own state.
- Several flickering signs at once: the page reads as broken.

## Sources

Written for Pottery: the glow is the common "distance to exponential falloff" treatment of signed distance
fields (Inigo Quilez's articles on distance functions); no code was copied.

- Inigo Quilez, "2D distance functions": https://iquilezles.org/articles/distfunctions2d/
- Mark Jarzynski and Marc Olano, "Hash Functions for GPU Rendering", JCGT 9(3), 2020: https://www.jcgt.org/published/0009/03/02/

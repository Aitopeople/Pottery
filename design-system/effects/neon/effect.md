# Neon

A lit glass tube along a shape's outline: a white-hot core, a colored halo, and an optional buzz that dims the
tube now and then. It reads any shape layer through `shape`: a heading's letters (`text-mask`), a logo
(`svg-mask`), a ring or a rounded frame.

## What it draws

The signed distance to the shape gives the outline. `width={0}` fills it. The near halo falls off rapidly, then a dimmer reflection extends to twice `glow`. A seeded envelope may lower brightness once per half-second. It returns smoothly to full intensity at both ends and never reduces the multiplier by more than 26% even at the maximum setting.

## Props

| Prop | Range | Default | Bindable | What it does |
| --- | --- | --- | --- | --- |
| `shape` | a shape layer's id | — | — | The outline the tube follows. Without one it draws nothing |
| `color` | a token variable | `--color-primary` | — | The halo's color; the core is this color mixed toward white |
| `width` | 0–48 | 3 | — | Tube width in CSS px; 0 lights the whole shape |
| `glow` | 2–80 | 22 | `scroll`, `intro`, `pointer` | Halo radius in CSS px; it reaches nothing at twice this. Keep the shape's `pad` at least twice this |
| `intensity` | 0–3 | 1 | `scroll`, `intro`, `pointer` | Brightness; 0 is off |
| `flicker` | 0–1 | 0.15 | — | Depth of each dip. Set to 0 for steady light |

## Budget

T1 generator, one pass with the shape. `flicker={0}` stops this layer's clock. Other layers and bindings may keep drawing.

## Light theme

Neon is light on dark. On a light surface the halo reads as a tint and the white core disappears; put it on a
surface that is dark in both themes. `bg-surface-inverse` turns light in the dark theme, so the stories draw the
wall in the canvas: `--color-surface-inverse` in the light theme and `--color-surface` in the dark one (`c.dark`).

## Accessibility

Keep meaningful text in HTML and check the rendered core and surrounding light against the actual background. Use a steady fill for legibility. Reduced motion shows a still. Provide pause for continuous motion and avoid several animated lights together.

## Use it

- A sign on a dark hero or a night-themed launch: a heading or logo in neon.
- A ring or frame (`shape-ring`, `shape-rounded-box`) with a second tube in another color.

## When not to use

- On a light surface: the effect needs darkness around it.
- Behind or over body text: the halo lowers contrast for a glow's width around the tube.
- For text smaller than a display heading, or the only place a message appears: an outline of light is a sign, not
  a sentence. Keep the words elsewhere on the page as plain text.
- For a state (on/off, error): color and glow alone carry no meaning for everyone; use the component's own state.
- Several flickering signs at once: the page reads as broken.

## Sources

Written for Pottery: the glow is the common "distance to exponential falloff" treatment of signed distance
fields (Inigo Quilez's articles on distance functions); no code was copied.

- Inigo Quilez, "2D distance functions": https://iquilezles.org/articles/distfunctions2d/
- Mark Jarzynski and Marc Olano, "Hash Functions for GPU Rendering", JCGT 9(3), 2020: https://www.jcgt.org/published/0009/03/02/

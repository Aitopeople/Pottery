# Ripple

Concentric waves that push the layers below in and out from a point, like a drop in still water. From the
center, from the pointer, or as a ring that a scroll or the intro sends outward.

## What it does to what is below

A warp: it moves where the layers below are drawn. Each pixel is pushed along the line from the wave's origin
by `amplitude × sin(2π(r × frequency − time × speed))`, in aspect-correct space so the rings stay round. The
push fades with distance (`exp(−decay × r)`), stops at a front at `reach` (with a soft edge), and fades in over
the first wave so the center does not tear. With `follow`, the origin is the pointer while there is one; with
no fine pointer, under reduced motion or in a still, it is `center`.

Binding `reach` to `scroll` or `intro` sends a ring out from the origin as the section arrives.

## Props

| Prop | Range | Default | Bindable | What it does |
| --- | --- | --- | --- | --- |
| `center` | 0–1 each | `[0.5, 0.5]` | — | Where the waves start, in canvas uv |
| `follow` | boolean | `false` | — | Start the waves under the pointer while there is a fine pointer |
| `amplitude` | 0–0.05 | 0.012 | `scroll`, `intro`, `scroll-velocity` | How far pixels move, as a share of the short side |
| `frequency` | 2–60 | 14 | — | Waves per short side |
| `speed` | −2–2 | 0.4 | — | Waves per second travelling outward; negative travels inward, 0 holds them |
| `decay` | 0–8 | 1.5 | — | How fast the waves weaken with distance |
| `reach` | 0–2 | 2 | `scroll`, `intro` | The wave front's distance from the origin; 2 covers any canvas |

## Budget

Warp, tier T1: one sin and one exp per pixel, folded into the shader of the layers below and, with the warps next
to it, into one coordinate function; it adds no pass. A gather directly below it makes the compiler render that
gather to a texture first (README, rule 3). It reads time, so the canvas runs its frame loop at 30 fps (60 with
`follow` and a fine pointer); under reduced motion the still (1.2 s) shows. On SwiftShader at 1280×720, over a
test field that costs 2.6–3.2× the baseline alone, the field and this effect measured 4.5–5.7× the baseline (two
runs, each frame read back as for the baseline).

## Accessibility

Decorative: the canvas is `aria-hidden` unless it has a `label`. It moves on its own, so the canvas shows its
pause control after 5 s. Reduced motion stops the waves on the still and ignores the pointer. Large, fast
waves can make some people dizzy: keep `amplitude` under 0.02 behind content.

## Use it

- Over any generator for water or a soft disturbance; with `follow` for a hero that answers the pointer.
- With `reach` bound to scroll and a `reveal` above it: the plan's "scroll reveal hero" look.

## When not to use

- Behind text people must read: moving lines under letters are hard to read.
- With a `gather` directly below when one pass matters: the compiler adds one.
- At high amplitude and speed together: the image tears into noise.

## Sources

Written for Pottery: a radial sine displacement with an exponential falloff, the standard water-ripple
distortion.

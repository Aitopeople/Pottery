# Overprint

One picture printed in two passes, the way a risograph does it: a sun on the first plate and two ridges on the
second, each through its own dot screen. Where the inks meet, a third color appears that neither plate carries.

## What it draws

The first plate is a disc (`sdf.circle`) whose tone thins toward the bottom. The second is two ridge lines: a peak
with its own slope on either side, roughened by three octaves of noise, filled below with a tone that thins with
depth. Each plate is screened by `finish.halftoneCell`, at 15° and 45°, so the dots never line up into a moiré.

Ink is coverage: only the inked pixels are opaque, and the paper is whatever lies under the canvas. In a light theme
the overlap is the product of the two colors in linear light, as transparent inks do on paper.

`second` lays the second ink from the top down, like a drum passing over the sheet. `slip` moves the second plate by
a few pixels: two passes through a press never land in exactly the same place, and that is most of the charm.

Split: one generator. Techniques: signed distance, halftone screens, multiplied inks.

## Props

| Prop | Range | Default | Bindable | What it does |
| --- | --- | --- | --- | --- |
| `colors` | 2 token variables | `--color-graphic-5`, `--color-graphic-1` | — | The inks of the first and second plate |
| `second` | 0–1 | 1 | `scroll`, `intro` | How far down the second plate has printed |
| `slip` | 0–40 (CSS px) | 5 | `scroll`, `intro` | How far the second plate misses the first |
| `size` | 4–40 (CSS px) | 9 | — | Cell size of both screens |

## Budget

Generator, tier T1, one pass. It reads neither time nor the pointer, so it draws once and then only when a bound prop
changes.

## Bindings

- `second` ← `scroll`: the second drum passes as the reader scrolls (story `ScrollBound`).
- `slip` ← `scroll`: the plates settle into place.

## Light theme

`themes: { light: "own" }`. On light paper the inks multiply into a darker third color. A dark page has no light paper
for transparent ink to darken, so there the inks are opaque and the overlap is lighter than both.

## Accessibility

Decorative (`aria-hidden`) unless `<EffectCanvas label>` is given. Under reduced motion it shows the finished print:
every scroll binding rests at its end.

Give the canvas `poster="--color-surface"`. The default poster fills the whole box with a gradient of the inks, which
shows before the first frame and stays when WebGL is unavailable; blank paper is the closer stand-in.

## Use it

- As the lead of a page about print, an exhibition, a workshop or a market.
- With two inks far apart in hue: the third color then differs from both.

## When not to use

- Under text. The dots are as large and as strong as letters.
- For a picture of your own: use `halftone` over your layers, or start from this effect's two plates and change the
  shapes.
- On app screens.

## Sources

Risograph overprinting and misregistration are properties of the machine. The dot screens, circle and noise are the
standard chunks `finish.halftoneCell`, `sdf.circle` and `noise.fbm`. Written for Pottery; no code was taken from
elsewhere.

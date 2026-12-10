# Halftone

Prints the layers below with a dot screen: a rotated grid of round dots whose area follows the tone. Ink on
paper, dots of the colors below, or a four-color CMYK print.

## What it does to what is below

Each pixel finds its cell on a screen of `size` CSS px turned by `angle` (`finish.halftoneCell`) and is inked
when it falls inside a round dot whose area matches the coverage (`finish.halftoneDot`, antialiased):

- `ink`: coverage runs from the `paper` token's OKLab lightness (no ink) to the `ink` token's (full ink), so
  the picture keeps its light and dark parts in both themes, whichever token is the darker one. Dots of `ink`
  on `paper`.
- `color`: dots of the color below, their area following its lightness; the page shows between them.
- `cmyk`: the color is separated in display terms into cyan, magenta, yellow and black, each on its own
  screen at the classic angles (15°, 75°, 0° and 45° when `angle` is 45), and the inks multiply on white.

The tone is read at each pixel, not at the cell's center (a pointwise layer cannot read other pixels): over a
smooth field this does not show; where the picture changes sharply inside a cell, dot edges follow it. The
coverage below is kept; where nothing is below, it draws nothing.

## Props

| Prop | Range | Default | Bindable | What it does |
| --- | --- | --- | --- | --- |
| `mode` | `ink`, `color`, `cmyk` | `ink` | — | What is printed. Compile time: changing it recompiles |
| `size` | 4–40 (CSS px) | 8 | `scroll`, `intro` | Cell size of the screen |
| `angle` | 0–90 (degrees) | 45 | — | Screen angle; in `cmyk` the black screen's, the others keep their offsets |
| `ink` | a token | `--color-fg` | — | The dot color in `ink` |
| `paper` | a token | `--color-surface` | — | The color between the dots in `ink` |

## Budget

Pointwise, tier T1. One screen per pixel in `ink` and `color`, four in `cmyk` (`finish.halftoneCell` 1.3× the
baseline in `std/costs.ts` per screen) plus an OKLab conversion, folded into the shader of the layers below; no
pass of its own. Static unless `size` is bound. On SwiftShader at 1280×720, over a test field that costs 2.6–3.2×
the baseline alone, the field and this effect measured 5.5–5.7× the baseline in `ink`, 5.3–7.9× in `cmyk` (two
runs, each frame read back as for the baseline).

## Accessibility

Decorative: the canvas is `aria-hidden` unless it has a `label`. Fine screens moiré on some displays, and a
moving field below makes the dots crawl: keep cells at 6 px or more and the field below slow. Text goes on a
surface of its own, not on the dots.

## Use it

- Over a soft gradient for a print or comic look: `mesh-gradient` + `halftone` + `paper-texture` (multiply)
  is the plan's "halftone print" look.
- Bound to scroll, with cells shrinking as a section arrives.

## When not to use

- Over detailed images: the tone is read per pixel, so fine detail inside a cell shows in the dot edges.
- With cells under 5 px: they moiré against the display's own pixel grid.
- `cmyk` in a dark theme expecting dark paper: it prints on white by definition; use `ink` with theme tokens.

## Sources

Written for Pottery from the classic amplitude-modulated halftone screen, via the standard
`finish.halftoneCell` chunk (dots matched by area). CMYK screen angles are the traditional printing set; the
separation is the textbook `K = 1 − max(R, G, B)` formula.

- Halftone screens, screen angles and CMYK separation (overview): https://en.wikipedia.org/wiki/Halftone
- Björn Ottosson, "A perceptual color space for image processing" (OKLab, 2020): https://bottosson.github.io/posts/oklab/

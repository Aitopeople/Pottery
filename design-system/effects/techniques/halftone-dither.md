# Halftone and dither

Turning a continuous tone into dots or a pattern of two colors: print screens, comic dots, retro 1-bit looks.

## What it draws

A smooth image redrawn the way a printer or an old screen would: dots that grow with darkness on a rotated grid,
or a checker-like Bayer pattern of two token colors. In the [look table](../../../docs/plans/몰입형%20인터랙티브%20계획.md#52-룩--블록-대응)
it is **하프톤 인쇄** (halftone print), **레트로 디더** (retro dither) and the fine halftone of
**3D 물결 그라디언트** (3D wave gradient). The catalog's `halftone`, `dither` and `overprint` are built on it.

## The idea

Both reduce a tone to two colors and differ in how they spend the pixels. A **halftone** covers the plane with a
rotated grid of cells, reads the tone once at each cell's center, and draws a dot whose area matches it: half the
cell inked at mid grey, so the radius grows with the square root of the tone. The dot edge is antialiased with
`fwidth`. A **Bayer dither** compares the tone at each (chunky) pixel with a threshold from an ordered matrix whose
neighbouring entries are as different as possible, so mid tones become regular patterns of the two colors. Both
compare a tone that should be perceptual (sRGB-like), not linear light. Reading the tone at a cell center needs the
tone at another point than the current pixel: a generator can just call its field function there; a layer over
other layers has to be a `gather` (it reads below), which is an extra pass.

## Sketch

`generator` · `T1` · one pass

```ts
defineEffect({
  name: "halftone-dither-sketch",
  kind: "generator",
  tier: "T1",
  description: { en: "A field printed as halftone dots or a Bayer dither", ko: "필드를 하프톤 점이나 Bayer 디더로 찍기" },
  props: {
    colors: { type: "colors", default: ["--color-surface", "--color-fg"], min: 2, max: 2 },
    style: { type: "enum", options: ["halftone", "bayer"], default: "halftone" },
    size: { type: "number", default: 9, range: [4, 40] },
    angle: { type: "number", default: 0.26, range: [0, 1.58] },
    pixel: { type: "number", default: 2, range: [1, 6] },
  },
  uses: ["noise.fbm", "finish.halftoneCell", "finish.bayer", "color.oklab"],
  glsl: SKETCH,
  still: { frame: 1200 },
})
```

```glsl
// The tone to print, 0 (paper) to 1 (ink): any field, as a function so it can be read at a cell's center.
float tone(vec2 px, Ctx c) {
  return smoothstep(0.3, 0.7, noise_fbm(px / c.res.y * 3.0 + vec2(c.time * 0.05, c.seed), 3));
}

vec4 effect(Ctx c) {
  float ink;
  if (p_style == 0) {
    // Halftone: the tone at the cell's center, a dot whose area matches it.
    vec4 cell = finish_halftoneCell(c.px, p_size, p_angle);
    ink = finish_halftoneDot(cell.xy, tone(cell.zw, c));
  } else {
    // Bayer: compare the tone with an ordered threshold per chunky cell: CSS px, in whole rendered pixels.
    vec2 cell = floor(gl_FragCoord.xy / max(1.0, floor(p_pixel * c.pixelRatio + 0.5)));
    ink = step(finish_bayer(cell, 4), tone(c.px, c));
  }
  return vec4(color_oklabToLinear(mix(p_colors[0].xyz, p_colors[1].xyz, ink)), 1.0);
}
```

## Parameters

| Parameter | Safe range | What it does |
| --- | --- | --- |
| `style` | halftone, bayer | Dots on a screen, or an ordered pattern. A uniform switch, so both are compiled. |
| `size` | 4–40 | Halftone cell size in CSS px. 6–10 reads as print; 20+ as pop art. |
| `angle` | 0–π/2 | Screen angle. 15° (0.26) is the classic single-ink angle; CMYK uses 15°, 75°, 0°, 45°. |
| `pixel` | 1–6 | Bayer cell in CSS px. 1 is fine texture; 3–4 chunky retro. |
| Bayer matrix | 2, 4, 8 | 2 is coarse and stripy; 4 the usual; 8 smoother gradients with finer patterns. |
| tone mapping | smoothstep | Contrast of the input. Halftones need the full 0–1 range to reach empty paper and solid ink. |

## Cost

Measured (whole sketch, 1280×720, SwiftShader, multiple of the flat baseline): **10.9×**. The screens are cheap:
`finish.halftoneCell` 1.3×, `finish.bayer` 1.9×. The tone field is the cost (3-octave fbm, about 6×). T1.

- The tone is evaluated once per pixel in both styles. Over another layer the halftone needs a `gather` (one more
  pass); the Bayer dither does not: a pointwise layer can threshold `below` at its own pixel.
- CMYK is four screens and four tone reads: four times the tone's cost.

## Common mistakes

- **Sampling the tone at the pixel for a halftone.** Dots get ragged edges that follow the image. Read the tone at
  the cell center (`cell.zw`).
- **Radius proportional to the tone.** Mid greys come out too light; area must match the tone. The chunk does this.
- **Comparing linear luminance.** Patterns look too dark. Compare an sRGB-like tone (`color_linearToSrgb` first when
  the input is light).
- **Bare `gl_FragCoord` for chunky dither.** It counts rendered pixels, so on a 2× screen the cells are half the
  intended size. Multiply the cell by `c.pixelRatio` and round it: a cell that is not a whole number of pixels comes
  out uneven.
- **`step` on the dot edge.** Aliased dots; `finish_halftoneDot` uses `fwidth`. Keep it outside non-uniform branches
  (here the branch is on a uniform, which is safe).
- **Animating the screen.** A moving grid over a still image swims; move the tone, keep the screen fixed.
- **Light and dark themes.** Paper and ink are tokens (`--color-surface`, `--color-fg`), so they swap with the theme.
  A hard-coded black on white does not.

## Combining

- Print [`idw-points`](idw-points.md) or [`fbm`](fbm.md) as the tone (**하프톤 인쇄**), with `paper-texture` multiplied
  above.
- Dither a [`domain-warp`](domain-warp.md) field with Bayer 4 for **레트로 디더**.
- A very fine halftone (size 4–5) over a perspective plane for **3D 물결 그라디언트**.
- Map the two ink colors through a ramp ([`palettes`](palettes.md)) for a duotone print.

## Sources

- Bryce Bayer, "An optimum method for two-level rendition of continuous-tone pictures", IEEE ICC 1973
  (summarized): https://en.wikipedia.org/wiki/Ordered_dithering
- Robert Ulichney, "Digital Halftoning", MIT Press 1987: https://mitpress.mit.edu/9780262210096/digital-halftoning/
- Bart Wronski, "Dithering part three: real world 2D quantization dithering":
  https://bartwronski.com/2016/10/30/dithering-part-three-real-world-2d-quantization-dithering/

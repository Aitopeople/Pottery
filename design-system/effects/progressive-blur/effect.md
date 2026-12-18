# Progressive blur

A gather that gradually softens one edge of the layers below. It only samples the image in this canvas. DOM content outside it stays sharp.

## Props

| Prop | Range | Default | Purpose |
| --- | --- | --- | --- |
| `edge` | bottom, top, left, right | bottom | Physical edge with the most blur |
| `extent` | 0.05–1 | 0.52 | Fraction of the selected axis. Binds to scroll or intro |
| `radius` | 0–48 | 20 | Footprint in CSS pixels. Binds to pointer, scroll or intro |

## Budget

Two passes, T2. The first renders the layers below to a full-size mipmapped texture. The second grows the footprint and spacing of four rotated taps with distance into the band. Outside the band and at zero radius it fetches the original texel. Static unless an input changes.

## Accessibility

A still at time zero, no loop. Keep text, controls and focus rings in the DOM. Blur alone cannot guarantee readable contrast. Use a solid surface for a caption over an image.

## Use it

Put `<ProgressiveBlur edge="bottom" />` above a field in an `EffectCanvas` to let a foreground recede. Check the same frame at radius zero to see what changed.

## When not to use

Do not use for privacy, DOM backdrop blur, disabled states or hiding important details. For a darkened edge use Vignette. For light spilling from highlights use Bloom.

## Sources

Pottery's own shader using the shared gather input and a rotated four-tap filter.

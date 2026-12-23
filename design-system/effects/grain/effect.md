# Grain

Film grain: a fine, moving texture over the layers below it, or over the page when the canvas has nothing
below. It takes the digital flatness off a gradient or a photo-like field.

## What it draws

A random value per cell of 1.5 CSS pixels, the same size on every display, new 24 times a second (`noise.hash`, the PCG integer hash).
Over a layer, the grain shifts the color's square root and squares it back, so it reads the same in shadows
and highlights. Where nothing is below, it draws black and white specks whose opacity is the grain's strength,
so `<EffectCanvas><Grain /></EffectCanvas>` over a section adds grain to whatever the section shows.

## Props

| Prop | Range | Default | Bindable | What it does |
| --- | --- | --- | --- | --- |
| `amount` | 0–0.3 | 0.06 | `scroll`, `intro` | How strong the grain is. Above 0.12 it reads as a style, not a finish |

## Budget

Pointwise, tier T1: one hash per pixel, folded into the shader of the layers below it (no pass of its own).
It reads `time`, so the canvas runs its frame loop at 30 fps; under reduced motion the still (frame 0) shows.

## Use it

- Last in the stack, above the generators it covers: grain belongs at full resolution.
- Over a gradient or a soft field that would otherwise band or look flat.

## When not to use

- Inside a T2 field: upscaled grain turns into blotches.
- To hide banding: the runtime already dithers every output. Grain is a visible texture.
- Behind body text on an app screen: it lowers the text's contrast and moves on its own.
- Twice in one canvas, or above a layer that already has its own grain: the two textures beat against each
  other.

## Sources

Written for Pottery from the PCG hash (Jarzynski and Olano, "Hash Functions for GPU Rendering", 2020) and the
common practice of applying grain in a perceptual space.

- Mark Jarzynski and Marc Olano, "Hash Functions for GPU Rendering", JCGT 9(3), 2020: https://www.jcgt.org/published/0009/03/02/

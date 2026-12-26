# Pointer stir

The pointer drags the layers below it like a finger through paint: stripes and fields bend along the pointer's
path and slowly settle back. A warp: it moves where the layers below are drawn, not their colors.

## What it draws

The runtime keeps the live pointer head separate from samples spaced 12 CSS pixels apart. It carries shorter moves forward and interpolates long moves along each segment. At most 16 points survive, with the most recent first. Each point expires after `life` ms.

For each segment, signed distance and age weight the drag and swirl. Normalize by the accumulated weight so overlapping samples cannot amplify the push with event frequency. Touch and reduced motion leave the source in place.

## Props

| Prop | Range | Default | Bindable | What it does |
| --- | --- | --- | --- | --- |
| `radius` | 8–400 | 90 | — | Reach of the stir around the path, in CSS px |
| `strength` | 0–2 | 0.6 | `scroll`, `intro` | How far the layers below are dragged |
| `swirl` | −1–1 | 0.35 | — | Turn around the path; the sign picks the direction |
| `life` | 100–4000 | 900 | — | ms before a point of the path stops stirring |

## Budget

T1 warp. Up to 15 segments per pixel in the source pass. CPU work wakes on pointer input and requests more frames while a segment remains. It has no autonomous loop.

## Accessibility

Pointer-only and decorative: nothing depends on it, keyboard and touch users see the layers unchanged. It is
off under reduced motion.

## Use it

- Above a striped, dotted or gradient field on a hero, for a playful, tactile section.
- With a quiet field below: the stir is the motion, the field should not fight it.

## When not to use

- Over text or images that must be read: dragging them makes them unreadable for a moment.
- Above a gather (`fluted-glass`, `pixelate`): a warp directly above a gather adds a pass.
- As the only cue of interactivity: touch users never see it.

## Sources

Written for Pottery from the capsule (segment) distance in Inigo Quilez's "2D distance functions" and the common
"paint smudge" warp; no code was copied.

- Inigo Quilez, "2D distance functions": https://iquilezles.org/articles/distfunctions2d/

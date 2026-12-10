# Pointer stir

The pointer drags the layers below it like a finger through paint: stripes and fields bend along the pointer's
path and slowly settle back. A warp: it moves where the layers below are drawn, not their colors.

## What it draws

The runtime's pointer trail (`runtime/pointer-trail.ts`): 16 points, newest first, recorded each time the pointer
has moved 12 px (by distance, not per frame, so the path is the same at any frame rate), each aging by the frame's
dt and dropping out after `life` ms. Each segment of the path is a capsule (`sdf.capsule`'s `sdf_segment`); a pixel
near a segment is pushed along that segment's direction of motion and turned around it by `swirl`, by a weight
that falls off as a gaussian over `radius` and with the segment's age squared. The layers below are drawn at the
moved coordinates, so what was there is carried forward.

Nothing happens without a fine pointer: on touch and under reduced motion the trail is empty and the warp is the
identity.

Split: a warp with a cpu step. Techniques: capsule interpolation of a pointer path.

## Props

| Prop | Range | Default | Bindable | What it does |
| --- | --- | --- | --- | --- |
| `radius` | 8–400 | 90 | — | Reach of the stir around the path, in CSS px |
| `strength` | 0–2 | 0.6 | `scroll`, `intro` | How far the layers below are dragged |
| `swirl` | −1–1 | 0.35 | — | Turn around the path; the sign picks the direction |
| `life` | 100–4000 | 900 | — | ms before a point of the path stops stirring |

## Budget

Warp, tier T1, folded into the screen pass above the layers it moves: no pass of its own. Fifteen segments per
pixel at most (a loop of 15, gated by the points in use). The trail's points are computed once per frame on the
CPU. The layer has a cpu step, so the canvas runs its frame loop continuously while it is on screen: 60 fps on a
fine pointer, 30 elsewhere. Off screen or in a hidden tab it stops, as every canvas does.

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

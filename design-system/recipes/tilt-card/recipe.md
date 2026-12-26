# Tilt card

A card whose picture tilts a few degrees toward a mouse or pen: a product shot or a showcase tile on a
marketing page. It is the one place Pottery rotates anything, under the exception in `pottery-motion` M4.
The card's frame, its text and its controls stay flat.

## The exception

Rotation is otherwise forbidden (M4). A tilt card may rotate only when all of these hold, and the recipe
enforces the ones it can:

- **Marketing surfaces, decorative pictures.** Not app screens, not cards people work in.
- **Fine pointer only.** Listeners exist only while `(hover: hover) and (pointer: fine)` matches; touch
  events are ignored.
- **Off under reduced motion.** No listeners, and `--motion-tilt` is 0, so even a stale value turns nothing.
- **At most `--motion-tilt` degrees** (6 by default) on each axis.
- **Text and controls do not tilt.** Only `TiltCardMedia` has a transform. The title, the caption and any link
  sit beside it in the card and stay flat, so nothing is read at an angle and no target moves under the pointer.

## How it works

The pointer's place over the card becomes `--tilt-x` and `--tilt-y`, from -1 to 1, written on the card once
per frame. `TiltCardMedia` inherits them: its `transform` is `perspective(60rem) rotateX(…) rotateY(…)` with
`calc(var(--tilt-*) * var(--motion-tilt) * 1deg)`, so the side under the pointer recedes. The pointer anywhere
over the card turns the picture. While hovered, `useFinePointerPosition` reads the stationary frame once per input, scroll or resize frame. The pointer can remain still. Following uses `duration-instant` and returning flat uses `duration-slow`. Leaving, cancellation, blur and reduced motion clear the response and stop layout tracking.

## Props

| Prop | Values | Default | What it does |
| --- | --- | --- | --- |
| `TiltCard`: `className`, `children`, … | | | Everything a `div` takes. The card has a border, the surface colour, `shadow-md` and `p-lg`, and never turns |
| `TiltCardMedia`: `className`, `children`, … | | | Everything a `div` takes. The part that tilts: a picture, an illustration, an effect canvas. Rounded, and clips what it holds |

## Behaviour

| Condition | What happens |
| --- | --- |
| Mouse or pen over the card | The picture tilts toward it, up to `--motion-tilt` degrees; the rest stays flat |
| Pointer leaves | Returns flat (`duration-slow`, `ease-out`) |
| Touch, or a pointer that cannot hover | Flat; no listeners |
| Reduced motion, or it turns on while tilted | Flat; listeners removed |
| Keyboard | Nothing changes: tilt is pointer decoration and carries no information |

## Use it

- On two to four showcase tiles or a product image in a landing page's feature section.

## When not to use

- On app screens, forms, tables, or any card people read closely or work in.
- With text or controls inside `TiltCardMedia`: a heading read at an angle, a button that moves as you aim at
  it. They go beside the picture.
- With layers inside the picture given their own depth (`translateZ`, parallax): the exception covers one
  picture turning as one piece.
- To show state (selected, hover-only information): touch and keyboard users never see it.

## Metadata

`surface: marketing`, `weight: light`, `loops: false`, `needs: []`.

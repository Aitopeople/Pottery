# Tilt card

A decorative card that tilts a few degrees toward a mouse or pen: a product shot or a showcase tile on a
marketing page. It is the one place Pottery rotates anything, under the exception in `pottery-motion` M4.

## The exception

Rotation is otherwise forbidden (M4). A tilt card may rotate only when all of these hold, and the recipe
enforces the ones it can:

- **Marketing surfaces, decorative cards.** Not app screens, not cards people work in.
- **Fine pointer only.** Listeners exist only while `(hover: hover) and (pointer: fine)` matches; touch
  events are ignored.
- **Off under reduced motion.** No listeners, and `--motion-tilt` is 0, so even a stale value turns nothing.
- **At most `--motion-tilt` degrees** (6 by default) on each axis.
- **One piece.** Text and controls are not rotated separately from the card: nothing inside has a transform or
  depth of its own.

## How it works

The pointer's place over the card becomes `--tilt-x` and `--tilt-y`, from -1 to 1, written once per frame.
The card's `transform` is `perspective(60rem) rotateX(…) rotateY(…)` with `calc(var(--tilt-*) *
var(--motion-tilt) * 1deg)`: the side under the pointer recedes. The box is measured when the pointer enters,
before the card turns. Following uses `duration-instant`; returning flat uses `duration-slow`. One
`AbortController` removes every listener and the frame.

## Props

| Prop | Values | Default | What it does |
| --- | --- | --- | --- |
| `className`, `children`, … | | | Everything a `div` takes. The card has a border, the surface colour, `shadow-md` and `p-lg` |

## Behaviour

| Condition | What happens |
| --- | --- |
| Mouse or pen over the card | Tilts toward it, up to `--motion-tilt` degrees |
| Pointer leaves | Returns flat (`duration-slow`, `ease-out`) |
| Touch, or a pointer that cannot hover | Flat; no listeners |
| Reduced motion, or it turns on while tilted | Flat; listeners removed |
| Keyboard | Nothing changes: tilt is pointer decoration and carries no information |

## Use it

- On two to four showcase tiles or a product image in a landing page's feature section.

## When not to use

- On app screens, forms, tables, or any card people read closely or work in.
- On a card whose controls matter: a rotated button is harder to aim at. Keep calls to action outside.
- With inner layers given their own depth (`translateZ`, a parallax picture): the exception covers the card
  turning as one piece only.
- To show state (selected, hover-only information): touch and keyboard users never see it.

## Metadata

`surface: marketing`, `weight: light`, `loops: false`, `needs: []`.

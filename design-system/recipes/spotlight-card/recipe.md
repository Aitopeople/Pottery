# Spotlight card

A card with a soft light that follows a mouse or pen across its surface and lights its border. For feature
grids and pricing cards on marketing pages. On touch screens it is a plain card.

## How it works

Two decorative layers sit under the content (`z-index: -1` inside the card's own stacking context, so the
light is never on top of text): a glow over the surface and a band on the border, both radial gradients centred
on `--spotlight-x` / `--spotlight-y`. The border band is the same gradient masked to a 1px ring. Colours are
`--color-primary` mixed with transparency, so they follow light and dark.

Reduced motion, pointer cancellation and window blur clear the glow. Keyboard focus stays visible.
Pointer listeners exist only while `(hover: hover) and (pointer: fine)` matches; touch events are ignored even
then. While hovered, `useFinePointerPosition` reads the card and writes its local coordinates once per input, scroll or resize frame. Leaving or losing the fine pointer removes tracking.

## Props

| Prop | Values | Default | What it does |
| --- | --- | --- | --- |
| `className`, `children`, … | | | Everything a `div` takes. The card has a border, the surface colour and `p-lg` |

## Behaviour

| Condition | What happens |
| --- | --- |
| Mouse or pen over the card | The surface and border light up around the pointer; leaving fades it out (`duration-normal`) |
| Touch, or a pointer that cannot hover | No listeners: a static card |
| Keyboard focus inside the card | The border lights from the centre |
| Reduced motion | The light stops tracking the pointer. Keyboard focus remains visible |
| Assistive technology | The layers are `aria-hidden`; the card reads as its content |

## Use it

- On a row of three or so feature or pricing cards, where pointing at one is the moment to stand it out.

## When not to use

- On app screens: cards people work in every day do not need a light show.
- To mark the selected or recommended card: the light is gone on touch and when the pointer leaves. Say it
  in text, a badge or a border token.
- On cards packed so densely that the light jumps between them.

## Metadata

`surface: marketing`, `weight: light`, `loops: false`, `needs: []`.

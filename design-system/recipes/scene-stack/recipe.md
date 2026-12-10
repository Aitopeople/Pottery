# Scene: stack

Cards stack as the page scrolls: each slides up over the one before, which scales down and darkens behind it.
Built from `ScrollScene` and `SceneLayer` only (transform and opacity).

```tsx
<SceneStack id="features">
  <StackCard>…</StackCard>
  <StackCard>…</StackCard>
  <StackCard>…</StackCard>
</SceneStack>
```

## How it works

Card `i` of `n` slides in from below the stage (`y: 100svh → 0`) over `[(i−1)/(n−1), i/(n−1)]` of the scene's
progress. While the next card slides over it, it scales to 0.9 and a layer of the `overlay` token fades in
over it. The first card is on the stage from the start.

## Props

| Part | Prop | Default | What it does |
| --- | --- | --- | --- |
| `SceneStack` | `id` | | The scene's id |
| | `children` | | The cards, in order |
| | `length` | one viewport per card | How far the page scrolls through the scene |
| `StackCard` | `article` props | | A surface card with the system's radius and shadow |

`cardRange(i, n)` gives a card's slice of the progress.

## Behaviour

| Condition | What happens |
| --- | --- |
| Reduced motion, server HTML | The cards as a plain list, none scaled or darkened (the push-back layers rest at `from`) |
| Keyboard focus in a card | The page scrolls to where that card is on top: a card below the stage is never focused out of sight |

## Metadata

`surface: marketing`, `weight: heavy`, `loops: false`, `scroll: true`, `needs: []`.

## When not to use

- On app screens, or for content the reader compares across cards: only one card is readable at a time.
- For more than five or six cards: the scene grows a viewport per card. Use a grid.
- For cards with forms or long text: a card behind the next is dimmed and scaled while still in the page.

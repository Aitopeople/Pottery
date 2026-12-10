# Scene: horizontal

Vertical scrolling drives a track sideways: as the page scrolls down, the items pass from right to left.
Built from `ScrollScene` and one `SceneLayer` on `translateX`.

```tsx
<SceneHorizontal id="crafts" title={<h2>Five crafts</h2>}>
  <HorizontalItem>…</HorizontalItem>
  <HorizontalItem>…</HorizontalItem>
</SceneHorizontal>
```

## How it works

The track moves from `x: 0` to `x: calc(-100% + 100cqw)`: its own width less the stage's (the stage is a size
container, so the scrollbar does not count). The items are a list (`ul` / `li`) that stays in the tab order.

## Props

| Part | Prop | Default | What it does |
| --- | --- | --- | --- |
| `SceneHorizontal` | `id` | | The scene's id |
| | `title` | | Shown above the track; it does not move |
| | `children` | | `HorizontalItem`s |
| | `length` | `"300vh"` | How far the page scrolls through the scene |
| `HorizontalItem` | `li` props | | A surface card, `min(80cqw, 20rem)` wide |

## Behaviour

| Condition | What happens |
| --- | --- |
| Keyboard focus on an item | The page scrolls to the progress where that item is centered on the stage (`itemProgress`), so focus is never off screen to the side |
| Reduced motion, server HTML | The track rests at its start and wraps into rows: nothing moves or scrolls sideways |
| Wheel, touch, keys | Native vertical scrolling only; the track never takes horizontal input |

## Metadata

`surface: marketing`, `weight: heavy`, `loops: false`, `scroll: true`, `needs: []`.

## When not to use

- On app screens, and for items the reader picks from or compares: use a grid or a carousel with controls.
- For more than about eight items: the scene gets long and the reader loses count.
- Where readers scroll sideways themselves (trackpads, touch): they expect the track to follow their swipe.
  This scene answers only vertical scrolling.

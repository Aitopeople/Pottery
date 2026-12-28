# Parallax depth

A section with three decorative DOM layers that move at different rates as it passes through the viewport.
Text and controls never move.

```tsx
<ParallaxDepth id="depth" back={<Shape />} middle={<Shape />} front={<Shape />}>
  <h2>…</h2>
</ParallaxDepth>
```

## How it works

A passing scene (`mode="pass"`): progress 0 when the section enters at the bottom, 1 when it leaves at the
top. Each layer is a `SceneLayer` on `translateY` from `+travel/2` to `−travel/2` (back 6 vh, middle 14 vh,
front 24 vh), each multiplied by `--motion-parallax`. The layers are `aria-hidden` and take no pointer input;
the content sits between the middle and front layers and is never inside one.

## Props

| Prop | What it does |
| --- | --- |
| `id` | The scene's id |
| `back`, `middle`, `front` | Decorative layers, farthest first: shapes and images that carry no information |
| `children` | The content: text and controls. It never moves |

## Behaviour

| Condition | What happens |
| --- | --- |
| Reduced motion | `--motion-parallax` is 0: every layer rests where it is drawn |
| Keyboard | Nothing moves that can take focus; native focus scrolling works as on any page |

## Metadata

`surface: marketing`, `weight: light`, `loops: false`, `scroll: true`, `needs: []`.

## When not to use

- When layers obscure controls or text.
- With anything meaningful in a layer: a label, a chart or an image the content refers to is hidden from
  assistive technology and moves away from the text.
- Under text the reader must read: a front layer passing over the content lowers its contrast. Keep front
  shapes away from the text.

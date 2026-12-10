# Scene: expand

A card's media grows to fill the stage as the page scrolls, while the title above it moves back. Built from
`ScrollScene` and the `reveal` effect: the growth is a rounded box opening to the whole canvas in the shader,
so nothing animates `clip-path`.

```tsx
<SceneExpand id="studio" title={<h2>Studio, full screen</h2>} label="Studio preview">
  <MeshGradient />            {/* the media: any effect layers */}
</SceneExpand>
```

## How it works

| Part | What moves | How |
| --- | --- | --- |
| Media | A `rounded-box` reveal over the media layers, from `start` × the stage to the whole stage, corners from `radius` to 0 | `open` bound to the scene's progress over 15–85 %, eased in and out |
| Title | Moves up a little and scales to 0.86 over 10–70 % | `SceneLayer` (`transform`) |

The title sits on a surface plate, so its text never lies on the media at any frame.

## Props

| Prop | Default | What it does |
| --- | --- | --- |
| `id` | | The scene's id; the canvas and the reveal follow it |
| `title` | | The heading block, on a surface plate |
| `children` | | The media: effect layers drawn inside the growing box |
| `label` | | Names the media (`role="img"`); leave out when it is decorative |
| `length` | `"250vh"` | How far the page scrolls through the scene |
| `start` | `[0.72, 0.46]` | The box at the start, as shares of the stage |
| `radius` | 24 | Corner radius at the start, in CSS px |

## Behaviour

| Condition | What happens |
| --- | --- |
| Reduced motion, server HTML | No pinned stage: the media full-stage (the reveal's end), the title above it at its final place |
| Keyboard | The title's links stay on the stage and in the tab order; keyboard scrolling moves the scene |

## Metadata

`surface: marketing`, `weight: heavy`, `loops: false`, `scroll: true`, `needs: []`.

## When not to use

- On app screens: a growing hero holds the reader's place on a page they came to use.
- For a photo or video that must be seen whole at the start: the card crops the media until it opens.
- With text on the media itself: as the box grows, the media ends up behind everything on the stage. Keep text
  on the title's plate.

# Section tone shift

Two sections whose background tokens, and an optional effect's palette, change from the first section's to
the next's as the boundary between them crosses the viewport.

```tsx
<SectionToneShift
  id="tones"
  scheme="dark"
  first={<section>…</section>}
  second={<section>…</section>}
  effect={(mix) => <EffectCanvas scene="tones" className="absolute inset-0"><Field mix={mix} /></EffectCanvas>}
/>
```

## How it works

A passing scene (`mode="pass"`) wraps both sections. Behind them a sticky, viewport-high backdrop takes no
room; it holds the first surface and, above it, the next section's surface (in `scheme`) whose opacity goes
0 → 1 while the boundary moves from 65 % to 35 % of the viewport's height (`toneRange`, measured on resize).
The next section has `data-color-scheme={scheme}`, so its text and effect tokens are that scheme's. `effect`
gets a `scroll` binding over the same range, to mix one palette into the other.

## Props

| Prop | Default | What it does |
| --- | --- | --- |
| `id` | | The scene's id |
| `first`, `second` | | The two sections |
| `scheme` | `dark` | The second section's color scheme |
| `effect` | | `(mix) => ReactNode`: an effect behind both sections, `mix` going 0 → 1 across the boundary |

## Behaviour

| Condition | What happens |
| --- | --- |
| Reduced motion, server HTML | No backdrop and no crossfade: each section paints its own surface. The effect is not shown |
| Keyboard | Nothing is pinned; Tab and focus scrolling are the browser's |
| Effect colors | Resolved in the page's scheme, where the canvas is: give the next palette tokens that are dark (or light) in both schemes, such as palette steps |

## Metadata

`surface: marketing`, `weight: light`, `loops: false`, `scroll: true`, `needs: []`. An effect makes it heavy.

## When not to use

- On app screens: a scheme change is a page-level statement.
- With text straight on the backdrop: during the crossfade the backdrop is between the two tones, and text in
  either scheme loses contrast. Put each section's text on a surface of its own (the stories do).
- To switch the whole page's theme: use the color scheme setting. This changes one section.

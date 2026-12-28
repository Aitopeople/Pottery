# Scene: shader

A pinned stage whose shader is driven directly by the scene's progress: an aurora's height, a ripple, a
ramp's offset. The effect's props take `scroll` bindings on the scene, and the runtime reads `scrollY` once per frame.

```tsx
<ShaderScene id="glow" grain={0.05} layers={<Aurora height={sceneBinding("glow", [0.2, 1])} />}>
  <SceneLayer …><div className="rounded-lg bg-surface p-lg">…</div></SceneLayer>
</ShaderScene>
```

## How it works

`sceneBinding(id, to, from?, ease?)` is `{ bind: "scroll", scene: id, from, to, ease }`. The canvas follows
the scene, so `Ctx.progress` is the scene's progress too. Without `time` bindings or grain the canvas draws
only while the page scrolls.

## Props

| Prop | Default | What it does |
| --- | --- | --- |
| `id` | | The scene's id |
| `layers` | | Effect layers whose props take `sceneBinding(id, …)` |
| `label` | | Names the effect (`role="img"`); leave out when it is decorative |
| `grain` | 0 | Film grain over the effect (0–0.3). Grain moves on its own: the canvas then shows a pause control |
| `length` | `"250vh"` | How far the page scrolls through the scene |
| `children` | | What sits on the stage over the effect |

## Behaviour

| Condition | What happens |
| --- | --- |
| Reduced motion, server HTML | No pinned stage; the canvas shows its end still (every scroll binding at its `to[1]`) |
| Text over the effect | Checked by verify over every frame of the filmstrip (`text-over-effect`); put text on a surface |
| Keyboard | Keyboard scrolling drives the shader; the pause control (with grain) is in the tab order |

## Metadata

`surface: marketing`, `weight: heavy`, `loops: false`, `scroll: true`, `needs: []`. With `grain` the canvas
moves on its own.

## When not to use

- When losing the graphics context hides essential content.
- When the effect's change carries meaning (a chart, a state): the shader is decorative and reduced motion
  shows only its end.
- To drive colors or compile-time choices by scroll: only number and vector props can be bound.

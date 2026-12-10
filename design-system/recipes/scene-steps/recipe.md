# Scene: steps

A sticky visual and step text that scrolls past it. Each step selects a preset of the visual's effect props,
interpolated between steps as the reader scrolls from one to the next.

```tsx
function Visual() {
  return (
    <EffectCanvas scene="how" className="absolute inset-0">
      <Rings rings={useStepBinding([2, 6, 10])} mix={useStepBinding([0, 1, 0.3])} />
    </EffectCanvas>
  );
}

<StepScene id="how" visual={<Visual />} onStep={(id) => track(id)}>
  <SceneStep id="connect"><StepCard>…</StepCard></SceneStep>
  <SceneStep id="sort"><StepCard>…</StepCard></SceneStep>
  <SceneStep id="close"><StepCard>…</StepCard></SceneStep>
</StepScene>
```

## How it works

`useStepBinding(values)` gives a `scroll` binding from the current step's value to the next step's, over the
progress between the two steps becoming current (`useScene().stepProgress`). When the current step changes
the binding moves on to the next pair, so the value is continuous: React re-renders on a step change only,
and the runtime interpolates every frame in between. The visual fills the stage's right three fifths on wide
screens and the whole stage, behind the steps, on narrow ones.

## Props

| Part | Prop | What it does |
| --- | --- | --- |
| `StepScene` | `id`, `visual`, `children`, `onStep(id, index)` | The scene: a sticky visual and `SceneStep`s |
| `StepCard` | `article` props | A surface card for a step's text, so it never lies on the visual |
| `useStepBinding(values)` | one number per step | The binding for an effect prop that lists `scroll` in `bindable` |
| `stepBinding(scene, values, index, progress)` | | The same, as a pure function |

## Behaviour

| Condition | What happens |
| --- | --- |
| Reduced motion, server HTML | The visual holds the last step's preset; the steps follow as a list |
| Keyboard focus in a step | The step is brought to the stage's center, so it becomes current and the visual shows its preset |

## Metadata

`surface: marketing`, `weight: heavy`, `loops: false`, `scroll: true`, `needs: []`.

## When not to use

- On app screens, and for instructions the reader follows while doing something: they need all the steps at
  once.
- When the visual carries information the steps do not say: a reader who scrolls fast, or uses a screen
  reader, gets only the text.
- For props that are not bindable (colors, compile-time choices): a step cannot interpolate them.

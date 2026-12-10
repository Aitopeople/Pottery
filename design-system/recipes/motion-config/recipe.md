# Motion config

`PotteryMotionConfig` is Motion's `MotionConfig` with `reducedMotion` taken from the motion base. Every recipe
that animates with Motion (`split-text`, `number-roll`, `motion-highlight`) renders under it, and so should
your own Motion code.

## How it works

`useReducedMotionPreference(scope)` reads `prefers-reduced-motion: reduce` and `data-motion="reduce"` on the
`scope` element, an ancestor or `<html>`. The config passes `"always"` to Motion when it is true and `"never"`
when it is false. Not `"user"`: Motion would read only the media query and miss `data-motion`, which the
dashboard preview and products set. Under `"always"` Motion skips transform and layout animations by itself;
opacity and colour still change, so a recipe decides those with the same hook.

On the server and in the hydration render the hook says "reduced", so the first HTML is the final state.

## Props

| Prop | Values | Default | What it does |
| --- | --- | --- | --- |
| `scope` | a ref | | The element whose `data-motion` counts besides `<html>`. Recipes pass their own root |
| `transition`, `nonce`, … | | | Everything else `MotionConfig` takes, except `reducedMotion` |

## Behaviour

| Condition | What happens |
| --- | --- |
| Reduced motion (system or `data-motion="reduce"`) | `reducedMotion="always"`: transforms and layout animations land at once |
| `data-motion` changes while the page is open | The config re-renders with the new value |
| Server and hydration render | Treated as reduced: nothing animates before the page is interactive |

## Use it

- Around any Motion code in a Pottery project. Motion recipes already render their own; one at the layout
  is also fine, and Drift's `motion-config-reduced` looks for it.

## When not to use

- Without Motion. CSS recipes and core components read the motion tokens, which already turn off under reduced
  motion.
- To force motion on (`reducedMotion="never"` by hand): reduced motion is the reader's choice.

## Metadata

`surface: app`, `weight: light`, `loops: false`, `needs: ["motion"]`.

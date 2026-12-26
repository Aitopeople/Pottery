# Art stage

A place for one picture of the page's own: an object, a scene, a mechanism, anything the effect catalog has no layer for. The stage says nothing about what is drawn. It keeps what every canvas on a page has to get right.

```tsx
const draw = ({ context: gl, color, signal }: ArtTools<WebGL2RenderingContext>): Artwork<{ fired: boolean }> => {
  // compile, upload, listen with { signal }
  return { frame: ({ time, delta, still, values }) => { /* draw */ return onItsWay; }, dispose };
};

<ArtStage context="webgl2" draw={draw} values={{ fired }} label="A jar on a wheel" fallback={<JarStill />} className="h-[36rem]" />
```

## Who does what

| The stage | The drawing |
| --- | --- |
| Creates the context, gives it up on loss and starts again when it returns | Compiles, uploads, draws |
| Sizes the canvas in device pixels, up to 2x and a 4K frame, and redraws on resize | Reads `width`, `height` and `scale` |
| Runs the clock on screen, in a visible tab, unpaused and without reduced motion | Reads `time` and `delta` |
| Shows `fallback` until the first frame, without a GPU and after an error | Throws when it cannot start |
| Names the picture and renders the pause toggle | Nothing |

## Props

| Prop | Values | Default | What it does |
| --- | --- | --- | --- |
| `context` | `"webgl2"`, `"2d"` | | The context the drawing gets |
| `draw` | `(tools) => { frame, dispose? }` | | Builds the drawing, once per context. Keep it outside the component or in `useCallback` |
| `values` | any | | What the drawing reads from the page. A change redraws and does not rebuild |
| `label` or `decorative` | text, or `true` | | The picture's name, or that it says nothing new |
| `fallback` | node | | The same picture as a still: an inline SVG or a local image |
| `loops` | boolean | `true` | It moves on its own. With `false` it draws only when something changes |
| `pauseControl` | boolean | `true` | Show the pause toggle (WCAG 2.2.2) |
| `pauseLabels` | `{ pause, play }` | en/ko | The toggle's name and paused tooltip |
| `onLiveChange` | `(live) => void` | | Whether the picture is up. Hide a control that needs it |

`tools.color("--color-primary")` reads a token as numbers in the page's theme. `tools.redraw()` asks for one frame after a pointer moved something. Return `true` from `frame` while a change the person started is still on its way: it then finishes even if the picture is paused.

## Behaviour

| Condition | What happens |
| --- | --- |
| Off screen, hidden tab, toggle pressed | The clock stops on its frame |
| Reduced motion | One frame with `still: true`: draw the finished picture. A new value redraws at once |
| No context, a lost context, an error in the drawing | The fallback; the error goes to the console |
| Server and hydration render | The fallback |

## Keyboard

`Tab` reaches the pause toggle; `Enter` or `Space` flips it. A picture people can drag is an extra. Anything they need from it has a button or a switch in the page.

## Use it

- For the lead of a landing, product or campaign page when it is an image of the page's own (`pottery-direction` D7, `pottery-immersive` I11).
- For a picture that answers a control beside it.

## When not to use

- For a background of light, texture or pattern: the effect catalog has one, with its cost measured.
- On app screens, or twice in a viewport. It counts as one of the page's two WebGL contexts.
- For a picture that an inline SVG draws as well.
- To put text in the picture that is nowhere else on the page.

## Metadata

`surface: marketing`, `weight: heavy`, `loops: true`, `needs: []`.

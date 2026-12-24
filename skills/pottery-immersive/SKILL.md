---
name: pottery-immersive
description: Use when a page in a Pottery project should impress or tell a story (a launch or product landing, a campaign, a portfolio, a sign-in screen, an empty state) with a shader background, a scroll scene or a pointer response, or when someone asks to make any screen flashy, dramatic or animated. Decides where effects belong, stacks catalog layers within the page budget, and fixes what the filmstrip shows.
user-invocable: false
metadata:
  pottery-kind: knowledge
  pottery-info-schema: 1
---

# Immersive

> Spectacle is spent, not sprinkled: one moment per viewport, built from the catalog, inside the budget, and proven by the filmstrip.

An effect is a shader layer stacked inside `<EffectCanvas>` (`@/lib/effects`); a recipe is an installable piece of scroll or pointer motion, such as `ScrollScene` and the scene recipes. `pottery find --kind effect` and `pottery find --kind recipe` list what this project's registry has, and `pottery add mesh-gradient` installs one with the runtime it needs. Motion on components and state changes is `pottery-motion`'s; that reduced motion is required is `pottery-a11y`'s rule (A7), and the runtime meets it for effects: the clock stops on a still frame, scenes unpin, pointer responses turn off.

## Rules

- **I0** Before the first line of code on a landing, product, campaign or portfolio page, write four lines and show them. *Fact*: one thing only this product can say, as a number or an action. *Place*: who reads the page, when and where; it justifies the color and the type size. *Lead*: what the page shows largest. Name three candidates: a piece of the real product, an image that comes from its name or brand, and what it does shown as something people already know. Cross out the one any competitor could also use, then take the boldest that still carries the fact. *Values*: the page theme that follows from the lead, a title font (I10) and a palette of this page’s own (`pottery` P4). Text, controls, spacing and states keep the system’s. Use the brand the product already has. If the lines still hold with a competitor’s name in them, start again from the fact. Wait for an answer unless the person said to go ahead. When neither the person, the brand nor the brief says what should lead the page, `pottery-variants` V10 builds three of these and stops there instead; if the person said to go ahead, build only the one you picked.
- **I1** Where. Effects, scroll scenes and marketing recipes belong on landing, product, campaign and portfolio pages, sign-in screens and empty states. Screens people work in (tables, forms, dashboards, settings) get state-change motion only. A recipe's `surface` says which it is for (Drift `scene-in-app`). Asked to make an app screen flashy, state the cost in one sentence and offer a lighter option first. If the person still wants it, build it and keep contrast, pause and reduced motion intact.
- **I2** One focus. A viewport has one lead: a picture of the page’s own (I11), or one canvas whose stack carries the look, with at most one T2 layer in it. Anything else in view supports it: quiet DOM motion, or nothing.
- **I3** Stack in the grammar's order, bottom to top: generator (one to three, blended), warp, color mapping, shape or mask, finish, interaction. Layers are flat siblings; nest only to apply an effect to some layers and not the rest (Drift `effect-nesting`). The finish (`grain`, `vignette`) goes on top, once. Hide a layer with `visible={false}`, never `opacity={0}`, which still draws (Drift `effect-hidden-by-opacity`). Start from the closest row of [the look table](references/looks.md) and change its values; [the catalog](references/catalog.md) has every prop, range and binding.
- **I4** Budget. The layers in a canvas cost 6 at most (T1 = 1, T2 = 3, T3 = 5, each layer counted), and the canvases on screen together 8. A page holds at most 2 WebGL contexts (1 by default), a canvas at most 3 passes and a viewport one T2 layer (Drift `effect-page-budget`). A layer counts as its tier, or as the lower one the catalog lists for its configuration (`flow-field` with `levels={1}` counts as T1). Spend the T2 field or the gather on the one dramatic element. T3 only when the person asks for it in words. For combined effects check visible, offscreen, reduced and remounted canvases. Report active contexts, draws and cleanup separately. Use rendering details to explain estimates. Reserve heat and battery claims for device measurements. Revisit the same product route after a package change and check pause, static fallback and resource cleanup with the original theme.
- **I5** Legibility. Text over an effect sits on a surface, or on a scrim made from a surface token, and `text-over-effect` passes at every point of the filmstrip, in both themes. Text an effect draws itself (a heading through `text-mask`, in `neon` or `liquid-metal`) stays in the page as real text and passes `text-in-effect`; a warning there is a frame to judge by eye. An effect that draws light and has no light-theme treatment in the catalog sits on a surface that is dark in both themes. The first screen's text is in the page from the start: never hidden and then revealed. Pair a mask’s DOM foreground with a solid fallback such as `poster="--color-surface"`. Check `poster-contrast` under `gpu:none` and inspect icons and offscreen content. Use `onAvailabilityChange` to disable source comparison without a rendered frame.
- **I6** Choose the tool by the job. The catalog brings pause, a poster and reduced motion with it, and `defineEffect` makes a shader it lacks (below). An outside library such as three, React Three Fiber, gsap or lenis is just as welcome when the project already uses it, the person asks for it, or it does the job better: 3D models, long timelines, physics. Say which one and why, and check its license. Load it only on the pages that use it and dispose of it on unmount. Give it what the catalog has built in: a still under reduced motion, a pause for movement past five seconds, a fallback without WebGL and scrolling the keyboard can use. Shader code from another project comes in only as far as its license allows. Write no bare WebGL context (Drift `raw-webgl`): `ArtStage` hands one over (I11).
- **I7** Tokens and local files. Color props take token variables only (Drift `effect-color-literal`). Posters, masks and images are files in the project and fonts come from an installed package or a file; nothing is fetched at runtime (Drift `effect-remote-asset`).
- **I8** Look, then fix. Give the story of the page or section `tags: ["immersive"]`, run `pottery verify` on it, read the filmstrip and the effect findings, fix what they show, and run it again.
- **I9** Also run the section with a failed asset, reduced motion and a short viewport. Follow keyboard and touch across its boundaries in both directions. The next action must stay reachable, text must survive missing media and the scene must release scroll. Verify cleanup on exit and re-entry before accepting a filmstrip. For a scene that returns after navigation, a filter or a pointer response also read [live checks](references/live-checks.md).
- **I10** Title font. A brand page gets a face of its own unless the brand already has one. Pick it yourself from Google Fonts, for the fact and the lead of I0; do not ask which. Set the page's real headline in two or three candidates, look at them, keep one, and say which and why. It must have the glyphs of every language the page uses, Korean included. Install its Fontsource package (`@fontsource-variable/<name>`, or `@fontsource/<name>`), check that its license is open, and import it in the page's own file, not in the global stylesheet, so no other screen loads it. A static package imports only its regular weight; import the file of the weight you use (`@fontsource/gowun-batang/700.css`). Set `font.display`, `font-weight.title` (the weight you imported) and `tracking.display` under `overrides` in the page theme. The template fonts are examples: choose again for each product. Body text and the screens people work in keep the product's font.
- **I11** A picture of the page’s own. When the lead is an object, a scene or a mechanism, draw it: in inline SVG when that is enough, otherwise in 2D or WebGL inside `ArtStage` (`pottery add art-stage`), or with a library that does it better (I6). What it shows, its colors and its shaders are free, and no user decision is needed. The stage keeps the pause, reduced motion, size, context loss and name; you owe it a `fallback` that shows the same picture. Tie the picture to the fact: let what it does come from real values or from a control beside it, and keep every word it carries in the page too. One to a page; it counts as a WebGL context (I4).

## The stack

```tsx
<EffectCanvas poster="still" className="absolute inset-0 -z-10">
  <FlowField warp={{ bind: "scroll", to: [0.8, 2] }} />                      {/* generator: the T2 lead */}
  <Swirl amount={{ bind: "pointer", axis: "x", to: [-0.2, 0.2] }} />         {/* warp */}
  <GradientMap stops={[{ color: "--color-surface-inverse", at: 0 }, { color: "--color-primary", at: 1 }]} />  {/* color mapping */}
  <Reveal shape="circle" open={{ bind: "intro", to: [0, 1] }} />            {/* mask */}
  <Grain amount={0.06} />                                                    {/* finish, once */}
</EffectCanvas>
```

This stack is T2, 2 passes, and costs all 6 a canvas may: every layer that draws counts, the finish too. The canvas sits behind the section's content (`relative isolate` on the section), which stays ordinary DOM: headings, text and controls are never drawn into a canvas. A canvas with a `label` is an image to assistive technology; without one it is decoration. Leave `pauseControl` alone: a canvas that moves on its own for more than five seconds shows a pause button.

A page that tells a story as it scrolls uses one `ScrollScene` with a sticky stage and one canvas (`scene` on `<EffectCanvas>` feeds `scroll` bindings), not a canvas per section. Scroll stays native: no wheel or touch handler, no snapping; the keyboard and Tab keep working, and under reduced motion the scene lists its steps in their final state.

## Finished pages to read

Open these after the direction is chosen, never while looking for one. Four landing templates put effects, large type, cards and a scroll scene together. `pottery add <name>` installs one with its parts; its `template.md` says when it fits.

| Template | Its lead | Read it for |
| --- | --- | --- |
| `landing-output` | The product's own output, with no canvas | A page that needs no effect |
| `landing-moment` | A curve that is the picture | An effect cut to a shape, a pinned scene, the fallback list |
| `landing-event` | A print in two inks | A poster-size title over the picture, an effect whose props follow the scene's steps |
| `landing-demo` | A slider that changes the picture | State that drives an effect, next to the action |

Read them for how it is done: the narrow screen, reduced motion, the fallback, how the parts fit together. The idea, the section order and the first screen come from the four lines of I0. Start from a template's files only when the person asked for that template, or when the chosen direction already has the same kind of lead. Then replace its facts, picture, title font (I10) and page theme (`pottery/themes/<template>.json`): its bakery yellow or tide teal says nothing about another product. `LandingFrame` draws a header and a closing only when the content has them; leave them out when the page opens or ends its own way.

## When the catalog does not have it

1. Build the closest stack from the look table and look at its filmstrip. Close enough: stop here.
2. Split the look into generator, warp, color mapping, mask, finish and interaction. Only the part the catalog lacks is new.
3. Copy the closest effect as the start: `pottery add effect <closest> --as <new-name>`. Read the technique card for that part (`effects/techniques/` in the design system; `system.dir` in `pottery info --json` says where that is) and the chunk reference (`effects/std/REFERENCE.md`).
4. Write it with standard chunks only: the ones listed in `uses` are all the GLSL may call. Colors arrive as props; loops have constant bounds. A generator that declares `reveal` gets its intro from the compiler, so its GLSL neither reads `c.reveal` nor calls `finish_applyReveal` (reading it is a compile error); to place the intro by hand, declare `reveal: "none"`. GLSL that reads `c.dark` declares `themes` (`ink` or `own`), and `themes` without a `c.dark` branch is an error too. Read ideas anywhere and write the code yourself; never copy from React Bits, LYGIA or Shadertoy, and credit structure or constants taken from MIT or Apache sources in the file.
5. `pottery verify --effect <new-name>`: compile errors at your line, the measured tier next to the declared one, and each story's filmstrip.
6. Over its tier: fewer octaves, then fewer warp levels, then a smaller loop; only then declare `T2`.
7. Write `effect.md` and `effect.ko.md`: the split, the cards and sources used, and when not to use it.

## Check it

`pottery verify` writes `.pottery/verify/<story>/filmstrip.png` and `filmstrip.json` for every story tagged `immersive`: stills at 0, 1.2 and 4 seconds and at scroll 0, 0.25, 0.5, 0.75 and 1, under the default, dark, reduced-motion and 360px touch conditions. Read all four rows:

- Every frame has a picture (none blank or flat) and its text passes contrast: `text-over-effect` for text over a canvas, `text-in-effect` for text a canvas draws.
- The reduced-motion row holds all the content: nothing missing because it never animated in.
- The 360px touch row still reads, and pointer-driven layers rest in a state worth looking at.
- `passes` and `tier` in `filmstrip.json` are the ones you planned; `effect-budget`, `effect-tier`, `effect-idle`, `effect-control`, `context-loss` and `no-third-party` report nothing.
- A scene drawn by an outside library is not in `filmstrip.json`: verify reads budgets, pause and posters from `EffectCanvas`. Try reduced motion, pause, a missing WebGL context and leaving the page by hand, and report each one (I6).

## Before you finish

| Look for | Fix |
| --- | --- |
| A lead that is a card, a table or a screenshot because it was at hand | Go back to the three candidates and take a bolder one (I0) |
| A landing title in the text typeface, on the default palette, with no brand that asks for it | A typeface and palette that follow from the lead (I0) |
| `<EffectCanvas`, `ScrollScene` or a marketing recipe on a screen people work in | State-change motion only, unless the person chose it knowing the cost; then write that reason in the `pottery-ignore drift scene-in-app` comment (I1) |
| Two canvases, or two T2 layers, in one viewport | One lead; the rest supports it (I2) |
| `opacity={0}` on a layer, or a layer nested in another with nothing scoped | `visible={false}`; flat siblings (I3) |
| `grain` or `vignette` twice in a canvas, or under another layer | Once, on top (I3) |
| Layer tiers that add up to more than 6 in a canvas or 8 on screen together, `data-passes` above 3, a T3 nobody asked for | Drop or swap layers until it fits (I4) |
| A heading or body text straight over a canvas | A surface or a surface-token scrim under it; `text-over-effect` passes (I5) |
| An effect that draws light, with `—` under Light theme in the catalog, on a surface that is light in either theme | A surface dark in both themes, or an effect marked `ink` or `own` (I5) |
| First-screen text that starts hidden (`opacity-0`, a reveal on the hero's copy) | Visible from the start (I5) |
| An outside library with no reduced-motion still, pause, fallback or cleanup; `getContext("webgl` | Add what is missing and try it by hand; for the context, the library's renderer, `defineEffect` or `ArtStage` (I6) |
| `#`, `rgb(` or `oklch(` in a layer's color prop; `http` in a poster, mask or image | A token variable; a local file (I7) |
| A brand page titled in the body font, or in a template's font, with no reason given | Try the headline in two or three fitting faces and keep one (I10) |
| No story tagged `immersive`, or a filmstrip not looked at since the last edit | Tag it, run `pottery verify`, read the filmstrip (I8) |
| Filmstrip passes while input is trapped | Disable the asset and cross the last scene by Tab and touch. Confirm the next control receives input (I9) |

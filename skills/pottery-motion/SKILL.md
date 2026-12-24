---
name: pottery-motion
description: Use when adding, changing or reviewing a transition or animation in a Pottery project, or deciding whether something should move at all. Decides by frequency and purpose, builds with the motion tokens, and checks slowed down and with reduced motion.
user-invocable: false
metadata:
  pottery-kind: knowledge
  pottery-info-schema: 1
---

# Motion

> Motion has to earn its place: it shows where something came from or confirms what a person did, or it is left out.

Design-system components already move the way their spec's Motion section describes. This skill is for motion you add around them, and for deciding whether to add any. That reduced motion is required is `pottery-a11y`'s rule (A7); this skill says how to meet it.

## Rules

- **M1** Decide by frequency first. What a person does hundreds of times a day (typing, moving through a list with the keyboard, selecting a row, toggling a filter) gets no motion, or `duration-instant` feedback at most.
- **M2** Give every motion one job: orient (something enters or leaves), confirm (a press), or keep continuity (something already on screen moves to a new place). Motion with no job is decoration: leave it out. After a component upgrade confirm an interrupted transition returns focus to the live control and preserves user input.
- **M3** Durations and easings are the tokens, picked by what moves, as their descriptions say: `duration-instant` for direct feedback, `duration-fast` for small popups, `duration-normal` for panels that resize or move, `duration-slow` for large surfaces and never longer in the interface; a marketing page sets its own timing (`pottery` P4). `ease-out` for entering, leaving and feedback; `ease-in-out` for something moving on screen; `ease-in` almost never. Leaving takes a shorter duration than entering.
- **M4** Animate opacity, scale and translate. Width, height, top, left and margin move the layout around them. Name the properties, as in `transition-[opacity,scale]` (Drift `transition-all`). One exception adds a tilt: a decorative card on a marketing surface may tilt toward the pointer (`pottery-immersive` I1 says which surfaces those are), for a fine pointer only and off under reduced motion; text and controls do not tilt.
- **M5** Enter and leave with Base UI's `data-starting-style` and `data-ending-style` and the motion tokens: `scale-(--motion-scale-enter)` to grow in (never from 0), `translate-y-(--motion-offset-enter)` from the anchor's side, `--motion-slide` for a whole surface sliding, `scale-(--motion-scale-press)` while pressed.
- **M6** Reduced motion lives in the tokens: under `prefers-reduced-motion`, or `data-motion="reduce"` on an ancestor, the scale, offset and slide tokens stop moving things. Write movement with the tokens and it follows; do not write your own reduced-motion media query. A keyframe loop has no token to stop it: give it `motion-reduce:animate-none` or start it under `motion-safe:`, as Spinner, Skeleton and Progress do.
- **M7** When `project.packages.motion` in `pottery info` is not null and the code already animates with it, do it the way that code does, with durations and easings that match the tokens (`pottery find --value` turns a number into the token). Do not animate one element with both.
- **M8** Never wait for an animation with a timer. React to Base UI's open state or to `transitionend` and `animationend`.
- **M9** An animation that runs two seconds or longer, or loops, is rare, and the person can pause or skip it; a loading indicator that stops when loading ends is the exception. Interface motion stays within `duration-slow`. Exercise pointer down and release at one position, then Tab with the pointer still over another item. Prevent relayout under the press and let keyboard focus lead. Never loop a duplicate of an interactive item. For decorative cards use `useFinePointerPosition` to track input, scroll and resize. Scroll a parent while keeping the pointer still and check the local coordinates.
- **M10** Compare hover with press under reduced motion. When scale stops, keep a visible cue such as a fill or inset ring. Check selected, busy and disabled controls separately. In forced colors, check the system outline without relying on shadows.
- **M11** Interrupt a real transition with Escape, an opposite action or a second drag. Test normal and reduced motion. Expect one committed result per completed intent, no stale overlay and usable focus. For a move, only the active item may travel. Cancel must keep order. Check the final state even if no transition event fires. Cross a digit-group boundary during a live update. Verify the final value once in the accessibility tree and check the same update with reduced motion.
- **M12** For input-driven effects stop requesting frames when easing finishes. Test interruption, tab return and re-entry. A system preference change must not resume motion a person paused.

## Check it

Watch it at 10% speed (DevTools, Animations panel) from start to end: no jump, no flash of the final state, nothing that moves the layout around it. Then look at the `motion:reduce` screenshots from `pottery verify`: the element is there and nothing slid or grew into place.

## Before you finish

| Look for | Fix |
| --- | --- |
| `transition-all` | The properties that change (M4) |
| `duration-[`, `ease-[`, a number of `ms` or `cubic-bezier(` in a class, style or CSS, outside a token's own definition or a marketing page (`pottery` P4) | The duration or easing token (M3) |
| A transition on `width`, `height`, `top`, `left` or `margin` | Opacity, scale or translate, or no motion (M4) |
| A pointer tilt (`rotateX(`, `rotateY(`, `perspective(`) on an app screen, on touch, under reduced motion, or on text and controls | Remove it; only a decorative marketing card tilts, for a fine pointer (M4) |
| `scale-0` or `scale-[0` | `scale-(--motion-scale-enter)` (M5) |
| `@media (prefers-reduced-motion`, or `motion-reduce:` on movement the tokens already stop | Delete it; use the tokens. Keep the variant on a keyframe loop (M6) |
| `setTimeout` whose delay matches an animation | Base UI state or `transitionend` (M8) |
| An `animate-` class or transition on something used on every keystroke or row | Delete it (M1) |
| A looping animation, or one of 2s or more, with no pause or skip | Add the control, or shorten it (M9) |
| The new motion not watched slowed down, or no `motion:reduce` screenshot looked at | Do both (Check it) |
| Final screenshot looks right after two actions | Check the moving layer during input, then count commits and visible overlays after interruption (M11) |

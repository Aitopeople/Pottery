---
name: pottery-motion
description: Use when adding, changing or reviewing a transition or animation in a Pottery project, or deciding whether something should move at all. Decides by frequency and purpose, builds with the motion tokens, and checks slowed down and with reduced motion.
user-invocable: false
metadata:
  pottery-kind: knowledge
  pottery-info-schema: 1
---

# Motion

> Motion has to earn its place: it shows where something came from, confirms what a person did or carries the page's idea, or it is left out.

Components already move as their spec says. This is for motion you add around them.

## Rules

- **M1** Decide by frequency first. What a person does hundreds of times a day (typing, moving through a list, selecting a row, toggling a filter) gets no motion, or `duration-instant` feedback at most.
- **M2** Give every motion one job: orient (something enters or leaves), confirm (a press), keep continuity (something moves to a new place), explain (a change over time, a mechanism), or carry the character the direction names (`pottery-direction` D6). The kind of page does not decide; the job and how often it is seen do.
- **M3** Durations and easings are tokens, picked by what moves: `duration-instant` for feedback, `duration-fast` for small popups, `duration-normal` for panels, `duration-slow` for large surfaces and never longer in the interface. Use `ease-out` for entering, leaving and feedback and `ease-in-out` for moving on screen, and let leaving take less time than entering. A marketing page sets its own timing (`pottery` P4).
- **M4** Animate opacity, scale and translate, not width, height, top, left or margin, and name the properties: `transition-[opacity,scale]` (Drift `transition-all`).
- **M5** Enter and leave with Base UI's `data-starting-style` and `data-ending-style` and the motion tokens: `scale-(--motion-scale-enter)` (never from 0), `translate-y-(--motion-offset-enter)`, `--motion-slide` for a whole surface, `scale-(--motion-scale-press)` while pressed.
- **M6** Reduced motion lives in the tokens: movement written with them stops by itself, so write no media query of your own. A keyframe loop has no token to stop it: give it `motion-reduce:animate-none` or start it under `motion-safe:`.
- **M7** When the code already animates with the package in `project.packages.motion`, do it that way, with durations that match the tokens. Do not animate one element with both.
- **M8** Never wait for an animation with a timer. React to Base UI's open state or to `transitionend` and `animationend`.
- **M9** The person can pause or skip an animation that loops or runs two seconds or longer, except a loading indicator. Never loop a duplicate of an interactive item. Decoration that follows the pointer uses `useFinePointerPosition`.
- **M10** Under reduced motion a press keeps a visible cue, such as a fill or inset ring.
- **M11** Interrupt a transition with Escape, the opposite action or a second drag, in normal and reduced motion. Expect one committed result per completed intent, no stale overlay, and focus on a live control with the person's input kept.
- **M12** An input-driven effect stops drawing when it settles, and a changed system preference never resumes motion the person paused.

## Check it

Watch it at 10% speed: no jump, no flash of the final state, nothing that moves the layout around it. In the `motion:reduce` screenshots the element is there and nothing slid into place.

## Before you finish

| Look for | Fix |
| --- | --- |
| A transition on `width`, `height`, `top`, `left` or `margin`, or `scale-0` | Opacity, scale or translate, from the enter token (M4, M5) |
| `setTimeout` whose delay matches an animation | Base UI state or `transitionend` (M8) |
| Motion never watched slowed down, interrupted or reduced | Do all three (M11) |

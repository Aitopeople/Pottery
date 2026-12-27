---
name: pottery-motion
description: Use when designing or testing Pottery transitions, gestures, animation and pause behavior.
user-invocable: false
metadata:
  pottery-kind: knowledge
  pottery-info-schema: 1
---

# Motion

> Match motion to purpose, frequency and user preference.

Components already move as their spec says. This is for motion you add around them.

## Rules

- **M1** Keep repeated typing, navigation and selection immediate.
- **M2** Use motion to orient, confirm, connect states, explain or express character per `pottery-direction` D6.
- **M3** Prefer duration and easing tokens suited to scale, from `duration-instant` feedback to `duration-slow` large surfaces. For custom timing see `pottery` P4.
- **M4** Name animated properties explicitly and prefer opacity and transforms to avoid layout churn.
- **M5** Choose entrance and exit transitions to match the interaction. Base UI state attributes and motion tokens are options.
- **M6** Verify reduced motion even with tokens. Guard custom keyframes with `motion-safe:` or `motion-reduce:animate-none` and respect preference changes in scripted motion.
- **M7** When the code already animates with the package in `project.packages.motion`, do it that way, with durations that match the tokens. Do not animate one element with both.
- **M8** Never wait for an animation with a timer. React to Base UI's open state or to `transitionend` and `animationend`.
- **M9** Offer pause or skip for loops or motion lasting two seconds or longer except loading indicators. Avoid looping interactive duplicates and gate pointer decoration by input and motion preference.
- **M10** Under reduced motion a press keeps a visible cue, such as a fill or inset ring.
- **M11** Interrupt a transition with Escape, the opposite action or a second drag, in normal and reduced motion. Expect one committed result per completed intent, no stale overlay, and focus on a live control with the person's input kept.
- **M12** An input-driven effect stops drawing when it settles, and a changed system preference never resumes motion the person paused.

## Check it

Watch it at 10% speed: no jump, no flash of the final state, nothing that moves the layout around it. In the `motion:reduce` screenshots the element is there and nothing slid into place.

## Before you finish

| Look for | Fix |
| --- | --- |
| Motion never watched slowed down, interrupted or reduced | Do all three (M11) |

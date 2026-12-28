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
- **M7** Prefer the project’s existing motion package when it fits. Give each animated property on an element one owner so engines can coexist without conflicting updates.
- **M8** Never wait for an animation with a timer. React to Base UI's open state or to `transitionend` and `animationend`.
- **M9** Offer pause or skip for loops or automatic motion lasting two seconds or longer except loading indicators. Keep direct manipulation interruptible. Avoid interactive duplicates and respect pointer and motion preferences.
- **M10** Under reduced motion a press keeps a visible cue, such as a fill or inset ring.
- **M11** Interrupt a transition with Escape, the opposite action or a second drag, in normal and reduced motion. Expect one committed result per completed intent, no stale overlay, and focus on a live control with the person's input kept.
- **M12** An input-driven effect stops drawing when it settles, and a changed system preference never resumes motion the person paused.

## Check it

For changed motion check the first frame, end state and reduced alternative. Slow playback when diagnosing a flash, jump or unexpected layout shift. A still alone cannot establish how something moved.

## Before you finish

| Look for | Fix |
| --- | --- |
| Changed transition loses input or focus | Check interruption and recovery (M11) |

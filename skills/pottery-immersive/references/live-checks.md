# Live checks

Read this when a scene returns after navigation, a filter changes an image, or a pointer drives the effect.

Keep an effect's own clock, direct input and static fallback apart in what you report, and name the scene, seed, requested time and progress. A matching still does not prove that live input works.

## Return after navigation

For a scene that returns after navigation use a stable scene id or `pauseKey`. Match the seed and compare poster, still and live. Read requested and rendered time and progress, throttle and fallback separately. Move, cancel and leave the pointer, then verify that an input-only canvas becomes idle.

## Role and comparison

Choose by role. Separate the input image, the effect and the DOM foreground. A filter needs a source. Compare the same frame with the effect off, on and restored. For a scroll binding show a reachable start, midpoint and end. A frozen preview does not exercise velocity.

## Pointer and clock

Declare the numeric inputs that drive the clock with `timeInputs`. Set them all to zero, wait for settling and check both pixels and submitted frames. Keep independent input working, then restore one driver. Check a slow stroke and a fast jump, cancel and move the page under the pointer.

## Fallback and availability

Give a mask's DOM foreground a solid fallback such as `poster="--color-surface"`, and check `poster-contrast` under `gpu:none` with icons and offscreen content. Turn off a source comparison with `onAvailabilityChange` when no frame was rendered. A shape effect in a heading (`text-mask`, `neon`, `liquid-metal`) passes `text-in-effect`; a warning there is a frame to judge by eye.

## Resources

A layer counts as its tier, or as the lower one the catalog lists for its configuration (`flow-field` with `levels={1}` counts as T1). Check visible, offscreen, reduced and remounted canvases, and report active contexts, draws and cleanup apart. Rendering numbers explain an estimate; heat and battery need a device. After a package change visit the same route again and check pause, fallback and cleanup with the original theme.

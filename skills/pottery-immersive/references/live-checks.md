# Live checks

Read this when a scene returns after navigation, a filter changes an image, or a pointer drives the effect.

## Return after navigation

For a scene that returns after navigation use a stable scene id or `pauseKey`. Match the seed and compare poster, still and live. Read requested and rendered time and progress, throttle and fallback separately. Move, cancel and leave the pointer, then verify that an input-only canvas becomes idle.

## Role and comparison

Choose by role. Separate the input image, the effect and the DOM foreground. A filter needs a source. Compare the same frame with the effect off, on and restored. For a scroll binding show a reachable start, midpoint and end. A frozen preview does not exercise velocity.

## Pointer and clock

Declare the numeric inputs that drive the clock with `timeInputs`. Set them all to zero, wait for settling and check both pixels and submitted frames. Keep independent input working, then restore one driver. Check a slow stroke and a fast jump, cancel and move the page under the pointer.

# Edge glint

A single sweep of light on a marketing link or feature. The parent's action, accessible name, focus outline and hit area stay intact. A CSS mask cuts a narrow rim out of the decoration. The content is never masked.

## Props

Place `<EdgeGlint />` as a direct child of a positioned element. It inherits the corner radius. With no `active` prop it responds to keyboard focus and fine-pointer hover. With `active={true}` it plays once, then disappears. Return it to false before the next activation.

## Motion

Translate and opacity use the slow duration and in-out easing. No timer, canvas or continuous loop. No automatic hover on touch. Reduced motion, forced colors and missing mask support leave the original surface.

## Use it

Confirm a deliberate selection or draw attention to a featured collection on focus. Put a visible selection indicator and an accessible state on the parent.

## When not to use

Avoid on routine controls, dense lists, loading indicators or as the only sign of selection. Never remove a focus outline for a glint.

## Metadata

`surface: marketing`, `weight: light`, `loops: false`, `needs: []`.

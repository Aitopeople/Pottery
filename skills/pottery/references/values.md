# Where a value goes

For a value no token has (`pottery` P4). Drift reports a color, a fixed spacing, a radius, a type size or a duration written where it is used (`p-[13px]`, `#2f6fed`, `duration-[250ms]`), and a primitive such as `var(--palette-neutral-90)`.

| The value is for | Put it in |
| --- | --- |
| Every screen | The token in `pottery/theme.json`, which the dashboard's Theme screen previews, or the design system's token source. Say which screens it affects |
| One landing or campaign page | A page theme: `pottery/themes/<name>.json` with `seeds` for a brand color or font and `overrides` for single tokens, then `pottery tokens build` and `data-page-theme="<name>"` on the page's root. It reaches the menus and dialogs the page opens, and the build stops at low contrast |
| A name only this product needs | A new token in the product's `@theme`, after the Pottery import |

## Layout is not a token question

Columns, widths, heights, ratios, position, and space that is a share of the window, the container or the parent need no token on any page: `grid-cols-[2fr_1fr]`, `min-h-svh`, `top-[12%]`, `gap-[4vw]`, `px-[max(1rem,5vw)]`.

## Large type and space

`text-display-xl` and `text-display-lg` grow with the window: use them for what leads a page, whatever kind of page it is. `py-section` sets apart the sections of a long page, and `duration-reveal` is for content appearing on it. On a screen people work in, one lead may be that large and the rest keeps the ordinary scale.

## Marketing pages

A page that shows the brand, such as a landing or a campaign, may set its own type sizes, spacing, corners, shadows and timing, and a component's look with `!` (`rounded-full!`; without it the component's own class can win). List its path under `surfaces.marketing` in `pottery.config.ts` and report it. Use a token where one fits. Never list a screen people work in to pass a check.

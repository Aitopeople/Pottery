# Where a value goes

Use local values freely. Review repeated choices in the dashboard. For shared values use the following options.

| The value is for | Put it in |
| --- | --- |
| Every screen | The token in `pottery/theme.json`, which the dashboard's Theme screen previews, or the design system's token source. Say which screens it affects |
| One landing or campaign page | A page theme: `pottery/themes/<name>.json` with `seeds` for a brand color or font and `overrides` for single tokens, then `pottery tokens build` and `data-page-theme="<name>"` on the page's root. It reaches the menus and dialogs the page opens, and the build stops at low contrast |
| A name only this product needs | A new token in the product's `@theme`, after the Pottery import |

## Layout is not a token question

Columns, widths, heights, ratios, position, and space that is a share of the window, the container or the parent need no token on any page: `grid-cols-[2fr_1fr]`, `min-h-svh`, `top-[12%]`, `gap-[4vw]`, `px-[max(1rem,5vw)]`.

## Large type and space

`text-display-xl` and `text-display-lg` grow with the window, for what leads a page. `py-section` and the `fluid-section` spacing prop use `spacing.section`. The `section` prop value uses `layout.section-gap`. `duration-reveal` is for content appearing on the page. Use the scale that makes the reading order clear.

## Local expression

`surfaces.marketing` is an optional path label. Keep local choices on any route and review them in Drift. Consider `!` only for a remaining CSS conflict.

Choose its sizes, space and widths for its own headline, pictures and content, and let sections differ. The display sizes, `py-section` and the width of Container are there if they fit, not a place to begin. With rebuilt system tokens, every page can also use Tailwind defaults such as `text-7xl`, `py-24`, `font-black`, `rounded-3xl`, `bg-amber-400`, `sm:`. A name the tokens also have keeps the token's value, such as `shadow-md`. In `w-` those are spacing (`w-xs` is 0.5rem), so write a width as `max-w-xs` or `w-[20rem]`. Keep the page's main colors in the theme, which checks their contrast.

# Light and dark modes

Use one component and semantic colors for both modes. Avoid per-page color inversions or `dark:` color overrides. The system follows the device preference unless you set `data-color-scheme="light"` or `"dark"` on the document root. A section with the attribute also sets its text color; give it `bg-surface`. Popups opened from the section keep its scheme. For a portal of your own use `RegionPortal` from `@/lib/region-portal`.

## Surfaces

| Use | Surface | Edge and depth |
| --- | --- | --- |
| Page, field | `surface.default` | `line.strong` for required control boundaries |
| Secondary region, inactive area | `surface.subtle`, `surface.muted` | `line.default` dividers |
| Same-surface content, summary | Parent fill or `surface.subtle` | Space for flat, fill for filled |
| Independent card | `surface.raised` | Single `line.default` for outlined. Omitting the variant retains `shadow.sm` |
| Moving card | `surface.floating` | `shadow.drag` for elevated |
| Menu, popover, listbox | `surface.floating` | `line.default`, `shadow.menu` |
| Modal, sheet, drawer | `surface.floating` | `overlay`, `shadow.modal` |
| Inverse tooltip | `surface.inverse` | `fg.inverse` |

Follow the [surface guide](SURFACES.md). Start with space on equal backgrounds. Lift floating surfaces above their parent in dark mode. Use `line.subtle` for optional row separators and `line.interactive` at the selected edge.

## Contrast and interaction

These are Pottery design targets. The editor checks the pairs declared in the `contrast` arrays of `tokens/definitions.json` in both modes before applying. It composites translucent foregrounds before comparing.

- Target **4.5:1** for text, including secondary labels, status messages and action labels. Aim for **7:1** for default text on decorative fills.
- Use **3:1** for focus rings, essential control edges and chart marks against adjacent backgrounds. Keep decorative dividers separate from control edges.
- Hover lasts while the pointer is over a control. Show press feedback even with reduced motion. Keep selected items identifiable on hover with a check, line or icon alongside the `primary.subtle` fill.
- Give keyboard focus a separate 2px outline with a 2px offset. Inset it when clipping would hide it. Retain visible focus and selection in high contrast.
- Keep read-only values legible as body text. Indicate disabled controls with their state attribute and a dedicated foreground or opacity. Keep instructions readable.
- Connect errors to their fields. Use distinct symbols and wording for errors and warnings, text for badge states, and legends, shapes or line patterns for chart series.

## Brand and media

Brand seeds provide hue and chroma. Palette steps set the luminance. Edit both modes separately to pin exact colors. Use `primary.fg` on selection fills and `on-primary` on solid primary actions.

Preserve photos and logos. Gallery images and local effect posters accept an optional `darkSrc` alongside `src`. Both images represent the same content. Use `scrim` for text over imagery or motion, and an opaque surface when the backdrop is unpredictable. Use `graphic.*` or `decor.*` for effects. Keep key information available in still and reduced-motion states.

## Review

Compare a pair of cards with unequal titles and a table before and after paging. Keep the content, available width, direction and density constant between modes. A change to an outline, scrollbar or focus ring should leave the comparison lines and column boundaries in place. Check the selected state, drag insertion line and both ends of a long row with shadows disabled. For a faded cell, reveal and read the complete value using keyboard and touch.

Compare the same story at the same width in both modes. Include selection with focus, open popups, errors and loading. Combine dark mode with narrow Korean layouts, larger text, keyboard use and high contrast. Try bright yellow, deep blue and neutral brand seeds. Record review results separately.

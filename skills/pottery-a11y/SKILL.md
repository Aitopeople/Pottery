---
name: pottery-a11y
description: Use when building or reviewing UI in a Pottery project and deciding what it owes people who use a keyboard, a screen reader, zoom, high contrast or reduced motion. Says which check proves each part.
user-invocable: false
metadata:
  pottery-kind: knowledge
  pottery-info-schema: 1
---

# Accessibility floor

> A floor, not a feature: if one of these fails, the screen is not done, however it looks.

It limits no layout. How a component meets it is in its spec.

## Who checks what

| Requirement | Checked by |
| --- | --- |
| Names on controls, dialog titles | Drift (`pottery check`) |
| Contrast of token pairs | `pottery tokens build` in the design system |
| Contrast on screen, labels, roles, ARIA | axe in `pottery verify` |
| Reflow at 360px and 200% text, clipped text | `pottery verify`; you check where the full text can be read |
| Reduced motion | `pottery verify` under `motion:reduce` |
| Keyboard order, focus return, announcements | `pottery verify --set full` replays each `keyboardFlow`; check the rest by hand |
| Flashing, autoplaying media | You |

## Rules

- **A1** Every control has a name: its visible label, or `aria-label` when it shows only an icon (Drift `icon-button-label`), in every language the screen ships in. Dialogs, sheets and drawers keep their Title (Drift `complete-composition`). A picture that carries content has a text alternative; a decorative one is hidden.
- **A2** Interactive things are the component for the job; a `div` or `span` with `onClick` is not a button. Do not add `role` to a component. Structure is semantic HTML: one `main`, one `h1`, headings in order, named regions.
- **A3** Everything a pointer can do, a keyboard can do. Focus follows reading order (no positive `tabIndex`), also when grid or `order` moves things on screen, stays visible, and returns to the trigger when an overlay closes. For changes to focus or language order run `pottery verify <targets> --set full`.
- **A4** Text contrast comes from token pairs made for each other. Text on an image, a gradient or another surface has not been checked: run `pottery verify`, dark mode too.
- **A5** Check 320px and 360px, then 200% text in a narrow window: read the last word and operate the last control. Only content that needs two dimensions, such as a comparison table, scrolls sideways, inside its own named region.
- **A6** Touch targets are at least 24×24 CSS pixels with space around them; on a screen used mostly by touch aim for 44×44.
- **A7** People who ask for reduced motion see no movement they did not start.
- **A8** Color is never the only signal: a status, an error or a link in text also has words, a named icon or an underline.
- **A9** A change that appears without moving focus is announced, through Toast or a status region. A form error names the field and the fix, sits next to the field and is tied to it.
- **A10** The page's `lang` matches its text, and a passage in another language carries its own.
- **A11** Nothing flashes more than three times a second.
- **A12** Media does not start making sound on its own, and sound longer than three seconds has pause and volume.
- **A13** Wrap text before cutting it, with `wrap-anywhere` for a long word. Text cut short keeps its full text within reach of a keyboard, a touch screen and a screen reader; a `title` attribute does not count.
- **A14** At 360px by touch, measure the real hit area of primary actions, and use 16px for text entry.
- **A15** In a panel or a scroll region, reach the first heading and the last action in a short window (360×280, 200% text) by keyboard and by touch. The focused control stays visible between sticky bars; Escape closes one layer and returns focus. [Manual checks](references/manual-checks.md) has the cases.
- **A16** Text and focus over media pass on the poster and on the brightest frame, in both themes and forced colors. Split or masked text is read once, and an action that cannot work on a poster is hidden or disabled.

## Before you finish

| Look for | Fix |
| --- | --- |
| `onClick` on a `div`, `span`, `li` or `tr`; `role=` on a component | The right component (A2) |
| `outline-none` or `ring-0` on something focusable; a positive `tabIndex` | Delete it (A3) |
| Text over an image, gradient or custom background | `pottery verify`, then a surface or a scrim (A4) |
| A result or a saved state with no announcement | Toast, or a status region (A9) |
| axe passes but the last focused action is hidden | Trace what clips it and what scrolls (A15) |

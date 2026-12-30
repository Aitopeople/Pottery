---
name: pottery-a11y
description: Use when checking Pottery UI for keyboard, screen reader, zoom, contrast and reduced motion access.
user-invocable: false
metadata:
  pottery-kind: knowledge
  pottery-info-schema: 1
---

# Accessibility floor

> Verify access in actual use, including what automated checks miss.

It limits no layout. How a component meets it is in its spec.

## Who checks what

| Requirement | Checked by |
| --- | --- |
| Names on controls, dialog titles | Drift (`pottery check`) |
| Contrast of token pairs | `pottery tokens build` in the design system |
| Contrast on screen, labels, roles, ARIA | axe in `pottery verify` |
| Chromium page zoom through 200%, separate 320 CSS px reflow | `pottery verify` checks layout, you check access to content and actions |
| Reduced motion | `pottery verify` under `motion:reduce` |
| Keyboard order, focus return, announcements | `pottery verify --set full` replays each `keyboardFlow`; check the rest by hand |
| Flashing, autoplaying media | You |

## Rules

- **A1** Prefer native control text, keeping the full visible label including numbers and subtitles in order in each locale (`icon-button-label`). Keep a Title in dialogs, sheets and drawers (`complete-composition`). Describe informative images and hide decoration from assistive technology.
- **A2** Use semantic controls per `pottery` P6 and respect the host’s main, h1 and heading order. Name regions and icon-only controls. Put descriptions on meaningful elements that support naming, avoiding `aria-label` on generic wrappers.
- **A3** Provide keyboard equivalents, visible focus in reading order, no positive `tabIndex` and focus return after overlays. For focus or language order changes run `pottery verify <targets> --set full`.
- **A4** Check token pairs and actual contrast in both themes with `pottery verify` and changed media per A16. Reuse per `pottery` P10. Confirm required speech and IME behavior on the actual platform, beyond synthetic events.
- **A5** Check content and actions through 200% browser zoom and separately at 320 CSS px, allowing reflow and changes of composition. Let parents shrink (`min-width: 0`) to prevent unintended page overflow. When tables or artwork need more width, use a named, focusable local scroller (`overflow-x: auto`) with keyboard exit.
- **A6** For pointer targets below 24×24 CSS px check AA exceptions, including spacing. Aim for 44×44 on touch and follow the enhanced criterion for AAA.
- **A7** People who ask for reduced motion see no movement they did not start.
- **A8** Color is never the only signal: a status, an error or a link in text also has words, a named icon or an underline.
- **A9** A change that appears without moving focus is announced, through Toast or a status region. A form error names the field and the fix, sits next to the field and is tied to it.
- **A10** The page's `lang` matches its text, and a passage in another language carries its own.
- **A11** Nothing flashes more than three times a second.
- **A12** Media does not start making sound on its own, and sound longer than three seconds has pause and volume.
- **A13** Wrap text before cutting it, with `wrap-anywhere` for a long word. Text cut short keeps its full text within reach of a keyboard, a touch screen and a screen reader; a `title` attribute does not count.
- **A14** At 360px by touch, measure the real hit area of primary actions, and use 16px for text entry.
- **A15** Reach a panel’s first heading and last action by keyboard and touch in a short window. Keep focus visible between sticky bars and return it after Escape closes one layer. See [manual checks](references/manual-checks.md).
- **A16** Text and focus over media pass on the poster and on the brightest frame, in both themes and forced colors. Split or masked text is read once, and an action that cannot work on a poster is hidden or disabled.
- **A17** Use `pottery verify --stress` for optional root font observations in Drift. Confirm loss of content or functionality in actual use before requiring a design change.

## Before you finish

| Look for | Fix |
| --- | --- |
| A result or a saved state with no announcement | Toast, or a status region (A9) |
| axe passes but the last focused action is hidden | Trace what clips it and what scrolls (A15) |

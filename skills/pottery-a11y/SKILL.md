---
name: pottery-a11y
description: Use when building or reviewing UI in a Pottery project and deciding what it owes people who use a keyboard, a screen reader, zoom, high contrast or reduced motion. Owns the accessibility floor and says which check proves each part.
user-invocable: false
metadata:
  pottery-kind: knowledge
  pottery-info-schema: 1
---

# Accessibility floor

> A floor, not a feature: if one of these fails, the screen is not done, however it looks.

This skill says what is required. How a component meets it is in its spec's Accessibility section; how motion meets it is in `pottery-motion`.

## Who checks what

| Requirement | Checked by |
| --- | --- |
| Names on controls, dialog titles | Drift (`pottery check`), as you write |
| Contrast of token pairs, light and dark | `pottery tokens build` in the design system |
| Contrast on the real screen, labels, roles, ARIA | axe in `pottery verify` |
| Reflow at 360px and at 200% text | `pottery verify` screenshots and overflow findings |
| Full text of text cut short | `pottery verify` flags clipped text; you check where the full text can be read |
| Reduced motion | `pottery verify` under `motion:reduce` |
| Keyboard order, focus return, announcements, error text | `pottery verify --set full` replays each `keyboardFlow` in English and Korean by default. Check focus order in each language. Manually check uncovered paths, focus visibility and spoken announcements |
| Flashing, autoplaying media | You, by reading the code and watching it |

## Rules

- Test the dialog close action under a sticky header. Check Select label and hint separately and navigate wrapped tabs by keyboard.

- **A1** Every control has a name a screen reader can say: its visible label, or `aria-label` when it shows only an icon (Drift `icon-button-label`). Dialogs, alert dialogs, sheets and drawers keep their Title (Drift `complete-composition`). Names are written in every language the screen ships in.
- **A2** Interactive things are the design-system component for the job. A `div` or `span` with `onClick` is not a button. Do not add `role` to a component; its spec says what role it has.
- **A3** Everything a pointer can do, a keyboard can do. For right-click or long-press actions, test the visible alternative with Tab and Enter. Focus follows reading order (no positive `tabIndex`), stays visible (never remove a focus ring), and goes back to the trigger when an overlay closes. A missing keyboard path remains untested. For changes to focus or locale order, run `pottery verify <targets> --set full` on those stories and inspect missing engines. Repeat a real task after update and recovery. Report emulated input, operating system settings and assistive-device observations separately.
- **A4** Text contrast comes from token pairs made for each other (a `text-*` token on the surface its description names). Text on anything else, such as an image, a gradient or a surface the pair was not made for, has not been checked: run `pottery verify` and look at dark mode too.
- **A5** Check 320px and 360px, then 200% text in a narrow view. Read the last word and operate the last control. Check the final date digit and short button labels with space taken by a scrollbar. Only content that needs two dimensions, such as a comparison table, may scroll horizontally within its own region. Keep the document within the viewport. A page that fits can still clip a cell or a focus ring. At double text check the smallest supported width and the first width where wrapping changes. Verify the actual Tab path in each affected engine.
- **A6** Touch targets are at least 24×24 CSS pixels with space around them; controls get this from their `size`. On a screen used mostly by touch, aim for 44×44: the larger control size, or padding around a small one.
- **A7** People who ask for reduced motion see no movement they did not start.
- **A8** Color is never the only signal. A status, an error or a link inside text also has words, an icon with a name, or an underline.
- **A9** A change that appears without moving focus (a toast, a saved state, search results) is announced, through Toast or a status region. A form error names the field and the fix, sits next to the field and is tied to it (Field's error part does this).
- **A10** The page has a `lang` that matches its text. A passage in another language carries its own `lang`.
- **A11** Nothing flashes more than three times a second.
- **A12** Media does not start making sound on its own: autoplay is off, or starts muted, and sound that lasts longer than three seconds has pause and volume controls.
- **A13** Text cut short (`truncate`, `line-clamp-*`) keeps its full text within reach of a keyboard, a touch screen and a screen reader. Wrap it first, with `wrap-anywhere` for a long word with no spaces; cut it only where the full text is shown elsewhere on the same path, such as the detail a row opens. A `title` attribute alone does not count: only a hovering pointer can read it.
- **A14** At 360px with a coarse pointer, measure the actual hit area. Aim for 44 CSS px for primary actions and 16px for text entry at default zoom. Keep compact desktop density separate. Check enlarged text, logical start/end in RTL and names of icon buttons. For a constrained grid record measured exceptions.
- **A15** For panels and scroll regions also test a short window (360×280, 200% text). With keyboard and touch separately, reach the first heading and last action, reverse direction and close. After each key and after resizing an open panel, verify that the focused control fits between sticky bars. Do not refocus it before measuring. Escape closes one layer and returns to its opener or a logical successor. Verify background scrolling resumes. For overlapping scenes hit the visible link and pause button during a partial transition. Check the actual destination or pressed state. A DOM click alone bypasses overlays.
- **A16** Test foreground text and focus on the poster and the brightest frame in both themes and forced colors. Tab forward and back at 200% text on a short screen. Confirm that masked or split text is read once. Hide or disable actions that cannot work on a poster. When a reset button disappears, return focus to the restored input or the next usable control.

- Name the table scroll region. Use scope=row for row labels. At double text and by touch, keep numbers and controls reachable. Toggle clipped text by keyboard. Check visible focus after sorting and paging.

## Before you finish

| Look for | Fix |
| --- | --- |
| A Button, Toggle or `<button>` with only an icon inside and no `aria-label` | Add `aria-label` in each shipped language (A1) |
| `onClick` on a `div`, `span`, `li` or `tr` | The right component, or a Button inside it (A2) |
| `role=` on a design-system component | Delete it (A2) |
| `tabIndex={1}` or any positive value | Delete it and fix the DOM order (A3) |
| `outline-none`, `focus:outline-none` or `ring-0` on something focusable | Delete it (A3) |
| Text over an image, gradient or custom background | `pottery verify`, then a surface or scrim token if contrast fails (A4) |
| A fixed `w-[…]` or `min-w-[…]` on a page section | Let it shrink; scroll wide content in its own container (A5) |
| Status shown by color alone (a dot, a red value) | Add words or a named icon (A8) |
| A toast, inline status or async result with no announcement | Toast, or a status region (A9) |
| `autoPlay` on `<video>` or `<audio>` without `muted` | Remove it, or add `muted` and controls (A12) |
| `truncate` or `line-clamp-` with the full text only in `title=` | Wrap it, or show the full text where the row or item leads (A13) |
| `pottery verify` has not run on the changed screens | Check runs and missing tags in `pottery verify --changed`. Add `--stress` for shared layout changes or missing zoom tags. Fix axe and overflow errors. Open truncated values by keyboard and touch |
| axe passes but the last focused action is hidden | Trace each clipping ancestor and the actual scrolling element. Repeat without automatic scrolling by the test tool (A15) |

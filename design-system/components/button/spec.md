# Button

In `PrintMark`, `unstyled` clears the variant and sizing classes. The caller draws focus and press cues. The button keeps its disabled and loading behavior.

Starts an action on the current screen: save, submit, open a dialog.

## Usage

Use `unstyled` for caller-owned visuals. Supply visible focus and state cues for interactive controls.

- Use for an action the user takes now. Keep one `primary` button for each decision: one in a dialog or a work screen, and one in each region of a longer page that asks for its own (a plan, a product, a repeated call to action).
- Use `danger` only for irreversible actions, and confirm them (AlertDialog).
- Don't use a button to navigate to another page: use a link. Pass `render={<a href="…" />}` only when a link must look like a button.
- Don't disable a submit button to hint that a form is incomplete: leave it enabled and show the errors on submit.

## Caller decisions

Choose the action name, availability, pending state and outcome. Use `flush` to align a text action with adjacent content. It removes horizontal padding and preserves icon-only sizing. → `Flush`

## Variants

- `primary` — the main action; one per decision
- `secondary` — alternative or supporting actions (cancel, export)
- `ghost` — low-emphasis actions in toolbars, table rows and cards. With `aria-current="page"` it shows the current item of a set (`color.primary.subtle`), as Pagination's current page does; with `aria-pressed="true"` it shows the chosen one of a set of shortcuts the same way, as Date Range Picker's presets do
- `danger` — irreversible actions such as delete
- `sm` · `md` · `lg` — sizes from `size`; `md` is the default → `Sizes`
- `iconOnly` — for a single icon, set both sides to the selected control size (32, 36 or 40px at the default font size) without label padding. Keep the default layout for an icon with visible text → `IconOnly`

## Narrow screens

Let long action names wrap and keep the full target inside the row. Compare its width and focus before and during loading.

## States

- `default` — at rest → `Primary`
- `focus-visible` — focus ring after keyboard focus → `FocusVisible`
- `disabled` — `disabled` prop; renders `data-disabled`, 50% opacity, not focusable
- `loading` blocks duplicate activation, preserves focus and sets `aria-busy`.
- `FastSave`, `SlowSave`, `FailedSave` and `SaveRetried` use the same action. The example locks immediately, waits 200ms before showing progress and leaves focus on the same button for retry. This delay belongs to the example.
- Hover darkens the background (`color.primary-hover` or `color.surface-muted`); it is a pointer interaction, so it has no story.

## Motion

- While pressed, the button shrinks to `motion.scale-press` over `transition-duration.instant` with `ease.out` and returns on release; hover colours change over the same duration. A disabled one does not shrink.
- Under reduced motion (the system setting, or `data-motion="reduce"` on an ancestor) `motion.scale-press` is 1, so it does not shrink.
- Primary uses its pressed fill. Secondary, ghost and danger show an inset ring. Pending actions retain full opacity. Compare disabled and pending in `StateMatrix`.
- On coarse pointers the minimum width and height, including icon-only controls, are `spacing.touch`.

## Accessibility

- Role: native `<button>` (Base UI Button). Use `render` for another element; Base UI keeps the button role and keyboard handling.
- The ref callback receives `HTMLElement | null` because the rendered element can vary. Narrow its type before accessing button-specific properties.
- Keyboard: `Enter` and `Space` activate it. `Tab` moves focus to it unless it is disabled.
- Focus: `color.focus` ring, 2px wide with a 2px offset, on `:focus-visible` only.
- Name: the visible label. Give icon-only buttons an `aria-label` or `aria-labelledby` and hide the decorative icon with `aria-hidden`.
- While loading, keep focus with `focusableWhenDisabled` and announce the result elsewhere (toast or inline status).

## Spacing

- Minimum height is `spacing.control-sm` · `-md` · `-lg` by size. Allow action rows to wrap between buttons first. A label wider than the available row wraps within its button and the button grows taller.
- For buttons with a visible label, horizontal padding is `component.button.padding-x-sm` · `-md` · `-lg` (`spacing.sm` · `spacing.md` · `spacing.lg`, one step tighter at compact density).
- `spacing.xs` between icon and label.
- Leave `spacing.sm` between separate actions. Buttons inside ButtonGroup share a border.

```pottery-rules
{
  "Button": { "padding": "spacing.md", "gap": "spacing.xs", "height": "spacing.control-md" }
}
```

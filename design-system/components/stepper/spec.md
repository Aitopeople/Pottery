# Stepper

Shows where the user is in a task split into steps. Added with MUI and Ant Design as references.

## Usage

- Use for tasks with 3–5 steps that happen in order, such as an order's fulfilment or a setup flow.
- By default Stepper only shows progress and holds nothing to press. With `onStepSelect`, people can go back to a finished step: every step before `current` becomes a button. The current step and later ones are never buttons, so put the Back and Next actions in the page.
- A step is its name, or `{ label, state: "error" }` for a finished step that holds a value to look at again, e.g. one a later check rejected. Say what is wrong in the page; Stepper only points at the step.
- Don't use it for views the user switches between freely (use Tabs) or for the path to the current page (use Breadcrumb). For a single percentage, use Progress.
- Keep step names short: in wide containers they truncate to one line.

## Variants

None. The layout follows the width of the container Stepper sits in, not the screen. In narrow containers (below container sm), step names move below the circles; from sm up, they sit beside the circles on one line. So it doesn't overflow in cards or side panels.

## States

- `default` — steps before `current` are complete, `current` is in progress, the rest are upcoming → `Default`
- `complete` — a filled `color.primary.default` circle with a check mark, and a `color.primary.default` line after it → `Default`
- `current` — the `<li>` gets `aria-current="step"`; a `color.primary.default` outlined circle with the step number → `Default`
- `upcoming` — a `color.line.strong` outlined circle with the number in `color.fg.subtle` → `Default`
- `first` — `current={0}`: nothing complete yet → `First`
- `all-complete` — `current` equal to the number of steps: every step complete and none current → `AllComplete`
- `error` — `state: "error"` on a step before `current`: a filled `color.danger.default` circle with an exclamation mark in place of the check, and `labels.error` ("Needs attention") under the name in `color.danger.fg`. On `current` or a later step it is ignored → `StepError`
- `selectable` — with `onStepSelect`, each step before `current` is a button holding its circle and name; pressing it calls `onStepSelect(index)`. `SelectableWithError` shows it with an `error` step → `Selectable`
- Hover on a selectable step underlines its name. Focus shows the focus ring.

## Accessibility

- Role: an ordered list (`<ol>`) of steps. Stepper sets `aria-current="step"` on the current step itself, so don't add it again.
- Each step reads as its circle content followed by its name: the number, or "Completed," for a finished step, whose check is an inline SVG hidden from screen readers. That word comes from `labels.complete`, e.g. `labels={{ complete: "완료" }}`. The connecting lines are `aria-hidden`.
- An `error` step reads as its name followed by "Needs attention" (`labels.error`), which is visible text; its exclamation mark is hidden from screen readers and it does not say "Completed".
- Keyboard: none without `onStepSelect`; Stepper then holds no focusable elements. With it, Tab moves through the steps before `current` in order, and Enter or Space calls `onStepSelect` with that step's index. Each is a native `<button>` named by its step ("Completed, Business details").
- Focus: `color.focus` ring, 2px wide with a 2px offset, on `:focus-visible` only, with `radius.sm` corners. Moving focus after a step is chosen is the page's: Stepper does not move it.
- State is not shown by color alone: complete steps swap the number for a check mark, upcoming names use a lighter text color, and an `error` step shows an exclamation mark and says so in words.

## Spacing

- Wide: `spacing.xs` between steps and between each circle, name and connecting line; lines are at least `spacing.lg` long.
- Narrow: `spacing.2xs` between the circle row and the name; names have `spacing.2xs` horizontal padding.
- Circles are `spacing.xl` across with `radius.max` corners.
- An `error` step's words sit directly under its name, in `text.label-sm`. A selectable step's button is the circle and the name: in narrow containers it is the whole column, at least `spacing.xl` tall.

```pottery-rules
{
  "Stepper": { "gap": "spacing.xs" }
}
```

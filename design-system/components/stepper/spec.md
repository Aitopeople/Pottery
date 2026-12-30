# Stepper

Shows where the user is in a task split into steps. Added with MUI and Ant Design as references.

Choose direction (auto, vertical or horizontal) independently of the list, step, label and connector classes.

## Caller decisions

Use navigation="all" for free movement. Set completed, error, disabled, hint and selectable per step. The page owns validation and may explicitly place focus.

Choose step names, order, completion criteria and whether earlier steps can be revisited. Use Tabs for independent views.

## Usage

- Use meaningful stages for the task. Stages may be optional or revisited.
- Add `onStepSelect` for navigation. Earlier steps are selectable by default. Enable other steps with `navigation="all"` or per-step `selectable`. Disabled and current steps stay out of the tab order.
- Use a label or an object with a stable id. Supply `error` for a message that persists on the current step. Legacy `state: "error"` applies to earlier steps.
- Don't use it for views the user switches between freely (use Tabs) or for the path to the current page (use Breadcrumb). For a single percentage, use Progress.
- Keep names short enough to scan. Longer names wrap in full.

## Variants

Steps form a vertical list below the sm container width, with each name beside its circle. From sm up the list runs horizontally and names wrap within their step.

## Narrow screens

Keep the current step and its name visible. Check the longest completed and upcoming names with enlarged text.

## States

- `default` — steps before `current` are complete, `current` is in progress, the rest are upcoming → `Default`
- `complete` — a filled `color.primary.default` circle with a check mark, and a `color.primary.default` line after it → `Default`
- `current` — the `<li>` gets `aria-current="step"`; a `color.primary.default` outlined circle with the step number → `Default`
- `upcoming` — a `color.line.strong` outlined circle with the number in `color.fg.subtle` → `Default`
- `first` — `current={0}`: nothing complete yet → `First`
- `all-complete` — `current` equal to the number of steps: every step complete and none current → `AllComplete`
- `error` — `state: "error"` on a step before `current`: a filled `color.danger.default` circle with an exclamation mark in place of the check, and `labels.error` ("Needs attention") under the name in `color.danger.fg`. On `current` or a later step it is ignored → `StepError`
- `selectable` — by default with `onStepSelect`, each step before `current` is a button holding its circle and name; pressing it calls `onStepSelect(index)`. `SelectableWithError` shows it with an `error` step → `Selectable`
- Hover on a selectable step underlines its name. Focus shows the focus ring.

## Accessibility

- Role: an ordered list (`<ol>`) of steps. Stepper sets `aria-current="step"` on the current step itself, so don't add it again.
- Each step reads as its circle content followed by its name: the number, or "Completed," for a finished step, whose check is an inline SVG hidden from screen readers. That word comes from `labels.complete`, e.g. `labels={{ complete: "완료" }}`. The connecting lines are `aria-hidden`.
- An `error` step reads as its name followed by "Needs attention" (`labels.error`), which is visible text; its exclamation mark is hidden from screen readers and it does not say "Completed".
- Keyboard: none without `onStepSelect`; Stepper then holds no focusable elements. With it, Tab moves through selectable steps in order, and Enter or Space calls `onStepSelect` with that step's index. Each is a native `<button>` named by its step ("Completed, Business details").
- Focus: `color.focus` ring, 2px wide with a 2px offset, on `:focus-visible` only, with `radius.sm` corners. When a focused trigger disappears, the current step receives focus unless the page has moved it elsewhere.
- State is not shown by color alone: complete steps swap the number for a check mark, upcoming names use a lighter text color, and an `error` step shows an exclamation mark and says so in words.
- Built-in text: English or Korean, by the PotteryProvider's or the page's language ("Completed", "Needs attention"). Pass `labels` with only the entries to change.

## Spacing

- Circles and names are separated by `spacing.xs`. Vertical connectors span `spacing.sm`; horizontal connectors take the remaining space (at least `spacing.xs`).
- Circles are `spacing.xl` across with `radius.max` corners.
- An `error` step's words sit directly under its name, in `text.label-sm`. A selectable step's button is the circle and the name: it is at least `spacing.xl` tall.

```pottery-rules
{
  "Stepper": { "gap": "spacing.xs" }
}
```

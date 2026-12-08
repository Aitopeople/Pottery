# Stepper

Shows where the user is in a task split into steps. Added with MUI and Ant Design as references.

## Usage

- Use for tasks with 3–5 steps that happen in order, such as an order's fulfilment or a setup flow.
- Stepper only shows progress: steps are not links or buttons. Put the Back and Next actions in the page.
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

## Accessibility

- Role: an ordered list (`<ol>`) of steps. Stepper sets `aria-current="step"` on the current step itself, so don't add it again.
- Each step reads as its circle content followed by its name: the number, or "Completed," for a finished step, whose check is an inline SVG hidden from screen readers. That word comes from `labels.complete`, e.g. `labels={{ complete: "완료" }}`. The connecting lines are `aria-hidden`.
- Keyboard: none. Stepper holds no focusable elements.
- State is not shown by color alone: complete steps swap the number for a check mark and upcoming names use a lighter text color.

## Spacing

- Wide: `spacing.xs` between steps and between each circle, name and connecting line; lines are at least `spacing.lg` long.
- Narrow: `spacing.2xs` between the circle row and the name; names have `spacing.2xs` horizontal padding.
- Circles are `spacing.xl` across with `radius.max` corners.

```pottery-rules
{
  "Stepper": { "gap": "spacing.xs" }
}
```

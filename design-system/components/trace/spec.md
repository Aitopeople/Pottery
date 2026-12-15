# Trace

A record of the steps an agent took, in order, with each step's status and optional details.

## Caller decisions

Supply the steps, status changes, disclosure policy and safe details. Use Timeline for a record history.

## Usage

- Use to show what the agent did, in order, while it works and afterwards, so the user can check its reasoning or see where it failed.
- Give a step `detail` (a request, a query, an error message) when it helps someone check the step; details expand on click.
- Don't use it for steps the user walks through in a form or wizard: use Stepper. Don't use it for an activity feed of events by people: use a list or Table.
- `defaultOpen` opens one step's detail on first render (its index), e.g. the failed step.

## Variants

None. Each step's look comes from its `status` (see States).

## Narrow screens

Wrap step names and localize scrolling for wide details. Preserve reading position when a later step finishes.

## States

- `done` — success tone and a ✓ icon → `Default`
- `running` — primary tone, a … icon that pulses unless reduced motion is requested → `Default`
- `pending` — neutral tone, empty icon, title in `color.fg.subtle` → `Default`
- `error` — failed steps use danger: `color.danger.*` tone and a ! icon → `Failed`
- `expanded` — a step with `detail` opened; one step is open at a time → `Expanded`
- `focus-visible` — focus ring on a step title after keyboard focus → `FocusVisible`
- A step without `detail` renders its title as plain text, not a button: there is nothing to focus or expand.

## Accessibility

- Role: an ordered list (`<ol>`), one `<li>` per step. The title of a step with `detail` is a native `<button>` with `aria-expanded`, and `aria-controls` pointing at the detail while it is open; other titles are text.
- Keyboard: `Tab` moves between steps that have details (others are skipped); `Enter` or `Space` opens a step's detail and closes it again. Opening another step closes the first.
- Focus: `color.focus` ring, 2px wide with a 2px offset, on `:focus-visible` only. Focus stays on the title when its detail opens.
- Name: the step title, then its status as visually hidden text ("Look up orders, Done"), then `duration` when given. The status icon itself is `aria-hidden`.
- Built-in text: English by default (`Done`, `In progress`, `Failed`, `Not started`); pass `labels` with only the entries to change, e.g. `labels={{ done: "완료", running: "진행 중", error: "실패", pending: "대기" }}`.

## Spacing

- Expandable step titles have a minimum width and height of `spacing.lg` (24px by default).
- `spacing.sm` between steps (bottom padding of each step), between the icon and the text, and between the title and the duration.
- The status icon is `spacing.lg` square with `radius.max`; a `color.line.default` connector joins consecutive icons.
- An open detail sits `spacing.2xs` below the title, with `spacing.xs` padding, `radius.sm` and `color.surface.subtle`, in `font.mono`.

```pottery-rules
{
  "Trace": { "gap": "spacing.sm" }
}
```

# Trace

A record of the steps an agent took, in order, with each step's status and optional details.

## Usage

- Use to show what the agent did, in order, while it works and afterwards, so the user can check its reasoning or see where it failed.
- Give a step `detail` (a request, a query, an error message) when it helps someone check the step; details expand on click.
- Don't use it for steps the user walks through in a form or wizard: use Stepper. Don't use it for an activity feed of events by people: use a list or Table.

## Variants

None. Each step's look comes from its `status` (see States).

## States

- `done` — success tone and a ✓ icon → `Default`
- `running` — primary tone, a pulsing … icon → `Default`
- `pending` — neutral tone, empty icon, title in `color.fg.subtle` → `Default`
- `error` — failed steps use danger: `color.danger.*` tone and a ! icon → `Failed`
- `expanded` — a step with `detail` opened; one step is open at a time → `Expanded`
- `focus-visible` — focus ring on a step title after keyboard focus → `FocusVisible`
- A step without `detail` renders its title as a disabled button: it cannot be focused or expanded.

## Accessibility

- Role: an ordered list (`<ol>`), one `<li>` per step. Each title is a native `<button>`; on steps with `detail` it carries `aria-expanded`.
- Keyboard: `Tab` moves between steps that have details (others are skipped); `Enter` or `Space` opens a step's detail and closes it again. Opening another step closes the first.
- Focus: `color.focus` ring, 2px wide with a 2px offset, on `:focus-visible` only. Focus stays on the title when its detail opens.
- Name: the step title, followed by `duration` when given. The status icon is `aria-hidden`, so a screen reader does not hear the status: put the outcome in the title when it matters (`안내 문자 발송 실패`, not `안내 문자 발송`).

## Spacing

- `spacing.sm` between steps (bottom padding of each step), between the icon and the text, and between the title and the duration.
- The status icon is `spacing.lg` square with `radius.max`; a `color.line.default` connector joins consecutive icons.
- An open detail sits `spacing.2xs` below the title, with `spacing.xs` padding, `radius.sm` and `color.surface.subtle`, in `font.mono`.

```pottery-rules
{
  "Trace": { "gap": "spacing.sm" }
}
```

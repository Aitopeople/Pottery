# Button

Use only one primary action (`primary`) per screen. Use `danger` for irreversible actions.

## States

Default · hover · focus-visible · disabled (`data-disabled`) · loading (keeps focus with `focusableWhenDisabled`)

## Spacing

- Height uses `spacing.control-*`; horizontal padding is `spacing.sm`·`spacing.md`·`spacing.lg` by size
- `spacing.xs` between icon and label
- `spacing.sm` between adjacent buttons

```pottery-rules
{
  "Button": { "padding": "spacing.md", "gap": "spacing.xs", "height": "spacing.control-md" }
}
```

## Accessibility

- Give icon-only buttons an `aria-label`
- Focus ring is `color.focus`, 2px, with a 2px offset

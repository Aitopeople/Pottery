# Checkbox

Selects multiple items in a list, or turns a single setting on and off. Use `indeterminate` when only some children of a parent item are selected.

## Spacing

- `spacing.xs` between checkbox and label

```pottery-rules
{
  "Checkbox": { "gap": "spacing.xs" }
}
```

## Accessibility

- Add an `aria-label` when there is no label
- The check area is 18px, but wrap the label to enlarge the touch target

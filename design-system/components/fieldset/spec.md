# Fieldset

Groups related Fields under a title, such as an address or a payment method.

## Caller decisions

Provide the group question and related controls. Use Field to label a single control.

## Usage

- Use for groups of inputs that need a title: shipping address, recipient, refund account.
- A single input needs only a Field. A whole page section with its own heading and actions belongs in a Card or under a heading, not a Fieldset.
- Put FieldsetLegend first. Keep the legend short; screen readers repeat it when focus enters the group.
- For a set of radio buttons or checkboxes, use the RadioGroup or CheckboxGroup labelling instead of nesting another Fieldset.

## Variants

- `plain` → `Plain`. Use the legend and spacing to group fields on a form without an outer frame or padding.
- `outlined` → `Default`. Retain a frame for an isolated group of fields. Both variants keep the same legend and disabled behavior.

## Narrow screens

Let the legend wrap within the available width. Check that the last item and any group error stay in reading order.

## States

- `default` — legend and its Fields → `Default`
- `disabled` — `disabled` on Fieldset disables every control inside it, which then shows its own disabled style → `Disabled`

## Accessibility

- Role: a native `<fieldset>` (`group` role) named by FieldsetLegend through `aria-labelledby`. FieldsetLegend renders a `<div>`, not a `<legend>`.
- Keyboard: Fieldset adds no keys. `Tab` moves through the controls inside; disabled controls are skipped.
- Focus: the controls inside show their own focus rings; the fieldset itself takes no focus.
- Name: always give a FieldsetLegend, so the group has a name.

## Spacing

- The fieldset can shrink to its container when a field has a long intrinsic width.
- In outlined, `spacing.md` padding inside the border and `spacing.md` between the legend and each Field.
- For outlined, `radius.lg` corners with a `color.line.default` border.
- FieldsetLegend uses `spacing.2xs` horizontal padding only in outlined, `text.body-md` semibold.

```pottery-rules
{
  "Fieldset": { "padding": "spacing.md", "gap": "spacing.md", "border-radius": "radius.lg" }
}
```

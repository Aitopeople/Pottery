# Overflow

Keep actions in caller order and move those that do not fit into a keyboard menu.

## Caller decisions

Choose stable IDs, labels, order, availability and handlers. Keep an essential primary action outside the group if it must always be in view.

## Usage

Assign a larger `priority` to keep an action in the visible prefix of the priority ranking. Ties follow source order. Both visible items and the menu retain the original relative order.

With equal priority keep the first actions visible as space allows. Move the rest into one menu. Use peer commands only. Each `onSelect` must work as a button and as a menu item. For navigation use links. For a fixed menu use DropdownMenu. Give the group a shrinkable width.

## Variants

- `responsive` — text actions at their natural size → `Default`

## Narrow screens

At 320px, text enlargement and RTL, check a menu-only row, the last entry, resizing with focus and the return to direct actions. Labels can wrap.

## States

- `inline` — all actions fit or observers are unavailable and actions wrap → `Default`
- `open` — reach the last menu entry → `Open`
- `collapsed` — the trigger occupies the last available place → `Constrained`
- No actions render nothing. Disabled entries keep their position.
- After a resize, reorder or permission change, track the focused action by ID. If it disappears, restore focus to the trigger or a remaining enabled action. Leave focus outside the group alone.

## Accessibility

Provide a group `label` and translated `moreLabel`. Tab reaches actions and the menu trigger. Arrow keys traverse the menu. Escape returns focus. The measuring row is inert and hidden.
- Built-in text: English or Korean, by the PotteryProvider's or the page's language ("More"). Pass `moreLabel` to change it.

## Spacing

Use `spacing.xs` between actions and reserve the same gap before the trigger.

```pottery-rules
{
  "Overflow": { "gap": "spacing.xs" }
}
```

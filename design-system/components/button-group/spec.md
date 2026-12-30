# Button Group

Set joined={false} to preserve individual button shapes and spacing.

Joins related buttons into one block, so they read as a set of actions on the same target.

## Caller decisions

Group related independent actions and choose their order. ToggleGroup represents a persistent selection.

## Usage

For a split button pair a main action with a separate named DropdownMenu trigger. Choose whether each action can run during a request. See SplitAction.

- Use for two to four side-by-side actions on the same target, such as zoom in and out or the parts of a split button.
- For choosing a single option (a filter, a view, a period), use ToggleGroup: it shows which option is on.
- For many tools with arrow-key navigation, use Toolbar. For unrelated actions, keep separate buttons with `spacing.sm` between them.
- Choose the emphasis of each action from its purpose. Outlines can share a boundary when joined. With `joined={false}`, add spacing and mix emphasis as needed.

## Variants

None. Variant and size come from the Buttons inside.

## Narrow screens

If the group does not fit, move secondary actions to an accessible menu. Preserve action names and order.

## States

- `default` — buttons joined edge to edge; only the outer corners are rounded → `Default`
- `disabled` — `disabled` on one Button; it fades to 50% opacity and leaves the tab order, while the group keeps its shape → `Disabled`
- `focus-visible` — the focused Button shows its focus ring → `FocusVisible`
- Hover and press styles come from Button; they are pointer interactions, so they have no story.

## Accessibility

- Role: `role="group"`. Pass `aria-label` naming what the buttons act on ("Document actions"), so screen readers announce the group.
- Keyboard: every Button is its own tab stop; `Enter` and `Space` activate the focused one. There is no arrow-key navigation (Toolbar and ToggleGroup have it).
- Focus: each Button's `color.focus` ring, 2px wide with a 2px offset, on `:focus-visible` only.
- Name: each Button's visible label; icon-only buttons need an `aria-label`.

## Spacing

- Buttons touch within each row and overlap the previous border by 1px. When there is too little width, buttons wrap in document order, with 1px between rows.
- Inner corners are square; the first and last buttons keep `component.button.radius` on their outer corners.

```pottery-rules
{
  "ButtonGroup": { "border-radius": "component.button.radius" }
}
```

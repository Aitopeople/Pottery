# Toolbar

Groups tools for the same target in a bar that the keyboard treats as a single stop.

## Caller decisions

Define the command order, groups and enabled actions. Use separate form fields for unrelated inputs.

## Usage

Add `--with batch` for useBatchActions(scope, ids, onSelectionChange). Switch the action area on count. Pass run an async function returning failed IDs. Catch rejected operations at the call site. Rejection preserves selection. Change scope when switching users, queries or lists. For all matching results use the table query and exclusions on the server instead of enumerating loaded rows.

When asking for confirmation, keep the run or clear function from the selection the user reviewed. A scope or ordered ID change invalidates those functions even if the same selection returns. An in-flight save preserves failed, newly selected and reselected rows. A scope change ignores its result. Cancel the underlying request separately.

For extra actions, compose a DropdownMenu trigger with a ToolbarButton. Keep the button in the roving order. Overflow can also be an independent adjacent group with its own entry point.

- Use for a set of tools that act on the same target, such as bulk actions on selected rows or formatting in an editor.
- Tab moves into the bar and the arrow keys move between tools, so the bar costs one tab stop.
- For two or three standalone actions, use Button or ButtonGroup. For one choice among options, use ToggleGroup. For many actions, put the rarer ones in a DropdownMenu.
- If the bar holds an input, use only one and place it last, because the arrow keys also move the text cursor.

## Variants

- `horizontal` — the default: tools in a row → `Default`
- `vertical` — `orientation="vertical"`: tools stack in a column, ToolbarSeparator runs across, and `↑`/`↓` move between tools → `Vertical`

Group related tools with ToolbarGroup and split groups with ToolbarSeparator.

## Narrow screens

Wrap or move lower-priority actions into an accessible overflow menu. Preserve the focused action, accessible name and order across resize.

## States

- `default` — tools at rest in `color.fg.subtle` → `Default`
- `disabled` — `disabled` on ToolbarButton (or ToolbarGroup, or Toolbar); renders `data-disabled` and `aria-disabled` at 50% opacity, ignores presses and stays focusable so arrow-key navigation doesn't jump
- `focus-visible` — focus ring on a tool after keyboard focus → `FocusVisible`
- Hover gives a tool a `color.surface.muted` background and `color.fg.default` text; it is a pointer interaction, so it has no story. A ToolbarButton that renders a Toggle (`render={<Toggle />}`) shows a 2px line below the label or icon while pressed (`data-pressed`), with `color.primary.fg` on `color.primary.subtle`.

## Accessibility

- Role: Toolbar is `role="toolbar"` with `aria-orientation`; give it an `aria-label` naming the target ("주문 일괄 작업"). ToolbarGroup is `role="group"`, ToolbarSeparator `role="separator"`, ToolbarButton a native `<button>`.
- Keyboard: `Tab` enters the bar on one tool and the next `Tab` leaves it. `←` and `→` (`↑` and `↓` in a vertical toolbar) move between tools and wrap at the ends. `Enter` and `Space` activate the focused tool. `Home` and `End` are not supported.
- Focus: `color.focus` ring, 2px wide with a 2px offset, on `:focus-visible` only. The bar remembers the last focused tool when focus comes back.
- Name: each tool's visible label. Icon-only tools need an `aria-label`.

## Spacing

- The bar has `spacing.3xs` padding and `spacing.3xs` between tools and groups, inside a `color.line.default` border with `radius.md` corners.
- Tools and groups wrap in document order when space is tight. Tools are at least `spacing.control-sm` high with `spacing.sm` horizontal padding, `spacing.xs` between icon and label, and `radius.md` corners.
- ToolbarSeparator is a 1px `color.line.default` rule, `spacing.md` high, with `spacing.2xs` on each side.

```pottery-rules
{
  "Toolbar": { "padding": "spacing.3xs", "gap": "spacing.3xs", "border-radius": "radius.md" },
  "ToolbarButton": { "padding": "spacing.sm", "gap": "spacing.xs", "height": "spacing.control-sm", "border-radius": "radius.md" },
  "ToolbarGroup": { "gap": "spacing.3xs" },
  "ToolbarSeparator": { "margin": "spacing.2xs" }
}
```

# Motion highlight

One highlight shared by a set of items: a segmented control, a toolbar, a menu, a side navigation. When the
selection changes, the highlight slides from the old item to the new one instead of one background going
off and another coming on. With `follow="pointer"` it also follows a mouse or pen over the items, and keyboard
focus between them with the same slide.

## How it works

`<MotionHighlight>` holds which item the highlight is on and renders no box of its own (`display: contents`),
so it can wrap a Base UI toggle group, toolbar or list without changing their layout or roles. Each item holds
a `<MotionHighlightIndicator value>`: an empty, `aria-hidden`, `pointer-events: none` box behind the item's
content. The indicator on the current item draws the highlight as a `motion.span` with one `layoutId`, inside
a `LayoutGroup` of its own, so Motion slides it from where the last one was. The item is the indicator's
parent element.

- **The keyboard moves it the same way.** In `value` mode the highlight follows the selection, however it
  changed: a click, arrow keys and Enter, or code. In `pointer` mode it follows the hovered item, then the item
  with keyboard focus (`:focus-visible`), then `value`. Over the gap between two items it stays where it is.
  A touch only selects: touch pointers do not move it.
- **Only transform.** Motion's layout animation moves and scales the highlight; the items do not move.
- **Speed.** `snappy` (`spring.snappy`) by default, `gentle` for a selection that changes rarely, and `instant`
  where people switch hundreds of times a day (M1). Under reduced motion it is instant, through
  `PotteryMotionConfig`.
- **State lives on the items.** The highlight is decoration: `aria-pressed`, `aria-selected` or
  `aria-current` on the item is what assistive technology reads, and what should also change its text colour.

## Parts and props

| Part | Prop | Values | Default | What it does |
| --- | --- | --- | --- | --- |
| `MotionHighlight` | `value` | string, `null` | `null` | The selected item; `null`: none |
| | `follow` | `value`, `pointer` | `value` | Follow the selection only, or the pointer and keyboard focus as well |
| | `speed` | `snappy`, `gentle`, `instant` | `snappy` | How the highlight moves |
| `MotionHighlightIndicator` | `value` | string | | The value of the item it is in |
| | `className` | classes | `rounded-md bg-surface-muted` | The highlight's look, in place of the default |

Each item must be `relative isolate`, so the highlight sits behind its content and above the group's
background, and must have no selected or hover background of its own: the new item would light up before
the highlight arrives. Pottery's `cn` joins classes without merging them, so a `bg-transparent` passed to a
component cannot cancel its own background. Build the items on Base UI's `Toggle` or a plain link or button,
not on `ToggleGroupItem`.

## Behaviour

| Condition | What happens |
| --- | --- |
| First render, server render | The highlight is on `value`, still |
| `value` changes (click, keyboard, code) | The highlight slides to the new item |
| `follow="pointer"`: mouse or pen over an item | The highlight slides to it; leaving the group sends it back to the focused item or `value` |
| `follow="pointer"`: Tab or arrow keys move focus | The highlight slides with focus; when focus leaves the group it goes back to `value` |
| Touch | Only selection moves it |
| `value` is `null` and nothing is hovered or focused | No highlight |
| Reduced motion (system or `data-motion="reduce"`) | The highlight moves at once |

## Use it

- On a segmented control or view switcher built on Base UI's toggle group, a toolbar, a menu, or a side
  navigation.
- With `follow="pointer"` on navigation and menus, where the hover itself is the feedback.

## When not to use

- On `Tabs`: Base UI's `Tabs.Indicator` already slides between tabs, in CSS.
- On table rows, list rows or options people move through with the arrow keys all day: no motion, or the
  item's own `duration-instant` background (M1).
- Where the items wrap onto several lines or scroll horizontally: the highlight would cut across.
- To show the selection alone: the item's own state (`aria-pressed`, bold, colour) must show it too, since the
  highlight is `aria-hidden` and missing in forced colours.

## Metadata

`surface: app`, `weight: light`, `loops: false`, `needs: ["motion"]`. Depends on `motion-config`.

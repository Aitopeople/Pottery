# Resizable

A group of panels that people resize by dragging the boundary between them, or with the keyboard.

## Caller decisions

Choose panel order, sensible bounds and whether to persist sizes. Use Grid for fixed proportions.

## Usage

- Use for two (or more) regions whose ratio the user wants to set, such as list and detail, or editor and preview.
- Set `defaultSize` and `minSize` on each ResizablePanel so neither region can shrink until it is unusable. Mark a panel `collapsible` only when it can be hidden entirely.
- Don't use it when a fixed split works: use Grid. For a panel that slides over the page, use Sheet or Drawer.
- For a static line between content, use Separator.

## Variants

- `horizontal` — panels side by side; the handle is a vertical line → `Default`
- `vertical` — `orientation="vertical"`: panels stacked; the handle is a horizontal line → `Vertical`

## Narrow screens

When minimum sizes no longer fit, switch orientation or expose one panel at a time. Keep a keyboard route to every panel.

## States

- `default` — two panels and a handle at rest → `Default`
- `focus-visible` — after keyboard focus the handle line turns `color.focus` and a `color.focus` ring surrounds it → `FocusVisible`
- `disabled` — `disabled` on ResizableHandle: the line fades to 50% with the default cursor, out of the tab order, no keyboard or pointer resizing, `aria-disabled` → `Disabled`
- While the handle is dragged (`data-separator="active"`) the line also turns `color.focus`. Dragging is a pointer interaction, so it has no story.

## Accessibility

- Role: ResizableHandle is a `<div role="separator">` with `aria-orientation` (`vertical` in a horizontal group), `aria-valuenow`, `aria-valuemin` and `aria-valuemax` for the size of the panel before it, in percent, and `aria-controls` pointing at that panel. Panels are plain `<div>` elements.
- Keyboard (react-resizable-panels): `Tab` moves focus to the handle. `ArrowLeft` and `ArrowRight` move it by 5% in a horizontal group (`ArrowUp` and `ArrowDown` in a vertical one). `Home` and `End` resize the panel before it to its minimum and maximum. `Enter` collapses and restores a `collapsible` panel before it. `F6` and `Shift+F6` move focus to the next and previous handle in the group.
- Focus: on `:focus-visible` the 1px line turns `color.focus` and a `color.focus` ring, 2px with a 2px offset, surrounds it.
- Name: the handle has no visible label. Give each one an `aria-label` that names what it resizes ("Resize order list").

## Spacing

- Panels have no padding; pad the content inside each panel.
- The handle is a 1px `color.line.default` line. Its pointer hit area extends `spacing.sm` on each side, about 24px in all (WCAG 2.5.8 target size).

```pottery-rules
{
  "ResizableHandle": { "inset": "spacing.sm" }
}
```

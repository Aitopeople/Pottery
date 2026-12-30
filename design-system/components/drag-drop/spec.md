# Drag and Drop

Move one item within a vertical list or across zones. The source retains its space until a valid release.

## Usage

Use `applyDragMove(zones, move, item => item.id)` after the same `canDrop` check for a button, menu command or pointer move. Invalid destinations keep the input reference. Keep the previous order until persistence succeeds or restore it on rejection.

Wrap the collection in `DragDrop`. Place each `Draggable` in a zone. Use stable, nonempty item IDs unique across the collection and unique zone IDs. Supply a static `preview` for one item with no controls or DOM IDs. The provider renders `DragOverlay` and `DropIndicator` automatically.

## Caller decisions

Choose content, grouping, permissions (`canDrop`), order and persistence. On `onMove({ id, from, to, beforeId })`, remove the ID once, then insert before the anchor or append for `null`. Equal zones mean a reorder. Keep an empty zone visible. When saving, disable new moves, preserve order until success and offer retry on failure.

## Variants

- `Sortable` uses each visible item's vertical midpoint. `Droppable` accepts transfers at the end.
- `handleOnly` restricts pointer initiation to `DragHandle`. Touch always starts on the grip. Mark custom controls with `data-no-drag`.

## Narrow screens

Use a dedicated touch grip and keep the rest of the item scrollable. During a move check the overlay contains only the active item. Retry with a keyboard or menu and in a scrolled container.

## States

- `default` — drag after 5 CSS pixels. Escape, pointer cancellation, window blur or an outside release cancel the move → `Default`
- `disabled` — block initiating a move on an item, receiving it in a zone or moving across the whole collection → `Disabled`

## Accessibility

Provide equivalent buttons or a menu for keyboard and single-click use. Keep the grip decorative. Restore focus and announce the resulting position. Preserve touch scrolling outside the grip.

## Spacing

Use `spacing.touch` for the coarse pointer grip. The floating preview is slightly inset to expose the insertion marker.

```pottery-rules
{}
```

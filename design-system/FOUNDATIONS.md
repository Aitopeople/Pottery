# Elevation, typography and interaction

[Documentation index](../docs/README.md) · [Composition](../docs/composition.md) · [한국어](FOUNDATIONS.ko.md)

Use these defaults to coordinate independent components. In the [catalog](discovery.json), follow a Foundation to a capability or a Pattern to a decision involving several controls. Local styles and purposeful differences can remain visible in [Drift](../docs/drift.md).

Start with what the person must find and do. Apply [surfaces](SURFACES.md) and [dark mode](DARK-MODE.md) together. Roles inherit project overrides of their source shadow or text size. A direct override of a role takes precedence.

## Space, width and alignment

Use optional layout roles for relationships. Inline (4px), related (8px), group (16px), block (32px), inset (24px) and column-gap (16px) follow the theme. Set exact local values when needed. One parent can space siblings while the surface supplies its own padding.

Choose width independently of position. At a 16px root, `w-md` is a 16px spacing utility, `max-w-md` caps at 448px and `max-w-(--container-md)` caps at 768px. Try `max-w-(--layout-measure)` for 65ch prose. Use `w-fit`, `w-full` or a local width for other content.

Move the frame with margins, distribute actions with justify, align children with items and set text alignment separately. Use start and end to follow the reading direction. A centered title, end-aligned price and full-width action can share a card.

## Elevation and portals

| Context | Surface and edge | Shadow default | Interaction to inspect |
| --- | --- | --- | --- |
| Body, repeated rows | Parent, alignment, space | None | Add a divider only for tracking |
| Independent card | Raised, one edge | None for outlined | Stable position before and after moves |
| Moving card | Floating, same corners | shadow.drag → md | Drop, retry and keyboard move |
| Popover, options | Floating, one edge | shadow.menu → md | Hit-test the options |
| Modal, sheet, drawer | Floating over scrim | shadow.modal → lg | Containment and focus return |
| Tooltip | Inverse surface and text | shadow.hint → sm | Same explanation on hover and focus |
| Toast | Inverse with status text | shadow.notice → lg | Occlusion, dismissal, duplicate announcements |

Visual depth follows surface and shadow. Within one stacking context, use layer.menu 10, layer.hint 20 and layer.notice 50. Check portal parents, mounting order, transform, isolation and clipping before raising z-index. Keep corners consistent as an object moves. Check essential edges and focus without shadows in forced colors.

Open the role picker in the member invitation dialog. Check pointer access to its first option. Escape closes the list and returns focus to the picker. A second Escape closes the modal and returns focus to Invite. Exercise recovery after a failed board move and cancellation after a calendar conflict. For nested menus and toasts, test the uppermost layer first.

## Hierarchy, icons and direction

- In Typography → Roles, compare text.page-title, text.section-title, text.field-label, text.caption, text.table-header and text.numeric. Heading ranks follow document structure. Wrap Korean at word boundaries first, allow long identifiers to break anywhere, and keep currency units readable. End-align comparison columns with tabular figures. Check logical spacing and reading order in RTL.
- Use a 4px step for default controls and icons and 8px for group spacing. Choose spacing.icon-sm/md/lg/xl for indicators (12px), inline icons (16px), standalone actions (20px) and large actions (24px). Keep intentional custom artwork and sizes. Pottery defaults use named Lucide imports next to each control. `PotteryIcon` sets outline strokes to 1.5px at nominal size (36 divided by size on a 24-unit viewBox). Filled media controls can use the same silhouette across states. Consumers can supply any artwork through children, slots or scoped `PotteryIcons` overrides. Check optical centering and stroke weight at actual size. Hide decoration, name icon-only controls and mirror directional glyphs selectively.

## Alignment and available width

Decide what readers compare. PageShell, a Container or the page itself owns the outer gutter, the parent layout separates sections, each surface owns its inset and Stack spaces its children. Compare edges at the same depth. Center icons on their control or one line of text. Align the first baselines of different type sizes. Align actions with the filter input, keeping the label, hint and error outside the measurement.

| Reading task | Composition | Check |
| --- | --- | --- |
| Independent topics | `CardGroup align="independent"` | Each card keeps its natural height. |
| Find actions in a list | `CardGroup align="footer"` | The last actions end at the same height within a row. |
| Compare like values | `CardGroup align="compare"` or `StatGroup` | Descriptions and values start together despite different title lengths. |
| Compare several fields | `<Table layout="fixed">` | Column boundaries stay put when the next page has different content. |

Open the Card stories `Independent`, `FooterAligned` and `Comparison` at the same width. The following pair shares rows under `compare`. The next pair and the single-column view size themselves independently.

```text
┌─────────────────┐   ┌─────────────────┐
│ Today           │   │ All locations   │
│                 │   │ this month      │
│ As of 09:00     │   │ As of 09:00     │
│ 23 visitors     │   │ 23 visitors     │
│       Analytics │   │       Analytics │
└─────────────────┘   └─────────────────┘
```

```tsx
<CardGroup align="compare" columns={2}>
  {metrics.map(metric => (
    <Card key={metric.id} variant="filled">
      <CardHeader>
        <CardTitle>{metric.title}</CardTitle>
        {metric.hint && <CardDescription>{metric.hint}</CardDescription>}
      </CardHeader>
      <CardContent>{metric.value}</CardContent>
      <CardFooter>{metric.action}</CardFooter>
    </Card>
  ))}
</CardGroup>
```

Resize the container through three, two and one columns. Keep each `GridItem` within the track count at every breakpoint. Mix optional hints, Korean text at 200% browser zoom, long values, RTL, wrapping actions and compact density. Reuse outer insets, known headings, units and action space while loading. Leave room for unknown values to grow. Preserve descriptions and allow titles to wrap.

## Scrolling and focus

- In a vertically scrolling document, keep tables and tabs horizontally scrollable only as needed. In a constrained editor let one body shrink and scroll. Give independent panes accessible names and keyboard paths.
- If the content edge shifts with list length, test `scrollbar-gutter: stable` on the actual scroller. For a document that owns scrolling, opt into `PageShell scrollbarGutter="stable"`. Reserve `both-edges` for symmetry. Compare classic and overlay scrollbars without compensating by a fixed pixel width.
- Make the panel or its body the vertical scroller. Release sticky edges at short heights. Consider `Textarea autoGrow` for notes and pasted lists. Restore the background position and release its lock when the last overlay closes.
- Reach the first and last items by wheel, touch and keyboard. Check focus behind sticky bars, scroll chaining, the software keyboard and safe areas. Measure the iframe and the outer document separately. The dashboard’s **Check layout** panel helps diagnose layout. Record device and screen reader checks separately.

## Input and states

Size control groups from the space they occupy. Allow long labels to wrap while reserving room for input. Stack actions when short labels break at every letter. Native dates can lose their last digit without reporting overflow. Use 200% browser zoom, allow room for classic scrollbars and check the full date, picker and focus after additions or removals.

1. At default zoom on coarse pointers, target spacing.touch (44px) for primary actions and month navigation, text.entry (16px) for entry. Set viewport and pointer independently. Measure constrained seven-column date cells separately. Keep desktop compact density independent.
2. Inspect selected, pending and disabled controls in Button → StateMatrix. Preserve press feedback without motion through primary fill or an inset ring. Block repeated submission while preserving focus and legibility. Pair selection and errors with words or symbols.
3. Keep the information needed to identify an item and choose the next action together on narrow screens. The caller chooses what to show and in which order. Retain an identifiable scrolling table for column comparison. Label chart series and check state and focus contrast for each brand in both schemes.
4. Match data, locale, viewport, pointer, text scale and scheme for comparisons. Compare saved and draft themes on one code version. Capture versions from separate installs. Distinguish static loading from a delayed request. Record automated findings, visual differences and human approval separately.

## Composing controls

Choose the input that owns the accessible name, the layer that receives focus and the action that commits the value independently. Preserve drafts through failed saves. A change of record or permission can invalidate previously revealed content even when the displayed text is identical. Use the [composition guide](../docs/plans/independent-controls.ko.md) for the implementation map. Optional features, layouts and local styles remain product decisions.

## Attribute content at its actual scope

Attach an [AI Label](components/ai-label/spec.md) in words to the affected field, cell, passage or region. Keep status separate from authorship and actions. Stop generation signals on completion or cancellation. Distinguish a human edit from the original draft. Opening an explanation never accepts a suggestion. Preserve the edited value while a new candidate is pending. Product owners decide whether to restore, replace, approve or publish.

Use a local LayoutScope for optional medium control density and surface. Preserve explicit sizes and independent touch targets. Pair advisory text with the relevant control. Report real clipboard, upload and batch outcomes.

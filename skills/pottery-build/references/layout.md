# Grid and spacing choices

Start with the requested relationships. Choose a shared edge, how much space a child needs and which area changes width. Keep deliberate offsets and irregular arrangements. Native CSS and local compositions are available throughout.

- For aligned lines use Grid. Default viewport columns are 4/8/12. Set any supported count, e.g. 4/8/16, or pass CSS tracks. Grid with `container` uses the available panel width (1/2/12 by default, changes at 42rem and 56rem).
- Use GridItem `start` for a logical line, `span` for literal tracks or `"full"`, and `rowSpan` for height in rows. Use `subgrid` to continue the occupied columns through a wrapper. A nested Grid can choose a new rhythm. Keep source order readable across widths.
- Numeric `containerSpan` is a share of twelve rounded up. Six takes eight tracks on sixteen columns. For CSS-owned templates use explicit placement when the track count is unknown.
- For equal cells choose SimpleGrid `minChildWidth`. Its default auto-fill reserves empty columns. Use `repeat="auto-fit"` to share spare width when there are fewer items than columns.
- Place outer padding on Container or PageShell via `gutter`, sibling space on the parent via `gap`, `rowGap`, `columnGap` or PageShell `sectionGap`, and internal padding on the child. Combine these when the design calls for it. Check for accidental double insets.
- Space props accept `section` for layout.section-gap, `fluid-section` for viewport-based spacing.section, and CSS lengths where supported. A query container makes `clamp(0.5rem, 2cqi, 2rem)` follow local width. Switching breakpoints to container queries alone does not change viewport units.

## Dense groups and navigation

- Space a label with its value, a heading with its group and groups with their neighbors. Section accepts gap, rowGap and columnGap independently of outer spacing. Leave gaps unset for document flow. Use nested layouts, intentional offsets or local CSS when they fit.
- Native header and footer, or Section with as="header" or as="footer", stand alone. Group identity, navigation and actions by what people need together. Let useful content determine column widths and wrapping. A status strip and a site directory serve different purposes. Avoid reserving empty groups.
- Separate group headings from destinations with alignment, type or space. SidebarGroup accepts a heading node and labelClassName. Tree handles nested branches with independent disclosureSide, indent, rowClassName and expansionTrigger. Preserve one clear current location across shortcuts and branches.
- Use PageShell for its responsive panel when it fits. For custom layouts, useNavigationHandoff from navigation-handoff can connect a Sheet to a mounted wide navigation target. Hide that target with display:none while narrow. Pass the hook result to finalFocus. Keep selection outside both copies and return focus to a visible destination.

If a layout diverges, compare planned and computed columns, padding and measured child separation in Inspect. Extra tracks can come from start plus span. A gap difference can also come from margins or alignment. Preserve intentional differences.

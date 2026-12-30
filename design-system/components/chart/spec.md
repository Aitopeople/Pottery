# Chart

Compose Recharts plots with optional labels, controls, accessible values and linked views. Keep the plot independent of page layout and card styling.

## Caller decisions

Decide the question, series, units and accessible equivalent. Use Table when exact values are the primary task.

## Usage

- Use to show a trend or a comparison across a handful of series, such as orders per day.
- When people need exact values, use Table, or put a Table of the same data next to the chart. For a single number, use a Card with the figure; for one value against a range, use Meter or Progress.
- Start with chartColors or your own palette. Assign colors before filtering. Add direct labels, markers or line styles for distinctions without color.
- ChartContainer fills the available width at `height` (240px by default). Explicit `responsive` options override those defaults and accept the Recharts container ref, aspect, constraints, debounce, initialDimension and onResize. With `responsive={false}`, size the child directly. Pass one chart, siblings sharing dimensions, a fragment or conditional children. Use `unstyled` for all native styles or `unstyled={["axes", "grid", "tooltip"]}` with just the parts to skip and `keepPlot` to retain the graph beside its narrow-screen equivalent.

## Variants

- `LineChart` — compare changes over time and show gaps in a series → `ViewsAndDownloads`
- `BarChart` — compare the magnitude of values across categories → `Bars`
- `ComposedChart` — combine marks for related measures → `MixedMeasures`

### Native plot choices

Import one plot and the marks you need directly from `recharts`. Each preview uses the public Recharts API inside ChartContainer. The following examples are starting points.

| Plot | Examples |
| --- | --- |
| LineChart | ViewsAndDownloads, StepLine, LinkedTemperatures |
| BarChart | Bars, HorizontalGroups, SignedStack, PercentBars, RangeBars |
| AreaChart | DailyArea, StackedArea, PercentArea |
| ComposedChart | MixedMeasures, ForecastBand, LayeredMeasures |
| PieChart | LabelledPie, ShareBreakdown, HalfDonut, DoubleRing |
| ScatterChart | PointComparison, BubbleQuadrants |
| RadarChart | RadarProfiles |
| RadialBarChart | RadialProgress |
| FunnelChart | FunnelStages |
| Treemap | StorageTreemap |
| Sankey | FlowLinks |
| SunburstChart | SunburstLevels |

## Independent modules

Use `pottery add chart --with only:parts,flow,hierarchy` for calculations alone or `pottery add chart --with only:legend,tooltip` for independent UI. This opt-in prefix omits the engine on a new installation. It preserves existing features. A later regular chart install adds the engine under the same ownership. Check the dry run for local edits.

`pottery add chart` includes ChartContainer and chartColors from chart. Import chartSeries and chartValue from chart-series to share a definition between views. Give each numeric field a unique key and label. Optional color, dash, mark, unit and format describe how to read it. Format receives a finite number including zero. Missing values bypass formatting. Use a stable row ID separate from localized labels.

Install only what helps, e.g. `pottery add chart --with frame,legend,tooltip`. Modules live in the UI alias. The chart item installs Recharts. Install sparkline separately for small plots without a chart engine.

| Feature | Module | Use |
| --- | --- | --- |
| cursor | chart-cursor | Keep useChartCursor above a replaceable surface. Give it ordered, unique keys. Render its input props on a labelled range control, or compose current, select and move with custom controls and marks. |
| navigation | chart-navigation | Spread useChartNavigation(keys).item(key) on each of a group of buttons. It supplies a ref, a single tab stop, focus callbacks, arrows, Home and End. Keep Enter and Space on native click. Escape can invoke onBack. |
| motion | chart-motion | Pass a stable createChartMotion(notify) to AnimationControllerProvider. Each run has a local sequence number and an engine ID. Track scheduled, finished, cancelled and failed separately. |
| parts | chart-parts | chartPercent normalizes a complete nonnegative stack to 0–100. Unknown or zero totals produce missing shares. chartInterval returns ordered finite bounds or null. Use with range bars or an Area band. |
| flow | chart-flow | chartFlow(nodes, links) maps string IDs to Sankey indices. Duplicate IDs, unknown endpoints, negative or nonfinite weights and cycles throw. |
| hierarchy | chart-hierarchy | chartHierarchy(root) sums finite nonnegative leaves into new parent objects. Cycles and invalid values throw. Pass the root to SunburstChart or its children to Treemap with the matching dataKey. |
| frame | chart-frame | ChartFrame arranges optional heading, description, actions, legend and footer around arbitrary content. Side keys stack below the plot in narrow containers. Supply series, axisSummary and missingLabel for inspection. |
| legend | chart-legend | ChartLegend supports custom marks, optional values, orientation, highlighting and activation. A single well-labelled series rarely needs one. |
| values | chart-values | ChartValues reads a row using each series key or read accessor. Number pairs show an ordered interval with one unit. ChartValueList accepts formatted items with a unique key, label and value. |
| tooltip | chart-tooltip | ChartTooltip depends on values. Pass active, rows and the original payload. Use rowKey for a unique field when the records are copied. With activeIndex alone, use only plotted rows or supply the full rows and range with start and exclusive end. Use resolve for nested or multi-record payloads. Return null to use fallback. |
| scale-legend | chart-scale-legend | ChartScaleLegend pairs ordered stops with caller-defined marks, labels and an optional ramp. Use the same scale as the marks. |
| focus | chart-focus | useChartFocus separates temporary highlight from pinning. Each target has a key and optional series, axis and kind. The pin takes precedence until cleared. |
| multi | chart-multi | useChartMultiSelection toggles, replaces and clears keys. Filtered keys reappear when available. |
| drill | chart-drill | useChartDrill navigates a root by sibling IDs. Supply path and onChange for controlled navigation. Return focus to the previous branch after moving up. |
| scale | chart-scale | chartScale maps a numeric interval or a low, midpoint and high to ordered color stops. An odd number keeps a distinct midpoint. chartShare returns a fraction or null for an unavailable denominator. |
| visibility | chart-visibility | useChartVisibility tracks highlight independently from hiddenKeys. Choose toggle or isolate. Bind activate and highlight to the legend. |
| selection | chart-selection | useChartSelection shares a key across plots and tables. A filtered key stays dormant until restored or cleared. |
| range | chart-range | useChartRange accepts inclusive boundary keys. Slice ordered rows with start and exclusive end. zoom(2) halves the interval, pan(1) moves one row. Missing endpoints temporarily show the full extent. |
| state | chart-state | ChartState reserves space and accepts localized loading, empty, error and recovery content. |

Visibility, selection and range each accept a default, a controlled value and onChange. Share them only where coordination is intended. Give pointer selection an equivalent keyboard action and keep a visible way to reset.

For external data, handle transformation errors and empty or all-zero datasets before rendering a proportional layout. Preserve zero values in the accompanying text. Report the direction and units of flows, the level of each ring and the denominator of each percentage.

## Native composition and interaction

Use native imports for axes, layers, labels, error bars, overlays, animations, patterns and themes. NativeLayers combines a native legend, self-sizing LineChart, error bars, pattern and custom tooltip. ChartFrame accepts summary above the graph and detail below it. The dashboard reports declared and measured legend placement separately. Mark persistent custom values with data-chart-values. Detection only indicates the presence of information.

Use chartThreshold from chart-scale for nonuniform cuts. Each cut opens the next interval. LinkedBrush uses the inclusive brush props from useChartRange with the full dataset. Slice only dependent views with the exclusive end. Match unequal series on stable domain values. The drill examples replace a branch from the same source on both pointer and keyboard activation.

With Recharts 3.11, LineChart, AreaChart, ComposedChart and RadarChart use axis tooltips. BarChart and RadialBarChart also support item mode. The remaining six use item identity. Use public content props to distinguish matching labels across rings, paths, links or series. Navigation support varies. Offer the same values and actions in accessible controls where the native plot cannot reach them.

### Optional engine support

Install any of the three helpers without an engine via `pottery add chart --with only:cursor,navigation,motion`. Use just the names you need. The motion controller is an adapter for the public Recharts provider. Bring the provider from your existing engine when using it.

- PersistentCursor keeps a native range control outside the resizing subtree. When a key disappears, input is undefined until it returns or the caller selects another key. Give each plot its own cursor or share one by key. This controls the displayed record independently of native tooltip state. Use a single keyboard path for the same action.
- FolderMap and FolderRings resolve IDs within a parent and restore the parent button on return. FlowLinks includes source, destination and link keys. Distinguish parallel links by ID even when endpoints match. Keep focus separate from activation. Supply ordered reachable keys only.
- MotionUpdates observes a subtree with a stable provider value. Avoid creating a controller on every render. An interrupted run emits cancelled once, without manufacturing an engine end callback. A skipped transition may produce no run. Render data independently of motion. If using your own controller, retain it or put a separate provider around the plots to observe.

## Changes during interaction

- Selection, visibility, range and drill actions compose in call order. A controlled owner receives each requested value and owns the rendered result. Use replace or setRange for one notification. Filtering can temporarily hide a selected key.
- Keep the sizing owner stable when retaining engine state matters. Adding alternative content preserves the existing surface. Switching responsive to false replaces the subtree. Keep persistent selection outside it. The container attempts to return focus to the new surface when the previous one disappears.
- Use the middle of a category band for inverse lookup. Align the tooltip axisId with the corresponding axis. Use useCartesianChartLayout or usePolarChartLayout for the current coordinates.
- Use isAnimationActive="auto" to follow reduced motion and matchByDataKey for stable row identity. Interrupted transitions can have fewer end callbacks than starts. Commit application state separately from animation callbacks.
- FunnelStages passes data to FunnelChart. DoubleRing describes both periods at each category. BubbleQuadrants lets the legend isolate a series. Full values, keyboard controls and custom alternatives can also live outside a plot.

## Examples

- MixedMeasures pairs labelled axes with a shared tooltip. SignedStack places negative values below zero. Include zero for magnitude comparisons and label restricted trend ranges. Preserve elapsed time. Mark estimates explicitly.
- ShareBreakdown keeps tiny categories in a value list. PointComparison labels a target line. ActivityHeatmap uses an HTML table with readable values.
- LinkedTemperatures connects a plot and table by hour. Zoom changes the displayed rows. Hidden series retain their source values.

## Narrow screens

At the smallest plot width, reduce tick frequency or show the same values as text. With `alternative={{ label, content }}`, a disclosure offers exact values at every width. Below 14rem of plot space, the plot hides when an alternative was supplied unless keepPlot is set. Update the list or table from the same data whenever the selection changes. Preserve units and access without hover.

The caller supplies the content directly. A sentence can explain a small set. ChartValueList from chart-values pairs each label with one formatted value. For a reader comparing changes and totals across periods, pass a table with column headers and rows from the visible range. Derive cumulative figures before slicing when they include earlier periods. These choices add no dependency to ChartContainer.

## States

- `default` — a chart with data, axes and grid in token colors → `Bars`
- `ViewsAndDownloads` shares one set of monthly figures and labels across a solid line, a dashed line, the legend, the tooltip and the table. Zero remains a value. A missing download count leaves a gap and reads “No data”. Use the arrow keys to inspect a month.

## Accessibility

- Role: a `<figure>`; describe what the chart shows with `aria-label` ("요일별 주문 수").
- The plotted values are not exposed as text. Put the key numbers in the surrounding copy or a Table so screen-reader users get the same information.
- Use Tab to reach the values button and Enter or Space to toggle it. Closing leaves focus on the button.
- With the Recharts accessibility layer enabled, use arrow keys on a supported plot. Keep an alternative for input methods that intercept those keys.
- Focus: the chart surface shows a `color.focus` ring, 2px wide with a 2px offset, on `:focus-visible` only.
- Color: don't tell series apart by color alone; add a Legend or direct labels when there is more than one series.

## Spacing

No spacing tokens apply: the chart fills its container. Axis text is `text.label-sm` in `color.fg.subtle`; grid lines use `color.line.default`.

```pottery-rules
{}
```

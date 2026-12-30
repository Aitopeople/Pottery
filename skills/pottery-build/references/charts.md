# Charts and linked data

Start from the question and surrounding content. Keep the product's style. Choose any marks, library, placement or custom drawing that fits. A card, legend or toolbar is optional.

## Pick independent pieces

Check the installed engine version and public types. Import the chosen plot, marks, hooks or theme directly from `recharts`. Use one sizing owner. ChartContainer accepts a `responsive` options object for ResponsiveContainer or `responsive={false}` for fixed or self-sizing plots. Pass siblings or conditional children directly. Keep persistent selections outside a plot when changing sizing owners. Use `unstyled` or skip individual parts such as `unstyled={["tooltip"]}` for custom colors and `keepPlot` to retain the plot alongside its narrow alternative. These examples are starting points.

| Question | Starting points |
| --- | --- |
| How did it change? | LineChart for observed points or steps, AreaChart for magnitude or share, ComposedChart for layers. Distinguish observed values, projections and intervals. |
| How do groups differ? | BarChart for grouped, signed or floating marks. ScatterChart for x/y and optional size. Describe Z and reference lines. RadarChart for axes on a comparable scale. |
| What fraction or stage? | PieChart for slices or rings, RadialBarChart for separate amounts against a stated maximum, FunnelChart for stages with an explicit denominator. |
| What belongs together or moves? | Treemap for rectangles, SunburstChart for nested sectors, Sankey for weighted connections. Provide readable paths, values and a fallback for empty totals. |

For a new installation without the engine, use `pottery add chart --with only:parts,flow,hierarchy` for pure calculations or `--with only:legend,tooltip` for separate UI. Omit `only:` to include ChartContainer. Existing modules are retained. Import chartPercent (0–100) or chartInterval from chart-parts. Keep incomplete results missing. chartFlow from chart-flow resolves keys to Sankey indices. chartHierarchy from chart-hierarchy sums leaves. Handle invalid or empty inputs before rendering.

## Match data to interaction

ChartContainer renders the supplied `alternative.content` as given. Derive it from the same filtered records as the plot. A short sentence may be enough for a few values. For named pairs consider ChartValueList from chart-values when installed. For cross-row comparisons put a native table or Table with headers in the disclosure. Keep units, gaps and totals meaningful when the range changes. A cumulative total can retain its earlier history even when the visible window shrinks.

- Recharts 3.11 uses axis tooltips for line, area, composed and radar charts, and supports axis or item mode on bar and radial bar. Use item identity for pie, scatter, funnel, tree, flow and sunburst. Check the installed version for changes. For ChartTooltip prefer the original payload with rows and a unique rowKey, or resolve complex items from public content props. For index-only input pass the plotted rows or full rows plus range, with exclusive end. Include the series, period, path or link and units where needed. Never parse private index strings.
- Reuse standard Recharts labels, annotations, patterns and scales. ChartScaleLegend can share a size, threshold or color key with the plot. Keep summary and details inside ChartFrame or place them independently.
- For linked views use stable IDs, match the time domain explicitly, and keep hover, pinning, visibility and selection independent. Choose native synchronization or controlled state per interaction. A Brush uses inclusive indices. Apply a window only once. Provide an equivalent list, table or buttons for actions that require a pointer. Restore focus after returning from a branch.

- Use XAxis and YAxis and the coordinate-specific layout hooks. For a category band, invert its middle pixel. Align tooltip axisId with the active axis. Let animation follow reduced motion where appropriate. Use stable matching keys on reorder. Interrupted transitions may skip end callbacks, so commit changes independently.
- Give FunnelChart the data for arrow-key traversal. When keyboard focus reaches just one series, offer comparable values together or let a legend isolate each series. Provide text or controls for hierarchy and flow items the plot cannot reach. Check the affected interaction in context.

## Optional interaction support

Add only the helpers the interaction needs. For an existing engine, `pottery add chart --with only:cursor,navigation,motion` accepts any subset.

- To follow a record across remounts, keep useChartCursor above the sizing owner. Use stable keys and connect current to the visible mark or detail. Render input when present with a meaningful label and value text, or reuse an existing control.
- For grouped buttons, useChartNavigation supplies item(key) for roving focus. Keep activation on click. Connect Escape and parent focus restoration where relevant. Use separate keys for matching labels and parallel links.
- For transition feedback, createChartMotion can observe a Recharts AnimationControllerProvider subtree. Hold the controller stable. Track outcomes by run, including cancellation, and always update the source data even if motion never starts.

For a compact plot, start with `pottery add sparkline`. Add only useful features via `--with shape,marks,cursor`. The sparkline-shape module provides sparkShape for draw, sparkline-marks provides sparkMarks for overlay and sparkTrend for caller-defined colors. SparkCursor from sparkline-cursor adds inspection and selection to either plot. Pass bars for MiniBar. Match pointer and keyboard actions, label units, and keep important values visible outside a tooltip.

## Compose and check

- Check `pottery info chart --api --json` for exports, files and installed features. Use the existing Recharts surface in ChartContainer. Add only missing parts with `pottery add chart --with frame,legend,tooltip` or the required feature IDs. The tooltip brings values. Use `pottery add sparkline` for a small SVG Sparkline or MiniBar without Recharts. Give it a meaningful accessible name and a shared domain when comparing magnitudes.
- Define all numeric series once with chartSeries from chart-series. Keep stable data keys independent of translated labels. Reuse chartValue for legends, tooltip details and source values. Zero is a value. Show observation gaps and distinguish estimates.
- Keep essential context visible. Titles, timeframe, units, source and annotations belong near what they describe. Use direct labels when legible. A side legend can stack below a narrow plot. ChartFrame accepts optional slots. Custom layouts work too.
- Label each scale and keep zero visible for magnitude comparisons. Distinguish categories with names and marks. Use chartScale for ordered or diverging quantities and chartShare for fractions. Preserve very small categories in a list or table.
- Choose temporary emphasis, visibility, selection and range independently. Share row keys for linked plots and tables. Provide touch and keyboard actions for selection, navigation and reset. Keep a readable alternative for exact values. Use ChartState when loading or recovery needs reserved space.
- Inspect the changed example and affected consumers. Target real risks such as repeated labels, missing observations, small denominators or filtering a selection. Dashboard metadata is descriptive. Missing annotations, custom palettes and alternative compositions do not require a new verification gate.

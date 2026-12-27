# Chart

A wrapper that applies team tokens (color, type) to recharts charts.

## Caller decisions

Decide the question, series, units and accessible equivalent. Use Table when exact values are the primary task.

## Usage

- Use to show a trend or a comparison across a handful of series, such as orders per day.
- When people need exact values, use Table, or put a Table of the same data next to the chart. For a single number, use a Card with the figure; for one value against a range, use Meter or Progress.
- Use graphic tokens for series colors: take them from `chartColors` (`color.graphic.1` to `color.graphic.6`), in order. The first three stay apart under red-green color blindness; from the fourth on, add direct labels or different line styles. graphic is extendable, so products can change it without forking the chart.
- Pass one recharts chart as the only child; ChartContainer makes it fill the width at `height` (240px by default).

## Variants

None. Choose the recharts chart type (BarChart, LineChart, …) inside ChartContainer.

## Narrow screens

At the smallest plot width, reduce tick frequency or show the same values as text. With `alternative={{ label, content }}`, a disclosure offers exact values at every width. Below 14rem of plot space, the plot itself hides only when an alternative was supplied. Name the measure in the button and update the list or table from the same data whenever the selection changes. Keep the key takeaway visible when collapsed. Preserve units and access without hover.

## States

- `default` — a chart with data, axes and grid in token colors → `Bars`
- `ViewsAndDownloads` shares one set of monthly figures and labels across a solid line, a dashed line, the legend, the tooltip and the table. Zero remains a value. A missing download count leaves a gap and reads “No data”. Use the arrow keys to inspect a month.

## Accessibility

- Role: a `<figure>`; describe what the chart shows with `aria-label` ("요일별 주문 수").
- The plotted values are not exposed as text. Put the key numbers in the surrounding copy or a Table so screen-reader users get the same information.
- Use Tab to reach the values button and Enter or Space to toggle it. Closing leaves focus on the button.
- Keyboard: recharts' accessibility layer is on by default. The chart surface (`<svg role="application">`) is a tab stop; `←` and `→` move the tooltip between data points and `Enter` shows or hides it.
- Focus: the chart surface shows a `color.focus` ring, 2px wide with a 2px offset, on `:focus-visible` only.
- Color: don't tell series apart by color alone; add a Legend or direct labels when there is more than one series.

## Spacing

No spacing tokens apply: the chart fills its container. Axis text is `text.label-sm` in `color.fg.subtle`; grid lines use `color.line.default`.

```pottery-rules
{}
```

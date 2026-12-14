# Chart

A wrapper that applies team tokens (color, type) to recharts charts.

## Usage

- Use to show a trend or a comparison across a handful of series, such as orders per day.
- When people need exact values, use Table, or put a Table of the same data next to the chart. For a single number, use a Card with the figure; for one value against a range, use Meter or Progress.
- Use graphic tokens for series colors: take them from `chartColors` (`color.graphic.1` to `color.graphic.3`). graphic is extendable, so products can change it without forking the chart.
- Pass one recharts chart as the only child; ChartContainer makes it fill the width at `height` (240px by default).

## Variants

None. Choose the recharts chart type (BarChart, LineChart, …) inside ChartContainer.

## States

- `default` — a chart with data, axes and grid in token colors → `Bars`
- `SalesAndRefunds` shares one set of monthly figures and labels across a solid line, a dashed line, the legend, the tooltip and the table. Zero remains a value. A missing refund leaves a gap and reads “No data”. Use the arrow keys to inspect a month.

## Accessibility

- Role: a `<figure>`; describe what the chart shows with `aria-label` ("요일별 주문 수").
- The plotted values are not exposed as text. Put the key numbers in the surrounding copy or a Table so screen-reader users get the same information.
- Keyboard: recharts' accessibility layer is on by default. The chart surface (`<svg role="application">`) is a tab stop; `←` and `→` move the tooltip between data points and `Enter` shows or hides it.
- Focus: the chart surface shows a `color.focus` ring, 2px wide with a 2px offset, on `:focus-visible` only.
- Color: don't tell series apart by color alone; add a Legend or direct labels when there is more than one series.

## Spacing

No spacing tokens apply: the chart fills its container. Axis text is `text.label-sm` in `color.fg.subtle`; grid lines use `color.line.default`.

```pottery-rules
{}
```

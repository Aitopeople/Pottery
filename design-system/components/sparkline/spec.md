# Sparkline and MiniBar

Import either from `@/components/ui/sparkline`. These small inline SVGs need no chart engine. A Sparkline breaks the line at missing or non-finite values. MiniBar includes zero for both signs. Give both an accessible name with the values or an equivalent nearby summary.

## Caller decisions

Values follow display order. Supply a shared ascending `domain` for comparisons across rows. Values outside an explicit range are clamped. Omit the range for a local trend.

## Usage

Pair the plot with a value, unit or status in a row or a summary. A labeled list or Table can expose the same observations when readers need exact values.

## Variants

- `Sparkline` — connect consecutive observations with a line → `TrendWithGap`
- `MiniBar` — compare signed changes against zero → `SignedMiniBars`

## States

- `missing` — break the line and describe the gap separately from zero → `TrendWithGap`
- `selected` — keep the confirmed value visible while inspecting other points → `SelectableTrend`

## Narrow screens

Keep the current value and unit together. The plot can move to another line if it competes with a label.

## Accessibility

Use aria-label to identify the measure and time window. Keep a readable equivalent available without hover.

## Spacing

Width and height define the SVG box. Its aspect ratio is preserved. Set the gap between the plot and its surrounding content on the parent. The cursor label uses `spacing.xs` on each horizontal edge.

```pottery-rules
{}
```

## Independent options

Install individually or together with `pottery add sparkline --with shape,marks,cursor`. No feature imports Recharts. The base accepts color and custom draw and overlay functions that receive points, values, low, high and the y scale in a 102 × 32 viewBox.

- From sparkline-shape pass `draw={sparkShape({ curve: "smooth", area: true })}` to Sparkline. Choose linear, smooth or step. Areas close each run at the lower bound or the supplied baseline. Include the baseline in the domain when it carries meaning.
- From sparkline-marks pass `overlay={sparkMarks({ reference: 25, extrema: true, active })}` to either plot. A guide outside the visible domain is omitted. sparkTrend compares the first and last finite values and returns one of your up, down or flat colors. Include a number or direction in text.
- From sparkline-cursor wrap one plot in SparkCursor with the same values and a render function receiving the active source index. Pass bars for MiniBar. Provide aria-label and format(index, value). Pointer movement or arrow keys inspect valid values. Home and End jump to boundaries. Click, tap, Enter or Space call onSelect with the original index. Pass selected to persist it. Escape dismisses inspection. An empty series adds no focus stop.

SmoothArea and StepExtremes illustrate independent rendering layers. SelectableTrend and SelectableBars show the same cursor on two marks. Use Chart when you want axes, multiple series or a linked value table.

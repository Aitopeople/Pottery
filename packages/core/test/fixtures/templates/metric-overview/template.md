# Metric overview

How are we doing this period?

## Use when

- A sales or traffic dashboard with a handful of headline numbers

## Not for

- Comparing two periods side by side: start from `PageShell` alone
- Editing records: start from `record-list`

## Frame

`PageShell` at width `wide`, no filters row. A missing number shows a dash in its `Stat`.

## Parts

| Part | Required, optional or example | What it shows | Why |
| --- | --- | --- | --- |
| KpiStrip | required | Up to six headline numbers with their change | The answer to the question comes first |
| TrendChart | example | How one number moved | Replace it with the chart the brief asks for |

## Context

| Context | content.ts | Example here | Required |
| --- | --- | --- | --- |
| Metrics | `metrics` | revenue, refund rate | yes |
| Period | `period` | this month | no |

## Composition

- Numbers before charts: the chart explains a number, not the other way round.

## States

| State | Story |
| --- | --- |
| Default | `Default` |

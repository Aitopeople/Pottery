# Dashboard overview

Answers "how are we doing right now?": the headline numbers first, then the trend that explains them, then the detail to explore.

## Use when

- Someone opens the page to check how things stand: sales this month, sign-ups this week, today's tickets.
- A few measures together answer that question, each with its change from the period before.
- The numbers change with a small set of page-wide filters: a period, and at most one or two segments (channel, region, plan).

## Not for

- The account's plan, usage against its limits and invoices: `billing-page`.
| Request | Start from instead |
| --- | --- |
| How two segments or periods differ ("app vs web", "this November vs last") | `dashboard-comparison` |
| One metric explored in depth (its drivers, its distribution, cohorts) | No template: that metric's chart at full width, then its breakdowns as sections |
| One record's detail (an order, a customer, a campaign) | `detail-page` |
| A list people work through (orders to ship, tickets to answer) | `list-page`, or `queue-page` when each item moves on stage by stage |

## Frame

Keep metrics, trends and breakdowns on one surface. Make the header rule stronger than the row rules.

`PageShell` supplies these. Change them when the page's content asks for another layout.

- Width `default` (`container.2xl`), one column, no sidebar unless the product's navigation needs one.
- Header: a plain title and, under it, the period the page shows. A running period says so ("December to date").
- Filters row: the page-wide filters only, the period first.
- Sections are stacked with `layout.section-gap` between them, in this order: headline numbers, main trend, detail table.
- Loading keeps every section's place (`DashboardSkeleton`); an error replaces the sections with `LoadError` and keeps the filters; no data keeps the headline numbers (zeros and dashes) and replaces the chart and table with one `Empty`.

## Parts

| Part | Required, optional or example | What it shows | Why |
| --- | --- | --- | --- |
| `KpiStrip` | Required | Up to six headline numbers in a `StatGroup`, each with its change from the period before | It is the answer; a person who reads only this row should know how things stand |
| `TrendCard` | Required | The main measure over the period, one series, with a switch between measures inside the card | It explains the answer: how the period got to those numbers |
| `OverviewFilters` | Optional | The period, then one segment filter, as `Select`s in the filters row | Drop it when the page only ever shows one period; every filter here must change every section |
| `BreakdownTable` | Optional | The total spend split by campaign, with each row's change | The detail for people who want to explore; drop it when nobody acts on the split |
| `DashboardSkeleton` | Required | Placeholders in each section's size while the figures load | Nothing jumps when the data arrives |
| `LoadError` | Required | What failed, what to do, and Try again, in place of the sections | A failure has a next step; the filters stay so the person can change what they asked |

## Context

| Context | content.ts | Example here | Required |
| --- | --- | --- | --- |
| What the page measures, in the product's words | `title` | "Campaign performance" | Yes |
| The few headline numbers someone checks first, and which way is good news | `kpis` | Spend, signups, cost per signup, signup rate, unsubscribe rate (down is good) | Yes |
| The measures that move over time, each with its unit | `series` | Spend in won, signups as a count | Yes |
| The periods people pick, and what each is compared with | `periods` | This month to date against the same days of last month; last month; the last 90 days | Yes |
| The one segment people filter by: a channel, a region, a plan | `segment` | Acquisition channel (search, social media, video) | No |
| The groups the headline number splits into | `breakdown` | Six campaigns | No |
| Which number at zero means nothing happened, and what to say then | `empty` | No signups in the period | No |

## Composition

- **Adapt `content.ts`, not the parts.** The title, the periods, the measures and their units, the groups and the empty state are in `content.ts`, with the sample figures; the page and its parts only lay them out. `contentIn(f)` returns it in the reader's language; a product with one language can write plain strings. A measure the brief does not name is asked about or marked as an assumption, never kept from the example.

- **Answer, then explanation, then detail.** The headline numbers go first, the trend that explains them next, the table last. People stop reading as soon as they have their answer, so the answer is what they meet first.
- **Six headline numbers at most.** Past six nothing stands out, and the strip stops being an answer. Choose the measures someone acts on; move the rest to the table or another page.
- **No number twice near the top.** A number in the headline strip is not shown again by a card or a total row below it (the breakdown has no total row for this reason). A repeated number costs attention and, when the two disagree by rounding, trust.
- **A plain title.** Name what the page is about in the product's words ("Campaign performance", "Support tickets"), never "Overview" or "Dashboard": the title is how people find the page among their tabs and in search.
- **Labels as people say them.** "Cost per signup", "Unsubscribe rate", not `cpa` or "Unsubscribe ratio (%)". A label people have to decode slows down every reading of the page.
- **A running period says so.** When the period has not ended, the subtitle says "December to date" (and through which day). Otherwise a month that is a third over reads as a bad month.
- **Compare like with like.** A running period is compared with the same days of the period before ("vs the same days in November"), not with the whole of it; the comparison is named in each Stat's change.
- **A switch that changes one card lives in that card.** The measure switch changes only the chart, so it is in the chart's card. The filters row is for filters that change every section; a page-wide control that moves one card misleads.
- **No filter that changes nothing.** Each filter must change every section on the page. A filter that only some sections follow, or none, is removed or moved into the section it affects.
- When the card has less than 14rem of space for the chart, a list shows every value for the selected measure. This keeps labels and values together at larger text sizes.
- **Pick the chart by the question.** A trend over time is a line; a comparison between groups is bars side by side (`dashboard-comparison`); parts of a whole are a stacked bar or a table, rarely a pie. The overview's main chart answers a trend question, so it is a line.
- **One unit per axis.** Spend and signups never share an axis: two scales on one chart invite false readings of where the lines cross. Switch between measures instead, or use two charts.
- **Chart colors in order, at most what the theme has.** Series take `chartColors` from the first, in order, and a chart never needs more series than the theme has colors (six today). Name every series in a legend or the card's text, so color is never the only key.
- **Numbers as raw values.** Pass numbers to `Stat` with a `format`; write every other number, date and amount with `useFormat()`. A formatted string cannot be compared, re-formatted for another language or checked.

## States

| State | Story |
| --- | --- |
| Normal: this month so far, every channel, compared with the same days of last month | `Default` |
| Loading: every section holds its place | `Loading` |
| After picking another period in the filters row | `PeriodChanged` (flow) |
| While the figures for a new filter load | `PeriodChangePending` (flow) |
| After switching the chart to another measure | `ChartShowsSignups` (flow) |
| Loading failed, with Try again | `LoadFailed` |
| After trying again | `RetryAfterFailure` (flow) |
| No data: no signups in the period | `NoSignups` |
| Nothing to compare with: no period before, so no changes are shown | `NothingToCompare` |
| Big numbers: spend over a billion won | `BigNumbers` |

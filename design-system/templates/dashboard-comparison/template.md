# Dashboard comparison

Answers "how do A and B differ?" for two segments or two periods: both side by side in one chart, then the exact gaps.

## Use when

- The request names two things to set against each other: two channels, plans, regions or teams, or two periods ("this November vs last November").
- The difference is the point, more than either side's own numbers.
- Both sides are measured the same way and split into the same groups (categories, weeks, steps).

## Not for

| Request | Start from instead |
| --- | --- |
| A public pricing page that compares plans | No template, just the product's marketing layout |
| How things stand overall, with changes from the period before | `dashboard-overview` |
| One metric explored in depth (its drivers, its distribution, cohorts) | No template: that metric's chart at full width, then its breakdowns as sections |
| One record's detail (an order, a customer, a campaign) | `detail-page` |
| A list people work through (orders to ship, tickets to answer) | `list-page`, or `queue-page` when each item moves on stage by stage |
| More than three sides at once (every region, every plan) | `dashboard-overview` with the segment in its breakdown table, or no template and one chart of all sides |

## Frame

Group the measures, chart and table in one comparison with headings and space.

`PageShell` supplies these. Change them when the page's content asks for another layout.

- Width `default` (`container.2xl`), one column, no sidebar unless the product's navigation needs one.
- Header: a plain title and, under it, what is compared and over which period ("Website vs Mobile app · December to date").
- Filters row: the period first, then side A, then side B. A side cannot be picked twice.
- Sections are stacked with `layout.section-gap` between them, in this order: totals (when kept), the comparison chart, the gap table.
- Loading keeps every section's place (`DashboardSkeleton`, shared with `dashboard-overview`); an error replaces the sections with `LoadError` and keeps the filters; a side with no data replaces the sections with one `Empty` that names the side and offers another.

## Parts

| Part | Required, optional or example | What it shows | Why |
| --- | --- | --- | --- |
| `ComparisonFilters` | Required | The period, side A and side B, as `Select`s in the filters row | They define the question; a page without them is a different page |
| `ComparisonChart` | Required | Both sides in one chart, bars side by side per group, with a switch between measures inside the card | It is the answer: neighbouring bars are compared at a glance, two separate charts are not |
| `ComparisonKpis` | Optional | Side A's totals in a `StatGroup`, each with its gap to B and B's own total as the hint | Keep it when the gap in totals is itself the answer; it then goes first |
| `DifferenceTable` | Optional | Each group's value on both sides and the gap, largest gap first | The exact numbers behind the chart, for people who act on a specific group |
| `DashboardSkeleton` | Required | Placeholders in each section's size while the figures load (shared with `dashboard-overview`) | Nothing jumps when the data arrives |
| `LoadError` | Required | What failed, what to do, and Try again, in place of the sections (shared with `dashboard-overview`) | A failure has a next step; the filters stay so the person can change what they asked |

## Context

| Context | content.ts | Example here | Required |
| --- | --- | --- | --- |
| What is compared, in the product's words | `title` | "Project costs" | Yes |
| The segments or periods people set against each other | `sides` | Website, mobile app, help center | Yes |
| The measures both sides have, each with its unit | `measures` | Cost in won, tasks as a count | Yes |
| The periods people pick | `periods` | This month to date, last month, the last 90 days | Yes |
| The totals whose gap is itself the answer | `totals` | Cost, tasks, cost per task | No |
| The groups both sides split into, for the gap table | `gaps` | Six task categories | No |
| Which measure at zero leaves nothing to compare, and what to say then | `empty` | A project with no tasks in the period | No |

## Composition

- **Adapt `content.ts`, not the parts.** The title, the periods, the measures and their units, the groups and the empty state are in `content.ts`, with the sample figures; the page and its parts only lay them out. `contentIn(f)` returns it in the reader's language; a product with one language can write plain strings. A measure the brief does not name is asked about or marked as an assumption, never kept from the example.

- **Answer, then explanation, then detail.** The comparison chart answers the question; the gap table gives its exact numbers. When totals are kept, they go above the chart, because then the gap in totals is the answer and the chart explains where it comes from.
- **Both sides in one chart.** A and B sit side by side in each group of one chart, A first in the first chart color and B in the second. Two charts next to each other make the eye jump and hide differences in scale.
- **No number twice near the top.** The totals strip shows each side's total once (A as the value, B as the hint); the chart and the table show groups, never the totals again, and the table has no total row.
- **A plain title.** Name what is compared in the product's words ("Project costs"), never "Comparison" or "Dashboard". The subtitle names the two sides and the period.
- **Labels as people say them.** The sides keep the names people use ("Mobile app", not `ch_app`), and the gap says which way it goes: the table states "A minus B" once in its description, and each cell has a sign.
- **A running period says so.** When the period has not ended, the subtitle says "December to date". Comparing two periods, compare equal lengths: the same days of each month, never a running month with a whole one.
- **Neither side is good news.** A gap between segments is not a gain or a loss, so its change has no tone (`goodWhen="neutral"`). Comparing a period with the one before, the tone may come back.
- **A switch that changes one card lives in that card.** The measure switch changes only the chart, so it is in the chart's card. The table shows one measure and has no switch of its own; a second switch would only repeat the first.
- **No filter that changes nothing.** The period and both sides change every section. Another filter belongs here only if it does too; one that affects one card moves into that card.
- When the card has less than 14rem of space for the chart, a list shows every value for the selected measure. This keeps labels and values together at larger text sizes.
- **Pick the chart by the question.** Comparing groups across two sides is bars side by side. Comparing two trends over time is two lines in one chart; comparing parts of a whole is a stacked bar or a table. Bars run sideways when the group names are long.
- **One unit per axis.** Cost and tasks never share an axis; switch between measures instead. Both sides always share the axis, which is what makes them comparable.
- **Chart colors in order, two sides only.** A takes `chartColors[0]` and B `chartColors[1]`; the legend names both, so color is never the only key. More than three sides need another page (see Not for).
- **Numbers as raw values.** Pass numbers to `Stat` with a `format`; write every other number, date and amount with `useFormat()`. `Stat`'s `previous` holds side B here, and its change label says so ("vs Website").

## States

| State | Story |
| --- | --- |
| Normal: website vs mobile app, this month so far | `Default` |
| Loading: every section holds its place | `Loading` |
| After picking another side in the filters row | `SideChanged` (flow) |
| While the figures for a new filter load | `ChangePending` (flow) |
| After switching the chart to another measure | `ChartShowsTasks` (flow) |
| Loading failed, with Try again | `LoadFailed` |
| After trying again | `RetryAfterFailure` (flow) |
| Nothing to compare with: one side has no data in the period | `OneSideEmpty` |
| Big numbers: totals over a billion won | `BigNumbers` |

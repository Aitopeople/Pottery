# Data forms

Start here when choosing how to show data (`pottery-build` B11). Read the question first, then the shape of the data. This is a starting point, not an answer key: when another form shows the data more plainly, draw it from tokens (`pottery` P1).

A shop visitor comparing several prints may benefit from a persistent gallery and a shared size selector. Someone inspecting one print may need a large uninterrupted image with options on demand. A festival visitor planning a day may start with time, while someone choosing a venue may start with places. Retain a familiar arrangement where it serves the reader. These alternatives require no extra drafts or review.

| The data and the question | A form that fits | Made with |
| --- | --- | --- |
| Which values belong to one subject? | Labeled fields, including a group inside one field | DescriptionList and DescriptionItem, or a native description list |
| Who or what is in a group? | Keep each name with its count or action. Let whole items move to a new line | A list or Wrap around individual links or groups. Avatar and Badge can help with identity and status |
| Which range is selected? | Keep the selection visible as the underlying values change | ToggleGroup for pressed choices, Tabs for panels, ButtonGroup for independent commands |
| One number that is the answer | A large figure with a short sentence on what it means | Heading when the sentence is a title, otherwise a plain `p` with a display text class (`pottery` P4) |
| Several measures of similar weight | One row of figures | StatGroup |
| Change over time | A line, with a gap where data is missing | [Chart](charts.md), or Sparkline in a tight space |
| Items compared on one measure | Horizontal bars, sorted by size | Chart |
| Shares of one whole | One stacked bar with direct labels | Chart, or drawn |
| A value against a goal or limit | A filled track | Meter, or Progress for a task under way |
| Before and after for each item | Two dots joined by a line, on one scale | Drawn |
| When things pile up, by weekday and hour | A grid shaded by amount, with a key | A table or custom marks with chartScale |
| Exact values to look up, or rows to act on | A table | [Table](tables.md) with native parts, managed records or a typed TanStack instance |

## Combine only what helps

A credit line can read naturally as prose. For independently linked contributors, make each name and its count a single unit. For example, pass a Wrap of links to DescriptionItem. Put the gap between links on their parent. Pass an empty value when there are no contributors so the empty state can render. A local list, custom marks and intentional density are equally valid.

For a comparison, preserve the relationship across records. For instance, changing a period can update both a trend and a table of dates, changes and totals from one selection. If punctuation alone carries the row boundaries and the reader loses track, try grouping or aligning the values.

## Check the choice

- Say the answer in words beside the picture. If the sentence does not need the picture, leave the picture out.
- Two or three points rarely need a chart. Write the numbers.
- Two charts side by side on different scales invite a false comparison. Share the scale or separate them.
- A chart or a drawing gives the same values as text or a Table, and never tells series apart by color alone. The Chart spec has the details.
- In a drawing, positions and lengths come from the data in `style`. Sizes of marks come from spacing, written out: `size-(--spacing-md)`, `h-(--spacing-xl)`. Drift reports `size-md` and `h-xl`, because those names also belong to container widths.
- Try the real extremes: zero, one item, a missing period, one value far above the rest, long names.

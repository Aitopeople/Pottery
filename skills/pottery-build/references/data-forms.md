# Data forms

Start here when choosing how to show data (`pottery-build` B11). Read the question first, then the shape of the data. This is a starting point, not an answer key: when another form shows the data more plainly, draw it from tokens (`pottery` P1).

| The data and the question | A form that fits | Made with |
| --- | --- | --- |
| One number that is the answer | A large figure with a short sentence on what it means | Heading when the sentence is a title, otherwise a plain `p` with a display text class (`pottery` P4) |
| Several measures of similar weight | One row of figures | StatGroup |
| Change over time | A line, with a gap where data is missing | Chart |
| Items compared on one measure | Horizontal bars, sorted by size | Chart |
| Shares of one whole | One stacked bar with direct labels | Chart, or drawn |
| A value against a goal or limit | A filled track | Meter, or Progress for a task under way |
| Before and after for each item | Two dots joined by a line, on one scale | Drawn |
| When things pile up, by weekday and hour | A grid shaded by amount, with a key | Drawn |
| Exact values to look up, or rows to act on | A table | Table or DataTable |

## Check the choice

- Say the answer in words beside the picture. If the sentence does not need the picture, leave the picture out.
- Two or three points rarely need a chart. Write the numbers.
- Two charts side by side on different scales invite a false comparison. Share the scale or separate them.
- A chart or a drawing gives the same values as text or a Table, and never tells series apart by color alone. The Chart spec has the details.
- In a drawing, positions and lengths come from the data in `style`. Sizes of marks come from spacing, written out: `size-(--spacing-md)`, `h-(--spacing-xl)`. Drift reports `size-md` and `h-xl`, because those names also belong to container widths.
- Try the real extremes: zero, one item, a missing period, one value far above the rest, long names.

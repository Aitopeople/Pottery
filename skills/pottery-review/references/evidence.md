# Evidence for risky changes

For `pottery-review` R9 and R10. Use the parts that apply.

## Any claim

- Run the witness on the old source, or on a broken fixture labelled as one, and on the candidate. If the old defect also passes, the probe is wrong: record the gap and repair it.
- Tell apart a measured failure, a warning to look at, an interaction nobody tried and a decision for a person.
- A passing viewport check misses content outside its parent's padding, rounded edges and axis labels: look at those. Keep one deliberate scrolling case as a control.
- Report runtime failures, visual changes and approval separately. A total without a way to reproduce it is not evidence.

## Overlays and states

Look at a menu inside a dialog, the order Escape closes things, where focus returns, and loading, selected and pressed states without motion.

## Tables

- Compare cell insets and row heights for `auto` and `fixed` at each density with the same one-line data, and at container widths of 639 and 640px.
- Check header alignment, hover on rows that do nothing, and scrolling inside the table.

## Updates

Compare project files and the lock before and after, recovery included. A clean install says nothing about a second upgrade. Keep evidence from the product apart from isolated fixtures.

## Shaders

- Compare the requested and the rendered sample. Try a missing poster and a loop that ignores pause next to a valid scene.
- Check a real hit, the visible output and the submitted frame count separately, and live input and its cancellation too. Record direct focus apart from Tab.
- A simulated slow device says nothing about heat or battery.

# Evidence for risky changes

For `pottery-review` R9 and R10. Use the parts that apply.

## Any claim

- Read the deleted side of the change. Trace lost names, labels, keyboard paths, focus, motion preferences, text alternatives, wrapping, language direction and recovery instructions. Check equivalent native or translated replacements in context before reporting a loss.
- Compare the same task and environment. A previously working action that now fails is a regression. A new report needs evidence before attributing it to the edit. Keep unresolved older failures visible and report unverifiable history explicitly.
- A review request alone permits inspection of existing evidence. Keep project files and saved results intact. During an implementation reuse collected evidence and run only needed checks.

- Run the witness on the old source, or on a broken fixture labelled as one, and on the candidate. If the old defect also passes, the probe is wrong: record the gap and repair it.
- Tell apart a measured failure, a warning to look at, an interaction nobody tried and a decision for a person.
- A passing viewport check misses content outside its parent's padding, rounded edges and axis labels: look at those. Keep one deliberate scrolling case as a control.
- Report runtime failures, visual changes and approval separately. A total without a way to reproduce it is not evidence.

## Navigation and density

In the existing preview, can people distinguish identity, disclosure, destinations and current location? When a panel gives way to desktop navigation, notice where focus lands and whether that row is in view. Check layout → Icons and spacing compares the icon canvas, surface, control box and adjacent gaps. Focus a control to sample its center and four edges without activating it. Samples can suggest occlusion but cannot prove activation. A custom size or a target below 44px alone does not establish failure. Margins and alignment can change actual separation. Report a concrete collision, lost action or ambiguous relationship. Preserve intentional differences. No extra run or size quota follows from these observations.

## Repeated actions

When emphasis is in question, compare intended priority with the rows readers actually see. In the dashboard, Check layout → Button usage optionally shows rendered Pottery buttons in the current preview, including mounted rows outside the viewport. Compare row and list counts with the overall mix. CSS may add or remove borders independently of the declared variant. A rendered count is neither a count of source sites nor a styling target. An intentional choice, including unstyled artwork, needs no exception.

Look for a concrete cost such as a lost focus ring, ambiguous next action or selection hidden by competing boundaries. Use existing evidence. No additional run is required just to collect counts.

## Overlays and states

Look at a menu inside a dialog, the order Escape closes things, where focus returns, and loading, selected and pressed states without motion.

## Tables

- For changed table sizing compare affected densities and layouts with the same data. Use Layout Lab to find the relevant transition and try both sides (e.g. 639 and 640px for a 640px minimum). Confirm the measured container width after each change. Suggested viewport widths are estimates and inaccessible or complex queries can be missed.
- Check header alignment, hover on rows that do nothing, and scrolling inside the table.

## Updates

Compare project files and the lock before and after, recovery included. A clean install says nothing about a second upgrade. Keep evidence from the product apart from isolated fixtures.

## Shaders

- Compare the requested and the rendered sample. Try a missing poster and a loop that ignores pause next to a valid scene.
- Check a real hit, the visible output and the submitted frame count separately, and live input and its cancellation too. Record direct focus apart from Tab.
- A simulated slow device says nothing about heat or battery.

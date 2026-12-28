# Manual checks

For `pottery-a11y` A3, A5 and A14 to A16: what verify does not do for you.

## Keyboard

- For right-click and long-press actions, test the visible alternative with Tab and Enter. A path nobody tried is untested: say so.
- Check focus order in each language and engine a change affects, and visible focus after sorting and paging.
- Repeat one real task after an update and after a recovery.
- Report emulated input, operating system settings and assistive technology apart.

## Zoom and narrow windows

- Zoom the browser from 100% through 200%. At each step check access to the full content, including after a breakpoint. If a responsive style shrinks text, confirm users can still double its visible size by a supported method.
- Separately check reflow at 320 CSS px with normal text. Preserve intentional local scrolling for content that needs two dimensions.
- `browserZoom:2` samples layout at 110%, 125%, 150% and 175% before the flow. At 200% it runs the authored flow, layout and axe. Check intermediate interactions by hand. A missing zoom reading is a coverage gap.
- `textScale:2` changes the root font. Its stress observations, including 360×280 with Korean text, do not establish WCAG conformance or require a visual redesign.
- Check the last digit of a date and short button labels with a scrollbar taking its space.
- For a dense grid, record the measured exceptions to 44px and keep desktop density separate.

## Panels, sticky bars and scenes

- After each key, and after resizing an open panel, check that the focused control is between the sticky bars. Do not refocus it first, and do not let the test tool scroll for you.
- Escape closes one layer and returns to its opener or a logical successor. The page behind scrolls again.
- Try a dialog's close action under a sticky header. Check a Select's label and hint, and wrapped tabs by keyboard.
- Where scenes overlap, hit the visible link and the pause button halfway through. A click from code skips what lies on top.

## Tables

Live data announces a pause, a reconnection or a limit passed, not every change.

Name the scroll region and use `scope="row"` for row labels. At browser zoom up to 200% and separately by touch, numbers and controls stay reachable, and clipped text opens by keyboard.

## Media

Tab forward and back at 200% browser zoom and separately in a short window. When a reset button disappears, focus goes to the restored input or the next control that works.

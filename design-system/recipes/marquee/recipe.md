# Marquee

A logo rail that scrolls sideways on its own, for a marketing page's "trusted by" row. CSS keyframes on two
copies of the list; the motion base decides when it may play.

## How it works

Two identical lists sit side by side and each moves by its own width (`translate: -100%`; `100%` in
right-to-left text, through `:dir(rtl)`), so the copy takes the first list's place and the loop has no seam.
Each list is at least as wide as the rail and ends with the gap between its items. The second list is
`aria-hidden` and `inert`: a screen reader reads the items once and Tab reaches each link once.

The animation is paused unless `data-playing` is set. `usePlayback` sets it only while the rail is on screen,
the tab is visible, motion is not reduced and the pause toggle is off. It is also paused while a fine pointer
is over the rail or focus is inside it. The edge fade is a mask (alpha only).

## Props

| Prop | Values | Default | What it does |
| --- | --- | --- | --- |
| `children` | logos, names | | One `<li>` each. A logo is an `<img alt>` or an SVG with a `<title>` |
| `label` | text | | The list's accessible name: "Customers" |
| `seconds` | number | `40` | Seconds for one loop; higher is slower |
| `reverse` | boolean | `false` | Move toward the end of the line |
| `pauseControl` | boolean | `true` | Show the pause toggle (WCAG 2.2.2) |
| `pauseLabels` | `{ pause, play }` | en/ko | The toggle's name and paused tooltip |

## Behaviour

| Condition | What happens |
| --- | --- |
| Off screen, hidden tab, toggle pressed | Paused on its current frame |
| Fine pointer over it, focus inside it | Paused |
| Focus on an item (a logo link) | Stopped and laid out flat, so the focused item is in view |
| Reduced motion | One static list that wraps; no copy, no fade, no toggle |
| Server and hydration render | The static list; the rail starts once it is seen |
| Right-to-left text | Moves the other way: `reverse` means toward the line's end in either direction |

## Keyboard

`Tab` reaches the pause toggle (and each item once, when the items are links). `Enter` or `Space` flips the
toggle; `aria-pressed` carries the state.

## Use it

- For one row of customer or partner logos on a landing page.

## When not to use

- For content people need to read or act on: news, prices, announcements, navigation. Moving text is hard to
  read and easy to miss.
- On app screens, or more than once in a viewport: it is a heavy, looping recipe (`weight: heavy`).
- With `pauseControl={false}`, unless the page already offers one control that stops all motion.

## Metadata

`surface: marketing`, `weight: heavy`, `loops: true`, `needs: []`.

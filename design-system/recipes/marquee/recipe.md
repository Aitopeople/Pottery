# Marquee

A marketing rail for logos and names. Decorative items may move. Interactive items always use one stationary, wrapping list.

## How it works

Start with a single list. Check rendered descendants for links and controls, including custom components and late arrivals. If any are present, keep this list in place with no fade, copy or pause toggle. A press and its release then land on the same element.

Only decorative lists loop. Two identical lists move by their own width, reversing direction for right-to-left text. The copy is `aria-hidden` and `inert`.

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
| A link or control in the list | One stationary list before the first interaction. Each action has a single tab stop |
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

# Route transition

When the reader moves to another page of the app, the old page fades out and the new one fades in, rising a
few pixels, and focus moves to the new page's heading. Built on the browser's View Transitions, through React
19.3's `<ViewTransition>`, with a helper for older React and for page changes outside React.

## How it works

`<RouteTransition routeKey>` goes in the layout, around the route's content. It renders React's
`<ViewTransition>` keyed by the route, with `enter="pottery-route-in"`, `exit="pottery-route-out"` and
`default="none"`, around one `div`. When the key changes inside a transition, React takes the snapshot, swaps
the page and animates the two view-transition classes; nothing else on the screen takes part.

- **Only in a transition.** React runs view transitions for updates in `startTransition`, Actions, `useDeferredValue`
  and Suspense reveals. Routers that use React transitions (React Router on React 19.3, Next.js App Router) need
  nothing more. A plain `setState` or `flushSync` changes the page at once.
- **The motion.** The old page fades out in `duration-fast`; the new one fades in and rises
  `--motion-offset-enter` (4px) in `duration-normal`, both `ease-out`. Leaving is shorter than entering (M3),
  and the whole transition stays under `duration-slow`, since the page does not take input while it runs.
- **Reduced motion.** React does not turn view transitions off for it. The rise is the `--motion-offset-enter`
  token, which is 0 under reduced motion, so a cross-fade is left: opacity is not movement (M6). The
  pseudo-elements (`::view-transition-*`) inherit from `<html>` only, so `data-motion="reduce"` counts here
  only on `<html>`. The system setting always counts.
- **Focus.** After a route change, in a layout effect, focus moves to the new page's `h1` (or `focus`), with
  `preventScroll`: scroll restoration is the router's. An element that is not focusable gets
  `tabindex="-1"` and `data-route-focus`, which hides its focus ring: it marks where the page starts, it is not a
  control. A link or button you name keeps its ring. With no match, the page frame takes focus. The first
  render leaves focus alone.
- **CSS.** Two keyframes and two rules in one `<style>` that React hoists into `<head>` once.

### React before 19.3

`routeTransition(update, { types, focus })` runs `update` (a state change, a router call) inside
`document.startViewTransition`, committed at once with `flushSync`. It sets `data-pottery-route-transition` on
`<html>` while it runs, which scopes the same fade and rise to the whole page (`::view-transition-*(root)`),
and adds the CSS to `<head>` when no `<RouteTransition>` has. Focus moves to `main h1` (else `main`) as soon
as the DOM has changed (`updateCallbackDone`). Without View Transitions it updates and moves focus. The
promise resolves when the transition finishes or is skipped.

## Props

| Part | Prop | Values | Default | What it does |
| --- | --- | --- | --- | --- |
| `RouteTransition` | `routeKey` | string | | The current route. A new key is a new page |
| | `focus` | selector, `(page) => element` | `h1` | Where focus goes after a route change |
| | `className`, … | | | Everything a `div` takes; the frame is a block |
| `routeTransition()` | `update` | function | | The change of page |
| | `types` | strings | `[]` | View transition types, for `:active-view-transition-type()` |
| | `focus` | selector, function | `main h1`, else `main` | Where focus goes |

## Behaviour

| Condition | What happens |
| --- | --- |
| First render, server render | The page, still; focus stays where it is |
| Route changes in a transition | Old page fades out, new page fades in and rises; focus moves to its heading |
| Route changes outside a transition | The new page at once; focus moves |
| Reduced motion (system, or `data-motion="reduce"` on `<html>`) | Cross-fade only |
| No View Transitions (older engines) | The new page at once; focus moves |
| Back and forward buttons | Usually not animated: `popstate` must finish synchronously. Focus still moves |

## Use it

- Once, in the layout around the route outlet of an app or a multi-page marketing site.
- With your router's transitions: React Router `<ViewTransition>` mode, Next.js App Router links.

## When not to use

- Inside a page, for tabs, filters, sorting or pagination: those are state changes, not new pages, and
  moving focus away from the control is wrong there.
- Together with React Router's legacy `viewTransition` prop or `useViewTransitionState`: mixing the two
  breaks both animations.
- With a second, longer animation of the same page (a Motion `AnimatePresence` around the outlet).
- To slow navigation down: the transition must not exceed `duration-slow`, and nothing waits for it.

## Metadata

`surface: app`, `weight: light`, `loops: false`, `needs: []`. Needs React 19.3 for `<RouteTransition>`;
`routeTransition()` works with any React.

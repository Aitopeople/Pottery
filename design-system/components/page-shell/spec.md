# Page shell

With an @container ancestor, respondTo="container" sizes navigation, gutters and layout by the local width at 42rem and 56rem.

Use classNames to style main, header, actions, filters, content and sidebar independently.

AppSurface isolates an existing shell with a sticky header. Keep body portals outside it and test the topmost dialog control and focus return.

PageShell provides a main landmark, responsive content width, gutters and section spacing. It can also place navigation beside the content and move it into a panel on smaller screens. On widening, focus returns to a visible current destination, a link or the wide wrapper. Escape while narrow returns focus to the menu. For independent navigation use useNavigationHandoff from the navigation-handoff module. When a logo resembles the collapse icon, group the brand with identity and place the toggle by the area it controls. A site header or footer can live outside this main landmark. It is one layout among many, not the starting point of a page: a page may just as well be its own `<main>` with sections laid out in grid and flex.

## Usage

Add `--with space` for useHeaderSpace. Put its ref on the measured title or command region. width, clippedX and clippedY describe that node without moving content. Use an independent measurement target if changing the layout would change the reading. Keep an expanded state under user control.

`separateHeader={false}` leaves the gap above content to the caller. `sectionGap` continues to space content. Use `closeOnNavigate={false}` or a link predicate to keep local navigation open while changing a subview.

- Use it when what it does fits the page: centred content under a heading, or navigation that folds into a panel. When the page leads with a picture, a map, a player, a conversation or a text, lay it out directly.
- If the host already provides a `<main>`, use a Container or arrange sections directly.
- Use `width` for the space the content needs. Override the cap with responsive `maxWidth`. A shared `gutter` accepts automatic padding, tokens and CSS lengths for the header, filters and body. Full width omits automatic body padding. A supplied body gutter still applies.
- `sectionGap` sets the gap between direct content children independently of header and filter spacing. The default is `section` (layout.section-gap). Choose `fluid-section` (spacing.section) for a viewport-based rhythm or pass a CSS length. Use `spacing="none"` to remove page defaults. An explicit sectionGap still applies. See ContentRhythm.
- Keep one page heading. Pass `title` to render an `<h1>` in the built-in header, or supply that heading in the body when its position or structure is part of the content.

## Caller decisions

- Choose the order and content of `children`. Each header part is optional. Supply `description`, `actions` and `filters` independently, or compose controls in the body where they apply.
- Supply the navigation as `sidebar` and localize its controls with `labels`. Choose the width independently of the sidebar and filters.
- Split, asymmetric and full-window layouts are the caller's: put a grid in `children`, with an `<aside>` or `<footer>` where the page needs one.

## Variants

- `width-default` — `width="default"`: content up to `container.2xl` (86rem), centred. For content that uses a wide window, such as tables beside summaries → `WidthDefault`
- `width-md` — `width="md"` keeps search results and stepped forms in one `container.md` column → `WidthMd`
- `width-lg` — `width="lg"` limits pages with adjacent descriptions and fields to `container.lg` → `WidthLg`
- `width-wide` — `width="wide"`: no max width, gutters kept. For wide tables and boards → `WidthWide`
- `width-full` — `width="full"`: content edge to edge, with no gutters (a map, a full-bleed table); the header and filters keep theirs → `WidthFull`
- `width-narrow` — `width="narrow"` centres header and content in `container.sm` (40rem) → `WidthNarrow`
- `spacing-none` — `spacing="none"`: no page top, bottom or section spacing. With `width="full"` and `className="h-dvh"` the content fills the window and scrolls inside itself, and the shell keeps the landmark and the navigation → `SpacingNone`
- `with-sidebar` — `sidebar`: the navigation in a column beside the content from `lg` up, and behind a menu button below `lg` → `WithSidebar`

## States

- `default` — one column: header with title, description and actions, then the sections → `Default`
- `custom-heading` — the caller places its own heading after a label, with no built-in header or extra gap → `CustomHeading`
- `with-filters` — one row of filters under the header, wrapping onto more lines when narrow → `WithFilters`
- `long-title` — a title of a full line or more wraps; the actions stay beside it while both fit, then move under it → `LongTitle`
- `many-actions` — four actions wrap among themselves under the title instead of pushing the page sideways → `ManyActions`
- The narrow navigation panel opens only after a press on the menu button, which exists only below `lg`; its keyboard behaviour is covered by `page-shell.test.tsx`, so it has no story.

## Narrow screens

- When this page owns document scrolling, `scrollbarGutter="stable"` reserves the classic scrollbar track. Use `"both-edges"` for symmetric centering. Omit in embeds or when the host already owns the gutter.
- Below `lg` (`breakpoint.lg`, 64rem) the sidebar is not shown beside the content. A ghost menu Button sits at the top and opens the same sidebar in a Sheet from the inline start edge (right in RTL), full height, at the sidebar's own width. Following a link in it, its close button, `Escape` or a press on the backdrop closes it, and so does widening the window to `lg`.
- Why `lg` and not `md`: Sidebar is shown expanded from `lg` (its spec), and at `md` a 15rem column would leave the content about 33rem.
- The title moves below the menu button when the remaining line is narrower than 12rem, including at larger text sizes. Actions and long words wrap within the available width.
- Gutters are `layout.gutter-narrow` below `lg` and `layout.gutter` from `lg`.
- `width="narrow"` keeps the same gutters, so below `container.sm` the column is the window less the gutters, as at any other width.
- At 360px nothing in the frame scrolls sideways. Content that is wider by nature (a table with many columns) scrolls inside its own container, never the page.

## Accessibility

- PageShell renders one `<main>`. A supplied `title` renders in its header. With a custom heading, check the page still has one `<h1>`. Navigation keeps its own landmark.
- Start each section with an `<h2>`, or name it with `aria-labelledby`, so heading and landmark navigation reach it.
- Keyboard: from `lg` up, `Tab` goes through the sidebar first, then the header actions, the filters and the content. Below `lg`, the menu button comes first; `Enter` or `Space` opens the panel, focus moves into it, `Tab` and `Shift+Tab` stay inside, and `Escape` closes it.
- Focus: the menu and close buttons show the Button focus ring (`color.focus`). When the panel closes, focus returns to the menu button.
- Name: the menu button is named "Open navigation" (`aria-haspopup="dialog"`, `aria-expanded`), the panel "Navigation" (a visually hidden SheetTitle) and its close button "Close navigation". The icons are decorative (`aria-hidden`).
- Built-in text: English or Korean, by the PotteryProvider's or the page's language ("Open navigation", "Navigation", "Close navigation"). Pass `labels` with only the entries to change.

## Spacing

- The page has `layout.page-top` above the header and `layout.content-bottom` below the content; below `md` the top is `spacing.md`. With `spacing="none"` these and the section gaps are gone, and a header, if there is one, has `spacing.sm` above and below.
- Gutters: `layout.gutter-narrow` below `lg`, `layout.gutter` from `lg`. The header and filters always have them; the content has them except at `width="full"`.
- Max width: `container.2xl` at `width="default"`, `container.md` at `md`, `container.lg` at `lg` and `container.sm` at `width="narrow"`, centred, gutters included; none at `wide` and `full`.
- Header: `spacing.md` between the title and the actions, `spacing.2xs` between the title and the description, `spacing.xs` between the menu button and the title and between actions. The title is `text.page-title` semibold in `color.fg.default`; the description `text.body-sm` in `color.fg.subtle`.
- The filters row sits `spacing.lg` under the header, with `spacing.sm` between filters; below `md`, `spacing.md` and `spacing.xs`.
- The content starts `layout.section-gap` under the header (or the filters), `spacing.md` below `md`, with `layout.section-gap` between sections. A Section child drops its own page-level padding here, because PageShell owns that space.
- The narrow panel is a Sheet at the inline start edge; the sidebar fills it edge to edge, and the close button sits `spacing.xs` from its top and end.

```pottery-rules
{
  "PageShell": { "padding": "layout.gutter", "gap": "layout.section-gap" }
}
```

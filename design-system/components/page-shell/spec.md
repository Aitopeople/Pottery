# Page shell

The frame a page starts from: a header with the page's one heading, its description and actions; one row of page-wide filters; the content width, the gutters and the space between sections; and the navigation beside it.

## Usage

- Start every page from it, whether the page comes from a page template or is composed by hand. Pass the page's sections as children.
- Pass content, never layout: no margin, padding or width classes on PageShell or between its sections. A page that needs another frame changes this component, which Drift reports (`modified-component`).
- `filters` is for filters that change the whole page (search, status, period). Filters for one table go in that table's toolbar, inside its section.
- `actions` holds the page's own actions, with the primary one last. Actions on one record go with the record (a row's menu, a card's footer).
- `sidebar` is the product's navigation, usually a Sidebar. Don't pass page content there; for one item's details beside a list, use Sheet.
- A page that is one short form with nothing beside it (sign in, reset a password) uses `width="narrow"`. A narrow page passes no `sidebar` and no `filters`: it has no navigation to show and nothing to filter.
- There is no slot for a logo. A page passes content only; the logo, the background and the viewport belong to the product's layout around PageShell.
- Don't nest PageShells, and don't put one inside a Dialog, Sheet or Drawer: it renders the page's `<h1>` and `<main>`.

## Variants

- `width-default` — `width="default"`: content up to `container.2xl` (86rem), centred. Fits most pages → `WidthDefault`
- `width-md` — `width="md"` keeps search results and stepped forms in one `container.md` column → `WidthMd`
- `width-lg` — `width="lg"` limits pages with adjacent descriptions and fields to `container.lg` → `WidthLg`
- `width-wide` — `width="wide"`: no max width, gutters kept. For wide tables and boards → `WidthWide`
- `width-full` — `width="full"`: content edge to edge, with no gutters (a map, a full-bleed table); the header and filters keep theirs → `WidthFull`
- `width-narrow` — `width="narrow"`: the header and the content share one centred column of `container.sm` (40rem). For a page that is one short form; not used with `sidebar` or `filters` → `WidthNarrow`
- `with-sidebar` — `sidebar`: the navigation in a column beside the content from `lg` up, and behind a menu button below `lg` → `WithSidebar`

## States

- `default` — one column: header with title, description and actions, then the sections → `Default`
- `with-filters` — one row of filters under the header, wrapping onto more lines when narrow → `WithFilters`
- `long-title` — a title of a full line or more wraps; the actions stay beside it while both fit, then move under it → `LongTitle`
- `many-actions` — four actions wrap among themselves under the title instead of pushing the page sideways → `ManyActions`
- The narrow navigation panel opens only after a press on the menu button, which exists only below `lg`; its keyboard behaviour is covered by `page-shell.test.tsx`, so it has no story.

## Narrow screens

- Below `lg` (`breakpoint.lg`, 64rem) the sidebar is not shown beside the content. A ghost menu Button sits before the title and opens the same sidebar in a Sheet from the left, full height, at the sidebar's own width. Following a link in it, its close button, `Escape` or a press on the backdrop closes it, and so does widening the window to `lg`.
- Why `lg` and not `md`: Sidebar is shown expanded from `lg` (its spec), and at `md` a 15rem column would leave the content about 33rem.
- The title takes at least 16rem and grows; the actions stay on its line while both fit, then wrap under it, start-aligned, and wrap among themselves. Long words in the title and description break instead of overflowing.
- Gutters are `layout.gutter-narrow` below `lg` and `layout.gutter` from `lg`.
- `width="narrow"` keeps the same gutters, so below `container.sm` the column is the window less the gutters, as at any other width.
- At 360px nothing in the frame scrolls sideways. Content that is wider by nature (a table with many columns) scrolls inside its own container, never the page.

## Accessibility

- Role: the title is the page's only `<h1>`, in a `<header>` inside `<main>` (so it is not a site banner). The sidebar column keeps its own landmark (Sidebar is an `<aside>` with a `<nav>` inside). Don't wrap PageShell in another `<main>`.
- Start each section with an `<h2>`, or name it with `aria-labelledby`, so heading and landmark navigation reach it.
- Keyboard: from `lg` up, `Tab` goes through the sidebar first, then the header actions, the filters and the content. Below `lg`, the menu button comes first; `Enter` or `Space` opens the panel, focus moves into it, `Tab` and `Shift+Tab` stay inside, and `Escape` closes it.
- Focus: the menu and close buttons show the Button focus ring (`color.focus`). When the panel closes, focus returns to the menu button.
- Name: the menu button is named "Open navigation" (`aria-haspopup="dialog"`, `aria-expanded`), the panel "Navigation" (a visually hidden SheetTitle) and its close button "Close navigation". The icons are decorative (`aria-hidden`).
- Built-in text: English by default; pass `labels` with only the entries to change, e.g. `labels={{ menu: "메뉴 열기", navigation: "메뉴", close: "메뉴 닫기" }}`.

## Spacing

- The page has `layout.page-top` above the header and `layout.content-bottom` below the content.
- Gutters: `layout.gutter-narrow` below `lg`, `layout.gutter` from `lg`. The header and filters always have them; the content has them except at `width="full"`.
- Max width: `container.2xl` at `width="default"`, `container.md` at `md`, `container.lg` at `lg` and `container.sm` at `width="narrow"`, centred, gutters included; none at `wide` and `full`.
- Header: `spacing.md` between the title and the actions, `spacing.2xs` between the title and the description, `spacing.xs` between the menu button and the title and between actions. The title is `text.page-title` semibold in `color.fg.default`; the description `text.body-sm` in `color.fg.subtle`.
- The filters row sits `spacing.lg` under the header, with `spacing.sm` between filters.
- The content starts `layout.section-gap` under the header (or the filters), with `layout.section-gap` between sections. A Section child drops its own page-level padding here, because PageShell owns that space.
- The narrow panel is a left Sheet; the sidebar fills it edge to edge, and the close button sits `spacing.xs` from its top and end.

```pottery-rules
{
  "PageShell": { "padding": "layout.gutter", "gap": "layout.section-gap" }
}
```

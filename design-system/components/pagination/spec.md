# Pagination

Use PaginationLinks with href for shareable pages. Forward all anchor props from renderLink. Use Pagination with onPageChange for transient results.

Moves between pages of a long table or list: Previous, five page numbers around the current page, a "3 / 12" summary and Next.

## Caller decisions

Choose page size, navigation labels and the source of page state. Set `pending` during requests to keep focus and prevent repeat requests. `visiblePages` defaults to 5. Zero keeps Previous, the summary and Next. → `Pending`, `Summary`

## Usage

In Pagination omit pageCount and supply hasNext for open-ended results. hasPrevious and summary are independent. Forward and back still request logical page numbers. Map these to cursors in the application. PaginationLinks retains its known-total contract. Add `--with controls` for PageSize and PageJump. Choose the page after changing size and the scope for requests. Enter requests a valid jump.

- Place it near the Table or list it controls, wherever readers can find it between pages.
- Keep the page in your own state: Pagination is controlled through `page`, `pageCount` and `onPageChange`.
- Don't use it for steps in a flow: use Stepper. Don't use it to switch views of the same content: use Tabs.
- For a feed that keeps growing, a "Load more" Button under the list is simpler than page numbers.

## Variants

Pagination fills the width of its row and aligns its buttons to the end. The layout follows that width: below container `sm` the page numbers are hidden and only Previous · 3 / 12 · Next is shown; from `sm` up the numbers return.

## Narrow screens

Keep previous, current and next reachable. Test first, middle and last pages with the longest count and after filtering down to one page.

## States

- `default` — the current page (`aria-current="page"`) is tinted with `color.primary.subtle` and set in `color.primary.fg` → `Default`
- `first-page` — on page 1, Previous is disabled (`aria-disabled`) but stays focusable → `FirstPage`
- `last-page` — on the last page, Next is disabled (`aria-disabled`) but stays focusable → `LastPage`
- `few-pages` — five pages or fewer: every page number shows → `FewPages`
- `no-pages` — `pageCount` is 0: no position shows, and Previous and Next are both disabled → `NoPages`
- Hover tints a button with `color.surface.muted` (ghost Button); it is a pointer interaction, so it has no story.

## Accessibility

- Role: a `<nav>` landmark named "Pagination" by default, holding ghost Buttons (native `<button>`). The current page has `aria-current="page"`.
- Keyboard: `Tab` moves through Previous, the page numbers and Next in order. `Enter` and `Space` go to that page. A disabled Previous or Next stays in the Tab order and does nothing when pressed.
- Focus: the Button focus ring (`color.focus`). Focus stays on the button that was pressed while the page changes. Pressing Next onto the last page (or Previous onto page 1) disables that button but keeps it focusable (`focusableWhenDisabled`, as in Carousel), so focus stays on it.
- Name: Previous and Next are named "Previous page" and "Next page" by default; each page button is named by its number. If a screen has two paginations, tell them apart by the region around them.
- Built-in text: English or Korean, by the PotteryProvider's or the page's language ("Pagination", "Previous", "Next", "Previous page", "Next page"). Pass `labels` with only the entries to change.
- The "3 / 12" summary is a polite live region, so a page change is announced. Announce the new results elsewhere if they load asynchronously.

## Spacing

- `spacing.2xs` between the buttons.
- Buttons are ghost Buttons at `sm` size: minimum height `spacing.control-sm`.
- The summary has `spacing.xs` horizontal padding.
- Page number buttons keep Button's `sm` padding and are at least 2.25rem wide.

```pottery-rules
{
  "Pagination": { "gap": "spacing.2xs" }
}
```

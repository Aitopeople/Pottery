# Tables, boards and moves

For `pottery-build` B13.

## Tables

- Keep the caller's fields, column order, alignment and sort direction. Pair each header's alignment with its values.
- For paging start with DataTable, `layout="fixed"` and column sizing. Begin with single-line strings and a disclosure for detail; keep essential values and actions in view.
- Set density apart from layout. Use `inset` inside a flush card, `outlined` for a table on its own, `quiet` for an unshaded header, and give each edge one owner.
- Looking something up: the key fact and its action stay together at 360px. Comparing: the values stay aligned and within reach. Keep a sign and a unit with their number, and the full value available.
- Row hover is for rows that lead somewhere, not for headings or rows whose only link is a cell.

## Filters, totals and paging

- PaginationLinks for pages with a URL, Pagination for local state. Reload and Back keep a linked list's place; a transient search resets its page when the query changes.
- Reconcile totals with the filtered set before paging, and tell a page subtotal from a total. Check a change, no results and a reset.
- Clearing a search gives focus back to its field.

## Moving items

- Pair DragDrop with Droppable or Sortable: a still preview of one item, a grip for touch, and the same move in a menu or by keyboard.
- Check cancelling, two moves in a row and a failed save.

## Editing

- Keep the active record when others change, keep the draft when a save fails, and update the right record when it succeeds. Resume at the saved step without storing secrets.
- For an open-ended reason, require text when the custom entry is chosen, and carry that text through confirmation and submission.

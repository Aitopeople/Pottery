# Pagination

Place at the bottom right of a table. Mark the current page with `aria-current="page"`.

In narrow containers (below container sm), page numbers are hidden and only Previous · 3 / 12 · Next is shown.

Built-in text is English. To show it in another language, pass `labels` with only the entries to change, for example `labels={{ navigation: "페이지 이동", previous: "이전", next: "다음", previousPage: "이전 페이지", nextPage: "다음 페이지" }}`.

```pottery-rules
{
  "Pagination": { "gap": "spacing.2xs" }
}
```

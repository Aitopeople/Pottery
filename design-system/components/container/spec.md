# Container

Sets the maximum width and horizontal padding of page content. The default is `container.2xl`. Limit forms, detail views and prose to `md` for readable line length.

Horizontal padding follows the page gutter tokens: `layout.gutter-narrow` below 1024px, `layout.gutter` at 1024px and above. To change the gutter, change these two tokens in the theme rather than adding padding classes to Container.

```pottery-rules
{
  "Container": { "padding": "spacing.md" }
}
```

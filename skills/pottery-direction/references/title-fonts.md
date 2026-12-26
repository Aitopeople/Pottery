# Fonts of a page

For a page that gets a title face of its own (`pottery-direction` D8). The body font is the page's choice too: keep the product's where it suits the title, choose another where it does not, or set the whole page in one family.

1. Start with existing brand or system fonts. For alternatives check licensing and glyphs for all shipped languages.
2. Set the page's real headline and a paragraph under it in each, look at them at desktop and 360px, and keep one. Respect settled choices.
3. If needed, one source for local installation is Fontsource. `@fontsource-variable/<name>`, or `@fontsource/<name>` when there is no variable one. Skip installation for existing fonts.
4. For a new font, import it in the page's own file, not in the global stylesheet, so no other screen loads it. A static package imports only its regular weight; import the file of each weight you use (`@fontsource/gowun-batang/700.css`).
5. In the page theme's `overrides` set `font.display`, `font-weight.title` (the weight you imported) and `tracking.display`. A body font goes in `font.sans` and reaches the page's controls, menus and dialogs. Then run `pottery tokens build`. A heading written without the `Heading` component takes the title font with `font-(family-name:--font-display)`; `font-display` does nothing.

The fonts of the landing templates are examples: choose again for each product.

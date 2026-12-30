# Typography

In `Verse`, `Heading` and `Text` keep their HTML roles with `unstyled`. The caller supplies size, weight and color. An inline `span` uses `text-body-sm` inside the paragraph.

Text styles for headings, body and inline code. Size props name tokens. Local classes can set a different size.

## Caller decisions

Choose semantic level independently of type size. Use Label for a form control and Kbd for keys.

## Usage

Use a native anchor for navigation. Add `--with link` to share Link or linkStyle with a router anchor. Keep href, focus and current location semantics.

- Use `Heading` for section titles, `Text` for paragraphs and supporting copy, and `Code` for identifiers inline in text (an order number, a token name).
- Heading level (`level`) and size (`size`) are set separately: `level` for document structure, `size` for visual size. A small heading can still be an `h2`.
- `display-xl` and `display-lg` grow with the window and balance their lines. Use them on any page for what leads it: the title of a landing page, an article or an album, or the one answer on a screen people work in. When text repeats or sits beside controls, check wrapping and access to those controls at large text sizes.
- The three display sizes read `font.display`, `tracking.display` and `font-weight.title`. The first two have no value by default, so titles keep the product's own `h1` font and spacing, or those around them. A font class in `className` wins over the theme. The weight is semibold. Set it to the typeface's own when it has only one. Set them in the product's theme, or in a page theme for one landing page.
- Use CodeBlock for multi-line code, Kbd for keys, and Label for form field labels.
- Use a token when its meaning fits. Preserve intentional sizes such as `text-[15px]`. For inline text use a `span` with the desired classes.

## Variants

- `heading-size` — Heading `size`: `display-xl` · `display-lg` · `display` · `lg` · `md` (default) · `sm` → `Scale`, `LandingScale`
- `text-size` — Text `size`: `lg` · `md` (default) · `sm` · `label` → `TextSizes`
- `tone` — Text `tone`: `default` · `subtle` · `danger` · `success` → `Tones`
- `code` — inline `Code` on `color.surface.muted` in `font.mono` → `Scale`

## Narrow screens

Test a long Korean heading, an unbroken string and 200% browser zoom. Let line height grow with the font.

## States

- `default` — body text at `md` → `Body`
- Text styles have no interactive states.

## Accessibility

- Role: `Heading` renders `h1`–`h6` from `level` (default `h2`); `Text` renders `<p>`; `Code` renders `<code>`.
- Keyboard: none; text is not focusable.
- Focus: none.
- Name: headings name the sections they start, and screen-reader users navigate by them. Choose `level` by the page outline (don't skip levels), never by how big it should look.
- `danger` and `success` tones are color only: say what happened in the words too ("결제 실패 2건", not just red text).
- Body text uses the text token's line height (1.6 for Korean body copy); don't tighten it with `leading-*` on paragraphs.

## Spacing

- Sizes are `text.display-xl`, `text.display-lg`, `text.display-md`, `text.heading-lg`, `text.heading-md`, `text.heading-sm` for Heading and `text.body-lg`, `text.body-md`, `text.body-sm`, `text.label-sm` for Text.
- `Code` has `spacing.2xs` horizontal padding and `radius.sm`.
- Space between headings and paragraphs comes from the layout (Stack `gap`), not from the text components.

```pottery-rules
{
  "Code": { "padding": "spacing.2xs", "border-radius": "radius.sm" }
}
```

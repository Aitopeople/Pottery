# Typography

Text styles for headings, body and inline code. Pick font sizes only by text token name.

## Caller decisions

Choose semantic level independently of type size. Use Label for a form control and Kbd for keys.

## Usage

- Use `Heading` for section titles, `Text` for paragraphs and supporting copy, and `Code` for identifiers inline in text (an order number, a token name).
- Heading level (`level`) and size (`size`) are set separately: `level` for document structure, `size` for visual size. A small heading can still be an `h2`.
- On landing, product and campaign pages use `display-xl` for the first title and `display-lg` for section titles. They grow with the window and balance their lines. On a screen people work in, one answer that leads the page may use them too. Keep everything else there at `display` and below.
- The three display sizes read `font.display`, `tracking.display` and `font-weight.title`. The first two have no value by default, so titles keep the product's own `h1` font and spacing, or those around them. A font class in `className` wins over the theme. The weight is semibold. Set it to the typeface's own when it has only one. Set them in the product's theme, or in a page theme for one landing page.
- Use CodeBlock for multi-line code, Kbd for keys, and Label for form field labels.
- Don't set sizes with arbitrary classes (`text-[15px]`): pick the nearest text token.

## Variants

- `heading-size` — Heading `size`: `display-xl` · `display-lg` · `display` · `lg` · `md` (default) · `sm` → `Scale`, `LandingScale`
- `text-size` — Text `size`: `lg` · `md` (default) · `sm` · `label` → `TextSizes`
- `tone` — Text `tone`: `default` · `subtle` · `danger` · `success` → `Tones`
- `code` — inline `Code` on `color.surface.muted` in `font.mono` → `Scale`

## Narrow screens

Test a long Korean heading, an unbroken string and twice the normal text size. Let line height grow with the font.

## States

- `default` — body text at `md` → `Body`
- Text styles have no interactive states.

## Accessibility

- Role: `Heading` renders `h1`–`h4` from `level` (default `h2`); `Text` renders `<p>`; `Code` renders `<code>`.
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

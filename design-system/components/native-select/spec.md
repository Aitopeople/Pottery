# Native Select

Use classNames for root, control and icon. unstyled keeps the native arrow unless you provide an icon class.

The browser's own `<select>`, styled to match the other inputs.

## Caller decisions

Choose native option values, labels and form behavior. Use Select for a custom popup and Combobox for filtering.

## Usage

- Use when there are many options or mobile is the main platform: the operating system's picker is fast and familiar there.
- If search is needed, use Combobox. For a styled popup list with check marks on desktop, use Select.
- Pass `<option>` elements as children. For a placeholder, add a first `<option value="" disabled>` and set `defaultValue=""`.

## Variants

None. One style at `spacing.control-md` height; change the width with `className`.

## Narrow screens

Check the longest selected value in the native control and system picker. Provide the full value nearby if a platform clips it.

## States

- `default` — at rest, first option shown → `Default`
- `focus-visible` — focus ring after keyboard focus → `FocusVisible`
- `invalid` — `aria-invalid` (or `data-invalid`) turns the border `color.danger.fg` → `Invalid`
- `disabled` — `disabled` prop; `color.surface.muted` background, not-allowed cursor, not focusable
- Hover is not styled.

## Accessibility

- Role: native `<select>` (`combobox` role in the accessibility tree), so screen readers and the platform picker handle the options.
- Keyboard: `Tab` focuses it. The browser handles the rest: `ArrowUp`/`ArrowDown` change the option (or open the list, depending on the platform), `Alt`+`ArrowDown` or `Space` opens the list, typing a letter jumps to a matching option, `Escape` closes.
- Focus: `color.focus` outline, 2px, inset by 1px, on `:focus-visible` only.
- Name: inside a Field it takes FieldLabel, FieldDescription, FieldError, `name` and the disabled state on its own. Elsewhere pass `aria-label`, or point a Label at it with `htmlFor`/`id`, and pair `aria-invalid` with a visible error message linked by `aria-describedby`.
- The chevron is decorative (`aria-hidden`).

## Spacing

- Height `spacing.control-md`, radius `radius.md`.
- Left padding `spacing.sm`; right padding `spacing.xl` keeps the text clear of the chevron, which sits `spacing.sm` from the right edge.

```pottery-rules
{
  "NativeSelect": { "padding-right": "spacing.xl", "padding": "spacing.sm", "height": "spacing.control-md", "border-radius": "radius.md" }
}
```

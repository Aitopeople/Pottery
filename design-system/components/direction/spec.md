# Direction

Sets the writing direction (LTR or RTL) for the components inside it.

## Usage

- Wrap the app or a region when supporting RTL languages such as Arabic or Hebrew. Components use logical property classes (`ps`, `pe`, `start`, `end`), so they flip automatically with the direction.
- Set it once near the root, from the user's language; nest another Direction only for a region in a different script.
- Don't use it to mirror a layout for visual effect: use Flex `direction="row-reverse"`.

## Variants

- `ltr` — left to right, the default → `LeftToRight`
- `rtl` — right to left → `RightToLeft`

## States

- `default` — left to right → `LeftToRight`
- Direction has no interactive states.

## Accessibility

- Role: a `<div>` with the `dir` attribute and no role. `dir` also sets the direction browsers and screen readers use for the text inside.
- Keyboard: Direction is not focusable, but it changes keyboard behaviour inside it. Base UI reads the direction from it (DirectionProvider), so in `rtl` the left and right arrow keys swap in composite widgets (Tabs, Toolbar, Radio Group, Menu), Slider, Select and Combobox.
- Focus: no focus style of its own.
- Also set `lang` on the same region or the document when the language changes, so screen readers pronounce the text correctly.

## Spacing

- Direction adds no spacing. Logical spacing in the components inside it (`ps-*`, `pe-*`, `ms-*`, `me-*`) follows the direction.

```pottery-rules
{}
```

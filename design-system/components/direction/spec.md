# Direction

Sets the writing direction (LTR or RTL) for the components inside it.

## Caller decisions

Set direction for the relevant subtree, independently of the content language. Set the document direction for a whole page.

## Usage

- Wrap the app or a region when supporting RTL languages such as Arabic or Hebrew. Components use logical property classes (`ps`, `pe`, `start`, `end`), so they flip automatically with the direction.
- Set it once near the root, from the user's language; nest another Direction only for a region in a different script.
- Don't use it to mirror a layout for visual effect: use Flex `direction="row-reverse"`.

## Variants

- `ltr` — left to right, the default → `LeftToRight`
- `rtl` — right to left → `RightToLeft`

## Narrow screens

Test logical start and end, arrow keys and portalled panels in RTL. Preserve the reading order of numbers and mixed scripts.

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

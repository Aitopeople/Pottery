# Avatar

Represents a person or organization with an image, and shows initials when there is no image or it fails to load.

## Caller decisions

Provide the identity, image alternative and fallback. Use Badge for a state separate from identity.

## Usage

- Use next to a name in lists, comments, assignees and account menus.
- Pass `name` for the accessible name of the outer image and its initials. The nested picture keeps an empty `alt`.
- Don't use it for product or file thumbnails: use AspectRatio with an `<img>`. Don't use it as a status marker: use Badge.
- If the avatar opens a profile or menu, wrap it in a Button (or a menu trigger) and name that control; Avatar itself is not interactive.

## Variants

- `sm` · `md` · `lg` — sizes from `size`; `md` is the default → `Sizes`

## Narrow screens

Maintain the same footprint during loading and failure. Let the adjacent name wrap.

## States

- `default` — no `src`, or the image is still loading or failed: initials on `color.surface.muted` → `Initials`
- `image` — `src` loaded: the image fills the circle → `WithImage`
- `failed` — a local image fails to decode, leaving initials and the full name → `FailedImage`
- Use two graphemes when a name begins with Hangul or the first uppercased grapheme otherwise. Normalize composed forms before cutting. Older environments without `Intl.Segmenter` fall back to Unicode code points.

## Accessibility

- Role: Base UI Avatar, a `<span role="img">` named by `name`. Inside it the loaded `<img>` (empty `alt`) or the initials are hidden from screen readers, so the full name is read either way. `decorative` hides the whole avatar instead (`aria-hidden`).
- Keyboard: none; Avatar is not focusable.
- Focus: none. A wrapping Button or link provides the focus ring.
- Name: `name`, never the initials. When the name is already visible next to the avatar (Item, Message), pass `decorative` so it isn't read twice → `Decorative`; when the avatar sits inside a control, name the control instead.

## Spacing

- Size is `spacing.control-sm` (`sm`), `spacing.control-md` (`md`) or `spacing.2xl` (`lg`), so an avatar lines up with controls of the same size.
- Text is `text.label-sm`, `text.body-sm` or `text.body-md` by size.
- Corner radius is `radius.max` (a circle).

```pottery-rules
{
  "Avatar": { "size": "spacing.control-md", "border-radius": "radius.max" }
}
```

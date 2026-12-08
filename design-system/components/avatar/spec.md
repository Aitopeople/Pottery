# Avatar

Represents a person or organization with an image, and shows initials when there is no image or it fails to load.

## Usage

- Use next to a name in lists, comments, assignees and account menus.
- Always pass `name`: it becomes the image's `alt` and the source of the initials.
- Don't use it for product or file thumbnails: use AspectRatio with an `<img>`. Don't use it as a status marker: use Badge.
- If the avatar opens a profile or menu, wrap it in a Button (or a menu trigger) and name that control; Avatar itself is not interactive.

## Variants

- `sm` · `md` · `lg` — sizes from `size`; `md` is the default → `Sizes`

## States

- `default` — no `src`, or the image is still loading or failed: initials on `color.surface.muted` → `Initials`
- `image` — `src` loaded: the image fills the circle → `WithImage`
- Initials are the first two characters of a Korean name and the first letter, uppercased, of any other name.

## Accessibility

- Role: Base UI Avatar, a `<span>`. When the image loads it renders `<img alt={name}>`; until then (or on error) it renders the initials as text.
- Keyboard: none; Avatar is not focusable.
- Focus: none. A wrapping Button or link provides the focus ring.
- Name: the loaded image is named by `name`. The initials fallback is read as the initials only, so keep the full name in visible text next to the avatar (as Item does); when the avatar sits inside a control, name the control instead.

## Spacing

- Size is `spacing.control-sm` (`sm`), `spacing.control-md` (`md`) or `spacing.2xl` (`lg`), so an avatar lines up with controls of the same size.
- Text is `text.label-sm`, `text.body-sm` or `text.body-md` by size.
- Corner radius is `radius.max` (a circle).

```pottery-rules
{
  "Avatar": { "size": "spacing.control-md", "border-radius": "radius.max" }
}
```

# Aspect Ratio

An area locked to a fixed width-to-height ratio.

## Caller decisions

Pick a ratio, crop policy and media alternative. Use Box for content whose height follows text.

## Usage

- Use for content with a fixed ratio, such as images, video and maps. The layout stays stable even when an image loads late.
- It takes the full width of its parent; the height follows from `ratio`. Limit the width on the AspectRatio or its parent.
- Fill it with one child sized to the box: an `<img>` or `<video>` with `size-full object-cover`, or an absolutely positioned element (`absolute inset-0`). Content that overflows is clipped.
- Don't use it for text content whose height should grow with its content: use Box or Card.
- AspectRatio has no look of its own: give it a radius, background or border with `className`.

## Variants

None. `ratio` takes any number (width ÷ height); the default is 16/9. Common values are 16/9, 4/3 and 1.

## Narrow screens

Reserve the frame before media arrives. Keep captions outside a cropped frame.

## States

- `default` — a 16:9 area → `Wide`
- Aspect Ratio has no interactive states.

## Accessibility

- Role: a plain `<div>` with no role.
- Give the image inside it an `alt` text (or `alt=""` when it is decorative), and video captions.
- Keyboard: not focusable. Media controls inside it keep their own keyboard behaviour.
- Focus: no focus style of its own. Because it clips overflow (`overflow-hidden`), a focus ring on a child that touches the edge is cut off; inset the ring or keep focusable children away from the edge.

## Spacing

- Aspect Ratio adds no spacing. Size comes from the parent's width and `ratio`.

```pottery-rules
{}
```

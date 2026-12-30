# Box

Width, maxWidth, p, px and py accept CSS lengths alongside tokens at each breakpoint.

Set width, maxWidth and textAlign independently of p, px and py. Responsive values accept { base, md, lg }. The default uses the viewport. With an @container ancestor, respondTo="container" switches at 42rem and 56rem of local width.

A block with independent sizing, alignment and insets. Use spacing tokens for padding props or className and style for custom values.

## Caller decisions

Choose the native element and its purpose. Use Stack for a sequence and Card for an independent unit.

## Usage

Use `--with scope` for LayoutScope. Choose surface and density independently. Density changes only the inherited medium control token for the local DOM subtree. Small, large and touch targets remain separate. Place portals inside the scope if they need the same variables.

- Use for a block that needs padding from the spacing scale and nothing else: a panel body, a padded wrapper around custom content.
- `p`, `px` and `py` take spacing token names (`none`, `3xs` … `3xl`) or a responsive object `{ base, md, lg }`.
- Use CSS directly or choose Stack, Flex or Grid when helpful.
- Consider Card when a title and content share a surface.

## Variants

None. Padding comes from `p`, `px` and `py`; background, border, radius, shadow and text colour and style come from `className`.

## Narrow screens

Let children shrink within flex or grid before adding overflow. Check focus outlines at the edges.

## States

- `default` — at rest → `Default`
- Box has no interactive states.

## Accessibility

- Role: a plain `<div>` with no role. It adds nothing to the accessibility tree.
- Keyboard: not focusable. Children keep their own keyboard behaviour.
- Focus: no focus style of its own.
- Name: none. When the block is a page region, use Section or a heading inside it instead of an unnamed `<div>`.

## Spacing

- Padding is `spacing.*` from `p` (all sides), `px` (inline) and `py` (block). `px` and `py` refine `p`.
- There is no default padding. `spacing.md` is the usual inset for a block of content.

```pottery-rules
{
  "Box": { "padding": "spacing.md" }
}
```

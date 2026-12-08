# Toggle

A button that stays pressed or unpressed, for an on/off state such as Bold in an editor toolbar.

## Usage

- Use for buttons that have an on/off state, such as view modes or text formatting, where the state shows on the button itself.
- For one action that runs and is done (save, delete), use Button.
- For a setting in a form or settings page that applies immediately, use Switch.
- For a set of related toggles (one or several pressed), use ToggleGroup rather than loose Toggles.

## Variants

None. There is one size (`spacing.control-md` high) and one low-emphasis style; put an icon, text or both inside.

## States

- `default` — unpressed: `color.fg.subtle` text on a transparent background → `Default`
- `pressed` — `pressed` or `defaultPressed`; `color.surface.muted` background and `color.fg.default` text, `aria-pressed="true"` → `Pressed`
- `disabled` — `disabled` prop; renders `data-disabled`, 50% opacity, not focusable → `Disabled`
- `focus-visible` — focus ring after keyboard focus → `FocusVisible`
- Hover shows the pressed colors (`color.surface.muted`, `color.fg.default`); it is a pointer interaction, so it has no story.

## Motion

- While pressed, the toggle shrinks to `motion.scale-press` over `transition-duration.instant` with `ease.out` and returns on release; hover colours change over the same duration. A disabled one does not shrink.
- Under reduced motion (the system setting, or `data-motion="reduce"` on an ancestor) `motion.scale-press` is 1, so it does not shrink.

## Accessibility

- Role: native `<button>` with `aria-pressed` (Base UI Toggle).
- Keyboard: `Enter` and `Space` flip the pressed state. `Tab` moves focus to it unless it is disabled.
- Focus: `color.focus` ring, 2px wide with a 2px offset, on `:focus-visible` only.
- Name: the visible text, or an `aria-label` on icon-only toggles. Keep the name the same in both states; `aria-pressed` carries the state, so don't switch the label between "Bold" and "Not bold".

## Spacing

- Height `spacing.control-md`, horizontal padding `spacing.sm`, `spacing.xs` between icon and text, `radius.md` corners.

```pottery-rules
{
  "Toggle": { "padding": "spacing.sm", "gap": "spacing.xs", "height": "spacing.control-md" }
}
```

# Button

Starts an action on the current screen: save, submit, open a dialog.

## Usage

Use `className` to change details such as corner shape while retaining an existing variant. With `variant="custom"` supply foreground, background and hover or pressed feedback. The root still supplies size, focus, press motion and busy or disabled cues. → `LocalSurface`

For a completely different target such as clickable artwork, `unstyled` bypasses all these classes even if variant or size is also supplied. Keep keyboard focus, target size, pending and disabled states visible. → `PrintMark`

- Choose emphasis from the action and its surroundings. Text, a leading or trailing icon with text, and a named square icon button can each use any appearance. Peer actions can share emphasis. A border is optional. → `ActionChoices`
- Repetition multiplies visual weight. A quiet row command, an outlined boundary or an emphasized recovery can each fit. Keep current state distinct from the next action, name the affected item and separate bulk scope. → `RepeatedActions`
- Use `danger` only for irreversible actions, and confirm them (AlertDialog).
- Don't use a button to navigate to another page: use a link. Pass `render={<a href="…" />}` only when a link must look like a button.
- Don't disable a submit button to hint that a form is incomplete: leave it enabled and show the errors on submit.

## Caller decisions

Choose the action name, availability, pending state and outcome. Use `flush` to align a text action with adjacent content. It removes horizontal padding and preserves icon-only sizing. → `Flush`

## Variants

- `primary` — filled, the default
- `secondary` — outlined for a visible boundary
- `soft` — tinted fill with no resting border → `ActionChoices`
- `text` — transparent with accent text. Add flush to align text with the content edge. → `ActionChoices`
- `ghost` — low-emphasis actions in toolbars, table rows and cards. With `aria-current="page"` it shows the current item of a set (`color.primary.subtle`), as Pagination's current page does; with `aria-pressed="true"` it shows the chosen one of a set of shortcuts the same way, as Date Range Picker's presets do
- `danger` — irreversible actions such as delete
- `custom` — caller-defined surface with the standard control geometry and focus cues → `LocalSurface`
- `sm` · `md` · `lg` — sizes from `size`; `md` is the default → `Sizes`
- `iconOnly` — for a single icon, set both sides to the selected control size (32, 36 or 40px at the default font size) without label padding. Keep the default layout for an icon with visible text → `IconOnly`

## Surface and target

The icon canvas, painted surface, control box and adjacent gap are independent. Start with 12px indicators, 16px inline or dense actions, 20px standalone controls and 24px large actions. Preserve explicit artwork. → `IconOnly`

- `targetSize="auto"` keeps the original control and raises its minimum dimensions to spacing.touch on coarse primary pointers.
- `surface` follows the surface even on a coarse pointer. Choose this when the parent manages density and adjacent actions have adequate space.
- `touch` and `spacious` reserve at least 44 and 48px respectively at default scale. The host receives clicks and focus. A noninteractive button-surface span carries size, paint and pressed feedback. A 36px surface in a 44px control uses 4px per side. Only one tab stop is added.
- `className` styles the host, `surfaceClassName` styles the visible surface. With no reservation they apply to the same node. `unstyled` skips both the reservation and surface styles. For a rendered anchor use nativeButton={false} and role="link".
- A browser may redirect a nearby tap to a control even when the boxes do not overlap. Separate actions with high error costs. Leave room for the actual box. Allow wrapping or move lower-priority actions into a menu before overlap. Avoid expanding into a neighboring row. For AA, review targets below 24px with the applicable exceptions. A 44px target is a touch preference unless the stronger criterion is required.

## Narrow screens

Let long action names wrap and keep the full target inside the row. Compare its width and focus before and during loading.

## States

- `default` — at rest → `Primary`
- `focus-visible` — focus ring after keyboard focus → `FocusVisible`
- `disabled` — `disabled` prop; renders `data-disabled`, 50% opacity, not focusable
- `loading` blocks duplicate activation, preserves focus and sets `aria-busy`.
- `FastSave`, `SlowSave`, `FailedSave` and `SaveRetried` use the same action. The example locks immediately, waits 200ms before showing progress and leaves focus on the same button for retry. This delay belongs to the example.
- Hover darkens the background (`color.primary-hover` or `color.surface-muted`); it is a pointer interaction, so it has no story.

## Motion

- While pressed, the button shrinks to `motion.scale-press` over `transition-duration.instant` with `ease.out` and returns on release; hover colours change over the same duration. A disabled one does not shrink.
- Under reduced motion (the system setting, or `data-motion="reduce"` on an ancestor) `motion.scale-press` is 1, so it does not shrink.
- Primary uses its pressed fill. Secondary, ghost and danger show an inset ring. Pending actions retain full opacity. Compare disabled and pending in `StateMatrix`.
- With auto sizing the minimum width and height on coarse pointers are `spacing.touch`, including icon-only controls.

## Icon choice

Buttons accept any icon as a child. The example uses named imports from `lucide-react`. A text button needs no icon package. For built-in marks throughout a section, import `PotteryIcons` from `@/lib/pottery-icons` alongside a component with defaults.

```tsx
<PotteryIcons icons={{ check: MyMark }}>
  <Checkbox aria-label="Select row" />
</PotteryIcons>
```

Nested sections inherit other keys. An explicit slot such as `renderIndicator` takes precedence. A replacement can adapt `PotteryGlyphProps` to any library or SVG. Forward class names, `aria-hidden` and data attributes to retain sizing, accessibility and dashboard inspection.

## Accessibility

- Role: native `<button>` (Base UI Button). Use `render` for another element; Base UI keeps the button role and keyboard handling.
- The ref callback receives `HTMLElement | null` because the rendered element can vary. Narrow its type before accessing button-specific properties.
- Keyboard: `Enter` and `Space` activate it. `Tab` moves focus to it unless it is disabled.
- Focus: `color.focus` ring, 2px wide with a 2px offset, on `:focus-visible` only.
- Name: the visible label. Give icon-only buttons an `aria-label` or `aria-labelledby` and hide the decorative icon with `aria-hidden`.
- While loading, keep focus with `focusableWhenDisabled` and announce the result elsewhere (toast or inline status).

## Spacing

- Minimum height is `spacing.control-sm` · `-md` · `-lg` by size. Allow action rows to wrap between buttons first. A label wider than the available row wraps within its button and the button grows taller.
- For buttons with a visible label, horizontal padding is `component.button.padding-x-sm` · `-md` · `-lg` (`spacing.sm` · `spacing.md` · `spacing.lg`, one step tighter at compact density).
- `spacing.xs` between icon and label.
- Leave `spacing.sm` between separate actions. Buttons inside ButtonGroup share a border.

```pottery-rules
{
  "Button": { "padding": "spacing.md", "gap": "spacing.xs", "height": "spacing.control-md" }
}
```

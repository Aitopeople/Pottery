# Kbd

Shows a keyboard key in a shortcut hint. One Kbd per key.

## Caller decisions

Supply the actual key sequence for the platform. Pair it with a separately operable command.

## Usage

- Use in hints, tooltips and menus to show a shortcut: `검색 <Kbd>Ctrl</Kbd> <Kbd>K</Kbd>`.
- Write one Kbd per key and put the keys side by side; don't put a whole combination in one Kbd.
- Don't use it for code or values the user types: use Code (Typography) or CodeBlock.
- Don't use it as a button: a Kbd only describes a key, pressing it does nothing.

## Variants

Use raised (default), subtle or plain independently of the surrounding control. KbdShortcut accepts an ordered keys array, one Kbd per entry. Use separate Kbd elements for mixed treatments. Keep shortcut hints quieter than the command when the command leads. Keep visible text in the accessible name and register the real keys on the operable control. → ShortcutHints

## Narrow screens

Keep a key combination together where possible. Keep the visible action available when hints no longer fit.

## States

- `default` — keys in a shortcut hint → `Shortcut`
- Kbd has no interactive states.

## Accessibility

- Role: a native `<kbd>`; it has no ARIA role and is read as its text.
- Keyboard: none; Kbd is not focusable.
- Focus: none.
- Name: the key labels are read one after another ("Ctrl K"). Use words screen readers read clearly (`Ctrl`, not a ⌃ symbol alone).
- Showing a shortcut doesn't create it: add `aria-keyshortcuts` to the control the shortcut triggers so assistive technology can announce it.

## Spacing

- Horizontal padding is `spacing.2xs`; height and minimum width are 1.375rem, so a single letter is square.
- Raised key corner radius `radius.sm`, border `color.line.strong` (2px on the bottom), surface `color.surface.subtle`.
- Text is `font.mono` at `text.label-sm`.
- `spacing.2xs` between keys of one shortcut.

```pottery-rules
{
  "Kbd": { "padding": "spacing.2xs", "border-radius": "radius.sm" }
}
```

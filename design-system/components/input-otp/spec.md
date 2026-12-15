# Input OTP

An input for fixed-length codes such as verification codes, with one box per character.

## Caller decisions

Set code length, allowed characters, verification and expiry handling. Use Input for variable length text.

## Usage

- Use for one-time codes and PINs of a known length (4–8 characters). Pasting is supported, so don't force people to enter each slot separately.
- The first slot has `autoComplete="one-time-code"`, so phones can offer a code from SMS; don't turn it off.
- Say where the code was sent and offer a way to resend it next to the field.
- For passwords or codes of unknown length, use Input.

## Variants

- `length` — the number of slots; 6 by default, 4 for short codes → `FourDigits`
- `mask` — `mask` prop; slots render as password inputs so typed characters are hidden → `Masked`

## Narrow screens

Check all positions and the active slot at enlarged text size. Preserve leading zeros during paste and replacement.

## States

- `default` — empty slots with a `color.line.strong` border → `Default`
- `filled` — each slot shows one character in `text.body-lg` semibold → `Filled`
- `focus-visible` — focus ring inset over the border of the active slot → `FocusVisible`
- `disabled` — `disabled` prop: every slot gets `color.surface.muted`, `color.fg.disabled` text and a not-allowed cursor, and leaves the tab order → `Disabled`
- `invalid` — inside an invalid Field every slot's border turns `color.danger.fg` (`data-invalid`) → `Invalid`
- There is no hover style.

## Accessibility

- Role: InputOTP renders `<div role="group">` around one `<input>` per slot (Base UI OTPField). By default only digits are accepted (`inputMode="numeric"`).
- Keyboard: the field is one `Tab` stop that lands on the first empty slot. Typing fills a slot and moves to the next; `Backspace` clears and moves back; `ArrowLeft` and `ArrowRight` move between slots; `Home` and `End` go to the first and last slot. Pasting fills the slots from the focused one.
- Focus: `color.focus` ring, 2px wide and inset by 1px so it covers the slot border, on `:focus-visible`.
- Name: label it with `<label htmlFor>` pointing at the `id` you give InputOTP (the first slot gets that `id`), or with FieldLabel inside a Field. Base UI ignores `aria-label` on the first slot, and an `aria-label` on InputOTP names only the group. The other slots are named by position ("Digit 2", …).
- Built-in text: the slot names are English by default (`Digit 2`, …); pass `labels` with only the entries to change, for example `` labels={{ slot: (n) => `${n}번째 자리` }} ``.

## Spacing

- `spacing.xs` between slots.
- Slots have `radius.md` corners, a maximum width and minimum height of `spacing.control-lg`. They share the available width and wrap in reading order if the digits no longer fit.

```pottery-rules
{
  "InputOTP": { "gap": "spacing.xs" }
}
```

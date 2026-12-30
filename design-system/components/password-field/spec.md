# Password field

A password input: the characters are hidden as they are typed, a button after the input shows them, a notice says when Caps Lock is on, and an optional list says which rules a new password meets.

## Caller decisions

Define credential purpose, autocomplete hints and validation. Never include the value in feedback or logs.

## Usage

Set `autoComplete` to `current-password` or `new-password`. Let the service decide validity. Associate server feedback through Field or `aria-describedby` alongside the visible rule list.

- Turning off `revealable` while a password is visible hides it immediately. Turning the option back on leaves it hidden.
- Use it for every password: signing in, setting a new one, confirming one before a risky action. For a one-time code use InputOTP; for a personal value that is shown only on request (a phone number) use MaskedValue.
- Put it in a Field with a FieldLabel, as you would an Input. `value` and `onChange(value)` are the password as typed.
- `autoComplete` is required, because password managers go by it: `"current-password"` where people sign in, `"new-password"` where they set one.
- Pass `rules` only where a password is being set. Each rule is `{ id, label, test }`; the list shows before anything is typed, so nobody has to fail first to learn the rules. Don't pass rules on a sign-in form: they tell a stranger what a valid password looks like and help nobody who already has one.
- The rules list never marks the field wrong. The page decides that, on blur or on submit, and says so through the Field (`invalid` and a FieldError that says what to fix).
- Don't add a second "confirm password" input. The reveal button is how people check what they typed.
- It never trims the value, blocks pasting or guesses strength. Don't add those around it: a space can be part of a password, and password managers paste.
- `revealable={false}` leaves the button out, for a screen that must not show a password (a shared display, a kiosk).

## Variants

- `without-reveal` — `revealable={false}`: the input alone, with no button → `WithoutReveal`

## Narrow screens

Keep the reveal action reachable as text grows. Test the caret and keyboard when visibility changes.

## States

- `default` — empty; the button that shows the characters sits after the input, inside the frame → `Default`
- `filled` — a typed password, hidden as dots → `Filled`
- `revealed` — the button is pressed (`aria-pressed="true"`, the ghost Button's pressed look): the input is a text field and the characters show. Pressing it again hides them. It is also hidden again when its form submits, so the browser does not keep the password as form history → `Revealed`
- `caps-lock` — the input has focus and Caps Lock is on: `labels.capsLock` under the input in `color.warning.fg`. It goes when Caps Lock is switched off or the input loses focus → `CapsLock`
- `rules` — `rules` given, nothing typed: every rule with an empty circle and `labels.unmet` → `Rules`
- `rules-some-met` — a met rule shows a check and `labels.met` in `color.success.fg`; the others stay as they were → `RulesSomeMet`
- `rules-all-met` — every rule met. The field does not say the password is accepted: that is the page's to say → `RulesAllMet`
- `invalid` — in a Field marked `invalid`, or with `aria-invalid`: the frame's border turns `color.danger.fg` → `Invalid`
- `disabled` — `disabled`, or a disabled Field: the frame turns `color.surface.muted`, and the input and the button both leave the tab order → `Disabled`
- `focus-visible` — the ring goes around the whole frame while the input has focus → `FocusVisible`
- There is no hover style on the input. The button has the ghost Button's hover.

## Accessibility

- Role: a native `<input type="password">`, which becomes `type="text"` while shown. `id`, `name`, `required`, `disabled`, `aria-invalid` and `aria-describedby` go to the input. In a Field, FieldLabel names it and FieldDescription and FieldError are tied to it, as with Input.
- The reveal control is a toggle button: its name is `labels.show` ("Show password") and never changes, and `aria-pressed` says whether the characters show. A name that flipped between "Show" and "Hide" would say the state twice, or the opposite of it.
- Keyboard: `Tab` reaches the input, then the button. `Enter` or `Space` on the button shows or hides the characters and leaves focus on the button. A press with the pointer leaves focus where it was, so typing goes on in the input with the caret where it was.
- The rules list is tied to the input with `aria-describedby`, so it is read with the field on focus. Each rule says whether it is met in words (`labels.met`, `labels.unmet`) after its label; the check and the colour repeat that and are hidden from assistive technology. The list is not a live region: it does not interrupt typing.
- The Caps Lock notice is a `role="status"` line that is always in the document, so it is announced when it fills in. The field learns the state from a key or pointer press in the input, so the notice appears with the first key pressed, not before.
- While shown, the input turns off `autocapitalize`, `autocorrect` and `spellcheck`, so the browser neither changes the password nor sends it to a spelling service.
- Focus: `color.focus` ring around the frame on `:focus-within`; the button also shows the Button focus ring when it has focus.
- Built-in text: English or Korean, by the PotteryProvider's or the page's language ("Show password", "Caps Lock is on", "Met", "Not yet"). Pass `labels` with only the entries to change; rule labels are the page's own text.

## Spacing

- The InputGroup frame grows with the text, with a minimum height of `spacing.control-md`, `radius.md` corners, `color.line.strong` border, `spacing.sm` padding before the text. The button is a small ghost Button (`spacing.control-sm`), `spacing.3xs` from the frame's end.
- `spacing.2xs` between the frame, the Caps Lock notice and the rules list, the same gap a Field puts between its parts.
- Rules: `spacing.3xs` between rules, `spacing.xs` between a rule's mark, its label and its word. Rules and the notice are `text.label-sm`; rules are `color.fg.subtle`, and the met word is `font-weight.medium`.

```pottery-rules
{
  "PasswordField": { "gap": "spacing.2xs" }
}
```

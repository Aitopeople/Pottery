# Questionnaire

A question the agent asks back, with a few options and an optional free-text answer.

## Usage

- Use when the agent needs a decision from the user before continuing. Offer 2–4 options, each a short action ("다른 센터로 재배정").
- Once answered, the other options lock and the free-text field goes away: the choice is final. If the user may need to change it, ask again in a new Questionnaire.
- Keep `allowOther` on (the default) unless the options cover every reasonable answer.
- Don't use it for a form field the user fills in at their own pace: use RadioGroup or Select. Don't use it to confirm a destructive action: use AlertDialog.

## Variants

- `allow-other` — the default: a `직접 답하기` field and `보내기` button under the options → `Default`
- `options-only` — `allowOther={false}`: options only

## States

- `default` — unanswered: every option enabled, all `secondary` → `Default`
- `answered` — the chosen option turns `primary` with `aria-pressed="true"`, the others are disabled, and the free-text form is removed
- `focus-visible` — focus ring on an option after keyboard focus → `FocusVisible`
- Hover on an option follows Button's hover; it is a pointer interaction, so it has no story.

## Accessibility

- Role: the question is a `<p>`; the options are Buttons with `aria-pressed` inside `role="group"`, named by the question text (`aria-label`). The free-text answer is a `<form>` with an Input and a submit Button.
- Keyboard: `Tab` moves through the options, then to the text field and `보내기`. `Enter` or `Space` on an option answers. `Enter` in the text field submits the typed answer; blank or whitespace-only input is ignored.
- Focus: Button's and Input's `color.focus` ring on `:focus-visible`. After an option is chosen, focus stays on it; the others become disabled and leave the tab order. After a typed answer, the form is removed, so move focus to the agent's next message.
- Name: the option label is the button's name. The text field is named `직접 답하기` (`aria-label` and placeholder).
- `onAnswer` receives the option label or the trimmed text.

## Spacing

- `spacing.md` padding, `radius.lg` and a `color.line.default` border on `color.surface.default`.
- `spacing.sm` between the question, the options and the free-text form.
- `spacing.xs` between options and between the text field and its button.
- Options are `sm` Buttons; the `보내기` button is `md` to match the Input's height.

```pottery-rules
{
  "Questionnaire": { "padding": "spacing.md", "gap": "spacing.sm" }
}
```

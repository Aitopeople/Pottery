# Form wizard

How do I get through this setup, one step at a time?

## Use when

- A setup task done once in a while, long enough that one screen would not say what to do first: connecting a courier, registering where payouts go, setting up a tax profile, onboarding a store to a marketplace.
- A later step can only be asked once an earlier one is answered, or the task falls into three or four groups people finish one at a time.
- The values are sent once, at the end, after a review; a value only the service can check (a registry, a contract) may come back refused.
- People may leave midway and come back: each step is saved as they go and a draft is resumed (with `saveStep`), or the page keeps the input until it is sent and asks before it is thrown away.

## Not for

- One record made or changed in a single form: `form-page`. Many fields alone are no reason for steps.
- Settings saved in place with one button: `settings-page`.
- A task people repeat many times a day: `form-page`. Steps slow a repeated task down.
- A first-run checklist or tour across the product: `PageShell` with a list of what to do, each item leading to its own page.
- Checkout with payment: `PageShell` and the payment provider's own screen.
- A survey answered one question at a time: `PageShell` with one question a screen.
- More than five steps, or steps that branch on an answer: `PageShell`, or split the task in two.
- Uploading a file of many records and reading the result: `queue-page` with `ImportDialog`.

## Frame

Use a quiet divider between review groups and omit the final edge.

`PageShell` with the default width; everything below the header sits in one column no wider than `container.md`, as in `form-page`. Not to be changed on a page.

- Header: the task's name as the title and one line on what it is and how long it takes. No header actions: the page's actions are at the end of each step.
- No filters row, no sidebar.
- Then, in this order: `ResumeNotice` (only when a saved draft was resumed), `WizardSteps`, the step's heading ("Step 2 of 4" over the step's name), `ErrorSummary` (only after Next found a problem, or the service refused a value), the step's sections (`StepForm`), or `ReviewStep` on the last step, `SaveError` (only after a save or a send failed), then `StepBar`.
- Three to five steps; the last is a review, not input. Moving to a step puts focus on its heading.
- While a saved draft loads, `SettingsLoading` stands where the steps will be; if loading fails, `ListError` does. A task without `saveStep` has nothing to load.
- After the values are sent, `WizardDone` takes the column's place: what happens now and the way out. A task that ends at once shows a toast instead and the product moves on (`onDone`).
- `DiscardChanges` opens over the page when people cancel with input not yet kept. "Save and finish later" says it is done with a toast.

## Parts

| Part | Required, optional or example | What it shows | Why |
| --- | --- | --- | --- |
| `WizardSteps` | Required | The Stepper: every step, the current one, the finished ones (each a button back to it) and a step that needs another look, said in words | People need to see how many steps there are and where they are (NN/g); a refused value has to point at its step |
| `StepForm` | Required | One step's sections and fields, with form-page's `FormSection`, `FormFields` and `validate` | A field's rules (its label, optional marked, its error tied to it, a summary link) are written once, in form-page |
| `StepBar` | Required | The primary button naming where it goes ("Next: Payout account", "Back to review", the task's last act), Back (Cancel on the first step), and "Save and finish later" with `saveStep` | A label that says the action beats a bare "Next" (NN/g); `SaveBar` has no way back, so the wizard has its own bar |
| `ReviewStep` | Required | Every step's values again, read rather than edited (`DescriptionList`), each step with Edit, what happens once sent, and the button named for the act | People look at the whole once before sending; a value the service refused is marked at its value, so they see which and where |
| `SaveError` (from `settings-page`) | Required | A step that could not be saved, or values that could not be sent; the input is still there | A failure must not look like success or lose what was typed |
| `DiscardChanges` (from `form-page`) | Required | A confirm when Cancel would throw away input not yet kept, Keep editing first | Without saved drafts, the page is the only place the input lives |
| `ResumeNotice` | Optional | That this is a saved draft, from when, which step it carries on from, and Start over | A draft that opens without a word looks like someone else's input. Drop it when the task takes two minutes and is not saved |
| `WizardDone` | Optional | What happens now (a check that takes days), what to do meanwhile, and the way out | A setup task often ends waiting on a check. When it is done at once, a toast and moving on are enough |
| `SettingsLoading` (from `settings-page`) | Optional | The first step's legends over Skeleton fields while a saved draft loads | Without saved drafts there is nothing to load |
| `ListError` (from `list-page`) | Optional | The draft could not be loaded, and Try again | An empty first step would look like the draft was lost |
| `BusinessIdentity` | Example | A business registration number (`BusinessNumberField`) and its status, looked up with the product's `onVerify`; in the Korean example's first step only | Shows how a regional field and a provider slot plug in: from `sample({ en: [], ko: [...] })`, with the product's own lookup |

## Context

| Context | content.ts | Example here | Required |
| --- | --- | --- | --- |
| What the task sets up, and what happens once it is sent | `task` | Setting up payouts; once applied, the details are checked in 1–2 business days | Yes |
| The steps, and in each its sections with their fields, rules and error messages | `steps` | Business details, payout account, payout schedule, then the review | Yes |
| What the values start with the first time | `initialValues` | Every field empty, payouts once a month | Yes |
| Whether progress is saved, and where a resumed draft starts | `draft` | Each step saved on Next; a draft carries on from its first unfinished step | No |
| How values read on the review step | `review` | The account number by its last four digits | No |
| What the last button says, and what happens after it (`done`) | `submit` | "Apply for payouts"; a check in 1–2 business days | No |

## Composition

- **Adapt `content.ts`, not the parts.** The task, the steps with their sections, fields, rules and messages, the starting values, how a value reads on the review, the last button and what happens after are all there; the page writes its own sentences ("Next: Payout account", "Edit Payout account") from them through `parts/words.ts`. A step, rule or message the brief does not give is asked about or marked as an assumption, never kept from the example.
- **Choose a wizard for the task, not for the number of fields.** Steps fit a task done once in a while where a later question needs an earlier answer, or where one screen would not say where to start. A long form people fill often is a `form-page`.
- **Three to five steps, the last one a review.** Each step is one group people can finish in a minute: two to six fields in a section, a section or two a step. Never branch on an answer, and never more than five.
- **Name the step in the button.** The primary button says where it goes ("Next: Payout account"); on a step opened from the review it says "Back to review"; on the review it names the act ("Apply for payouts"). Back comes after it, Cancel on the first step.
- **Check a step on Next, never block the button.** A typed field is checked when focus leaves it; Next checks the step and, when anything is wrong, shows `ErrorSummary` above the step, which takes focus and links to each field. Do not disable Next until the step passes: people cannot tell why it is grey.
- **Move focus to the new step's heading,** and keep every value when people go back and forth: Back, a finished step in the Stepper, and Edit on the review all keep what was typed.
- **Send once, from the review.** `submit` gets every value; while it runs the buttons are locked and the primary one says so and keeps focus.
- **A refused value goes back to its step.** `submit` resolves to `{ errors }` by field name; the page finds each field's step, sends people to the first one with the message in the summary and under the field, and its button goes back to the review. The Stepper and the review mark the step until the value changes. A refusal no field holds is said on the review.
- **Save as people go, when the task is long.** With `saveStep` every Next saves its step (a failure keeps people on the step with `SaveError`), "Save and finish later" keeps the step and leaves, and `draft.resumeAt` chooses the first unfinished step or the saved step, with `ResumeNotice` saying so and offering Start over.
- **Keep credentials out of storage.** Omit secrets in the `saveStep` adapter. For exact resumption set `draft.resumeAt` to `saved-step`. Mask secrets with `review.show`. On submission, missing required values return the user to their step without losing other entries. Exercise a restored review with the secret absent.
- **Without saved drafts, protect the input.** Cancel asks first (`DiscardChanges`) when anything typed is not kept; with nothing typed it leaves at once.
- **Say what happens after.** A task that waits on a check ends with `WizardDone`: what happens now, how long it takes, the way out. One that is done at once ends with a toast and `onDone`.
- **Regional fields are parts with a provider slot.** The business number is the Korean example's (`content.identity` is `sample({ en: [], ko: [...] })`) and is looked up with the product's `verifyBusiness`; an address uses form-page's `PostalAddress` with the product's search. They render only where the region needs them.
- **The page never fetches or stores.** It calls `saveStep` and `submit` and shows what they answer; a rejected promise means the service could not be reached, a resolved `{ errors }` means it refused values.
- **Parts shared with other templates are imported by path, not copied.** `FormSection`, `FormFields`, `validate` and `DiscardChanges` come from `../form-page/parts`, `SaveError` and `SettingsLoading` from `../settings-page/parts`, `ListError` from `../list-page/parts`.

## States

| State | Story |
| --- | --- |
| First step: empty, Cancel in place of Back | `FirstStep` |
| A middle step: the steps before it finished, each a button back (flow) | `MiddleStep` |
| Review: every step's values, each with Edit, and the button named for the act (flow) | `Review` |
| Loading a saved draft: the first step's legends over Skeleton fields | `Loading` |
| The saved draft failed to load: what failed and Try again | `LoadError` |
| Long values and long step names (flow) | `LongText` |
| Invalid on blur: the error under the field, tied to it (flow) | `Invalid` |
| Next on an empty step: the summary takes focus and links to each field (flow) | `StepErrors` |
| On to the next step: focus on its heading, the values kept (flow) | `NextStep` |
| Back and on again: what was typed is still there (flow) | `BackKeepsValues` |
| Edit from the review: that step, then "Back to review" (flow) | `EditFromReview` |
| A value of an earlier step refused when sent: that step, the message at the field, the way back to the review (flow, a service that refuses) | `EarlierStepError` |
| Resumed: a saved draft, the notice, carrying on from the first unfinished step | `Resumed` |
| Save and finish later: a toast, then out (flow) | `SaveDraft` |
| Saving a step: the button says so and keeps focus (flow, a service that never answers) | `StepSaving` |
| A step could not be saved: the page stays, says so, keeps the input (flow, a service that fails) | `StepSaveFailed` |
| Sending: the last button says so and keeps focus (flow, a service that never answers) | `Submitting` |
| Sending failed: nothing sent, the input kept, the same button tries again (flow, a service that fails) | `SubmitFailed` |
| Sent: what happens now and the way out (flow) | `Done` |
| Leaving with input not kept: asked first, Keep editing first (flow) | `LeaveWithChanges` |

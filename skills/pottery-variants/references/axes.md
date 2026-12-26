# Axes

A page with no direction yet starts with its directions (`pottery-direction` D7), not with an axis. These axes refine a chosen direction. An axis is the one dimension the variants differ on. Everything else is the same in all of them: the brief, the data, the frame, the copy, the tokens (on the mood axis, all but the draft theme). Name the axis and the question it answers before building (`pottery-variants` V1).

| Axis | What changes | What stays | Three positions, for example |
| --- | --- | --- | --- |
| Structure | How the same content is split into sections, in what order, and in which form (a table, cards, a list with its detail) | Existing frame, content and actions | One table · a list of cards · a list and its detail side by side |
| Density | How much shows on one screen: row height, how many columns, how much is summary and how much is detail | The structure and the order | Dense (more columns, the small control size) · default · roomy (the key columns, the rest when a row opens) |
| Emphasis | What the eye meets first: the main action, the headline number, the warning | The structure and the density | What needs doing first · the summary numbers first · what changed lately first |
| Flow | Where one step of the job happens | The rest of the screen | In the row · in a dialog · in a sheet at the side |
| Mood | The theme: colors, fonts, type scale, corner shape | The screen: its structure, density, emphasis, flow, content and code | Calm and neutral · warm and round · sharp and high-contrast |

## Structure

- **The question**: in what shape does this person need the content to do the job?
- **Good when**: the brief's job can be done by scanning, by comparing or by working through one item at a time, and the brief does not say which.
- **Positions**: start from how the job is done. Scanning many wants rows; judging each by a picture or several facts wants cards; working through one after another wants the list and the detail together.
- **Not when** the options change who acts or what they accomplish. Return to `pottery-shape`.
- **The extra state** (V5): the narrow screen, since structure changes most at 360px. The `viewport:360 input:touch` screenshot is the evidence.

## Density

- **The question**: how many items does this person have to take in at once?
- **Good when**: the brief says how often the screen is used but not how much has to be visible, or operators and occasional users share it.
- **Positions**: change what the components already offer: their `size`, which columns show, what moves behind a row that opens. Never a spacing value of your own (`pottery` P4).
- **Not when**: the request is for tighter or looser spacing everywhere. That is the design system's density, a token decision.
- **The extra state**: a long list with long text. Read the overflow and clipped findings under `lang:pseudo`.

## Emphasis

- **The question**: what must this person notice first?
- **Good when**: the screen has several things that could lead (work waiting, totals, recent changes) and the brief's "Done means" does not rank them.
- **Positions**: change the order and which part gets the heading level, the primary button or the top of the page. One main action per decision.
- **Not when**: the difference would be a color or a weight. Emphasis here is position and hierarchy; color and type belong to the theme.
- **The extra state**: the day the leading part is empty (nothing waiting, no changes). A lead that is often empty is a weak lead.

## Flow

- **The question**: where does this step happen, and what does the person keep in view while doing it?
- **Good when**: an action needs input or a confirmation, and the brief does not say whether the person has to see the list while doing it.
- **Positions**: in place (the row opens), over the page (a dialog), beside the page (a sheet). Overlays are registry components used as their specs say.
- **Not when**: a component's spec settles it. A destructive action asks first in an alert dialog; that is not one of three options.
- **The extra state**: the step open, reached by a story with a `flow` (`pottery-states` ST6).

## Mood

- **The question**: what should the product feel like to this person?
- **Good when**: the person asks to compare moods, or the brief leaves the look open and the structure is settled.
- **Positions**: one draft theme per variant, made of what the dashboard's Theme screen offers. Write each draft's values in variants.md. Build the view once, preview it under one draft at a time on the Theme screen, capture it and discard the draft before the next. Apply nothing before the choice, and write no value into the screen.
- **Not when**: one token's value is the question (`pottery` P4), or one app screen should look different from the rest. A theme changes every screen; say so with the variants.
- **One landing or campaign page** whose direction is chosen: each draft is a page theme (`pottery` P4), with one story per draft instead of the Theme screen. `pottery verify` sees them all. Keep the chosen file, delete the others and run `pottery tokens build` again.
- **The extra state**: the dark theme of each draft. For the product's theme `pottery verify` sees only the applied one, so check the view before the drafts, then apply the choice on the Theme screen and run it again. A draft below the contrast requirement cannot be applied: fix it before showing it.

## Not axes

| It looks like a choice | Why it is not an axis | Where it goes |
| --- | --- | --- |
| The value of one color, font, radius, shadow or spacing token | The token decides it, for every screen at once | The dashboard's Theme screen, or the design system; a color for one landing or campaign page goes on that page (`pottery` P4). Comparing whole looks is the mood axis |
| The wording, or the speech level | The voice belongs to the design system | `pottery-copy`; proposals as `pottery-review` R7 |
| Decorative motion | Motion has a job or is left out | `pottery-motion` M2 |
| A part the registry lacks | Explore locally and track new reusable parts under E6 | `pottery-extend` |
| Who does the job, or what the job is | That is the brief | `pottery-shape` |

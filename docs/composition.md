# Composition

> Design freely. Build consistently.

Pottery keeps a product consistent in what people rely on, and leaves what a page looks like to the page. It serves any product with an interface: a shop, a magazine, a chat, a player or a work tool. Nothing in it assumes an admin screen.

[한국어](composition.ko.md)

## Three layers

| Layer | What it holds | How firm | Who decides |
| --- | --- | --- | --- |
| Foundation | Tokens, themes, type scale, motion, contrast, the accessibility floor | Firm. A color, a fixed spacing or a type size comes from a token; the floor has no exceptions by taste | The design system |
| Components | Buttons, fields, dialogs, tables: what they mean, the keyboard, focus, states | Open at the points they name: variants, sizes, slots, tokens, a copy of your own | The design system for behavior, the caller for content, order and use |
| Composition | What leads, how the page is divided, how dense it is, where things stand, its rhythm and character | Free | The page, from its content and purpose |

The first two make the third safe. A page of its own still has readable text, a working keyboard and the product's colors, because those come from below.

## What a page may do without asking

- Use semantic HTML with grid and flex classes. Stack, Grid, Container, Section and PageShell are there when what they do fits; none is a starting point a page must have.
- Take one column or several, stand off center, fill the window, let a picture or a map own the screen.
- Leave out the header, the description, the filters, the cards or the footer.
- Set columns, widths, heights, ratios and position freely, and space as a share of the window or the parent (`py-[12vh]`). Fixed space stays on the scale.
- Give layout parts a background, a border, corners and type from tokens.
- Use display type for its lead, whatever kind of page it is.
- Start without a template.

What it may not do: restyle a component where a prop would do, write a raw color or a fixed length by hand on a screen people work in, drop below the accessibility floor, or invent a control's keyboard behavior. [Drift](drift.md) and `pottery verify` report those. Pages that show the brand have [a wider margin](drift.md#marketing-pages).

## PageShell

`PageShell` is one layout: a title row, filters and sections in a column, with an optional sidebar. Use it for screens that are that. For a screen that needs its sidebar and landmarks but not its spacing, such as a map, a chat or a player, `spacing="none"` hands the whole area to the content.

```tsx
<PageShell spacing="none" width="full" className="h-dvh" sidebar={<Nav />}>
  <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(18rem,1fr)_2.4fr]">…</div>
</PageShell>
```

## Templates

A template is a finished example with its states, not a rule. `pottery build "<idea>"` compares the idea with each template's purpose and answers in one of two ways:

- `approach.kind: "template"`: one fits. It says why, and what it is not for.
- `approach.kind: "compose"`: lay the page out for its content. The closest example, if there is one, is named for its parts and states.

It weighs what the page is for as well as the words. "A brand landing page to recruit community members" is a page that shows something, and does not lead to a member administration screen; "manage the permissions of community members" does. The answer is computed from the words and needs no model or network, so it can be wrong: a person's direction always comes first.

## The order of work

1. **Direction.** Facts and marked assumptions, then five directions for the whole page in words, and one chosen; the expected one may win when its subject is right and this product's own facts fill it ([`pottery-direction`](../skills/pottery-direction/SKILL.md)). A work screen that joins a product compares two layouts in words.
2. **Layout.** What stands where, at desktop and on a phone. Templates and effects may be opened from here on, for how something is made.
3. **Parts and tokens.** A component for each role that has one; plain HTML for the rest.
4. **Draft, judge, finish.** Write the whole page once. A context that did not make it looks at the screenshots and says whether to refine it or start from another direction. Polish, states, Drift and Verify come after that.

## Moving from an earlier version

Nothing has to change. Installed files, props, commands and JSON fields work as before.

| Before | Now |
| --- | --- |
| `pottery build --json` had `recommendation`, `alternatives`, `fallback` | The same, plus `approach` and `close`. When `approach.kind` is `compose`, `recommendation` is the closest example or PageShell, not advice to start there. A script that installs `recommendation` without looking should check `approach` first |
| `PageShell` always set the space around and between its parts | The same by default. `spacing="none"` is new; run `pottery add page-shell --dry-run` to see the change next to your edits |
| Drift reported `py-[12vh]`, `inset-[3rem]` and token backgrounds on Stack or Grid | It does not. No new error or warning takes their place, and exceptions written for them can go |
| `pottery-immersive` I0 and I10, `pottery` P16, `pottery-extend` E11 and `pottery-flow` F12 | Moved; `skills/retired-rules.json` says where. The numbers are not used again |
| Twelve skills | Thirteen, with `pottery-direction`. `pottery skills update` installs it and keeps files you edited |

## How it is checked

`pnpm test` keeps the skills agents read under 10,000 words together and 1,000 each, holds both languages to three sentences a rule, and fails if a skill makes a frame or a template a requirement again. The [diversity benchmark](../skills/evals/diversity/README.md) builds twelve pages with different jobs and compares how alike they come out.

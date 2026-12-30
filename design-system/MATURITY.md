# Component maturity

Each component has a maturity per implementation (`meta.maturity` in its `registry-item.json`). The lockfile records the maturity a product installed, and Drift reads it from there.

The levels and gates below follow what established systems do: GitHub Primer's lifecycle, GOV.UK's experimental and stable statuses, Carbon's component checklist, React Spectrum's pre-release stages, and USWDS and VA.gov's production-evidence rules. The thresholds are Pottery's own choices.

## Levels

| Level | What it promises a product team | How it shows up |
| --- | --- | --- |
| **experimental** | Nothing yet. The API and look may change or the component may be dropped in any release. Use it for prototypes, or on a non-critical screen whose owner accepts the risk. | Drift `experimental-usage` warns once per check, naming every experimental item that product code imports. The dashboard shows an amber pill. |
| **beta** | Safe in production. API changes are rare and ship with a migration note. | Blue pill in the dashboard, with a grey "Review pending" pill until the design review is recorded. Drift is silent. |
| **stable** | No breaking change to exports or props without a new major version and a migration note or codemod. Docs and accessibility review are complete. | Green pill in the dashboard. Drift is silent. |
| **deprecated** | Will be removed. Has a replacement and a removal date. | Drift `deprecated-usage` warns at each import. The dashboard shows a red pill. |

A product acknowledges an experimental import with a reason: `// pottery-ignore drift experimental-usage: pilot screen, owner accepts the risk`.

## experimental → beta

Machine-checkable (M) unless marked as human (H):

- **M** `registry-item.json` is complete and accurate: owner, exports, a Korean description in `i18n.ko`, and a `tokens` list that names every token the component's source uses. An empty list is right for a component that uses none (`[]`).
- **M** `spec.md` has these sections: **Usage** (when to use it and when not), **Variants**, **States**, **Accessibility** (keyboard, role, focus), and **Spacing** with a `pottery-rules` block.
- **M** The stories file has a story for each variant and each state listed in States, including disabled, focus-visible and error where they apply.
- **M** Drift is clean on the component's own source: no hardcoded values or arbitrary classes.
- **M** An automated accessibility check (axe) passes on every story in light and dark.
- **M** Interactive components have at least one keyboard interaction test.
- **H** Design review: the implementation matches the spec.

### Checking it

`pottery maturity [names…]` (run in the design system) reports, per component, which machine gates fail. It exits 1 only when a component marked beta or stable fails, or an effect or recipe fails the gates of its own level ([below](#effects-and-recipes)), and CI runs it. Library items with no UI file (`utils`, `effects`, `motion-base`) are exempt.

- **Spec sections** are `##` headings: `Usage`, `Variants`, `States`, `Accessibility`, `Spacing` in `spec.md`. The `pottery-rules` block sits in the spacing section.
- **Listed variants and states** are bullets that start with a name in backticks: ``- `disabled` — …``. Each needs a story export named in PascalCase (`focus-visible` → `FocusVisible`), or the story the bullet points to with ``→ `Sizes` ``. For a nonvisual state, use an explicit named test such as ``→ `unit:field.parse` `` in place of a preview. Keep rendered coverage for variants and visual or interactive states. Hover and pressed are pointer interactions a static story cannot show, so specs describe them in a prose line instead.
- **Tokens**: every token Drift finds in the source must be in `meta.tokens`. An entry can be a token (`color.primary.default`), a group (`color.primary` covers `.default` and `.hover`) or a namespace (`spacing.*`, for layout primitives that take any spacing token as a prop). Every entry must exist in the token set. Classes built at runtime are invisible to Drift, so list their tokens by hand.
- **Drift** runs on the component's source with class placeholders filled in, as `registry build` writes it. `raw-html` does not count inside a component.
- **Interactive** means the source uses an interactive Base UI part, cmdk, embla, react-day-picker or react-resizable-panels, renders a native control or link, or imports an interactive design-system component. `meta.interactive` in `registry-item.json` overrides the guess. An interactive component needs `<name>.test.tsx` that drives it from the keyboard (`user.keyboard`, `user.tab`).
- **axe** runs in the design system's tests (`pnpm test`), on every story in light and dark (`data-color-scheme`), with WCAG 2.x A and AA rules. The tests render in jsdom, which has no layout or CSS cascade, so axe's `color-contrast` rule is off there: `pottery tokens build` checks contrast for every token pair in both schemes instead, and contrast of each component's own pairs is a stable gate.

### Recording the design review

The reviewer records the design review in the component's `registry-item.json`, under `meta.reviews.design`:

```json
"meta": {
  "reviews": {
    "design": { "by": "@jane", "date": "2026-12-08", "notes": "Matches the spec. Compact padding looked tight; fine at default density." }
  }
}
```

- `by` is the reviewer's handle, `date` the day of the review (`YYYY-MM-DD`), and `notes` (optional) what they checked or let pass. The reviewer fills it in, in the same pull request as any fix the review asked for. [REVIEW.md](REVIEW.md) is the checklist.
- `registry build` carries it into the built item (`meta.pottery.reviews`) and the registry index.
- A beta or stable component without a record is **design review pending**. It stays beta: the gate's machine checks are what CI holds it to, and a pending review does not fail `pottery maturity`. The command counts pending reviews in its summary line and marks each one with `--all` (and in `--format json`, as `reviewPending`). The dashboard shows a "Review pending" pill next to the maturity pill.
- A malformed record (no `by`, or a date that is not `YYYY-MM-DD`) fails the meta gate.
- A component should be promoted only after its review. The default set was promoted before review, so every component in it shows "review pending" until a reviewer records one.

## beta → stable

- **M** Used in at least two products (counted from their lockfiles).
- **M** No change to exports or props for at least two registry releases or 60 days.
- **M** Visual regression baselines exist for every story; RTL and 320px-wide stories pass.
- **M** Contrast passes for every token pair the component uses.
- **H** Manual screen reader and keyboard audit (NVDA and VoiceOver), recorded with a date. It expires after 12 months.
- **H** API review.

A stable component whose audit expired, or whose accessibility check fails, goes back to beta.

## Effects and recipes

Catalog effects (`design-system/effects/<name>/`) and recipes (`design-system/recipes/<name>/`) have the same levels and their own gates. They move on their own, so unlike a component, one cannot even be experimental without its experimental gates: an experimental effect or recipe that fails one fails `pottery maturity`. The component gates above do not apply to them. All gates are machine-checkable; a design review is recorded the same way.

### To be experimental

- **M** A spec pair: `effect.md` and `effect.ko.md`, or `recipe.md` and `recipe.ko.md`.
- **M** A stories file (the item's `registry:example`, else `<name>.stories.tsx`) with a story tagged `immersive` (`tags: ["immersive"]` on the default export or on a story). verify runs its effect checks, the immersive conditions and the filmstrip on these stories.
- **M** A reduced-motion story: an export named `ReducedMotion` (or ending in it) that renders under `data-motion="reduce"`. The file must set `data-motion` to `reduce` (as a JSX attribute, in a decorator or in a spread object).

### experimental → beta

- **M** Include guidance in `## When not to use` or `## When not to use it` about behavior mismatches and alternatives.
- **M** Recipes that read scroll have a story whose `flow` has a `{ scroll: … }` step. A recipe reads scroll when its own source uses `ScrollScene` or `SceneLayer`, a scroll or view timeline (`animation-timeline`, `view-timeline`, `scroll-timeline`), Motion's `useScroll`, `useInView` or `whileInView`, a `scroll` event, `scrollY`, or an effect `scroll` binding. Imports from the motion base do not count: `usePlayback` only pauses.
- **M** Effects declare a tier: `meta.effect.tier` in `registry-item.json` is one of `T0`–`T3`, and every `tier:` that `defineEffect` declares in the effect's source equals it. Whether the effect really fits that tier is measured by `pottery verify` (`effect-tier`), not here.
- **H** Design review, recorded in `meta.reviews.design` as for components.

`pottery maturity --format json` lists them under `immersive`, each gate with the `level` it is required for; `summary.immersive` counts them, and `summary.blocking` includes them.

## Default registry

The current Base UI metadata lists 102 UI components, with 85 at beta and 17 experimental. The three supporting entries are tracked separately. `utils` is stable, while `motion-base` and `effects` are experimental.

These counts describe declared API maturity. See the [component map](../docs/component-map.ko.md) for the separate record of implementation improvements. To inspect current gates for one item, run `node ../packages/cli/dist/index.js maturity button` from `design-system` after building the workspace. Use `--all` in place of the name for an inventory decision.

## Historical snapshots

These results reflect the registry, review rules and documentation languages used on each date. Current component specifications use one English `spec.md`.

### 0.5.9 candidate · 2026-12-14

100 of 103 registry items are subject to mechanical checks. The 86 beta entries await design review. The stable entry is utils. All levels, including the 16 experimental entries, are unchanged. The following snapshot is historical.

### Default set · 2026-12-08

87 components: 86 beta, 1 stable (`utils`). Every UI component passes the machine gates of experimental → beta (`pottery maturity`), and none has a recorded design review yet:

| Gate | Met |
| --- | --- |
| Registry meta, with a token list that covers the source | 86 / 86 |
| Spec with the five sections, in English and Korean | 86 / 86 |
| A story for each listed variant and state | 86 / 86 (246 stories) |
| Drift clean on the component's own source | 86 / 86 |
| axe on every story, light and dark | 492 / 492 checks |
| Keyboard test for interactive components | 50 / 50 |
| Design review recorded (`meta.reviews.design`) | 0 / 86 |

All 86 are design review pending. 75 were promoted in the pull request that added the gate, before any review; the reviewer notes found while writing their specs are listed in that pull request. The other 11 were beta before the gate existed and have no review record either. `pottery maturity --all` lists them. Nothing has been through the stable gates yet.

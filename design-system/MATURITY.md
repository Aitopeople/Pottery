# Component maturity

Each component has a maturity per implementation (`meta.maturity` in its `registry-item.json`). The lockfile records the maturity a product installed, and Drift reads it from there.

The levels and gates below follow what established systems do: GitHub Primer's lifecycle, GOV.UK's experimental and stable statuses, Carbon's component checklist, React Spectrum's pre-release stages, and USWDS and VA.gov's production-evidence rules. The thresholds are Pottery's own choices.

## Levels

| Level | What it promises a product team | How it shows up |
| --- | --- | --- |
| **experimental** | Nothing yet. The API and look may change or the component may be dropped in any release. Use it for prototypes, or on a non-critical screen whose owner accepts the risk. | Drift `experimental-usage` warns at each import in product code. The dashboard shows an amber pill. |
| **beta** | Safe in production. API changes are rare and ship with a migration note. | Blue pill in the dashboard. Drift is silent. |
| **stable** | No breaking change to exports or props without a new major version and a migration note or codemod. Docs and accessibility review are complete. | Green pill in the dashboard. Drift is silent. |
| **deprecated** | Will be removed. Has a replacement and a removal date. | Drift `deprecated-usage` warns at each import. The dashboard shows a red pill. |

A product acknowledges an experimental import with a reason: `// pottery-ignore drift experimental-usage: pilot screen, owner accepts the risk`.

## experimental → beta

Machine-checkable (M) unless marked as human (H):

- **M** `registry-item.json` is complete: owner, exports, a non-empty `tokens` list, and a Korean description in `i18n.ko`.
- **M** `spec.md` and `spec.ko.md` both have these sections: **Usage** (when to use it and when not), **Variants**, **States**, **Accessibility** (keyboard, role, focus), and **Spacing** with a `pottery-rules` block.
- **M** The stories file has a story for each variant and each state listed in States, including disabled, focus-visible and error where they apply.
- **M** Drift is clean on the component's own source: no hardcoded values or arbitrary classes.
- **M** An automated accessibility check (axe) passes on every story in light and dark.
- **M** Interactive components have at least one keyboard interaction test.
- **H** Design review: the implementation matches the spec.

## beta → stable

- **M** Used in at least two products (counted from their lockfiles).
- **M** No change to exports or props for at least two registry releases or 60 days.
- **M** Visual regression baselines exist for every story; RTL and 320px-wide stories pass.
- **M** Contrast passes for every token pair the component uses.
- **H** Manual screen reader and keyboard audit (NVDA and VoiceOver), recorded with a date. It expires after 12 months.
- **H** API review.

A stable component whose audit expired, or whose accessibility check fails, goes back to beta.

## Where the default set stands (2026-12-08)

87 components: 75 experimental, 11 beta, 1 stable (`utils`).

| Gate | Met |
| --- | --- |
| Stories file | 86 / 87 |
| Korean spec and description | 86 / 87 |
| Token list in the registry | 82 / 87 |
| Spec with sections | 4 / 87 |
| Accessibility section in the spec | 3 / 87 |
| Component tests | 0 / 87 |

The specs and tests are what hold most components at experimental. Writing the spec sections and adding the axe and keyboard checks would let most of them reach beta without extra review capacity.

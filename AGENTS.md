# Working in Pottery

Use pnpm. Preserve unrelated work and honor requested checks and approvals.

## Start with the task

Read the affected source and its nearest test or spec. For UI work start with [pottery](skills/pottery/SKILL.md) and load only the procedure for the current step. For a new page, read [direction](skills/pottery-direction/SKILL.md) before effects. Maintain one English SKILL.md and English references per skill. Check Korean requests, search and product copy independently.

## Find the source of truth

- Start at the [documentation index](docs/README.md). Use [Foundations](design-system/FOUNDATIONS.md) for shared defaults, Components for reusable behavior and Patterns for optional ways to combine it. Keep page structure, content, style and deliberate differences under product control. Use Drift to review differences in context.
- Search by intent with `pnpm exec pottery find --kind component "chart legend" --json` in a configured project. Inspect `info <id> --api --json` for exports and installable features. Add `--spec` to a brief lookup for guidance.
- Edit component capabilities, verification cases and examples in `design-system/components/<id>/registry-item.json` under `meta.contract`. Keep one English `spec.md` per component. Maintain shared topics and group links in [discovery.json](design-system/discovery.json). Keep public IDs stable and install dependencies explicit.
- Consult plans, research and evaluation logs for a specific decision or historical question. Verify current behavior against source and tests. Change source files before rebuilding generated outputs.

Consult plans, research and evaluation logs only for a specific decision or historical question. Drafts and archived handoffs describe proposals or past work. Check current behavior against source and tests.

For recurring mistakes, first look for an existing check or tool that could give better feedback. Keep shared skill rules short and put situational detail in linked references. Preserve project-specific choices and avoid making examples or extra checks mandatory.

## Verify the change

Batch related edits. Start with the smallest relevant check and widen after a failure or when dependencies are unclear.

While editing, check affected tests and use quick previews as needed. At feature completion cover affected UI once with ordinary conditions. Share results across build and review. Recheck failures, gaps and invalidated inputs. Reserve full inventories and independent model sweeps for requests or relevant release decisions.

| Change | Check |
| --- | --- |
| Documentation | Inspect the diff and links. Run `git diff --check`. |
| Skill rules | On a fresh checkout run `pnpm build`. Check English rules and localized behavior, run `pnpm --filter @ptry/cli build` and `pnpm exec vitest run --project packages skills-lint.test.ts skills/lint.test.ts`. |
| Code | Run `pnpm exec vitest run <path>` and `pnpm test:changed` before committing. Zero targets give no coverage. |
| UI or shared design | Follow [browser checks](CONTRIBUTING.md#choosing-checks-during-development). Rebuild shared outputs and test affected callers. |
| Installation or recovery | Follow [consumer checks](CONTRIBUTING.md#testing-local-installation-changes). |

At feature completion follow [feature checks](CONTRIBUTING.md#finishing-a-feature). Report what passed, failed or remains unchecked. Before a PR follow [PR checks](CONTRIBUTING.md#before-you-open-a-pull-request). Before release follow [release checks](CONTRIBUTING.md#releases), including workspace isolation, monitoring and cleanup for large runs.

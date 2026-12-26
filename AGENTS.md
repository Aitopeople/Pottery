# Working in Pottery

Use pnpm. Preserve unrelated work and honor requested checks and approvals.

## Start with the task

Read the affected source and its nearest test or spec. For UI work start with [pottery](skills/pottery/SKILL.md) and load only the procedure for the current step. For a new page, read [direction](skills/pottery-direction/SKILL.md) before templates or effects. Agents use English skill files. Check the Korean copies when editing skills.

Use only Pottery skills for UI design, implementation, review and evaluation. Keep external research separate. Evaluate Pottery in a fresh context using project skills alone and disclose any outside skill used.

Consult plans, research and evaluation logs only for a specific decision or historical question. Drafts and archived handoffs describe proposals or past work. Check current behavior against source and tests.

## Verify the change

Batch related edits. Start with the smallest relevant check and widen after a failure or when dependencies are unclear.

| Change | Check |
| --- | --- |
| Documentation | Inspect the diff and links. Run `git diff --check`. |
| Skill rules | On a fresh checkout run `pnpm build`. Check both languages, run `pnpm --filter @ptry/cli build` and `pnpm exec vitest run --project packages skills-lint.test.ts skills/lint.test.ts`. |
| Code | Run `pnpm exec vitest run <path>` and `pnpm test:changed` before committing. Zero targets give no coverage. |
| UI or shared design | Follow [browser checks](CONTRIBUTING.md#choosing-checks-during-development). Rebuild shared outputs and test affected callers. |
| Installation or recovery | Follow [consumer checks](CONTRIBUTING.md#testing-local-installation-changes). |

At feature completion follow [feature checks](CONTRIBUTING.md#finishing-a-feature). Report what passed, failed or remains unchecked. Before a PR follow [PR checks](CONTRIBUTING.md#before-you-open-a-pull-request). Before release follow [release checks](CONTRIBUTING.md#releases), including workspace isolation, monitoring and cleanup for large runs.

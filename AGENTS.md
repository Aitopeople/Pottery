# Working in the Pottery repository

Use pnpm. Respect any checks and approvals the user requested. Choose the smallest scope that covers the risk, then widen it if a check fails or dependencies are unclear. Batch related edits before running checks. Keep unrelated local work intact.

Use only Pottery's own skills for UI design, implementation, review and evaluation in this repository. Treat external skills and design systems as research references only. Keep reference findings separate from implementation instructions. Use a fresh context with only the project skills when assessing Pottery on its own. Disclose any outside skill used in a run.

## During development

| Change | First check |
| --- | --- |
| Prose and links | Inspect the diff and links, then run `git diff --check`. |
| Skill instructions | Check English and Korean together. Run `pnpm --filter @ptry/cli build` and `pnpm exec vitest run --project packages skills-lint.test.ts skills/lint.test.ts`. On a fresh checkout run `pnpm build` first. |
| Isolated code change | Run the affected test file with `pnpm exec vitest run <path>`. Use `pnpm test:changed` for related imports while changes are still uncommitted. A run with no matching tests gives no coverage. |
| Local UI edit | Check the affected page and story, including narrow layout and the changed locales. Inspect the rendered result. For long values check the parent’s inner edges at double text. For keyboard changes use actual key presses and assert visible focus. Keep existing behavior and accessible names intact. |
| Shared components, tokens, templates or providers | Rebuild affected outputs. Include importing screens outside the edited folder. Test the interactions and failure states that could change. |

### Choosing browser checks

- In the consuming app, inspect `pnpm exec pottery verify --changed --plan`. Include `--base <ref>` for committed changes. For a fresh installation without comparable Git history, name the installed files or story ids. A plan estimates cost and does not check the UI.
- During iteration use `--quick` on the affected targets. Finish with the ordinary affected check, widening to `--stress` for shared layouts or missing narrow tags and `--set full` on affected stories for engine, keyboard or language-order risks. Include failure and recovery paths. Respect user deferrals.
- Keep the previous report. For deterministic development checks, use `--resume <key>` from the first run. Change the key whenever external data, linked dependencies or environment change. Distinguish new renders, retained evidence, unknown dependencies and missing conditions. Use fresh, complete evidence for release.

For installation and recovery changes, run a disposable consumer with an existing helper and separate theme modes. Compare source, base copies and lock before and after. Include stale plans, a newer local edit and an interrupted writer. Keep recovery records private. Record which real workflows and devices were exercised.

## At a feature boundary

- Run the affected typechecks and tests once on the finished change. Use `pnpm typecheck` for changes spanning packages. For uncertain impact, run the wider suite.
- Get a fresh review for consequential actions, cross-screen workflows, shared behavior or an explicit request. Keep approvals for open decisions. Check authorization, error recovery, keyboard use and focus where relevant.
- Reuse a result only if the inputs, dependencies, tool settings, targets and conditions still match. Retain original evidence. After a fix rerun affected checks. Report what passed, failed or remained unchecked.
- Use the isolated model evaluations only for a requested comparison or a release decision about the affected skills. Start with a targeted run. Keep detailed outputs local. Record findings and limitations in `skills/evals/results/ledger.md`.

## Before release

Follow [CONTRIBUTING.md](CONTRIBUTING.md) and the [release workflow](.github/workflows/release.yml). Run `pnpm test:all` once for the final revision. It includes the default test projects. Check package contents and offline installation. Keep the CI matrix and maturity checks. Leave human design approval to the reviewer.

### Large release checks

- Create a dedicated workspace for each run outside the working checkout and the Windows user's Temp directory. Run the checks there. Set `TEMP`, `TMP` and `TMPDIR` to a subdirectory of that workspace for the verification process and its children only.
- Track both the number of temporary files and their total size before the run, periodically during it and after cleanup. Include disposable copies and their installed dependencies in these measurements.
- On success, failure or cancellation, preserve the evidence and remove only unneeded copies, dependencies and temporary files created by this run. Leave shared caches, the pnpm store and other workspaces intact. Report any leftovers and their paths.

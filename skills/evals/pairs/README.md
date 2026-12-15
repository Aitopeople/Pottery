# Paired Pottery checks

Use this for a targeted comparison or a release decision. A is a saved folder of Pottery skills. B is this checkout. Record the revisions, registry, tool versions and generated rule hashes. The task, allowed interfaces, model, effort, timeout and runtime must match. A catalog change starts a separate experiment.

## Start with the plan

Run from the workspace root after `pnpm build`. Use a new directory outside the repository for each trial. The first two commands show the plan and input bytes locally.

```sh
pnpm exec node skills/evals/pairs/run.mjs /baseline/skills /local/dry
pnpm exec node skills/evals/pairs/decisions.mjs /baseline/skills /local/questions
```

`--execute` uses the logged-in Codex CLI and can incur model charges. The generator receives synthetic tasks, a small API list and six English Pottery rule excerpts. Browser and project tools are excluded. Each turn uses a fresh directory. The decision probe separately tests all skills with Korean and English rules, in groups of four. It withholds the expected labels and uses the same observations on both sides.

```sh
pnpm exec node skills/evals/pairs/run.mjs /baseline/skills /local/pilot --execute
pnpm exec node skills/evals/pairs/decisions.mjs /baseline/skills /local/decisions --execute
```

After validating the pilot, `--full` exercises all six tasks three times per side. `--tasks=layers` narrows it to one. Keep the same model on both sides with `--model=<id>`. Classify a stopped run as incomplete and preserve its costs.

## Observe the generated UI

Review each TSX before executing it. Use a disposable, clean Pottery consumer with the dependencies, Vite config layout, global styles, TypeScript and aliases of `examples/order-table`. Install the UI roles in `tasks.mjs` and their dependencies with the candidate CLI. Both sides share that installation. Keep credentials and unrelated files out of the consumer. The generated code runs in a real browser using local resources.

```sh
pnpm exec node skills/evals/pairs/consumer.mjs /installed/consumer /local/pilot pilot1
pnpm exec node skills/evals/pairs/report.mjs /local/pilot pilot1.json drift-pilot1.json
```

The consumer creates a new fixture in `.pottery/cache/pairs-<label>`. It runs strict TypeScript, checks the exact set of samples with Drift, then drives Chromium with real keys and pointers. It saves hashes, exit codes, checks and screenshots locally. Inspect the typecheck log, console, raw Drift results and screenshots. A passing browser observation says nothing about human approval. Use a new label for a repeat on identical TSX, record observer mistakes and their corrections, and never count that repeat as a new generation.

The report counts a behavioral success only with all expected observations and no Drift error. Confirm the separate batch typecheck before reporting an overall result. Missing calls, mismatched IDs, incomplete tags and missing costs are gaps. An optional final argument `"uncached,cached,output"` supplies three numeric rates per million tokens in a single currency. The report includes failures in the numerator. Keep the first attempt, repairs and any revised catalog in separate summaries. Compare spreads and denominators before drawing conclusions. The ledger contains aggregate results only.

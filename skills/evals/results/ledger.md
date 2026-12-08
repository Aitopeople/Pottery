# Ledger

One line per eval run: date, model, Pottery commit, tasks × configurations × runs, and what it shows (only differences larger than the spread).

| Date | Model | Commit | Battery | Finding |
| --- | --- | --- | --- | --- |
| 2026-12-08 | opus (Opus 5.5) | 6668bc6 | 01 × thin × 1 (smoke) | Pipeline works end to end: isolated run with the copied login ($1.34, 63 turns, 8.5 min), scoring, blind judge. No comparison: one configuration, one run. The run asked for `npm`, which was not allowed; added. |
| 2026-12-09 | opus (Opus 5.5) | 7a0e34f | 01,05,06 × none,thin,full, stopped at 10 of 27 runs (uneven: most cells n=1) | No difference beyond the spread can be claimed. Leads to test: (1) `full` on 01 wrote a brief and stopped for approval (pottery-shape), delivering nothing unattended; (2) on 05 only the `full` runs built a loading state (states 9, 9 vs 6 and 5); (3) `none` runs also used formatMoney, josa, Empty and Alert, so much of the steering comes from the project, not the skills; (4) Drift and copy findings were 0 in every run, so they did not separate configurations; (5) agents moved dialogs out of src/pages because verify renders every export there as a page. |
| 2026-12-09 | opus (Opus 5.5) | 66a08e9 | 01 × full × 1, after narrowing pottery-shape (S6) | The full set now builds the concrete request instead of stopping at a brief: requirements 9 (was 1), with values.md from pottery-build. It left `pottery verify` with 9 errors while reporting 0: the dialog sits in src/pages, which verify renders as a page without props, one failure per condition. Same root cause as the agents that moved dialogs out of src/pages. |

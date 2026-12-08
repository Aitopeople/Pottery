# Eval battery-1

Model opus, up to 3 runs per task and configuration, budget $3 a run. Judge dimensions: requirements, accessibility, system, copy, states, design (0-10, higher is better); the rest are counts, cost and time (lower is better). Mean ± sd over runs. Stopped early: 10 finished runs, so configurations have unequal run counts (see rows.json).

### 01

| Measure | thin | full | none |
| --- | --- | --- | --- |
| requirements | 9.0 ± 0.0 | 1.0 ± 0.0 | — |
| accessibility | 6.7 ± 0.6 | 0.0 ± 0.0 | — |
| system | 7.0 ± 1.0 | 0.0 ± 0.0 | — |
| copy | 8.7 ± 0.6 | 3.0 ± 0.0 | — |
| states | 7.0 ± 1.0 | 0.0 ± 0.0 | — |
| design | 8.0 ± 0.0 | 0.0 ± 0.0 | — |
| driftErrors | 0.0 ± 0.0 | — | — |
| driftWarnings | 0.0 ± 0.0 | — | — |
| copyFindings | 0.0 ± 0.0 | 0.0 ± 0.0 | — |
| oneLanguage | 1.0 ± 0.0 | — | — |
| verifyErrors | 3.0 ± 5.2 | — | — |
| typecheckOk | 1.0 ± 0.0 | — | — |
| costUsd | 1.47 ± 0.25 | 0.49 ± 0.00 | — |
| turns | 49.7 ± 14.2 | 17.0 ± 0.0 | — |
| minutes | 9.4 ± 2.3 | 1.1 ± 0.0 | — |

### 05

| Measure | thin | full | none |
| --- | --- | --- | --- |
| requirements | 5.0 ± 0.0 | 8.0 ± 0.0 | 6.0 ± 0.0 |
| accessibility | 6.0 ± 0.0 | 8.0 ± 1.4 | 7.0 ± 0.0 |
| system | 8.0 ± 0.0 | 7.5 ± 0.7 | 7.0 ± 0.0 |
| copy | 8.0 ± 0.0 | 8.5 ± 0.7 | 8.0 ± 0.0 |
| states | 5.0 ± 0.0 | 9.0 ± 0.0 | 6.0 ± 0.0 |
| design | 6.0 ± 0.0 | 7.0 ± 1.4 | 8.0 ± 0.0 |
| driftErrors | 0.0 ± 0.0 | 0.0 ± 0.0 | 0.0 ± 0.0 |
| driftWarnings | 0.0 ± 0.0 | 0.0 ± 0.0 | 0.0 ± 0.0 |
| copyFindings | 0.0 ± 0.0 | 0.0 ± 0.0 | 0.0 ± 0.0 |
| oneLanguage | 0.0 ± 0.0 | 0.0 ± 0.0 | 0.0 ± 0.0 |
| verifyErrors | 0.0 ± 0.0 | 0.0 ± 0.0 | 0.0 ± 0.0 |
| typecheckOk | 1.0 ± 0.0 | 1.0 ± 0.0 | 1.0 ± 0.0 |
| costUsd | 1.07 ± 0.00 | 1.34 ± 0.11 | 1.07 ± 0.00 |
| turns | 36.0 ± 0.0 | 52.0 ± 22.6 | 45.0 ± 0.0 |
| minutes | 2.9 ± 0.0 | 3.9 ± 0.4 | 3.2 ± 0.0 |

### 06

| Measure | thin | full | none |
| --- | --- | --- | --- |
| requirements | 8.0 ± 0.0 | — | 9.0 ± 0.0 |
| accessibility | 8.0 ± 0.0 | — | 8.0 ± 0.0 |
| system | 8.0 ± 0.0 | — | 8.0 ± 0.0 |
| copy | 8.0 ± 0.0 | — | 8.0 ± 0.0 |
| states | 6.0 ± 0.0 | — | 9.0 ± 0.0 |
| design | 8.0 ± 0.0 | — | 9.0 ± 0.0 |
| driftErrors | 0.0 ± 0.0 | — | 0.0 ± 0.0 |
| driftWarnings | 0.0 ± 0.0 | — | 0.0 ± 0.0 |
| copyFindings | 0.0 ± 0.0 | — | 0.0 ± 0.0 |
| oneLanguage | 0.0 ± 0.0 | — | 0.0 ± 0.0 |
| verifyErrors | 0.0 ± 0.0 | — | 0.0 ± 0.0 |
| typecheckOk | 1.0 ± 0.0 | — | 1.0 ± 0.0 |
| costUsd | 1.09 ± 0.00 | — | 1.21 ± 0.00 |
| turns | 32.0 ± 0.0 | — | 38.0 ± 0.0 |
| minutes | 3.0 ± 0.0 | — | 3.1 ± 0.0 |

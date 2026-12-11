---
name: pottery-flow
description: Use when the user asks to take a UI request in a Pottery project from start to finish, asks to run the Pottery flow, or wants to resume one. Guides the main conversation from the brief and variants through the build, states and an independent review. For a request about a single step, use that step's skill directly.
metadata:
  pottery-kind: procedure
  pottery-info-schema: 1
---

# Flow

> The user decides what to build and whether to accept it. The files show which decisions still stand.

## Inputs

- The request, the screens it touches, and the project settings from `pottery info`.
- A task name for `.pottery/work/<task>/`, or the existing task folder when resuming.

## Rules

- **F1** Run one stage at a time in the main conversation, in the order shape → variants → build → states → review. Read each stage's skill and check its “Done when” before advancing. Record any check that could not run.
- **F2** Read the evidence on disk. Look for `status: approved` in `brief.md`, `status: chosen` in `variants.md` (or a recorded reason for skipping each), and the four sections in `review.md`. A stage name or chat summary alone cannot establish a decision.
- **F3** Record the user's words in `flow.md` when marking an approval, a choice or acceptance. A request for changes keeps the decision open. Clarify an ambiguous answer. With nobody to answer, end the turn at the decision.
- **F4** At a decision, send one message with the question, the artifact's path, the options, your recommendation and reason, and what follows the answer. End the turn there.
- **F5** Group questions from the same stage. During build, collect value decisions under `pottery-build` B1 and missing-part decisions under `pottery-extend`. Collect wording proposals for the final review.
- **F6** Give each skipped stage a reason in `flow.md`. A concrete request can skip the brief under `pottery-shape` S6. Skip variants when there is no open design question or the user asks to skip them. Record assumptions for the final report.
- **F7** Return to the stage that owns a decision to change it. Log the return and its reason. For a changed brief, mark it `draft`, show what changed and get approval again. For a changed variant, reopen the choice and wait for the user. List any files a rollback would discard and ask before discarding them.
- **F8** Give review to a fresh context with the task, its base ref, its work folder and the installed `pottery-review/SKILL.md` path. Keep the builder's conversation and rationale out of the handoff.
- **F9** Fix a check or verify error in its stage and rerun the check. If the same error survives two fixes, stop and report the error and both attempts. If Blocking findings survive two review/fix rounds, stop and show the user what remains and what was tried.
- **F10** Report the final `pottery check` and `pottery verify` results according to `pottery` P9, including what was not verified. Commit only on request. Keep the flow local and leave registry design review to the human reviewer under `pottery-review` R3.

## Steps

1. **Start or resume.** For a new task, copy [the flow template](references/flow-template.md) to `.pottery/work/<task>/flow.md`. Before editing, record the task, date, current commit as `base` and `stage: shape`. Keep that base throughout. After interruption or a user's reply, reread the existing stage, decision files and log. Check that stage's “Done when” and continue at the first unmet condition. Update the stage and append its evidence as work advances.
2. **Shape.** For an open request, follow `pottery-shape`. Show the draft brief and ask the user to approve or revise it (F4). Keep it in draft on revision and show it again. On approval, record the words and set `status: approved`. For a concrete request, follow F6.
3. **Variants.** Take the open design question to `pottery-variants`, or record the skip. Show the checked variants, screenshots and recommendation. Wait with `variants.md` in draft. After the user chooses, record the choice and finish that skill's cleanup before building. If two rounds leave the question unresolved, return to shape (F7).
4. **Build, then states.** Give `pottery-build` the approved brief or concrete request and the chosen variant, if any. Record the screen and `values.md`. Then use `pottery-states` to cover the requested states with stories and `states.md`. Separating a view from its data to show a state belongs in this stage. If verify is unavailable, record why under Not verified and carry that limitation forward.
5. **Independent review.** Pass F8's four inputs to a fresh general-purpose subagent. Ask it to follow the review skill against the task's diff from `base`, including uncommitted and new files, and read the task artifacts. Ask it to return the `review.md` path, counts for Fixed, Blocking, Recommended and Not verified, final check and verify summaries, and wording proposals. It may apply the review skill's in-scope fixes. Keep commits and pushes outside the handoff. Without a fresh subagent, fill in this line for the user and stop until a new session returns the report: “In a new session, follow <installed review skill path> to review <task> from <base> using <work folder> and return the report there.”
6. **Final decision.** Lead with any verification that could not run. Show the report and where to see the screen in the dashboard's Pages or Components, and present wording proposals together under R7. Ask the user to accept, request fixes or return to a stage. A wrong template or changed frame goes to the user here for a build or shape decision. Keep `stage: review` while waiting. For a rebuild, use the report as input and get another fresh review. On acceptance, apply only the approved wording, run final check and verify, update the report and record the reply. Set `stage: done` when the accepted work meets the completion conditions.

## Done when

- Each stage has its evidence or a reason for skipping it. Decisions in the log quote the user.
- A fresh reviewer returned all four sections, and the user saw the report and answered. Any unresolved Blocking finding is back with the user (F9).
- The final report gives the last check and verify results, assumptions and unverified conditions (F10).

## Before you finish

| Look for | Fix |
| --- | --- |
| Work beyond a draft brief or a draft choice | Reopen the decision from disk and wait for the user's words (F2–F4) |
| An empty stage entry for a concrete request | Record the skipped stage's reason and the assumptions (F6) |
| A later stage silently changing a decision | Log the return and reopen the decision in its owning stage (F7) |
| A review from the builder or a handoff missing its baseline | Give the four inputs to a fresh context (F8) |
| Repeated attempts with the same unresolved finding | Report the attempts and remaining evidence at the limit (F9) |
| A done stage with a pending user decision or stale check results | Reopen the stage, get the reply and report the last runs (F3, F10) |

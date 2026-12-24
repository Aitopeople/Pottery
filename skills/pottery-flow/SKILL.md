---
name: pottery-flow
description: Use when delivering an open UI goal, a multi-step flow, a shared change or a consequential action such as payments or access. Also use for explicit end-to-end review and pending decisions. For a bounded single-screen feature use pottery-build. For a settled local edit use pottery directly.
metadata:
  pottery-kind: procedure
  pottery-info-schema: 1
---

# Flow

> The user decides what to build and whether to accept it. The files show which decisions still stand.

## Inputs

- The request and the screens it touches.
- A task name for `.pottery/work/<task>/`, or the task folder when resuming.

## Rules

- **F1** Work in order: shape → variants → build → states → review, reading only the active skill and checking its completion conditions before moving on.
- **F2** Read decisions from disk: `status: approved` in `brief.md`, `status: chosen` in `variants.md`, or a recorded reason for skipping, and the four sections in `review.md`.
- **F3** Record the user's words in `flow.md` when marking an approval, a choice or acceptance. A correction or an answer to one question keeps the decision open. With nobody to answer, end the turn at the decision.
- **F4** At a decision, send one message with the question, the artifact's path, the options, your recommendation with its reason, and what follows. End the turn there.
- **F5** Ask questions of one stage together: values under `pottery-build` B1, missing parts under `pottery-extend`, wording in the final review.
- **F6** Skip shape for a concrete request (`pottery-shape` S6). Skip variants when the user says so, or when a chosen direction, the brief or the screen being changed settles the design; otherwise write the direction (`pottery-direction` D1) and build it, stopping for a choice only under `pottery-variants` V10.
- **F7** To change a decision, return to the stage that owns it and log why. A changed brief is a `draft` again. List files a rollback would discard and ask first.
- **F8** Give review to a fresh context with four things: the task, its base ref, its work folder and the path of the installed `pottery-review/SKILL.md`.
- **F9** If the same error survives two fixes, or Blocking findings survive two rounds, stop and report what remains and what was tried.
- **F10** Report the last check and verify results and what was not verified (`pottery` P9). Commit only on request.
- **F11** Carry one record per risk from task to review: the consumer, the trigger, the expected and the actual result, and the evidence path.

## Steps

1. **Start or resume.** Copy [the flow template](references/flow-template.md) to `.pottery/work/<task>/flow.md` and record the task, date, current commit as `base` and `stage: shape`. When resuming, reread the files and go on at the first unmet condition.
2. **Shape.** Follow `pottery-shape`, or F6 for a concrete request. Show the brief and wait; on approval record the words.
3. **Variants.** Follow `pottery-variants` when a choice is open, or record why it is skipped (F6). Nothing is built in the product screen before the choice.
4. **Build and states.** Follow `pottery-build` and `pottery-states` together, with the notes in `values.md` and `states.md`. Record inputs, targets, conditions and report paths in `flow.md`.
5. **Independent review.** Set `stage: review` and send F8's four things to one fresh reviewer. Without a subagent, stop and give the user a line to paste in a new session. Confirm that every assigned screen was looked at.
6. **Final decision.** Lead with what could not be verified, then the report, where to see the screen and the wording proposals (`pottery-review` R7). Ask the user to accept, request fixes or return to a stage. After fixes rerun check and verify on what changed, and mark `done` once the conditions hold.

## Done when

- Each stage has its evidence or a reason for skipping it, and decisions quote the user.
- A fresh reviewer returned all four sections, and the user saw the report and answered.

## Before you finish

| Look for | Fix |
| --- | --- |
| Work beyond a draft brief or a draft choice | Reopen the decision from disk and wait (F2, F3) |
| A stage skipped without a reason, or a decision changed silently | Record it, or return to its stage (F6, F7) |
| A done stage with a pending decision or stale results | Reopen it and report the last runs (F3, F10) |

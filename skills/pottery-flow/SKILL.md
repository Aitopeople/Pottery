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

- The request, the screens it touches, and the project settings from `pottery info`.
- A task name for `.pottery/work/<task>/`, or the existing task folder when resuming.

## Rules

- Keep page URLs, reload and Back working for linked lists. Keep transient search paging local and reset it when the query changes.

- **F1** Work in order: shape → variants → build → states → review. Read only the active skill. Check its completion conditions before moving on. Only the screenshot inspection can carry over from step 4 to 5. Record any unavailable checks. For adoption, keep install, theme, dependency and skill changes separate. Recheck the last operation before proceeding after an interruption.
- **F2** Read the evidence on disk. Look for `status: approved` in `brief.md`, `status: chosen` in `variants.md` (or a recorded reason for skipping each), and the four sections in `review.md`. A stage name or chat summary alone cannot establish a decision.
- **F3** Record the user's words in `flow.md` when marking an approval, a choice or acceptance. A correction or an answer to a scope question alone keeps the decision open. For a draft brief, apply S5 of `pottery-shape` and stay at `shape` until the user approves the brief. Clarify an ambiguous answer. With nobody to answer, end the turn at the decision.
- **F4** At a decision, send one message with the question, the artifact's path, the options, your recommendation and reason, and what follows the answer. End the turn there.
- **F5** Group questions from the same stage. During build, collect value decisions under `pottery-build` B1 and missing-part decisions under `pottery-extend`. Collect wording proposals for the final review.
- **F6** Skip shape for a concrete request under `pottery-shape` S6. For a concrete addition to a simulated screen, stay in that simulation through independent review. Skip variants when the user asks to omit them or the request, approved brief, existing screen or component spec settles the design. On a marketing page with no direction, being told to go ahead without choosing also skips them: build the one direction `pottery-immersive` I0 picks. Record what settles it and any assumptions in `flow.md`. Approval of the job or permission to assume routine details leaves an open design choice with the user.
- **F7** Return to the stage that owns a decision to change it. Log the return and its reason. For a changed brief, mark it `draft`, show what changed and get approval again. For a changed variant, reopen the choice and wait for the user. List any files a rollback would discard and ask before discarding them.
- **F8** Give review to a fresh context with the task, its base ref, its work folder and the installed `pottery-review/SKILL.md` path. Keep the builder's conversation and rationale out of the handoff.
- **F9** Fix a check or verify error in its stage and rerun the check. If the same error survives two fixes, stop and report the error and both attempts. If Blocking findings survive two review/fix rounds, stop and show the user what remains and what was tried.
- **F10** Report the final `pottery check` and `pottery verify` results according to `pottery` P9, including what was not verified. Commit only on request. Keep the flow local and leave registry design review to the human reviewer under `pottery-review` R3.
- **F11** Carry one record per risk from the task to review. Include the consumer, fixture, trigger, expected observation, actual outcome and evidence path. Mark skipped, blocked and inapplicable separately, with reasons. If a shared source, setup, fixture or probe changes, reopen affected consumers even if the story did not change. Keep unrelated evidence under P10. Record planned scope, fresh renders, retained evidence and gaps separately. Respect deferred checks across handoffs.
- **F12** For immersive work pass the scene, seed, timing, input path, original filmstrip and missing device checks to review. Preserve the failed run beside the control. Do not reuse live evidence.

## Steps

1. **Start or resume.** For a new task, copy [the flow template](references/flow-template.md) to `.pottery/work/<task>/flow.md`. Before editing, record the task, date, current commit as `base` and `stage: shape`. Keep that base throughout. After interruption or a user's reply, reread the existing stage, decision files and log. Check that stage's “Done when” and continue at the first unmet condition. Update the stage and append its evidence as work advances.
2. **Shape.** For an open request, follow `pottery-shape`. Separate decisions about the job from choices about how people will use the screen. If two plausible arrangements would change where an action is found or how a person completes it, put that question under Open questions in the draft. Show the brief and ask for approval or revisions. On approval, record the words, set `status: approved` and enter `stage: variants`. For a concrete request, take the F6 shortcut.
3. **Variants.** Read the brief and the reply together. If a design question remains, follow `pottery-variants` inside `src/variants/<task>/` with its work-folder evidence and required registry dependencies. Before editing the product screen, show the checked alternatives and how to identify each one, recommend one and end the turn. Continue when `variants.md` records the user’s choice among the alternatives shown, or when F6 accounts for the skip. Move the chosen view into place and remove the temporary variants as that skill directs. After two unresolved rounds return to shape (F7).
4. **Build and states.** Resolve B6. Follow the brief or concrete request and any chosen variant. Build the screen and stories together. Batch reads and keep notes in `values.md` and `states.md` short. Run check, typecheck and named verify targets once. In `flow.md` record inputs, targets, conditions and original report paths (P9–P10). Inspect failures immediately. Assign the full screenshot pass to step 5 and keep it pending until verified.
5. **Independent review.** Set `stage: review`. Send only F8’s four inputs to one fresh reviewer with no inherited conversation. Require the review skill, original evidence and all assigned screens. Wait without polling or repeating checks. Request only the `review.md` path, four section counts, final check and verify summaries and wording proposals. Read the report and confirm screenshot coverage before asking for acceptance. Without a fresh subagent, fill in the paths and stop until the report arrives. “In a new session, follow <installed review skill path> to review <task> from <base> using <work folder> and return the report there.”
6. **Final decision.** Lead with any verification that could not run. Show the returned report and the screen’s location in the dashboard. Present wording proposals together under R7 and ask the user to accept, request fixes or return to a stage. Stay at `review` until they answer this report. For a conflict with the approved structure or behavior, let the user choose build or shape, then get a fresh review of the rebuilt screen. Apply only approved wording. If acceptance changes code, copy or stories, rerun check and verify on the affected scope and update the report. Otherwise use the reviewer’s last results. Record the reply and mark `done` once the completion conditions hold.

## Done when

- Each stage has its evidence or a reason for skipping it. Decisions in the log quote the user.
- A fresh reviewer returned all four sections and verified every assigned page and state, and the user saw the report and answered. Any unresolved Blocking finding is back with the user (F9).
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
| A shared fix has only a standalone test | Name the importing screens and rerun the changed promise in context. Keep unchanged evidence linked (F11) |

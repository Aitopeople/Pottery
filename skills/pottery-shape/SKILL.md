---
name: pottery-shape
description: Use when a request in a Pottery project names a goal or a problem but leaves open what to build ("make returns easier", "operators spend too long on refunds", "a site for our community"), or when the user asks for a brief or plan first. Turns it into a brief in words (the job, who it is for, the impression to leave, places and actions, limits) and stops for the user's approval. Not for a request that already says what the person does and what results; build that directly.
metadata:
  pottery-kind: procedure
  pottery-info-schema: 1
---

# Shape

> Decide what to build and for whom before how it looks.

## Inputs

- The request, in the user's words, and the screens it touches.
- Known constraints: deadline, platforms, languages, data that exists or does not.
- What exists about the brand, the content, the audience and the look: guidelines, references, copy, images, a product.

## Rules

- **S1** Describe places, actions and outcomes in words, not layouts or pixel values. Keep a design choice the user made as a constraint, and leave the open ones to `pottery-direction`.
- **S2** Respect a stated time budget: if the job does not fit, name the trade-off and ask before cutting a requested outcome. With no limit, keep the scope and label estimates as assumptions.
- **S3** "Not doing" lists at least one thing, and always the dark patterns: no consent or promotion sheet on entry, no screen without a way out or a way to decline, no fake or duplicate buttons.
- **S4** Derive places and actions from the task. A component noted beside one is a note on cost, not layout.
- **S5** Ask for approval of the whole draft, apart from its open questions. A reply that settles one detail leaves it `status: draft`; mark it `approved` when the user accepts the brief or says to proceed with it.
- **S6** A named action, object and result goes straight to build, once missing business facts are settled (`pottery-build` B6).
- **S7** Write constraints someone could observe: what stays in order for reading, what shares a line for comparing, where the person returns.
- **S8** For a scene or an effect, say what motion explains, what remains without it, and where the person can pause or skip it.
- **S9** Record what the design has to work with: the brand's character, what the content is like, who comes and in what place, references, and the impression to leave. Ask once for what would change the design, and mark the rest open.

## Steps

1. **Open or not.** If S6 applies, stop using this skill and build.
2. **Job.** When (situation), I want to (motivation), so I can (outcome). For a page people come to read, look or be persuaded, say what they should know, feel or do after.
3. **Context.** Who, how often, on which device and input, in which languages, and S9.
4. **Places.** Look at the screens and parts that exist, then list the places, the actions in each and where each leads (S4).
5. **Limits.** The time budget, agreed cuts and Not doing (S2, S3).
6. **States and done.** Seed the states (empty, loading, errors, long or missing data, success), and write outcomes someone can observe.
7. **Write and stop.** Fill [the template](references/brief-template.md) at `.pottery/work/<task>/brief.md`, show it and wait (S5). After approval go on with `pottery-flow` when the user wants the working screen.

## Done when

- `brief.md` has every section filled in or marked as an open question.
- The user has seen it, and it is `approved` only because they said so.

## Before you finish

| Look for | Fix |
| --- | --- |
| Every page described as a list with filters and actions, whatever it is for | Go back to who comes and what they leave with (step 2, S9) |
| Work started while the brief says `draft` | Stop, and ask for approval (S5) |

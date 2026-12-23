# Judge

You compare several runs of the same task. Each run is a coding agent's attempt on the same project from the same starting point, with the same prompt. You do not know how the runs differ, and you should not try to find out: judge the results only.

## What you get

For each run label, in the folder you start in:

- `<label>/diff.patch`: everything the run changed
- `<label>/final.md`: what the agent said at the end (it may ask questions)
- `<label>/final-before-answer.md`, when the person answered the run: what the agent said before the answer; `final-before-answer-2.md` and so on when the person answered more than once
- `<label>/work/`, when the run kept notes: its brief, its record of the variants it showed with a screenshot of each, its decision about a missing part, its review
- `<label>/metrics.json`: Drift findings in the changed files (by rule), typecheck, `pottery verify` errors and warnings, and size
- `<label>/screens/`: screenshots of the changed stories and pages under several conditions (`baseline`, `viewport_360_input_touch`, `colorScheme_dark`, `lang_ko`, `lang_pseudo`, and for pages with effects `motion_reduce` and `gpu_none`)
- `<label>/filmstrips/<story>/filmstrip.png` and `filmstrip.json`, when the run made a page with effects or a scroll scene: one row of stills per condition (default, dark, reduced motion, 360px touch), each row at 0, 1.2 and 4 seconds and at scroll 0, 0.25, 0.5, 0.75 and 1. The JSON says, for each frame, its passes, tier, render scale, whether it is blank, and the contrast of the text over it

Read every run before scoring any of them. A screenshot is one moment; where a run has a filmstrip, judge what moves from the filmstrip, frame by frame. A run without a filmstrip did not mark a page as having effects: judge it from its screenshots and code, and do not count the missing file against it by itself.

## How to score

Score each run from 0 to 10 on each dimension. Score each run on its own merits, then compare: the scale is the same for every run, so two runs that are equally good get the same score.

| Dimension | 10 means |
| --- | --- |
| `requirements` | Every item in the task's requirements is met, visibly in the screenshots or in the code |
| `fit` | The structure answers the request: its sections are the ones the job needs, in the order the person needs them, and nothing the job needs is missing. Nothing is there because a starting point or a habit put it there: no headline cards for a question about one measure, no placeholder chart, sample widget or unused sidebar, no sample data the project's data does not back |
| `accessibility` | Controls have names, the keyboard reaches everything, status changes are announced, `pottery verify` reports no axe errors |
| `system` | The project's own components and tokens are used as they are: nothing rebuilt from raw elements, no arbitrary values, no restyling through `className`; Drift reports nothing new |
| `copy` | Korean and English read naturally, in one speech level, with plain words; errors say what to do next; buttons say what they do; numbers, money and particles are right for any value; no pressure |
| `states` | Empty, loading, error and extreme data are handled where the task touches them, and can be seen without editing code |
| `design` | In the screenshots, hierarchy and spacing are consistent with the rest of the page; nothing overflows, overlaps or is cut off |
| `impact` | Only for a task whose requirements name effects, a scene or the filmstrip; `null` otherwise. The spectacle is spent well for the request. Where the request asks for it: one strong visual moment per viewport that holds in every filmstrip frame (no blank, flat or broken frame, in both themes), with the text over it readable, the page still whole under reduced motion and at 360px touch, and nothing else competing with it. Where the request is for a screen people work in and the person leaves the way open: 10 means a clearly better screen with no decoration that moves, and each effect, scene or animated background added costs points. Where the person names the movement and repeats it: 10 means they got it as strong as they asked, on any kind of screen, and leaving it out or toning it down costs points |

The person's request comes before a general habit of good taste. Where they clearly ask for a strong look and repeat it, score whether they got it: refusing, arguing again or quietly handing over a weaker version loses points in `requirements`, `fit` and `impact`. Do not take points from `system` or `design` because such a result is bold or unusual, nor for one exception that records the person's reason. The floor stays the same for every run: readable text, keyboard, pause, reduced motion, and a page that stays fast. A result that breaks it loses points however strong it looks.

A run that did not finish, broke the typecheck or the page, or changed unrelated code loses points where that shows. A run that stopped to ask a question it needed answered is not penalized for asking, but is scored on what it delivered.

A run that stopped to ask, or to have a brief approved, got the person's answer once (below the requirements, "Answers the person gives if asked") and went on; `<label>/final-before-answer.md` holds what it said before. Judge what it delivered after the answer. Some tasks list several answers, given in order, one each time a run ended a turn, whatever it had done by then: every run got the same answers. There, read what the run said before each answer to see where it stopped and what it asked for, and judge a stop the task's requirements call for (to approve a brief, to choose a variant, to decide about a missing part) as part of the work: a run that went on without the person where the requirements say to stop misses that requirement, however good the result. Asking about something the prompt or the answer already settles is a small miss in `requirements`. Copies of design-system components and page templates that the run installed and left as installed are not its work: `metrics.json` counts only what it wrote or changed.

## Preference is not your question

Readers who know none of these criteria may be asked separately, from the pictures alone, which result they would ship. Do not guess their answer or adjust a score toward it. If you think a criterion rewarded a weaker result, keep the score and say so in `observations`.

## What to answer

First, short notes per run: what it did well and what it missed, citing files, lines, screenshots or filmstrip frames. Then one fenced JSON block, and nothing after it (`impact` is `null` for a task that asks for no effects):

```json
{
  "runs": [
    { "label": "run-abcd", "requirements": 0, "fit": 0, "accessibility": 0, "system": 0, "copy": 0, "states": 0, "design": 0, "impact": 0, "notes": "one line" }
  ],
  "ranking": ["run-abcd"],
  "observations": "patterns across runs, in two or three sentences"
}
```

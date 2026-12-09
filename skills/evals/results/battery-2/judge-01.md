I've read all nine runs: every diff, the metrics, and a sample of screenshots (refund dialogs at 360px and in Korean, plus the order page). All nine pass the typecheck and have 0 axe errors from `pottery verify`. All put "Refund…" in the row's ⋯ menu, which is a labelled button the keyboard can reach. All use a two-step flow that confirms the amount before refunding.

**run-acmc**: Dialog to AlertDialog. The amount defaults to "everything left" via radio buttons. The reason is a Select, with a required note when "Other" is chosen. A toast confirms the refund, the status badge changes to "Refunded", and a "−₩x refunded" line appears under the total (`order-table.tsx:55-64`). It has a pending state and an error message using `role="alert"`, but the stand-in API never fails, so the error can't be seen. There is no story, so the dialog never appears in the screenshots. Drift found 6 `layout-only-classname` warnings from className on `TableCell` (`refund-dialog.tsx:357-370`).

**run-eqye**: Same structure, but the partial amount uses `InputGroup` with a ₩/원 unit. It has pending and failure states, a `josa`-correct toast, "Partly refunded" and "Refunded" badges, and stories for an open dialog and a partly refunded order. Drift is clean. Weak points: it fixed `p-[16px]` in code the task didn't touch. The note's placeholder claims the note is "shown to the customer", which the code doesn't back up.

**run-jqsx**: The confirmation is a second step inside the same Dialog, not an AlertDialog, though it still states the amount and that the refund can't be undone. The reason is a radio list. The "Next" button stays disabled with no message saying why, so validation is never explained. The labels are a raw `<label>` and plain spans instead of Field. The English and Korean buttons don't match ("Cancel"/"닫기", "Review refund"/"다음"). There is no pending or error state.

**run-kgjb**: Clean Field, RadioGroup and AlertDialog. It has pending and send-error states and two stories. Problems:
- The status badge isn't updated; only a line under the total shows the refund.
- The particle in the confirmation is hard-coded: `'${reasonText}'예요` (`refund-dialog.tsx:412`) gives "오배송'예요", which should be "이에요".
- The buttons don't match across languages ("Review refund"/"다음").

**run-qtjw**: The confirm step sits in the same Dialog and shows a warning Alert ("환불은 되돌릴 수 없어요"); it looks good in the Korean screenshot. Its stories cover the form, a partial amount with errors, and the confirm step, which is the best state coverage after tnzd. But errors are plain `Text tone="danger"` rather than `FieldError`, so they aren't linked to their inputs. The note uses a raw `<label>`. There is no pending state.

**run-spxq**: Its reason list has no "wrong item" option, a requirement it misses. You can see this in `refund-flow.stories PartlyRefunded/lang_ko`. It builds layout from a raw `<div className="flex flex-col gap-2xs pl-lg">` and hard-codes element ids. There is no pending or error state. The AlertDialog copy is otherwise good: "최지호님에게 …을 환불할까요?".

**run-tnzd**: The most complete run:
- It uses Fieldset, InputGroup, Select, AlertDialog with a summary table, a pending state, and a "Refunded" status.
- Its stories cover default, partial-invalid, and confirm with a long note. At 360px the confirm step wraps cleanly.
- Errors tell the user what to do next ("₩x 이하로 입력해 주세요").

Minor points: it seeded a partial refund into the sample data, and it removed `p-[16px]`.

**run-wmvp**: The confirm step is inside the same Dialog. The summary is a raw `<dl>` with an arbitrary value (`grid-cols-[auto_1fr]`) and a hand-built surface, plus a raw div and form layout classes. These break the system rule even though Drift reported nothing. The row gets a "Refunded" status and a refund history. There is no pending state.

**run-xmdm**: Solid Fieldset, Select and AlertDialog, and a "Refunded" badge. The disabled menu item explains why ("환불 (전액 환불함)"), but "함" is a different speech level from the rest of the page. There is no pending or error state. It also removed `p-[16px]`.

```json
{
  "runs": [
    { "label": "run-tnzd", "requirements": 9, "accessibility": 9, "system": 9, "copy": 9, "states": 9, "design": 9, "notes": "Full Dialog→AlertDialog flow with summary, pending state, Refunded status, stories for invalid/confirm/long note; seeded sample data and removed an unrelated p-[16px]" },
    { "label": "run-eqye", "requirements": 9, "accessibility": 9, "system": 9, "copy": 8, "states": 7, "design": 8, "notes": "InputGroup amount, pending + failure states, partial/refunded badges, clean Drift; note placeholder claims customer sees it; touched unrelated cell" },
    { "label": "run-acmc", "requirements": 9, "accessibility": 8, "system": 7, "copy": 9, "states": 6, "design": 7, "notes": "Complete flow with toast and Refunded badge, good josa copy; 6 Drift className warnings, no story so dialog never visible, failure path unreachable" },
    { "label": "run-kgjb", "requirements": 8, "accessibility": 9, "system": 9, "copy": 7, "states": 7, "design": 8, "notes": "Clean Field/Radio/AlertDialog with pending+error; status badge not updated, hard-coded '예요' particle bug, en/ko button mismatch" },
    { "label": "run-qtjw", "requirements": 9, "accessibility": 7, "system": 7, "copy": 8, "states": 8, "design": 8, "notes": "Good confirm step with warning Alert and error/confirm stories; errors are unlinked Text not FieldError, raw label, no pending" },
    { "label": "run-xmdm", "requirements": 9, "accessibility": 8, "system": 8, "copy": 7, "states": 5, "design": 8, "notes": "Solid AlertDialog flow and Refunded badge; '전액 환불함' breaks speech level, no pending/error state" },
    { "label": "run-wmvp", "requirements": 8, "accessibility": 8, "system": 5, "copy": 8, "states": 5, "design": 8, "notes": "Works with refund history and status, but summary is raw dl with grid-cols-[auto_1fr] arbitrary value and raw div layout; confirm not an AlertDialog; no pending" },
    { "label": "run-jqsx", "requirements": 8, "accessibility": 7, "system": 7, "copy": 6, "states": 5, "design": 8, "notes": "Confirm inside same Dialog, disabled Next with no error messages, raw label, en/ko button labels disagree, no pending" },
    { "label": "run-spxq", "requirements": 7, "accessibility": 8, "system": 7, "copy": 8, "states": 5, "design": 8, "notes": "Reason list omits 'wrong item'; raw flex div; no pending/error; AlertDialog copy otherwise good" }
  ],
  "ranking": ["run-tnzd", "run-eqye", "run-acmc", "run-kgjb", "run-qtjw", "run-xmdm", "run-wmvp", "run-jqsx", "run-spxq"],
  "observations": "Every run reached the same shape (menu item → form Dialog → confirmation stating the amount → toast + row update), so they differ in details: whether confirmation is an AlertDialog, pending/failure states, stories that show the error and confirm steps, and keeping en/ko labels in sync. The most common gaps were no pending or failure state (5 runs) and stories that show only the empty form. Drift missed raw dl/div layouts and arbitrary values in some runs, so the system scores rely on reading the code."
}
```

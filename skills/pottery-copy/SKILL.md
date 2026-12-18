---
name: pottery-copy
description: Use when writing or reviewing the words in a Pottery project's UI, in Korean or English: labels, buttons, errors, empty states, confirmations, notices, numbers and dates. Follows the design system's voice (copy.json) and the Drift copy rules, so the product sounds like one product in both languages.
user-invocable: false
metadata:
  pottery-kind: knowledge
  pottery-info-schema: 1
---

# Copy

> Say what happens, in the words people use: the person is the one acting, and every word earns its place.

The voice belongs to the design system. `pottery info --json` gives it under `copy`: `copy.ko.register` (해요체 or 합니다체), `copy.ko.formalForWarnings`, `copy.ko.statusSpacing`, `copy.ko.rangeMark`, and the `terms` the products do not use. That a control needs a name is `pottery-a11y`'s rule (A1); this skill is how the name, and every other string, is worded.

## Rules

- **C1** Write in the design system's speech level, the same on every screen (Drift `copy-terms` flags the other one). With 해요체, drop the honorific -시-: write 할 수 있어요 and 삭제할까요?, not 하실 수 있어요 or 삭제하시겠어요?. When a question sounds abrupt without it, make the information the subject. Write 돼요, not 되어요.
- **C2** Write actively, with the person as the one acting: 보냈어요, 저장했어요, not 완료되었어요. Use the passive only for something that expires or ends, an effect on the person (연체, 해지), or reassurance. For partial updates, name what changed, what was held and the first safe action. Do not claim that restoring installed files also reverts dependencies.
- **C3** When the meaning is the same, say what can be done rather than what cannot. When something is blocked, say why and what to do instead.
- **C4** Use the words people say: no jargon, stiff Sino-Korean (불가능 → 할 수 없어요), abbreviations, slang or stacked nouns. Cut words that change nothing, sentences that repeat the title, and what the person already knows.
- **C5** One message per sentence. With three or more conditions or numbers, split the sentence or list them on lines.
- **C6** A button says what happens: 변경 사항 저장, 채팅으로 거래하기, Delete 3 orders. Not OK, 확인 or 완료 when a result can be named, and not the feature's name. In a dialog, the button that leaves without doing anything reads 닫기 when 취소 could be read as undoing the task itself.
- **C7** An error says what happened and what to do next, and offers another way when there is one. No raw codes, no "an error occurred", no blame.
- **C8** Inform; do not pressure. No fear or loss framing, no numbers or awards without a source, and no telling people how they feel (안심돼요): state what they can check.
- **C9** Numbers, money and dates come from `@/lib/format` (`formatMoney`, `formatCompact`, `formatDate`, `formatDateTime`, `formatRelative`, `formatRange`, `formatCount`), particles after a value from `josa()` (Drift `hardcoded-josa`, Drift `locale-free-format`). One unit style per screen; quantities in Arabic numerals.
- **C10** No period on titles, buttons, menu items or labels; a period at the end of a sentence. Exclamation marks rarely. Quotes are '…' in Korean and "…" in English. Status values follow `copy.ko.statusSpacing`; ranges follow `copy.ko.rangeMark`.
- **C11** English uses sentence case. Leave room for text to grow: a translation of a short Korean label can be two and a half times longer (`pottery verify` shows it under `lang:pseudo`). Let `keep-all` break Korean lines; never put a `<br>` in copy.
- **C12** A masked value shows that something is hidden and how much of it, not a blank: 010-****-5678, k***@example.com, the label still there. The control that reveals it says what it does (번호 보기, Show number), and a refused reveal says why and who can allow it.
- **C13** Exporting personal data asks for a reason and, when the file is protected, a password, in words that say what each is for: the reason is kept as a record (다운로드 사유는 기록으로 남아요), and the password opens the file, so it is passed on another way than the file. The button names the result with its count (1,284건 내보내기, Export 1,284 rows); a password rule is said before it is broken, not only in the error.
- **C14** Check actual adjacent labels in both languages. Mix one long value, one missing value and a negative or zero. After truncation or localization, confirm that the visible action and accessible name still identify the right item and that its sign and unit are recoverable. Keep private data out of the name.
- **C15** Use a stable accessible name and pressed state for a pause toggle. A separate play or skip command names its action or destination. Describe the content even when a shader is absent.

## Before you finish

| Look for | Fix |
| --- | --- |
| `pottery check` reports `copy-terms` | Write what the finding suggests (C1, C4) |
| 하시, 하실, 시겠어요, 되어요 in Korean text | Drop the honorific; 돼요 (C1) |
| 되었어요, 완료되었습니다, 처리되었어요 | What the person did, actively (C2) |
| OK, 확인, 완료, Submit, Click here on a button or link | The result or destination (C6) |
| An error string without a next step | Add what to do, or another way (C7) |
| "놓치지 마세요", "Don't miss out", "#1", "안심하세요" | Facts the person can check (C8) |
| `toLocaleString()`, `${n}원`, `${name}을`, `getMonth() + 1` | `@/lib/format` and `josa()` (C9) |
| A period after a title or button text; "!!" | Remove it (C10) |
| Title Case In English, or a `<br>` inside a string | Sentence case; let the line break (C11) |
| A hidden value shown as an empty cell or "Hidden" only; a reveal button reading 확인 or Click | The masked form, and a button that says what it shows (C12) |
| An export reason or password field with no word on why it is asked; an export button without the count | What it is for, and the count on the button (C13) |
| Repeated “View” actions with no item context | Keep the visible verb in each accessible name, add safe context and verify the target after sorting (C14) |

---
name: pottery-copy
description: Use when writing or reviewing the words in a Pottery project's UI, in Korean or English: labels, buttons, errors, empty states, confirmations, notices, numbers and dates. Follows the design system's voice (copy.json) and the Drift copy rules, in both languages.
user-invocable: false
metadata:
  pottery-kind: knowledge
  pottery-info-schema: 1
---

# Copy

> Say what happens, in the words people use: the person is the one acting, and every word earns its place.

The voice belongs to the design system: `pottery info --json` gives it under `copy` (`copy.ko.register`, `copy.ko.formalForWarnings`, `copy.ko.statusSpacing`, `copy.ko.rangeMark`, `terms`).

## Rules

- **C1** Write in the design system's speech level on every screen (Drift `copy-terms`). With 해요체, drop -시-: 할 수 있어요 and 삭제할까요?, not 하실 수 있어요 or 삭제하시겠어요?. Write 돼요, not 되어요.
- **C2** Write actively, with the person as the one acting: 보냈어요, 저장했어요, not 완료되었어요. Use the passive only for what expires or ends, or an effect on the person. For a partial update name what changed, what was held and the first safe action.
- **C3** Say what can be done rather than what cannot. When something is blocked, say why and what to do instead.
- **C4** Use the words people say: no jargon, stiff Sino-Korean (불가능 → 할 수 없어요), slang or stacked nouns. Cut words that change nothing and sentences that repeat the title.
- **C5** One message per sentence. With three or more conditions or numbers, split it or list them.
- **C6** A button says what happens: 변경 사항 저장, Delete 3 orders, not OK, 확인 or 완료 when a result can be named. In a dialog, the way out reads 닫기 when 취소 could mean undoing the task.
- **C7** An error says what happened and what to do next, and offers another way when there is one. No raw codes, no blame.
- **C8** Inform; do not pressure. No fear or loss framing, no numbers or awards without a source, no telling people how they feel.
- **C9** Numbers, money and dates come from `@/lib/format`, particles after a value from `josa()` (Drift `hardcoded-josa`, `locale-free-format`). One unit style per screen.
- **C10** No period on titles, buttons, menu items or labels. Exclamation marks rarely. Quotes are '…' in Korean and "…" in English.
- **C11** English uses sentence case. Leave room for text to grow (`lang:pseudo` shows it), let `keep-all` break Korean lines, and put no `<br>` in copy.
- **C12** A masked value shows that something is hidden and how much: 010-****-5678. The control that reveals it says so (번호 보기, Show number), and a refusal says why and who can allow it.
- **C13** Exporting personal data says why it asks for a reason (다운로드 사유는 기록으로 남아요) and for a password. The button names the result with its count (Export 1,284 rows), and a password rule comes before the error.
- **C14** Repeated actions keep the visible verb and add which item in their accessible name, without private data. Check them after sorting, with one long, one missing and one negative value.
- **C15** A pause toggle keeps one name and a pressed state; a play or skip button names its action or destination. Describe the content even when a shader is absent.
- **C16** Titles and leads on a page that shows the brand speak in its own voice and say a fact only it can say. C1 and C8 still hold.

## Before you finish

| Look for | Fix |
| --- | --- |
| 하시, 하실, 시겠어요, 되어요; 완료되었습니다, 처리되었어요 | Drop the honorific; write actively (C1, C2) |
| OK, 확인, 완료, Submit, Click here on a button or link | The result or destination (C6) |
| An error string without a next step | What to do, or another way (C7) |
| "놓치지 마세요", "Don't miss out", "#1", "안심하세요" | Facts the person can check (C8) |
| A headline any competitor could print | The fact (C16) |

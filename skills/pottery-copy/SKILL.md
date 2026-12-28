---
name: pottery-copy
description: Use when writing or reviewing Korean or English Pottery UI copy, errors, labels and formatted values.
user-invocable: false
metadata:
  pottery-kind: knowledge
  pottery-info-schema: 1
---

# Copy

> Tell people what happens in their own words.

Reuse `copy` from the project brief. If absent, read that field from `pottery info --json --brief`.

## Rules

- **C1** Follow the project's `copy.json` and `copy-terms` for controls and feedback. In 해요체 use 할 수 있어요 and 돼요. Preserve editorial voice unless the project explicitly selects a register.
- **C2** Write actively, with the person as the one acting: 보냈어요, 저장했어요, not 완료되었어요. Use the passive only for what expires or ends, or an effect on the person. For a partial update name what changed, what was held and the first safe action.
- **C3** Say what can be done rather than what cannot. When something is blocked, say why and what to do instead.
- **C4** Prefer everyday words. Remove jargon, stacked nouns and repeated headings.
- **C5** One message per sentence. With three or more conditions or numbers, split it or list them.
- **C6** A button says what happens: 변경 사항 저장, Delete 3 orders, not OK, 확인 or 완료 when a result can be named. In a dialog, the way out reads 닫기 when 취소 could mean undoing the task.
- **C7** An error says what happened and what to do next, and offers another way when there is one. No raw codes, no blame.
- **C8** Inform; do not pressure. No fear or loss framing, no numbers or awards without a source, no telling people how they feel.
- **C9** Translate whole messages with reorderable placeholders, locale plurals and the intended register. Format values with project helpers or `Intl`, preserving authored typography and currency placement. Handle Korean particles with `josa()` or equivalent (`hardcoded-josa`, `locale-free-format`).
- **C10** Default to unpunctuated labels and headings. Follow locale punctuation and use exclamations sparingly.
- **C11** Default to sentence case for English controls. Preserve intentional case and line breaks. Test growth with `lang:pseudo`.
- **C12** A masked value shows that something is hidden and how much: 010-****-5678. The control that reveals it says so (번호 보기, Show number), and a refusal says why and who can allow it.
- **C13** Exporting personal data says why it asks for a reason (다운로드 사유는 기록으로 남아요) and for a password. The button names the result with its count (Export 1,284 rows), and a password rule comes before the error.
- **C14** Repeated actions keep the visible verb and add which item in their accessible name, without private data. Check them after sorting, with one long, one missing and one negative value.
- **C15** A pause toggle keeps one name and a pressed state; a play or skip button names its action or destination. Describe the content even when a shader is absent.
- **C16** Preserve editorial voice and titles. Verify factual claims per C8.

## Before you finish

| Look for | Fix |
| --- | --- |
| 하시, 하실, 시겠어요, 되어요; 완료되었습니다, 처리되었어요 | Drop the honorific; write actively (C1, C2) |
| "놓치지 마세요", "Don't miss out", "#1", "안심하세요" | Facts the person can check (C8) |
| A factual claim | Check its source (C16) |

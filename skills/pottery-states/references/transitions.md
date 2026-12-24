# Transitions

For `pottery-states` ST7 to ST9. Keep the one that exposed a bug as a repeatable story or test.

## Between states

- Send two requests and let the first answer arrive last. Check which one is shown and saved.
- Repeat a command while it is pending. Expect one committed result.
- Revoke the permission or change the active item while the action runs.
- Fail, retry and cancel. Check the value, the checked or pressed state, the selection, the draft and visible focus after each.
- Change the query, then the window size. Check the selected tab, the page number and the empty result.
- Try Enter in a field and the submit button. Try it at 360px in Korean with double text, and at desktop in compact density.
- Edit a file between preview and confirmation when the action writes files. Tell a pending write, a completed one and an interrupted restore apart.

In a compact layout a flow's target may be folded: name its disclosure in `click.reveal` with `{ role, name }`, and expect the same end state at both widths.

```tsx
flow: () => [{ click: { role: "button", name: sample({ en: "Refund", ko: "환불" }) } }]
```

## Tables

Compare 0, 1 and 3 rows, loading, failure, retry and a short last page. Reserve empty rows only in paged views, and check that neighboring cards do not stretch.

## Immersive stories

- Reject the asset, change its source, lose and restore the context, then remount.
- While it plays, change reduced motion both ways after a pause. The person's pause holds.
- Check the poster, the text in the page and focus at each step.
- Pair a filter with a fixed source, its zero setting and a restored setting.
- Give scroll examples real travel, with content above that changes height, and try slow strokes and large jumps for a pointer trail.

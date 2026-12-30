# Design review checklist

Use this checklist for a component maturity decision. For routine edits, follow the [development checks](../CONTRIBUTING.md#choosing-checks-during-development). Start with the relevant capability and verification case. Reuse matching evidence and record which user-visible decisions still need a reviewer.

Use [Elevation, typography and interaction](FOUNDATIONS.md) to check visual depth and portal order separately. Compare press, busy and returning focus with matched data. Check 360px touch, 320 CSS px reflow and browser zoom through 200% separately. Use root font stress results for observation in Drift.

The experimental → beta gate in [MATURITY.md](MATURITY.md) ends with a human step: the implementation matches the spec. The machine gates have already checked that the spec has its sections, that each listed variant and state has a story, and that axe and the keyboard test pass. The reviewer checks what a machine cannot: that what renders is what the spec describes.

## Which components

```bash
cd design-system && node ../packages/cli/dist/index.js maturity --all
```

Each beta or stable component without a recorded review is marked `design review pending`, and the summary line counts them. Review one component at a time, or a small family together (Select and Combobox, Dialog and Alert Dialog).

## Set up

1. Build and open the dashboard on a product that has the component installed. `tests/consumer` has all of them:

   ```bash
   pnpm build
   cd tests/consumer && pnpm pottery dev
   ```

   In a configured product, inspect `pnpm pottery add <name> --examples --dry-run --json` for local edits and required packages before refreshing examples.
2. Open the **Components** screen and pick the component. Its spec is in the **Spec** tab beside the preview. Keep `spec.md` open too.

## Check

- Measure table cell insets and row heights across auto and fixed at each density with identical one-line data. Compare 639 and 640px containers. Check static hover, header alignment and internal scrolling. Reproduce zero padding and overflow against a valid control. For tables compare 0, 1 and 3 rows, loading, failure, retry and a short last page. Check long strings, dates and controls. Reserve rows only for paginated views. Check adjacent cards for unwanted stretch.

- [ ] **[Boundaries](SURFACES.md)**. Check repeated rows and overlapping layers in light and dark. Is one region framed twice? Can you find inputs, selection and focus without the shadow?

- [ ] **Usage**: the component does what the spec says it is for. Note anything the spec forbids that the API invites.
- [ ] **Variants**: step through each story the Variants section lists. Each looks like the spec describes it: color, size, emphasis, icon placement.
- [ ] **States**: step through each listed state story (disabled, focus-visible, error, loading, selected…). Hover and pressed have no story; check them with the pointer in the preview.
- [ ] **Spacing**: padding, gaps and heights match the Spacing section and its `pottery-rules` block. The **Tokens** tab lists the tokens the component reads.
- [ ] **Accessibility, keyboard**: with only the keyboard, reach the component, operate it the way the Accessibility section says (Tab, arrows, Enter, Space, Esc), and see the focus ring every time. Focus goes where the spec says when a popup opens or closes.
- [ ] **Accessibility, screen reader**: a spot check with NVDA or VoiceOver. The role, name and state read as the spec lists them. A full audit is a stable gate, not this one.
- [ ] Compare both previews using the [light and dark guidelines](DARK-MODE.md). Check selection, focus, panel boundaries, popups, charts and text over media.
- [ ] **Compact density**: on the **Theme** screen, set Density to Compact and pick the component's story in that screen's preview. It changes the preview only; do not press Apply, and discard the change when done. The component tightens and nothing overlaps or clips.
- [ ] **Narrow width**: set the preview to a mobile device or 320px. Text wraps or truncates the way the spec says.

## Record it

When the implementation matches the spec, or once the fixes the review asked for are in, add the record to the component's `registry-item.json`:

```json
"meta": {
  "reviews": {
    "design": { "by": "@your-handle", "date": "2026-12-08", "notes": "What you checked, and anything you let pass." }
  }
}
```

- `by`: your handle. `date`: the day of the review, `YYYY-MM-DD`. `notes`: optional, but write down what you let pass and why, so the next reviewer does not have to find it again.
- When the spec is what was wrong, fix the spec in the same pull request.
- Run `node ../packages/cli/dist/index.js registry build` and `maturity` again. The component drops out of the pending count, and the dashboard stops showing "Review pending".

If the implementation does not match and the fix is not small, leave the record out and open an issue with what you found. The component stays beta and pending.

# AI Label

Identify generated content in words, at the smallest accurate scope. A generated cell does not make every column AI-generated.

## Caller decisions

Choose the scope, evidence, wording and review policy. Use immutable original values. Key the revision by record and source version. Keep secrets, prompts and unverified claims out of explanations. This component neither infers origin nor grants permission.

## Usage

Use AILabel alone for text or a custom icon. Add `--with explanation` for AIExplanation from ai-label-explanation. Pass a trigger and a title with real supporting content. Supply optional `sources` and `guidance` after the description. Keep the button adjacent to the field label or sort action. Keep it reachable even if the value is read-only.

If all three content props are omitted, only the trigger content is shown. Prefer a plain AILabel in that case. The built-in explanation button never submits a form. Custom render functions and event handlers must preserve that behavior.

Add `--with revision` for useAIRevision from ai-label-revision. Call start() for each request and resolve, reject or cancel its ticket. Cancel the transport separately. A candidate waits for accept() or dismiss(). restore() returns to the last accepted source, independently of a pending proposal. A different identity discards the old draft and request. The product owns confirmation and persistence.

For delayed approval, capture the action that belongs to the reviewed draft. Editing, restoring or replacing the suggestion invalidates that approval. If a suggestion remains, review it again with the updated draft. Keep persistence separate from this local decision.

```tsx
async function review() {
  const { value, candidate, accept } = draft;
  if (candidate && await confirmReplacement(value, candidate.value)) accept();
}
```

For a stream, pass the full accumulated value to `ticket.preview(value)` after each chunk. Only `ticket.resolve(value)` produces a candidate. Late updates from an inactive ticket are ignored. On error call `ticket.reject()` and offer a retry. Keep the accepted value editable throughout.

Install `--with revision,proposal,actions` to combine AIProposal and AIRevisionActions with that same hook. Both views also work with caller-owned state. AIProposal accepts renderable preview and candidate values. Format structured data before passing it in. It shows its children only for a finished candidate. Place edit, restore, generate and stop controls outside. Choose the buttons, order, disabled state and callbacks at the call site. Use a stable button id for commands that change in place. Return focus to a stable control after a decision.

```tsx
<AIProposal revision={draft}>
  <div className="flex flex-wrap gap-xs">
    <AIRevisionActions actions={[
      { action: "accept", variant: "primary", onClick: draft.accept },
      { action: "dismiss", onClick: draft.dismiss },
    ]} />
  </div>
</AIProposal>
```

Use Message for a reply and Timeline for activity supplied by the product. The hook keeps no version history. Store authorized records separately when needed.

## Variants

Choose `size` (sm or md), `emphasis` (subtle or highlight), className and unstyled independently. Pass a partial `icons` map or install `--with icons` for `icons={aiLabelIcons(16)}` from ai-label-icons. A single `icon` overrides the map, including null to hide it. Optional `motion="spin"` rotates only a generating icon when motion is allowed. Generic automated calculations need accurate attribution of their own.

## Narrow screens

Keep the disclosure near its value and allow long descriptions to wrap.

## States

- `generated` identifies accepted AI output or a clearly separate suggestion. → `Review`
- `assisted` identifies partial AI help. → `Default`
- `edited` marks a changed draft with subtle emphasis by default. → `Default`
- `generating` applies only to work in progress. Show cancellation and retry alongside the draft. → `Default`
- `failed` in AIProposal preserves the draft and hides review controls. → `Failed`

## Accessibility

Text works without color or motion. Trigger the explanation with Enter or Space and return with Escape. Associate the label by id where useful. Announce changes once per phase. Keep review and execution separate.

## Spacing

Compact inline text uses spacing.2xs horizontally and spacing.3xs vertically. The interactive explanation has its own target.

```pottery-rules
{
  "AILabel": { "padding": "spacing.2xs", "gap": "spacing.3xs" }
}
```

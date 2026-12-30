# AI Label

Identify generated content in words, at the smallest accurate scope. A generated cell does not make every column AI-generated.

## Caller decisions

Choose the scope, evidence, wording and review policy. Use immutable original values. Key the revision by record and source version. Keep secrets, prompts and unverified claims out of explanations. This component neither infers origin nor grants permission.

## Usage

Use AILabel alone. Add `--with explanation` for AIExplanation from ai-label-explanation. Pass a trigger and a title with real supporting content. Keep the button adjacent to the field label or sort action. Keep it reachable even if the value is read-only.

Add `--with revision` for useAIRevision from ai-label-revision. Call start() for each request and resolve, reject or cancel its ticket. Cancel the transport separately. A candidate waits for accept() or dismiss(). restore() returns to the last accepted source, independently of a pending proposal. A different identity discards the old draft and request. The product owns confirmation and persistence.

## Variants

Choose text, optional icon, className and unstyled independently. Generic automated calculations need accurate attribution of their own.

## Narrow screens

Keep the disclosure near its value and allow long descriptions to wrap.

## States

Generated, assisted, generating and edited labels have distinct text. A local edit removes the original emphasis. A generation in progress applies to the candidate only. Show failure, cancellation and retry alongside the draft. Never mark a failed request as a new output.

## Accessibility

Text works without color or motion. Trigger the explanation with Enter or Space and return with Escape. Associate the label by id where useful. Announce changes once per phase. Keep review and execution separate.

## Spacing

Compact inline text uses spacing.2xs horizontally and spacing.3xs vertically. The interactive explanation has its own target.

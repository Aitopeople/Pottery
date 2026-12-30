# Copy Button

Copy one explicit value and report the actual result.

## Caller decisions

Choose what can be copied. Supply a value the user is allowed to read. Never reveal a masked value through a status message.

## Usage

Pass value, optional labels, feedbackMs and an optional promise-based write adapter. Customize content with a render function. Keep the name clear for icon-only presentations.

## Variants

Use unstyled for custom visuals.

## Narrow screens

Let feedback wrap. Keep room for focus and long translations.

## States

Idle, pending, copied and failed. A different value invalidates stale feedback.

## Accessibility

The button keeps focus. Enter and Space activate it. A polite status reports success or failure.

## Spacing

The default target uses spacing.lg as the minimum dimension.

# Preference settings

How do I want this to behave?

## Use when

- Account, notification or workspace settings

## Not for

- A multi-step onboarding form: start from `PageShell` alone

## Frame

`PageShell` at width `default`. A save error shows under its section.

## Parts

| Part | Required, optional or example | What it shows | Why |
| --- | --- | --- | --- |
| SettingsSection | required | One group of related settings | People look for a setting by its group |

## Context

| Context | content.ts | Example here | Required |
| --- | --- | --- | --- |
| Sections | `sections` | notifications: email digest | yes |

## Composition

- One section per thing people think of as one: saving a section never touches another.

## States

| State | Story |
| --- | --- |
| Default | `Default` |

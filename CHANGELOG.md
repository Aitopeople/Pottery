# Changelog

All packages (`@pottery/cli`, `@pottery/core`, `@pottery/dashboard`, `@pottery/design-system`) share one version.

## 0.1.0 — first public release

**Tooling**
- `pottery init`, `add`, `check`, `tokens build`, `registry build`, `maturity` and `dev`.
- Drift: hardcoded values, arbitrary and off-theme Tailwind classes, primitive and unknown token references, raw HTML where a component exists, files that fail to parse, and imports of experimental or deprecated components. Output as text, JSON, SARIF or GitHub annotations; baselines and `pottery-ignore` exceptions with reasons and expiry.
- Local dashboard: theme editing with live preview and Apply, component and page previews on desktop widths and real devices, inspect mode for editing props in source, Drift, project explorer, and change history with revert.
- English and Korean in the CLI, dashboard and core messages (`--lang`, `POTTERY_LANG`, browser language).
- Caching in the dashboard server: state and Drift answer in tens of milliseconds on a warm cache.

**Default design system**
- Token sources with generated primitives, semantic tokens, a DTCG resolver and `tokens.css`; density, corner shape, type scale, spacing unit, and layout gutter tokens.
- 86 Base UI + Tailwind components, each with stories, an English and Korean spec, axe checks on every story in light and dark, and keyboard tests for interactive ones. All are at **beta**; their human design reviews are pending (see `design-system/MATURITY.md`).
- Built-in component text in English, overridable with `labels`; story sample text in English and Korean.

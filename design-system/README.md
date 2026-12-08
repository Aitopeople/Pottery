# @pottery/design-system

Pottery's default design system: token sources and generated `tokens.css`, 86 Base UI + Tailwind CSS v4 components in a registry, specs in English and Korean, and Drift rules.

Use it from a product with the Pottery CLI:

```bash
pnpm add -D @pottery/cli @pottery/design-system
pnpm pottery init --package @pottery/design-system --components button,table
```

Components are copied into your project (`src/components/ui`), so you own and can edit them; `pottery add` never overwrites a file you changed.

To make your own design system, copy this folder from the repository, change its tokens and components, and run `pottery tokens build` and `pottery registry build`. Component maturity levels and promotion gates are in [MATURITY.md](MATURITY.md).

Docs: https://github.com/Aitopeople/Pottery#readme

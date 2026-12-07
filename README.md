Pottery
Your design system is the clay. Shape it into working UI.

Pottery brings your design system, product design skills, and UI code into one workflow. Give the Pottery agent a product task, use individual skills with your own agent, or pick up a single component from the CLI.
- Shape the experience around what users need to do.
- Build with your team’s tokens, components, and patterns.
- Refine the result in a local dashboard. Preview token changes, apply them to source, and find where the UI drifts from your system.

## Repository

| Path | What it is |
| --- | --- |
| `packages/core` | Token generator, Drift engine, registry build and install. The dashboard, CLI and (later) lint plugins all call it, so every entry point gives the same verdict. |
| `packages/cli` | `pottery init`, `add`, `check`, `tokens build`, `registry build`, `dev` |
| `packages/dashboard` | Local dashboard on 127.0.0.1: token editing and Apply, component preview, Drift, project explorer |
| `design-system` | The default set: token sources, 11 components (Base UI), Drift rules, device matrix. Teams start their own design system from it. |
| `examples/order-table` | First validation case: an order operations table in Vite + React + Tailwind v4 |

## Development

Requires Node 22.18+ (for native TypeScript config loading) and pnpm 10.

```bash
pnpm install
pnpm build
pnpm test
```

Build the default design system, then open the dashboard on the example:

```bash
cd design-system && node ../packages/cli/dist/index.js tokens build && node ../packages/cli/dist/index.js registry build
cd ../examples/order-table && pnpm pottery dev
```

The dashboard runs at http://127.0.0.1:4100 and the component preview at http://127.0.0.1:4101.

### First validation case

1. In **토큰 편집**, change `spacing.md` from 16px to 20px. Only the preview changes.
2. Apply. `tokens/overrides.json` gets the edit, `dist/tokens.css` is rebuilt, and cells using `p-md` become 20px.
3. In **Drift**, the cell using `p-[16px]` shows up as an arbitrary value. `p-md` is recommended: its previous value matched, applying it changes 16px → 20px, and Table's `spec.md` names `spacing.md` for cell padding.
4. Apply the replacement; the recheck clears it.
5. `pnpm pottery check` gives the same result and exits 0.

## License

MIT

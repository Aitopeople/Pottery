# @pottery/cli

The `pottery` command: adopt a design system in a product, check it for Drift, and open the local dashboard.

```bash
pnpm add -D @pottery/cli @pottery/design-system
pnpm pottery init --package @pottery/design-system --components button,table
pnpm pottery check
pnpm pottery dev
```

| Command | What it does |
| --- | --- |
| `init` | Config file, tokens import in your global CSS, preview setup, and the components you name |
| `add <names…>` | Install more components and record them in `pottery.lock` |
| `check` | Drift check (`--format text\|json\|sarif\|github`, `--baseline`); exit 1 on errors |
| `dev` | Dashboard on 127.0.0.1:4100 with live preview, theme editing and inspect mode |
| `tokens build`, `registry build`, `maturity` | For design-system repositories |

Output is in English or Korean: `--lang en|ko`, else `POTTERY_LANG`, else the system language.

Docs: https://github.com/Aitopeople/Pottery#readme

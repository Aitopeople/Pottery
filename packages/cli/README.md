# @ptry/cli

The `pottery` command: adopt a design system in a product, check it for Drift, and open the local dashboard.

```bash
pnpm add -D @ptry/cli @ptry/design-system
pnpm pottery init --package @ptry/design-system --components button,table
pnpm pottery check
pnpm pottery dev
```

| Command | What it does |
| --- | --- |
| `init` | Config file, tokens import in your global CSS, preview setup, and the components you name |
| `add <names…>` | Install more components, or a page template, and record them in `pottery.lock` |
| `build "<idea>"` | Pick the page template to start a page from: the best fit, two alternatives, what does not fit, the parts it lacks (`--json`) |
| `check` | Drift check (`--format text\|json\|sarif\|github`, `--baseline`); exit 1 on errors |
| `dev` | Dashboard on 127.0.0.1:4100 with live preview, theme editing and inspect mode |
| `info` | Project facts: versions, config, installed and available components and page templates, token names and how to write them, Drift rules (`--json`, `--values`) |
| `find <words…>` | Look up tokens, components and page templates in English or Korean, or tokens by value (`--value 16px`, `--kind token\|component\|template`, `--limit`, `--json`) |
| `tokens build`, `registry build`, `maturity` | For design-system repositories |

Output is in English or Korean: `--lang en|ko`, else `POTTERY_LANG`, else the system language.

## For agents: `info --json` and `find --json`

Both are read-only, offline and deterministic. Run them in a product project (with `pottery.config.ts`) or inside a design-system repository (`config` is then `null` and no component is installed). The JSON keeps one record per line. `schema` changes only when a field is removed or changes meaning; new fields may appear.

`pottery info --json` (abbreviated; about 35 KB for `examples/order-table`):

```jsonc
{
  "schema": 1,
  "pottery": "0.1.0",
  "project": {
    "root": "/work/shop",
    "packageManager": {"name":"pnpm","version":"12.26.0"},
    "packages": {"react":"19.3.1","tailwindcss":"4.3.5","@base-ui/react":"1.9.0","vite":"8.4.1","motion":null},
    "pathAlias": {"@/*":["./src/*"]}
  },
  "config": {
    "file": "pottery.config.ts",
    "components": {"dir":"src/components/ui","alias":"@/components/ui"},
    "globalCss": "src/styles/global.css",
    "previewSetup": ".pottery/preview.tsx",
    "drift": {"include":["src/**/*.{ts,tsx,css}"]},
    "locales": ["en","ko"]                      // only when utils (sample()) is installed
  },
  "system": {"source":"../../design-system","package":null,"dir":"../../design-system","name":"@ptry/design-system","version":"0.1.0","implementation":"base-ui"},
  "components": {
    "installed": [
      {"name":"button","version":"0.1.0","maturity":"beta","modified":[],"missing":[]}
    ],
    "available": [
      {"name":"date-picker","title":"Date Picker","description":"A date input that opens a calendar when pressed","ko":"입력 칸을 누르면 달력이 열리는 날짜 선택","maturity":"beta","exports":["DatePicker"]}
    ]
  },
  "templates": {                                // page templates; --brief keeps name, maturity and question
    "installed": [{"name":"list-page","version":"0.2.0","maturity":"experimental","modified":[],"missing":[]}],
    "available": [
      {"name":"list-page","title":"List page","description":"A list of records with search, filters, row actions …","ko":"…","maturity":"experimental","question":"Which records are there, and what can I do with them?","questionKo":"…","parts":{"ListToolbar":"required","BulkActions":"optional","RowPreview":"example"}}
    ]
  },
  "tokens": {
    "namespaces": [
      {
        "namespace": "color",
        "write": ["bg-{name}","text-{name}","border-{name}"],   // {name} from names, {var} is the CSS variable
        "names": ["surface","fg","line","primary","on-primary","focus"],
        "writeFor": {"text-{name}":["fg","on-primary"],"border-{name}":["line"],"outline-{name}":["focus"]},
        "values": {"primary":{"light":"#2e6eec","dark":"#4f8bff"}}   // only with --values
      },
      {"namespace":"transition-duration","write":["duration-{name}"],"names":["instant","fast","normal","slow"]},
      {"namespace":"motion","write":["({var})"],"names":["scale-enter","scale-press","offset-enter","slide"]}
    ],
    "deprecated": [{"path":"color.old-blue","replacement":"color.primary.default"}]
  },
  "rules": {
    "tokenRequired": [
      {"category":"color","severity":"warn","properties":["color","background-color","border-color"]},
      {"category":"motion","severity":"warn","properties":["transition","transition-duration","animation-duration","transition-timing-function","animation-timing-function"]}
    ],
    "severity": {"hardcoded":"warn","arbitrary-value":"warn","raw-html":"warn"},
    "rawHtml": ["button","input","select","textarea","dialog"],
    "verify": ["pottery check"]                 // in a design system: tokens build, registry build, maturity
  },
  "commands": [{"name":"find [...query]","description":"Look up tokens and components by words (English or Korean), or tokens by value (--value 16px)"}]
}
```

`pottery find <words…> --json` and `pottery find [words…] --value <v> --json`:

```jsonc
{
  "query": "primary button background",
  "kind": "token",                 // only with --kind; value lookups always search tokens
  "value": "16px",                 // only with --value
  "ambiguous": true,               // the second hit scores within 10% of the first (or, by value, several tokens tie)
  "alternatives": ["color.primary.default","button"],
  "hits": [
    {"kind":"token","id":"color.primary.default","write":"bg-primary","also":["text-primary","border-primary"],"description":"Primary action background and link text","score":20,"value":"#2e6eec","dark":"#4f8bff"},
    {"kind":"component","id":"button","write":"import { Button } from \"@/components/ui/button\"","description":"An action button in primary, secondary, ghost and danger variants","score":19,"installed":true,"maturity":"beta"},
    {"kind":"token","id":"spacing.sm","write":"p-sm","also":["gap-sm","m-sm"],"score":0.5,"value":"12px","match":"nearest","distance":"-4px"},
    {"kind":"template","id":"list-page","write":"pottery info list-page","description":"A list of records …","question":"Which records are there, and what can I do with them?","score":18,"installed":false,"maturity":"experimental"}
  ]
}
```

Text search scores add up each word's best match (name 10, title or export 8, what the namespace styles 5, description 4, spec 1.5); Korean words match descriptions by substring and reach names through a built-in glossary. Value lookups compare lengths in px (rem × 16), colors in OKLab (`ΔE`), durations in ms and easings by their four numbers; `match` is `exact` or `nearest` (within about 25% for lengths, 30% for durations, ΔE 0.06 for colors), and their `score` runs from 1 (equal) down to 0.5 (at the tolerance). Words given with `--value` rank tokens that share the value (`pottery find padding --value 16px`). Component tokens are left out of value lookups: product code applies semantic tokens.

## Using template sections

Templates are optional examples. Inspect one, then copy any combination of its sections into your own layout.

```bash
pottery info landing-event
pottery add landing-event --part DayPlan --dry-run
pottery add landing-event --part DayPlan
pottery add dashboard-overview --part KpiStrip,TrendCard
```

The section and its imports go into the configured project folders. A section install skips the example page and stories. Add another section later or explicitly request the full example with `pottery add landing-event`. The same lockfile, edit checks and recovery commands apply.

`pottery build "<idea>" --json` reports independent component suggestions and optional references. For a matching example, use `recommendation.sections[].install` to copy one section. When the approach is `compose`, `recommendation` is null and `alternatives` is empty. Clients that used the previous full-page install command or required/optional groupings should read `sections` instead. `pottery info <template> --json` lists these commands under `template.sections`.

Docs: https://github.com/Aitopeople/Pottery#readme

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
      {"category":"color","severity":"error","properties":["color","background-color","border-color"]},
      {"category":"motion","severity":"warn","properties":["transition","transition-duration","animation-duration","transition-timing-function","animation-timing-function"]}
    ],
    "severity": {"hardcoded":"error","arbitrary-value":"error","raw-html":"warn"},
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
    {"kind":"template","id":"list-page","write":"pottery add list-page","description":"A list of records …","question":"Which records are there, and what can I do with them?","score":18,"installed":false,"maturity":"experimental"}
  ]
}
```

Text search scores add up each word's best match (name 10, title or export 8, what the namespace styles 5, description 4, spec 1.5); Korean words match descriptions by substring and reach names through a built-in glossary. Value lookups compare lengths in px (rem × 16), colors in OKLab (`ΔE`), durations in ms and easings by their four numbers; `match` is `exact` or `nearest` (within about 25% for lengths, 30% for durations, ΔE 0.06 for colors), and their `score` runs from 1 (equal) down to 0.5 (at the tolerance). Words given with `--value` rank tokens that share the value (`pottery find padding --value 16px`). Component tokens are left out of value lookups: product code applies semantic tokens.

## Page templates: `add` and `build`

A page template is a finished example of one kind of page, which a page may start from and does not have to (the design system's `templates/README.md`). `pottery add list-page` installs it like a component: the page, its parts and its stories go under the first `preview.pages` folder (`src/pages/list-page.tsx`, `src/pages/list-page/parts/ListDetail.tsx`, `src/pages/list-page.stories.tsx`; parts several templates use go to `src/pages/shared/parts/`), the components it uses go to the components folder, and `pottery.lock` records it with `"kind": "template"`, so `info` reports edited files the same way. Each installed template file starts with one line saying where it came from, `// pottery: list-page@0.2.0 base-ui sha256:3f9a1c2b7d4e (edit freely; pottery.lock compares against this)`: the hash is the start of the sha256 `pottery.lock` records for the file without that line, so editing or deleting the line alone is not a change.

`pottery build "<idea>"` says whether a template fits or the page is better laid out for its content (`approach`), and names the closest one. It ranks the templates with the `find` engine over each one's name, title, keywords (English and Korean), part names, question and description; words the idea shares only with what a template is not for (`notFor`) count against it, and so does a purpose that differs: an idea for a page that shows or persuades halves the score of a template people work in, and a screen for working on such pages ("landing page editor") halves the landing templates'. Words any page has ("page", "screen", "app") say nothing. `approach.kind` is `compose` when no template scores 8 after that, when a single word carried the match and is not the name of one template alone ("support inbox"), or when the purpose or a `notFor` entry rules the best one out; `approach.reason` says which. `recommendation` is still filled in then, with the closest example, or `PageShell` as one possible layout; the text output leaves PageShell out unless a template sends the idea there. `close` lists templates within 10% of the first, so a near tie does not read as a decision. A `notFor` entry the idea touches shows with what the template says to start from instead (`instead`), and that pick leads the alternatives. Under the first pick come the context it needs from the brief (`meta.template.context`, the required ones marked) and the example words to replace in its `content.ts` (`sampleTerms`). No model is asked; the same idea gives the same answer.

```jsonc
// pottery build "invoice list with bulk actions and a due date picker" --json
{
  "idea": "invoice list with bulk actions and a due date picker",
  "recommendation": {"kind":"template","name":"list-page","score":36.5,"fit":36.5,"question":"Which records are there, and what can I do with them?","install":"pottery add list-page","installed":false,"maturity":"experimental","mismatches":[],"required":["ListToolbar"],"optional":["BulkActions"],"examples":["RowPreview"],
    "context":[{"key":"entity","required":true,"en":"What one row is","ko":"한 행이 무엇인지"}, …],   // fill from the brief; ask or mark an assumption
    "sampleTerms":["order","orders","주문", …]},                 // the example's words: none survives in the page
  "approach": {"kind":"template","reason":"fits"}, // "compose" with other-purpose, not-for, one-word, low-score, no-match or no-templates
  "close": [],                                  // templates within 10% of the first pick
  "alternatives": [                             // up to two; what a notFor names instead first; PageShell fills in when fewer templates match
    {"kind":"template","name":"dashboard-overview","score":4,"fit":12,"mismatches":[{"when":"one record's detail","instead":"detail-page","insteadAvailable":false,"words":["detail"]}], …},
    {"kind":"page-shell","name":"page-shell","install":"pottery add page-shell", …}
  ],
  // "fallback": "low-score" or "no-templates", only when the first pick is PageShell
  "uncovered": ["invoice","due","date","picker"],   // the idea's words the first pick does not cover
  "missing": [                                  // find hits for those words: components matched by name, title or export
    {"kind":"component","id":"date-picker","write":"import { DatePicker } from \"@/components/ui/date-picker\"","score":20,"installed":false,"maturity":"beta"}
  ]
}
```

Docs: https://github.com/Aitopeople/Pottery#readme

# The dashboard

`pnpm pottery dev` runs a local dashboard at http://127.0.0.1:4100, with the component preview at
http://127.0.0.1:4101. It reads the project's `pottery.config.ts` and writes only what you apply.

| Screen | What it does |
| --- | --- |
| **Theme** | Edit color, spacing, layout and radius tokens with a live preview, then apply them to `tokens/overrides.json` and rebuild `tokens.css`. |
| **Components** | Preview every component and story on desktop widths or real devices (phones, foldables, tablets). Turn on **Pick element** to pick a usage and edit its props. |
| **Pages** | Render your app's own page files and edit them the same way. |
| **Drift** | Find arbitrary values and off-system patterns, with the token to use instead. `pottery check` gives the same verdict in CI. |
| **Project** | Browse the project's files as a folder tree. |
| **Changes** | See what the dashboard wrote and your uncommitted git changes, with diffs and revert. |

The dashboard and CLI speak English and Korean. The dashboard follows the browser language and has a switch on the rail; the CLI takes `--lang en|ko`, then `POTTERY_LANG`, then the system language.

## Edit tokens in a component story

Open **Components**, choose a story and select **Tokens**. The link now opens that story with the token editor selected. For example, in **Data Table → AllSelected**, change **Cell padding** from **md** to **sm**. The preview updates without changing the header padding. **Show original values** lets you compare the two versions.

On narrow screens the live preview sits below the editor. Scroll inside the editor to reach more tokens. Leaving the screen with an unapplied change asks you to confirm. Discard returns focus to the selected tab.

Use the story picker or the previous and next buttons to compare states with the same edits. Search by description, token path, CSS variable or value. A search for `16px` still includes a matching token after you change it to `12px`. **Changed only** shows the edits and their saved values. The dashboard's clay accent identifies editor controls and changes. The preview keeps the project's colors.

- **Component styles** changes the token a slot uses. Table and Data Table share the same cell style.
- **Shared tokens** changes values throughout the theme. For example, editing the value of `spacing.md` changes every use of that spacing. Hover or focus the component count to see the catalog entries that reference it.
- Switch stories within the component to check other states. Undo a single edit or use **Discard** to cancel the draft. Only **Apply** writes the theme overrides and rebuilds the CSS. Review the changes before applying, especially after a file conflict.

## Inspect mode

On the **Components** screen, turn on **Pick element** and click any design-system component in the preview (Pages/Order Table is the useful one). The editor panel then shows that usage:

- Props come from the component's TypeScript types: `keyof typeof sizes` and string unions become choices, and the defaults come from the parameter destructuring.
- Changes show in the preview right away and leave files alone. **Save to source** rewrites only the attributes you changed on that JSX element, or the story's `args` for a story without `render`. **Undo** undoes the last save.
- Values computed in code (`disabled={selected.length === 0}`) are shown but not editable. An element drawn from a loop says how many instances one edit changes.
- Drift findings on the element's opening tag are listed with the recommended replacement.

Pages work too, no story needed. Exported components in `src/pages`, `src/app/**/page.tsx`, `src/routes`, `src/views` and `src/screens` appear on the **Pages** screen, where **Pick element** works the same way, and `pottery verify` renders them. Only components that need no props count as pages: a dialog or a row that takes required props (by its type in the same file) is a part of a page, so give it a story instead. Pages render without props, wrapped in the decorators from `.pottery/preview.tsx`, which is where a router or providers go. Change the locations with `preview.pages` in `pottery.config.ts`. Server components (async Next.js pages) do not render in the preview.

How it works: the preview server tags every usage of a component from the components dir with `data-pottery-src="file:line:col"`. It does this only in the preview build, never in your app's own dev server or build. A DevTools hook captures React's dev-mode renderer, which provides `overrideProps` for live edits. Component implementations are never edited from here. Change those in the design system.

## A worked example

The order table in `examples/order-table` was the first validation case. From the repository root, build the workspace and open the dashboard.

```bash
pnpm build
cd examples/order-table && pnpm pottery dev
```

1. In **Theme**, change `spacing.md` from 16px to 20px. Only the preview changes.
2. Apply. `tokens/overrides.json` gets the edit, `dist/tokens.css` is rebuilt, and the order table's cells, padded with `spacing.md` through `component.table-cell.padding`, become 20px.
3. In **Drift**, the cell using `p-[16px]` shows up twice: as an arbitrary value, and as `layout-only-classname`, because TableCell pads itself and a padding class fights its own. The recommendation is to delete the class: Table's `spec.md` names `spacing.md` for cell padding, which the cell already applies, so the cell goes from 16px to 20px with the rest. `p-md` is still offered (its previous value matched), but it would keep the warning.
4. Apply the recommendation; the recheck clears both findings.
5. `pnpm pottery check` gives the same result and exits 0.

# The dashboard

`pnpm pottery dev` runs a local dashboard at http://127.0.0.1:4100, with the component preview at
http://127.0.0.1:4101. It reads the project's `pottery.config.ts` and writes only what you apply.

Select **Compare states** to choose a second story from the same component file and title. Both panes follow theme edits, viewport and motion settings. The second story keeps its own props. Switch to theme or mode comparison to view the same story in both panes.

Open the change count to review draft values, related components and source files. Undo a single entry to return to the saved project while retaining unrelated edits. Restore on a token removes its override. Check the diff before applying changes. File references are static candidates and may include indirect users.

| Screen | What it does |
| --- | --- |
| **Theme** | Preview color, spacing, layout and radius changes. Apply writes to your project when using a package and to the linked design system when using source. |
| **Components** | Preview every component and story on desktop widths or real devices (phones, foldables, tablets). Turn on **Pick element** to pick a usage and edit its props. |
| **Pages** | Render your app's own page files and edit them the same way. |
| **Drift** | Find arbitrary values and off-system patterns, with the token to use instead. `pottery check` gives the same verdict in CI. |
| **Project** | Browse the project's files as a folder tree. |
| **Changes** | See what the dashboard wrote and your uncommitted git changes, with diffs and revert. |

The dashboard and CLI speak English and Korean. The dashboard follows the browser language and has a switch on the rail; the CLI takes `--lang en|ko`, then `POTTERY_LANG`, then the system language.

## Inspect a component

**Props** changes the selected preview. **Style** starts with the component's geometry, shared visual roles and density. Regular and Compact affect the whole theme. **States** switches stories while keeping the theme draft. **Usage** lists direct imports found in project files and locally changed source files. **Spec** shows the component guidance. **Tokens** includes searchable shared and indirect references. Arrow keys, Home and End switch tabs. Each tab has its own link.

Open **Value source** below a control to trace its saved definition. Fixing a component dimension keeps its current pixel value when its source changes. **Restore definition** reconnects the original expression for the active density. **Undo change** returns to the saved project value. Editing a color in one mode keeps the other mode's reference. Layer order and breakpoints are read-only.

After a minimal installation the dashboard lists the command to add omitted examples. A shared component can come from an older local copy. Check its source and run the project's typecheck before relying on registry props.

## Check layout

1. In Components, open **Card → Comparison**. Choose **Check layout** and set the preview to 820 × 575, Korean, left to right and 100% text. Compare **Independent**, **FooterAligned** and **Stress** at the same width. The height and width are CSS pixels inside the preview. Zooming the canvas only changes the displayed scale.
2. Turn on **Guides**. Blue lines mark corresponding slots and table columns. Dashed outlines locate scroll regions. Change the width until a column drops, then try **Text 200%**, **Long text**, **Right to left** and **Compact**. Compact is unavailable while editing a theme draft.
3. Use **Previous finding**, **Next finding** and **Show location**. Compare both panes when working with two stories or modes. If measurement fails or is still in progress, wait for a usable report before drawing conclusions. A review warning about a truncated table cell needs a keyboard and touch check of the full value.
4. **Copy conditions** records the active example, dimensions, text scale, sample language, direction, density and theme mode on this local server. Reopen it in the same project. Reproduce edits, data and interactions separately. Drafts, form values, selection, open menus and comparison panes are excluded.

The check measures declared alignment, document overflow, clipping, scroll regions and focus in the live preview. For keyboard, touch and additional browsers use `pnpm exec pottery verify <targets> --stress --set full` and inspect the report's coverage. A scenario without an authored keyboard flow still needs a keyboard check. A clean measurement covers the current state only.

On narrow or short screens, open **Preview tools** to change dimensions, motion or layout checks. When full screen is unavailable, the expanded view keeps its controls in the window. Escape closes a dialog in the preview first. Press it again to return from the expanded view to its trigger.

Try **Search Panel → Searched** at 320 × 640 with Korean text at 200%. Check both end digits and the picker on the native date fields, and read the Search and Reset labels. A narrow date warning asks for a visual check because a browser can clip its own internal controls without reporting overflow. In **Tags Input → AtLimit**, verify that the pending tag and feedback remain together after earlier rows wrap. To check scrolling in the editor, change several tokens, reach the final change and verify that Apply remains reachable.

## Edit props in a story

Open **Components → Button → Primary**. Change **size** to **lg**. The original value appears beside a reset button. Reset that field or restore the entire story. A fixed comparison such as **Sizes** links to an editable example when one is available. Edits here last for the current story. **Pick element** has a separate workflow for changing source files.

Story authors can supply `argTypes` on the component or the story. Set `options` to a list of choices, `control: { type: "number", min: 1, max: 10, step: 1 }` for bounds, or `control: false` to hide a field. Keep callbacks and complex values inside the story. For example, a choice of number formats can map to different Intl options in `render`.

## Review Drift findings

Filter by severity or open the review and exception lists. Search by file path and group active findings by file, rule or element. The header keeps the original totals while the result count follows the filters. Review a replacement, cancel to return to its button, or apply it and check the new count. Filters never change the CLI report or baseline.

## Edit tokens in a component story

Open **Components**, choose a story and select **Tokens**. The link now opens that story with the token editor selected. For example, in **Data Table → AllSelected**, change **Cell padding** from **md** to **sm**. The preview updates without changing the header padding. **Show original values** lets you compare the two versions.

On narrow screens the live preview sits below the editor. Scroll inside the editor to reach more tokens. Leaving the screen with an unapplied change asks you to confirm. Discard returns focus to the selected tab.

Use the story picker or the previous and next buttons to compare states with the same edits. Search by description, token path, CSS variable or value. A search for `16px` still includes a matching token after you change it to `12px`. **Changed only** shows the edits and their saved values. The dashboard's clay accent identifies editor controls and changes. The preview keeps the project's colors.

- **Component styles** changes the token a slot uses. Table and Data Table share the same cell style.
- **Shared tokens** changes values throughout the theme. For example, editing the value of `spacing.md` changes every use of that spacing. Hover or focus the component count to see direct matches and indirect references in the current draft. These counts describe the catalog, not the number of instances on screen.

**Cell vertical padding** follows the horizontal setting until you choose another value. Select **Match horizontal** to link the two again. The editor checks the draft before writing either source file. Control heights must be at least 24px and increase from small through large. Ordinary spacing can be zero.
- Switch stories within the component to check other states. Undo a single edit or use **Discard** to cancel the draft. Only **Apply** writes the theme overrides and rebuilds the CSS. Review the changes before applying, especially after a file conflict.

### Check other components before applying

After editing a token, open **Preview impact** below it. Choose a component to load its default story or its first installed example. Only the preview changes. The original story keeps its Props, search and draft. Compare the saved values and the draft in either color mode, then use **Back** to return focus to the component you chose. For components without stories, check the related project files.

In a project that uses a package, run `pnpm pottery tokens check` after upgrading. It reports stale paths and contrast failures without updating the files. Review any manual CSS edits first, then use `pnpm pottery tokens build` to regenerate the theme.

## Edit shadows and fonts

- **Theme → Advanced → Shadow** (`#theme/advanced/shadow`). Expand a size or a role. Set horizontal and vertical offsets, blur and spread in pixels. Choose inset or turn the shadow off. Each scheme has its own color, opacity slider and percentage input. A role follows its displayed size until you give it a separate value. Use **Undo edit** for a draft or **Use default** for a saved override.
- **Theme → Advanced → Font** (`#theme/advanced/font`). Select a preset and inspect the sample. Expand **Font order** to add a family first, move it or remove it. The browser uses available fonts in order. Load custom font files separately in your project. Picking a different base preset clears an override that would mask that choice.
- **Edit CSS** exposes the full value in a wrapping editor. Changes remain a draft until you apply them. The component token inspector uses the same controls.

## Compare the saved theme with a draft

Edit a token in **Theme** or **Components** and choose **Compare themes**. The first preview shows the saved theme. The second shows your draft. Both use the same story, Props, language, device width and color mode. Switch to dark mode to see the change in both panes. Narrow windows stack the previews.

Choose **Compare themes** again to return to one preview. The selected story, Props and draft stay in place. Switching to **Compare light and dark modes** reuses the same two previews. Only **Apply** writes the changes.

## Compare light and dark modes

Choose **Compare light and dark modes** in the preview toolbar. The same story runs in two previews, side by side when space allows and stacked on narrow screens. Both receive edits to Props and tokens, the device size, playback speed, reduced motion and replay commands. **Show original** restores the saved theme in both previews while you compare.

The two pages have separate local UI state. Open the same menu in each to compare it, or keep one closed to study the change. Element picking temporarily returns to a single preview. Turning comparison off restores your previous color scheme. See the [design guidelines](../design-system/DARK-MODE.md).

## Inspect mode

The Props tab previews story arguments. To edit a usage, open its page and pick the element. Component styles apply wherever those styles are referenced. After editing a token, expand the related files list to see direct token references and imports of affected components. This static list excludes installed component files and tests. Conditional rendering and wrapper components can change which pages actually show a change.

With `system.package`, Apply stores your settings in `pottery/theme.json`, generates `pottery/theme.css` and adds its import after the existing imports in the configured global stylesheet. Commit the two files and the import together. Run `pnpm pottery tokens build` after an upgrade or manual JSON edit. With `system.source`, Apply writes the linked system's overrides and seeds and rebuilds its token outputs.

Changes to tokens, Props and Drift replacements are saved with a local undo record. If writing a file or recording the change fails, the dashboard restores only the files that still contain its own edits. Keep newer work in any file named in the error. If another dashboard updated `.pottery/cache/history.json`, close the older server and reopen the project before retrying. If that file is unreadable, preserve a copy and check its contents and permissions first. The local history is not a crash recovery log.

On the **Components** screen, turn on **Pick element** and click any design-system component in the preview (Pages/Order Table is the useful one). The editor panel then shows that usage:

- Props come from the component's TypeScript types: `keyof typeof sizes` and string unions become choices, and the defaults come from the parameter destructuring.
- Changes show in the preview right away and leave files alone. **Save to source** rewrites only the attributes you changed on that JSX element, or the story's `args` for a story without `render`. **Undo** undoes the last save.
- Values computed in code (`disabled={selected.length === 0}`) are shown but not editable. An element drawn from a loop says how many instances one edit changes.
- Drift findings on the element's opening tag are listed with the recommended replacement.

## Preview pages and templates

Exported components that work without props in `src/pages`, `src/app/**/page.tsx`, `src/routes`, `src/views` and `src/screens` appear on **Pages**. Adjust these locations with `preview.pages` in `pottery.config.ts`. **Pick element** works here too. Server components such as async Next.js pages cannot render in this preview.

Before installing a template, run `pnpm pottery add kanban-board --dry-run`. Follow each dependency path and review files that would stay local. If the package and your team changed the same implementation, compare the installed original in `.pottery/base` with the project and package versions. A missing or unverified original requires manual review. The command needs a built registry and leaves the project untouched. The preview covers installations, so omit `--as` when reviewing an item you plan to copy. Run your project's typecheck after installation to confirm API compatibility.

The dashboard uses `pottery.lock` to show template entry points and exclude their supporting parts. If a page needs inputs or its imported Props type cannot be checked locally, **Example** opens its installed `Default` story or the first available story. Run `pottery verify` on that story to check it. Direct page entries can be verified by page file. Both page entries and template stories use the page's own margins. Component examples keep their preview padding.

Keep your router and providers in the project's preview decorators. Storybook preview settings take precedence over `preview.setup`. A template that needs toasts uses the installed `ToastProvider` in the preview. The project's existing provider keeps its viewport and labels. For a render error, check the displayed setup path and expand **Error details** to see the stack.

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

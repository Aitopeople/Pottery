# The dashboard

`pnpm pottery dev` runs a local dashboard at http://127.0.0.1:4100, with the component preview at
http://127.0.0.1:4101. It reads the project's `pottery.config.ts` and writes only what you apply.

Select **Compare states** to choose a second story from the same component file and title. Both panes follow theme edits, viewport and motion settings. The second story keeps its own props. Switch to theme or mode comparison to view the same story in both panes.

Open the change count to review draft values, related components and source files. Undo a single entry to return to the saved project while retaining unrelated edits. Restore on a token removes its override. Check the diff before applying changes. File references are static candidates and may include indirect users.

| Screen | What it does |
| --- | --- |
| **Theme** | Preview color, spacing, layout and radius changes. Apply writes to your project when using a package and to the linked design system when using source. |
| **Components** | Browse Foundations, Components and Patterns where available. Find a behavior by purpose, follow its link, or open Tokens and Usage for the current item. Preview every component and story on desktop widths or real devices (phones, foldables, tablets). Turn on **Pick element** to pick a usage and edit its props. |
| **Pages** | Render your app's own page files and edit them the same way. |
| **Drift** | Review local design suggestions, repeated values across files and actionable findings. Run `pottery check --design` for the full audit. |
| **Component cleanup** | Trace runtime imports from pages and app entries. Inspect unused installs separately. Compare related files and keep a revision in the project. Preview exact redirects or archive isolated files and pristine installs. Undo in Changes. |
| **Project** | Browse the project's files as a folder tree. |
| **Changes** | See what the dashboard wrote and your uncommitted git changes, with diffs and revert. |

In Inspect, edit individual `classNames` slots on JSX components with a declared string slot map. Preview changes together and save or undo them. Computed values, spreads and commented maps stay in source.

Cleanup traces stories and tests through dependencies separately from live pages and public package entries. Search by related path or component name to review callers and matching files. Compare the usage shown beside each match before choosing a shared implementation. Similarity alone never enables a redirect. It follows static single-line MDX imports and common client and server entry files. Review unresolved MDX and dynamic references before cleanup.

Cleanup stores decisions in `.pottery/component-review.json`. Changed revisions return for review. Missing imports, external callers, modified files or missing originals can prevent a cleanup. Preview up to 50 eligible files together from the unused tabs. For an installation, review its story, original copies and lock change too. Check consumers outside the project before applying.

Drift groups matching values by CSS property. When all locations offer an existing token with the same value, review the combined diff before applying it. Check both themes afterwards.

The dashboard and CLI speak English and Korean. The dashboard follows the browser language and has a switch on the rail; the CLI takes `--lang en|ko`, then `POTTERY_LANG`, then the system language.

## Inspect a component

Open **Components**. Browse **Foundations** for shared defaults, **Components** for a specific implementation or **Patterns** for related decisions. Each topic leads to existing capabilities. You can combine them independently.

Try **Find components by purpose** with `chart legend` or **용도로 컴포넌트 찾기** with `차트 범례`. Select the result to open the linked capability. A link such as `#components/item%3Achart?tab=capabilities&capability=chart.legend` identifies the behavior. Check the listed exports and installation status before using it in code.

- **Capabilities** shows what the part supplies and what the caller chooses. The English source is shared across locales.
- **Verification cases** shows what to exercise and what to expect. A preview link opens the installed file. Unit references identify a test to run. Keyboard records show the date, target, condition, errors and reuse from the last matching verification. The dashboard hides a record when the installed files, version or case change. A missing record is unverified. Review a modified implementation again.
- **Examples** contains optional compositions. Some parts have none. Choosing an example opens it without changing its classification.

In **AI Label → Capabilities → Preview a combination** (기능 조합 미리보기), leave all options clear for the text label. Select **AI revision actions** (AI 수정 버튼) and **AI proposal** (AI 제안 비교) for review controls. Add **revision** to manage drafts or use your own state. The **icons** and **explanation** options are independent. For example, run `pottery add ai-label --with revision,actions,proposal --dry-run --json` in the consuming project to inspect the proposed files. Choose **Review** (제안 검토) to try applying or discarding a finished suggestion.

Use the catalog even when previews are omitted. Old links to a specific preview still open its props. The same source ID can appear in several cases and examples. A local file with a matching title does not inherit another file's keyboard evidence.

**Props** changes the selected preview. **Style** starts with the component's geometry, shared visual roles and density. Regular and Compact affect the whole theme. **States** switches stories while keeping the theme draft. **Usage** lists direct imports found in project files and locally changed source files. **Spec** shows the component guidance. **Tokens** includes searchable shared and indirect references. Arrow keys, Home and End switch tabs. Each tab has its own link.

Open **Value source** below a control to trace its saved definition. Fixing a component dimension keeps its current pixel value when its source changes. **Restore definition** reconnects the original expression for the active density. **Undo change** returns to the saved project value. Editing a color in one mode keeps the other mode's reference. Layer order and breakpoints are read-only.

After a minimal installation the dashboard lists the command to add omitted examples. A shared component can come from an older local copy. Check its source and run the project's typecheck before relying on registry props.

## Adjust and compare shader effects

Open **Components → Chromatic → Default**. In **Props → Adjust effects**, move **Separation** or
type a value. Switch **Mode** to **Directional** to set the angle. Press Escape while typing to
return to the value at focus. The per-field reset restores the story value. **Reset changes**
clears edits across layers of this story. Edits are local to the preview and clear on story change.
Full screen moves the controls next to the preview timeline.

- **Show source** in a filter example removes the filter from its sample image. Toggle again to
  restore it. For a visible comparison try Bloom on the bright rim or Progressive Blur on the water.
- **Compare settings** holds the same time and progress for the adjusted and initial layers.
  A light and dark comparison shares the edits across both themes. A comparison with a different
  story keeps the other story's own settings.
- When there is more than one layer, choose a layer before editing. Bound inputs are read-only.
  **Copy changes** returns JSON for the selected layer, including the complete vector, ramp or
  color list for a changed channel. If clipboard access fails, select the text shown in the panel.
- A forced color scheme or a renderer failure switches to the fallback. Controls that require
  the renderer are disabled. A static illustration in a filter example is a placeholder.
  The tier, pass count, render scale and idle indicator describe the selected canvas.

The tier badge helps you plan combinations. It shows the highest declared rendering tier on the
canvas. The pass count shows how many drawing steps the compiler planned. For example, a generator
with Chromatic and a generator with Bloom can each take two passes. Their tiers can differ.
`pottery verify` separately measures the whole canvas against a baseline on the same renderer.
See [rendering budgets](../design-system/effects/README.md#tiers) for the page weights and the
meaning of a measured ratio. Check frame pacing on the device you intend to support.

### Compare shader frames

Open a story with a current `EffectCanvas`. The shader controls appear after a canvas registers.
Pause to sample the first canvas or set time and scroll to hold a specific still. Turn Poster on
to see the fallback and off to return to that still. Play resumes from the selected time and Restart
returns to the beginning. A user's own pause remains in force. When comparing themes both panes
receive the same request. Scrolling follows the first active scene. Live canvas clocks may differ.

Run `pnpm exec pottery verify <story-id>` for fresh evidence. Compare the requested time and
progress with each canvas in `filmstrip.json`. Check `runs[].canvases` for the live tier, render
scale, governor, pixel budget and fallback reason. A still does not test a real pointer or keyboard.

Expand **Rendering details** to inspect the current tier, pass count and render scale. The tier estimates rendering work. Measure battery use and frame rate separately on the target device. Fallback and compilation status remain visible while the details are closed.

## Check layout

With Table examples installed, open **Table → Default**. Change `density`, `layout`, `surface` or `overflowMode` while keeping the same rows. Turn on `longText` to compare wrapping and truncation. Use **EmployeeDirectory** for many columns, **Expandable** for details and **AllSelected** for selection. Try **Empty** for an empty result.

A `table-badge-wrap` finding flags a badge spanning more than two lines. A `table-spacing` warning indicates missing vertical padding or under 4px horizontal insets on ordinary cells. A `table-cell-overflow` error means content extends past a visible cell. Check access to the full text when investigating truncation.

A `content-bounds` finding identifies content crossing a container's inner horizontal edges, even when the page fits. Cards, metrics, traces, timeline items and masked values are checked automatically. Set `data-pottery-contain` on a custom story container to check its padding. An inner scroll area must fit, but its scrollable content can extend beyond its viewport. Check chart labels, rounded corners and intentional overlays visually.

1. In Components, open **Card → Comparison**. Choose **Check layout** and set the preview to 820 × 575, Korean, left to right and 100% text. Compare **Independent**, **FooterAligned** and **Stress** at the same width. The height and width are CSS pixels inside the preview. Zooming the canvas only changes the displayed scale.
2. Turn on **Guides**. Blue lines mark corresponding slots and table columns. Dashed outlines locate scroll regions. Change the width until a column drops, then try **Root font 200%**, **Long text**, **Right to left** and **Compact**. Compact is unavailable while editing a theme draft.
3. Use **Previous finding**, **Next finding** and **Show location**. Compare both panes when working with two stories or modes. If measurement fails or is still in progress, wait for a usable report before drawing conclusions. A review warning about a truncated table cell needs a keyboard and touch check of the full value.
4. **Copy conditions** records the active example, dimensions, text scale, sample language, direction, density and theme mode on this local server. Reopen it in the same project. Reproduce edits, data and interactions separately. Drafts, form values, selection, open menus and comparison panes are excluded.

The check measures declared alignment, document overflow, clipping, scroll regions and focus in the live preview. For keyboard, touch and additional browsers use `pnpm exec pottery verify <targets> --stress --set full` and inspect the report's coverage. A scenario without an authored keyboard flow still needs a keyboard check. A clean measurement covers the current state only.

Before starting a batch, run `pnpm exec pottery verify --changed --plan` in the installed project. Use `--format json` to inspect each story's estimated conditions. An estimate has no coverage. Compare it with the [actual verification report](../CONTRIBUTING.md#choosing-checks-during-development), including any missing tags, unavailable engines and retained screenshots.

On narrow or short screens, open **Preview tools** to change dimensions, motion or layout checks. When full screen is unavailable, the expanded view keeps its controls in the window. Escape closes a dialog in the preview first. Press it again to return from the expanded view to its trigger.

In **Drift → Browser accessibility and stress observations**, open the most recent results for Chromium zoom, 320px reflow or optional stress checks. Run `pottery verify --stress` to collect root font observations. The panel shows when each selection finished, its size and any reused runs. Search by screen, condition, engine or rule. Reload results after a new run. The three snapshots in `.pottery/cache/verification` update independently. A smaller selection replaces that check's previous scope. A missing result means no saved evidence.

A link opens the current example. Stress links set the example size, language and root font. They cannot switch browser engines or replay previous actions. For browser zoom use the browser controls. Check access to content and functionality before deciding to adjust the design.

For an optional root font observation, try **Search Panel → Searched** at 320 × 640 with Korean text and a 200% root font. Check both end digits and the picker on the native date fields, and read the Search and Reset labels. A narrow date warning asks for a visual check because a browser can clip its own internal controls without reporting overflow. In **Tags Input → AtLimit**, verify that the pending tag and feedback remain together after earlier rows wrap. To check scrolling in the editor, change several tokens, reach the final change and verify that Apply remains reachable.

## Edit props in a story

Open **Components → Button → Primary**. Change **size** to **lg**. The original value appears beside a reset button. Reset that field or restore the entire story. A fixed comparison such as **Sizes** links to an editable example when one is available. Edits here last for the current story. **Pick element** has a separate workflow for changing source files.

Story authors can supply `argTypes` on the component or the story. Set `options` to a list of choices, `control: { type: "number", min: 1, max: 10, step: 1 }` for bounds, or `control: false` to hide a field. Keep callbacks and complex values inside the story. For example, a choice of number formats can map to different Intl options in `render`.

## Review Drift findings

Open **All style uses** to group local literals by property and value. If two pages keep a gap and a third copies it, the group shows three uses, two kept and one new. **Keep local** leaves the source untouched. The bulk token preview skips kept sites. Use **Review again** to reopen a decision. Changes to a kept value or an ambiguous match can move it to **Needs another look**. A file edit invalidates a pending write even when a rescan recognizes the same use. See [observation and path labels](drift.md#observation-and-path-labels).

Filter by severity or open the review and exception lists. Search by file path and group active findings by file, rule or element. The header keeps the original totals while the result count follows the filters. Review a replacement, cancel to return to its button, or apply it and check the new count. Filters never change the CLI report or baseline.

## Edit tokens in a component story

Open **Components → Table → AllSelected → Tokens**. Change the cell padding and use **Show original values** to compare the result. A copied link keeps the selected example and editor tab.

On narrow screens the live preview sits below the editor. Scroll inside the editor to reach more tokens. Leaving the screen with an unapplied change asks you to confirm. Discard returns focus to the selected tab.

In Check layout, Icons and spacing is optional. It groups mounted SVGs by area and shows the icon long edge, known button surface and control short edges, with a dash for unknown surfaces. The gap compares immediate sibling controls on a shared axis. Focus a control in the preview to sample five points without clicking. Offscreen samples may be unavailable. A box overlap or an icon outside the project scale is a clue for inspection. The browser can redirect a touch near a control even when the sampled point is in a gap. Neither changes the verification result.

Use the story picker or the previous and next buttons to compare states with the same edits. Search by description, token path, CSS variable or value. A search for `16px` still includes a matching token after you change it to `12px`. **Changed only** shows the edits and their saved values. The dashboard's clay accent identifies editor controls and changes. The preview keeps the project's colors.

- **Component styles** changes the token a slot uses. Compare the same cell style across Table examples.
- **Shared tokens** changes values throughout the theme. For example, editing the value of `spacing.md` changes every use of that spacing. Hover or focus the component count to see direct matches and indirect references in the current draft. These counts describe the catalog, not the number of instances on screen.

**Cell vertical padding** starts at spacing.xs. Select **Match horizontal** to link both axes. The editor checks the draft before writing either source file. Control heights must be at least 24px and increase from small through large. Ordinary spacing can be zero.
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

With `system.package`, Apply stores your settings in `pottery/theme.json`, generates `pottery/theme.css` and adds its import after the existing imports in the configured global stylesheet. Commit the two files and the import together. Run `pnpm pottery tokens build` after an upgrade or manual JSON edit. With `system.source`, Apply writes the linked system's overrides and seeds and rebuilds its token outputs. In both cases it also rebuilds `pottery/themes.css` when the project has [page themes](../README.md#page-themes), and applies nothing when a page's text would fall below its contrast requirement. Commit that file too.

In **Changes → Installation and recovery**, select an installed item to preview its next update. Check the file list, callers and held items. Review the recovery record separately. It covers the most recent local component install or copy and gives priority to an interrupted operation. The panel only reads files. Use `pnpm exec pottery recovery --json` from the same project to recheck the paths and conflicts before explicitly running `pnpm exec pottery recovery --apply <id>`. If anything changed, inspect again. Keep the previous file contents under `.pottery/cache/install` out of source control.

Changes to tokens, Props and Drift replacements are saved with a local undo record. If writing a file or recording the change fails, the dashboard restores only the files that still contain its own edits. Keep newer work in any file named in the error. If another dashboard updated `.pottery/cache/history.json`, close the older server and reopen the project before retrying. If that file is unreadable, preserve a copy and check its contents and permissions first. The local history is not a crash recovery log.

On the **Components** screen, turn on **Pick element** and click a component in an editable JSX usage. The editor panel shows its source and available controls.

- Expand **Rendered layout** for the current CSS dimensions, gap, padding, margins and alignment of a single rendered box. Resize the preview to check the result.
- On JSX usages, **Edit breakpoint** selects which literal to edit. For example, set Stack's base gap to `related` and its lg gap to `block`. Use a query container with `respondTo="container"` for local breakpoints. Switching the editor between base, md and lg leaves the preview width unchanged. Spreads, computed values and commented maps stay in source. Numeric `containerSpan` presets keep their special behavior.
- Props come from the component's TypeScript types: `keyof typeof sizes` and string unions become choices, and the defaults come from the parameter destructuring.
- Changes show in the preview right away and leave files alone. **Save to source** rewrites only the attributes you changed on that JSX element, or the story's `args` for a story without `render`. **Undo** undoes the last save.
- Values computed in code (`disabled={selected.length === 0}`) are shown but not editable. An element drawn from a loop says how many instances one edit changes.
- Drift findings on the element's opening tag are listed with the recommended replacement.

## Preview pages

Exported components that work without props in `src/pages`, `src/app/**/page.tsx`, `src/routes`, `src/views` and `src/screens` appear on **Pages**. Adjust these locations with `preview.pages` in `pottery.config.ts`. **Pick element** works here too. Server components such as async Next.js pages cannot render in this preview.

Before installing a component, run `pnpm pottery add table --with sorting,selection --dry-run --json`. Follow each dependency path and review files that would stay local. If the package and your team changed the same implementation, compare the installed original in `.pottery/base` with the project and package versions. A missing or unverified original requires manual review. The command needs a built registry and leaves the project untouched. The preview covers installations, so omit `--as` when reviewing an item you plan to copy. Run your project's typecheck after installation to confirm API compatibility.

Keep your router and providers in the project's preview decorators. Storybook preview settings take precedence over `preview.setup`. The project's existing provider keeps its viewport and labels. For a render error, check the displayed setup path and expand **Error details** to see the stack.

How it works: the preview server tags every usage of a component from the components dir with `data-pottery-src="file:line:col"`. It does this only in the preview build, never in your app's own dev server or build. A DevTools hook captures React's dev-mode renderer, which provides `overrideProps` for live edits. Component implementations are never edited from here. Change those in the design system.

## A worked example

The test consumer is populated from the current registry during the root build. From the repository root, build the workspace and open the dashboard.

```bash
pnpm build
cd tests/consumer && pnpm pottery dev
```

1. Open **Components → Table → Default**. Switch from regular to compact density in **Props** and compare the same rows.
2. In **Tokens**, try a different cell padding. Open **Preview impact** to inspect which uses would change.
3. Compare the draft with the saved values. Reset the draft to finish the walkthrough without saving changes.
4. To inspect code separately, run `pnpm pottery check --design` from the consumer. Review findings in **Drift** and keep intentional choices where they serve the page.

## Adopting components in an existing app

Run `pnpm exec pottery init --preflight` in a configured app or pass `--system <path>` before setup.
The JSON report lists authored CSS entry points, theme reset detection and possible spacing/container name collisions by path and line. It reads static utility names. It cannot resolve runtime composition or infer the final CSS cascade. Inspect the actual computed width before importing tokens. For example, preserve the host's `--container-3xl` and reference it with `max-w-(--container-3xl)` when spacing also defines 3xl. For a host without utility CSS, scope the adapter to the installed controls and retain the host theme.

Compare the same content and available width in both versions.

- In **Grid → Container** resize the containing panel and check the 42rem and 56rem transitions. In **Card → PanelHeight** switch between independent height and stretch.
- In **Tabs → Wrapped** and **Fitted** move with arrows and activate with Enter. Inspect the active style after focus leaves. In **Select → Described** check the label, hint, typeahead and closed value.
- In **Pagination → Links** inspect the href and current page. In a product check reload, Back and open in a new tab. For local search check reset and focus after clearing.
- With a sticky header, open the sheet, activate Close and check Escape and focus return. Inspect both pointer and keyboard paths.

Preview and verify share these checks. A long reading block below six font widths inside a parent at least twelve font widths wide is a warning. Add `data-pottery-reading` to a custom reading region. Grid gaps consuming the entire width and a header covering a dialog button center are errors. A detached indicator or identical computed selected and peer styles is a warning. Check custom pseudo-elements, hover and transitions manually. These checks do not evaluate brand or approve a design.

Installation recovery stores one latest completed operation. Review the current ID after every write. To evaluate two changes, test restore and reapply for the first before starting the second. Keep a separate product snapshot for older states, package versions, host styles and theme files.

## Preview a combination

In **Components → Capabilities**, expand **Preview a combination** (기능 조합 미리보기) for an item with optional feature modules. Select just the modules you need. The command previews installation in your project and includes `--dry-run --json`. Clearing the selection previews the base item. Existing modules remain installed. Use the returned dependency information before applying changes.

For example, open **Patterns → Commands across menus** and choose a Context Menu capability. Select `check` and `submenu` to see `pottery add context-menu --with check,submenu --dry-run --json`. The optional **Choices** example also demonstrates radio items. Its controls do not change the selected installation.

## AI attribution and optional modules

Open Patterns → AI attribution and revision, or use the Korean searches AI 라벨, 생성 근거 and AI 원본 복원. The AI Label examples show attribution within a table cell and an editable draft. The preview uses local sample data. No prompt or draft is transmitted. The label itself has no approval action.

Select a supported feature under Capabilities → Preview a combination. If every selected module can stand alone, a separate checkbox previews just those modules, for example `pottery add ai-label --with only:revision --dry-run --json`. Required helpers still follow the selected code. This neither installs nor removes anything.

# Changelog

All packages (`@ptry/cli`, `@ptry/core`, `@ptry/dashboard`, `@ptry/design-system`) share one version.

## 0.7.4 — Unreleased

- AI Label offers optional stage icons, revision buttons and proposal previews. Streaming updates stay separate from edits. Copy Button, Page Jump and batch actions clear stale state when their target changes.

- AI Label identifies generated content with optional explanations and revision review. Copy Button works independently of Code Block. Other optional controls cover input guidance, unknown totals, tab dismissal, local density and batch recovery.

- Context Menu and Menubar offer optional `check`, `radio` and `submenu` modules. The dashboard can prepare a dry-run command for a combination. Controls now expose more ways to connect custom fields, keep drafts, position portals and preserve reading position.

- The dashboard now links Foundations, Components and Patterns to individual capabilities. English and Korean purpose searches can return a capability ID and a direct import. `info --brief --spec` includes related guidance.
- Table brings native markup and optional TanStack features together. For new installations choose `table` and select features with `--with`. Review existing DataTable imports before migrating copied code.
- Chart supports the twelve Recharts chart types and optional modules. Sparkline can render independently of Recharts.
- Control, icon and pointer target sizes can vary independently. Default UI icons use Lucide with scoped overrides. Layout and spacing guidance covers dense navigation and responsive sections.
- Component contracts separate capabilities, verification cases and examples. Development checks can target one case or changed screens. Drift separates extra stress observations from browser zoom results.

- `pottery find --kind component` now keeps alternatives for open-ended requests to pick a list item, choose a date or show a notification, even with `--limit 1`. A single incidental match in a description no longer suggests a component for longer queries such as “orbital period of Jupiter”.
- `pottery find` now ranks Table first for requests such as “expand a row to inspect order details” and “표에서 행을 펼쳐 상세 내역 보기”. It uses short Korean table terms and English action forms alongside other words in the same role phrase. Exact export names and role aliases still determine imports.
- Drift now warns about a raw color inside a longer value: a gradient or shadow in a class (`shadow-[0_0_20px_#8b5cf6]`), in an inline style or in a stylesheet, a property written as a class (`[background:#8b5cf6]`) and a class with a type hint (`text-[color:#f00]`). These are warnings even where a raw color is an error, so existing code does not start failing. Masks, `url(#id)`, quoted text and colors computed from data are left alone.
- `invented-metric` also finds audiences nobody counted, such as “Trusted by 10,000+ teams” and “1만 개 팀이 선택했어요”. `copy-terms` finds praise that fits any product, such as “supercharge” and “혁신적”.
- In a dark theme, light effects (`aurora`, `light-rays`, `light-trails`, `line-waves`, `plasma-volume`, `starfield` and `neon`) now reach the page as bright as they were computed, so they look brighter than before. Check text that sits over them. Opacity, masks, shapes and grain are unchanged. An effect of your own can opt in with `lit: true`.
- Added `aurora-volume`: two folded curtains of light that stand in depth, overlap and shrink toward the horizon, drawn as ink in a light theme. It is a T2 effect, so use one per viewport. `aurora` stays as the flat T1 version.
- Effect budgets are set from times on a real integrated GPU instead of the CPU renderer. `pottery verify` warns at 12× the baseline for a T1 layer and 48× for a canvas, up from 8× and 32×. A long loop and a domain warp at full resolution now compile, with an `effect-tier` warning from verify; only a loop over 256 steps is an error. `node design-system/scripts/effects-gpu-cost.mjs` repeats the measurement.
- The page's effect cost of 8 now counts only canvases that can be on screen together, so sections further down the page no longer add up. One canvas may cost 6: eight stacked T1 generators used to pass and take 10 to 17 ms a frame. Drift's `effect-page-budget` checks the 6 per canvas.
- Text, dots and lines in an effect canvas are drawn at the screen's own resolution, up to 2× and a 4K screen. A full 3024×1964 laptop screen used to be drawn at 1922×1248 and looked soft. Soft backgrounds keep their size, and a GPU that cannot keep up gets the earlier size back. An effect of your own opts in with `edges: true`.
- An effect no longer loses resolution over time on a GPU with room to spare. Occasional slow frames and a busy page do not count anymore, and the resolution always comes back when there is room.
- `dither`, `grain` and `grain-gradient` look the same size on every display. Their cells are in CSS pixels now, not rendered ones, so on a 2× screen the pattern is larger than before and matches a 1× screen; `dither` and `grain-gradient` are also drawn at the screen's resolution. Halve `pixel` to keep the earlier size there. An effect of your own reads the scale from `c.pixelRatio`.
- `gradient-map` no longer turns the picture into a negative in a dark theme: shadows take the darker end of the ramp in every theme. Stops listed from light to dark used to make a negative; set the new `invert` prop for that.
- `pottery verify` no longer reports a working pause control as broken (`effect-control`) when a heavy scene draws only a frame or two a second, as on a CI machine without a GPU. A control that is covered or does not answer is still an error.
- Effects keep pace with the display's refresh rate: a 60 fps effect now runs at 75 fps on a 75 Hz display instead of 38, and at 72 fps on a 144 Hz display instead of 48.
- `cursor-light` now ends at `radius`. The same number gives a light a little over half as wide as before. Multiply an explicit `radius` by about 1.8 to keep the earlier size.
- New defaults and drawing for three effects. `mesh-gradient` folds four colors into long bends, `metaballs` keeps each ball's own color and its eight balls stay closer together, and `liquid-metal` uses fewer, wider bands. Pass the earlier props to keep earlier colors and counts.
- Money, dates and built-in text can follow one language and time zone on the server and in the browser. Put `PotteryProvider` at the app root with `locale` and `timeZone`, and format with `useFormat()` in components or `createFormat()` elsewhere. Without it, components follow the page's `lang` after hydration, as before the product sets one.
- Built-in text in every component is written in Korean on a Korean page (`lang="ko"`) and in English otherwise. `labels` still replaces single entries. Tables sort and `josa()` picks particles for names in Latin letters by the same language.
- The page templates follow the page's language too. `content.ts` exports `contentIn(f)` instead of `content`, and `sample()` is for stories only. In the members page `revealContact(memberId)` replaces `onRevealContact`, and rows carry only masked contacts. Field kinds gain `day` for a calendar date; `date` is a moment.
- A width, height or margin in `className` now replaces the component's own (`cn`), so `className="w-[10rem]"` works on inputs, pickers, sliders and progress bars. NativeSelect takes `className` on its wrapper. Colors, padding and other looks still combine as before.
- Adding one template no longer creates other templates' folders: parts that templates share install to `shared/parts`. An update that would bypass your edited copy of a moved part is held, with directions.
- `useTableQuery` accepts the app's `router`, so a link to `?q=kim` and Back change the list in React Router and Next.js. The list, members and queue pages take a `router` prop.
- Combobox, FileUpload and the date and time fields take part in native forms: `name`, `required`, reset and validation messages. TagsInput adds text left in the box when the form is submitted.
- Inputs: BusinessNumberField keeps the caret beside hyphens and rejects ten zeros. InputGroup and Command leave Korean composition alone, and Command follows shortcuts by key position on a Korean keyboard layout. Textarea and NativeSelect work inside Field. Combobox shows values missing from its options and takes `onInputValueChange` and `filter={false}` for server search. Editable no longer reports a conflict for its own save.
- Overlays: DropdownMenu gains danger, checkbox and radio items and submenus. Toast shows the newest three, gains `actionProps` and has a visible focus ring. Tooltips share one delay. ExportDialog no longer submits the form around it. Pinned table headers stay under dialogs and menus.
- Reading and moving: MessageScroller follows a reply as it grows. Carousel follows right-to-left pages, and it and MessageScroller respect reduced motion. Tree opens the branches above its selected item and swaps its arrow keys in right-to-left pages. Slider and ToggleGroup work vertically. DataTable puts missing numbers last, and pinned columns, headers and highlighted rows take their color from the card or dialog around them, so they show in a dark one. On a surface of your own set `--surface-here`.
- Removed the `light-rays` effect and its `pattern.polarRays` piece; `aurora-volume` or `light-trails` cover its uses. Installed products keep their copy. Light trails no longer cut off at the canvas edge, and installed effects are about 40% smaller because their documentation stays in the package.
- Installed files compile under the strict TypeScript settings of a new Vite app. `pottery init` imports its config type from `@ptry/cli`; in an existing pnpm project change that import by hand. `init` stops with instructions when `@/` does not point at `src`. New projects wrap long order numbers and URLs.
- In a Next.js project `init` turns on `rsc`, which marks files that need the browser with `"use client"`, shared parts that call hooks included, and templates install to `src/screens` because every file under `src/pages` is a route. Templates installed earlier stay where they are.
- `dark:`, `motion-reduce:` and `motion-safe:` follow `data-color-scheme` and `data-motion` as well as the system setting. A `data-color-scheme` section sets its text color, and component tokens set on a section reach the components inside it. A token already set on an ancestor, which did nothing until now, takes effect.
- Small text never falls below 12px, whatever type scale a theme picks. The Theme screen says when the limit holds a size.
- Charts have six series colors, `color.graphic.1` to `6` in `chartColors`. Series 2 and 3 changed so that the first three stay apart under red-green color blindness; in the light theme series 3 is much darker. Effects that used chart colors by default now use the new `color.glow.1` to `3`, which hold the earlier values, so they look as before. If your theme changed `color.graphic` to tint an effect, change `color.glow` too.
- Larger tokens for landing, product and campaign pages: `text-display-xl` (40 to 72px) and `text-display-lg` (28 to 48px) with matching `Heading` sizes, `py-section` (64 to 128px) and `duration-reveal` (700ms). The sizes follow the window's width. Existing screens do not change.
- Added four landing page templates: `landing-output` opens with the product's own output, `landing-moment` with a curve and a scroll scene, `landing-event` as a poster over a two-ink print and `landing-demo` with a control people can try. Each comes in English and Korean and brings its colors as a page theme; `landing-event` and `landing-moment` also bring a title font. Replace the sample facts before publishing.
- Titles can have a font of their own. `Heading` at the `display` sizes reads three new tokens: `font.display`, `font-weight.title` and `tracking.display`. Without them titles look the same as before. Set them for the product on the dashboard's Theme screen, or for one page in its theme. Import the font in that page's file so other screens do not load it. Projects need the updated Heading: run `pottery add typography`.
- Drift accepts typed theme variables in classes, such as `font-(family-name:--font-display)` and `text-(length:--text-display-xl)`.
- For a landing or campaign page `pottery-immersive` now has the agent pick a fitting Google Font for the titles, try it on the page's own headline and install it from npm (I10).
- The kanban board stays responsive with many tasks: selecting a task or typing a search renders only the cards that change instead of every card. Pass the same `content` object until the data changes. An installed `TaskCard` takes the task or its ID as the first argument of `onMove`, `onSelect` and `trigger`, so update it together with the page.
- Added `overprint`, an effect that prints a sun and two ridges from two ink plates. The overlap makes a third color, and scrolling can bring in the second plate.
- `pottery verify` no longer calls an effect blank (`effect-not-blank`) for a canvas its scene cuts off or a last strip that is scrolling out of view. It also stops counting a `flow-field` with `levels={1}` as the viewport's one T2 effect, as the docs and Drift already said.
- `pottery add` no longer says every template's frame comes from `PageShell`; it points at the template's own `template.md`.
- `ScrollScene` stays pinned when a layer starts outside a wrapper that clips it. It used to count the hidden part as content that did not fit, and showed the steps as a list.
- `flow-field` folds between the page's surface and the decorative colors by default, so light and dark parts stand out more. Body text stays readable on it, secondary text does not. Pass the earlier `colors` to keep the earlier look.
- Popups opened inside a `data-color-scheme` or `data-motion` section keep that section's theme and motion.
- Screen readers no longer meet empty stops around an open Select, DropdownMenu, ContextMenu, Menubar or NavigationMenu. Update these together with `utils`, which no longer exports `exposePopupTabStops`.
- Removed settings that never worked: a registry URL, and `radix` and `react-aria` as primitives.
- A product can change a Drift rule's level in `pottery.config.ts` (`drift.rules`) with a required reason, shown in every report. `pottery info` shows the changed levels. `experimental-usage` reports once per check and names every experimental item. `off-theme-class` also finds classes that produce no CSS, such as `sm:` and `tracking-tight`, as warnings.
- `max-w-xs` to `max-w-7xl` and `max-w-prose` have Tailwind's usual widths, so `max-w-md` is 28rem instead of 16px. Rebuild tokens to get them. `w-md` and `min-w-md` still read spacing.
- Drift accepts utilities for tokens a product adds in its own `@theme`, such as `text-poster` for `--text-poster`. Change existing tokens in `pottery/theme.json`.
- `pottery verify` renders pages once more with only `<html lang="ko">` (`lang:page`) and warns about product text that stays English. It also warns when an effect with sharp edges is drawn soft on a 2× screen because of its pixel budget.
- `pottery find` also finds the GLSL pieces for custom effects (`--kind chunk`) and shows the id to put in `uses` and the signature.
- The billing and members pages, the invite dialog and the remove dialog no longer start with the previous content for one render. Shipped React code is checked with React's own lint rules (`pnpm lint`).
- `pottery verify` renders immersive stories on a 2× screen as well, and its messages and the dashboard's follow the chosen language, with Korean particles that fit the name before them.
- Products can use outside animation, scroll and 3D libraries such as `three`, `gsap` and `lenis`. The Drift rule `immersive-import` was an error and is now off; a team that wants to keep to one engine turns it on in `drift.rules`. The immersive skill says what such a library needs that the catalog has built in: a reduced-motion still, a pause, a fallback and cleanup. Effects and recipes Pottery ships still depend on nothing beyond `motion`.
- A landing or campaign page can have its own theme: `pottery/themes/<name>.json`, applied with `data-page-theme="<name>"`. A brand color or font given as a seed works out the values that depend on it, and the theme reaches the menus and dialogs the page opens. `pottery tokens build` writes `pottery/themes.css` and its import, and stops when text, controls or focus have too little contrast. The four landing templates now ship their colors this way instead of in `content.ts`; `theme.colors` still works. Update popups together with `utils`.
- A project can list its landing and campaign pages under `surfaces.marketing` in `pottery.config.ts`. On those pages Drift leaves sizes, spacing, corners, shadows and timing to the page, and reports a raw color as a warning. A component's look passes when it is written with `!` (`rounded-full!`); without it a warning says that the class may change nothing. Access, hidden content and unknown names are checked as before. Pages of installed marketing templates count without being listed, `auth-page` included, so a sign-in page you changed may report less. Other projects see no change.
- The skills and the Drift docs now give one answer on three questions. A changed value goes in the theme for every screen, in a page theme for one landing or campaign page, or in the product's `@theme` for a name only that product has. Work is finished with no Drift errors, and each new warning is fixed or reported with its reason. The user's agreement is needed to ignore an error, a rule that guards access, an experimental component or a scene on an app screen, and for every baseline entry; other warnings take the agent's own reason.
- The skills no longer contradict each other or the checks on expressive effects, looping motion, edits to installed files and WebGL budgets. An expressive result the person clearly asked for is allowed. On a new page the direction comes before any effect.
- The skills leave more of the layout of work screens to the content. `pottery-build` asks for one sentence before any parts: what must the person know or do first? That answer leads the page and may use a display size. A dashboard is usually made of cards, charts and tables, but none is required, and a new reference suggests a form for each kind of data. A display-only picture that no component covers can be drawn from tokens without asking; controls, new tokens and shared parts still go to `pottery-extend`. Rules against clipping, broken wrapping and double scrolling are unchanged.
- A landing page can carry a picture of its own. The new `art-stage` recipe hands a drawing a 2D or WebGL2 context and keeps the size, clock, pause toggle, reduced motion, context loss, name and fallback; what is drawn is free. Drift's `raw-webgl` message points to it.
- A new page now gets a direction before it is built and a judgement before it is polished. `pottery-direction` writes five directions for the whole page in words, weighs the one any such page would have like the rest, picks one and records why in `.pottery/work/<task>/design.md`. The page is then drafted whole, and a fresh context that sees only the request, the facts and the screenshots answers `refine` or `change` in `critique.md`, for three rounds at most. The agent fills open intent with marked assumptions and goes on by itself; it stops for a choice only when you ask to see options (`pottery-variants` then draws three first screens), and asks first only about money, access, deletion, personal data, real integrations and shared changes. A work screen that joins a product compares two layouts in words. `pottery-build` starts with a script that checks the record before it lists the templates and effects, and runs it again with `--draft` for the critique. It checks files, not taste, and an agent that never runs it is not stopped.
- Landing and campaign pages can use Tailwind's own scale again. When a project has a page theme, `pottery/themes.css` also holds Tailwind's default theme, without the names the tokens or the product's `@theme` have, so `text-7xl`, `py-24`, `font-black`, `bg-amber-400` and `sm:` work on pages under `surfaces.marketing`. Run `pottery tokens build` to get it. On app screens Drift still reports these classes, but they now make CSS there: fix those findings first. Tailwind's `container` class gains the `sm` step. The guides no longer start a landing from the display sizes, `py-section` or Container's width, and let a page choose its body font as well as its title font.
- The header and the closing of the landing templates are optional: leave `brand` and `nav`, or `closing`, out of `content.ts` and `LandingFrame` does not draw them. The page theme, color scheme and popups work as before. The three fields are now optional in the type, so code of your own that reads `content.brand`, `content.nav` or `content.closing` needs a check such as `content.closing?.title`.

**Free composition**
- A page's composition is its own. The skills, specs and templates no longer treat `PageShell`, a header, filters, cards or a template as where a page starts, on any kind of page; tokens, component behavior and the accessibility floor are as firm as before. [docs/composition.md](docs/composition.md) says what is kept, what is free and what to check when you update.
- New skill `pottery-direction`: before any template or part, what the page is for, what leads, how it runs and what gives it character. How it compares directions is described above. `pottery-review` now judges the design by what the page is for, and an unfamiliar layout is not a defect. `pottery-shape` records the brand, content, audience and references. Effects are judged by what they do for the page, not by the kind of page.
- The skills agents read are about half as long: fewer than 10,000 words instead of 20,498, at most 1,000 each and three sentences a rule. Procedures used now and then moved to references. Rule numbers stay; five retired ones are listed in `skills/retired-rules.json`.
- `pottery build` tells a page that shows something from a screen people work in: a landing page to recruit community members no longer leads to member administration. When no template fits it says to lay the page out for its content, and names the closest example if there is one. `--json` adds `approach` and `close`; every earlier field stays. When `approach.kind` is `compose`, do not install `recommendation` without looking.
- `PageShell` has `spacing="none"` for maps, chats and players that need its sidebar and landmarks but not its space. The default is unchanged.
- Drift leaves alone space that is a share of the window, the container or the parent (`py-[12vh]`, `gap-[4vw]`), positions (`inset-[3rem]`, unless your `tokenRequired` names that property) and looks from tokens (background, border, corners, type) on Stack, Flex, Grid, SimpleGrid, Wrap, Section and Container. Fixed lengths off the scale are still errors, also next to a share (`p-[13px_5%]`), and so is a layout part styling what is inside it. `pottery verify` no longer measures the reading width of vertical text.
- Added a diversity benchmark for contributors ([skills/evals/diversity](skills/evals/diversity/README.md)): twelve pages with different jobs under four versions of Pottery, with measures of how alike they come out. No model has been run with it yet.

## 0.7.3 — Unreleased

- The work log example keeps unsaved minutes and assignee available to copy if editing permission changes during a save. Closing the draft returns focus to the read-only entry.
- The unified search template uses text entered before hydration for its first results. Private searches stay out of the URL. Type filters wrap to fit enlarged labels, and clearing a search brings the focused field back into view. Set `searchLabel` to keep a descriptive accessible name with a shorter placeholder. Existing content still uses the placeholder as its name.
- The motion guide explains how a host can keep each scene paused across navigation and preserve content when WebGL is unavailable.
- Drift now honors `tailwind.themeReset: false` in the team's rules. It checks product utilities against the Tailwind theme loaded by `styles.global` while keeping system components on the strict token check.

- Check existing width utilities and theme resets with `pottery init --preflight` before importing tokens. Drift follows inline custom properties within their JSX scope.
- Added local Grid spans, Stack child sizing, Card height modes, AppSurface, wrapped and fitted tab lists, labeled Select triggers with option descriptions and PaginationLinks for URL navigation.
- Preview and verify now check narrow reading areas, impossible grid gaps, selected tab visibility and header overlap with dialog buttons.

- Table and DataTable now share density across auto and fixed layouts, with explicit surfaces and opt-in row highlighting. Table cell vertical padding defaults to spacing.xs, independent of horizontal padding. Check custom themes, short pages and wrapped cells on upgrade. Dashboard and verify flag missing insets and column overflow.

- Review installation blockers, callers and follow-up checks in `add --dry-run --json`. Apply a reviewed plan with `--expect <revision>`. Set `components.libDir` before installing helpers in projects that already own `src/lib`.
- Inspect the latest local component or copy operation with `pottery recovery`. Restore it explicitly by ID, including the lock and base files. Later edits block the restore. The Changes screen previews impacts and recovery without writing.
- Updated the twelve bundled skills in both languages to separate installation, local edits and verification evidence.
- Verified two successive design system updates on local copies of two products, from 0.4.0 to 0.5.1 and then to the local 0.7.3 candidate. Checked that local edits survived interruption recovery, rollback and reapplication.

## 0.7.2 — Unreleased

This development candidate includes the unpublished 0.7.1 work.

- Keep rolling numbers, long badges and trace details within narrow containers. Share number grouping with Stat and thin the example chart's tick labels as space shrinks.
- Detect content crossing a parent’s padding, exercise explicit keyboard paths in 16 motion recipes and keep focused stage controls visible. Expand rendering details on demand in the dashboard.
- Separate time-driven shaders from pointer and scroll input. Stop idle work, retain a scene's pause in the current tab, and preserve the poster and DOM source through texture failures and forced colors.
- Release clipped scroll stages into document flow, follow RTL keyboard focus and cancel stale pointer and navigation state. The shader example now follows sunrise across three ridges.
- Compare stills, live playback and the poster in the dashboard. Inspect submitted time and scroll progress, GPU scaling, pixel budget and fallback reasons in targeted verification. Updated English and Korean guidance across the twelve Pottery skills.
- Rework the bright-pass filter and halo in Bloom, add directional RGB separation to Chromatic and shape Aurora with moving folds and fine rays. Compare filters against a stationary source. Add Light Trails, Progressive Blur and the optional Edge Glint recipe.
- Adjust layers in the dashboard, compare initial and edited settings at a shared frame and copy changed props. Handle forced colors, unavailable WebGL and user-selected posters without leaving dead controls.
- Stop clocks when animated inputs reach zero. Follow a stationary pointer during scroll, clear slow strokes, keep links reachable in scrolling scenes and let keyboard focus take priority over hover. Check pause by activation, submitted frame counts and fallback text contrast in targeted verification. Render the documented channel separation and soft edge examples in both color schemes.

## 0.7.1 — Unreleased

- Preview render counts with `verify --plan`. Changed files select paired stories and transitive consumers. Use `--quick` for intermediate checks and `--resume <key>` to retain matching local evidence. Reports distinguish reused screenshots from fresh renders.

This candidate includes the unpublished 0.7.0 work. Existing design review and maturity decisions remain in effect.

- Choose independent, footer-aligned or comparison rows with CardGroup. StatGroup shares value positions. GridItem accepts responsive spans and PageShell supports optional scrollbar gutters. Keep short overlays, tabs, menus and bounded scroll areas reachable under text enlargement.
- Try Editable, TagsInput, FilterBar and Overflow as experimental roles. Combobox covers multiple selection. Textarea can grow with wrapped input. Charts can expose values without hover. The dashboard and billing examples reserve space for known content while loading.
- DataTable shares clipping measurements, preserves disclosure focus and reduces work for large selections. Use stable row IDs, immutable changes and explicit widths for comparisons.
- In the dashboard, check layout, reveal a finding and copy display conditions. Compare unequal titles, reduced height, compact density, long text and RTL with the same examples.
- Use `verify --stress` for layout conditions across the chosen targets. Inspect execution coverage, indirect dependencies and missing authored flows. Drift distinguishes provable layout problems from dynamic expressions requiring review.
- Update bilingual role guidance, all twelve project skills, their checks and evaluation fixtures. Inspect `skills update --dry-run --json` for edited, missing and obsolete copies. All installed copies update together with rollback on failure. For existing UI copies, inspect `add --dry-run --json` and include shared dependencies.
- Keep template callers, changed shared parts and their recorded originals together when an upgrade conflicts with a local implementation. The preview reports `items[].hold` and names any installed page to include in the same update.
- Check retained exports and declared props before adding callers or renamed copies. Roll back a failed copy together with its dependencies. Recognize clean shared modules regardless of which page is requested first.
- Keep the active control visible after an inline save fails. Provide an equivalent keyboard menu for the context menu example, label command search and check pressed, expanded and checked states across keyboard flows. The default full matrix replays keyboard flows in English and Korean, including the time picker's locale-specific focus order.
- Recheck focused controls when an open panel or text changes size. Detect partial clipping after keyboard steps and on initially focused dialog controls.
- Find all 105 UI items by task in English and Korean. Exact role phrases can point to an export such as `CardGroup`. Partial matches only affect ranking.
- Size search fields from their panel, preserve native date space and stack actions when needed. Check short button labels and date controls in the preview and CLI. Keep the first keyboard action after a pointer opens a menu.
- Roll back dashboard edits and generated token outputs if a file or undo record cannot be saved. Preserve concurrent edits and refuse stale history writes.

## 0.7.0 — Unreleased

This candidate includes the unpublished 0.6.9 work.

- DragDrop moves one item with a pointer preview and an insertion line. Kanban supports reordering within a stage and moving between stages by pointer, menu or keyboard. Its optional onMove beforeId specifies an insertion point.
- Start from component roles and caller decisions in Pottery skills and CLI. Use `info --json --brief --spec` for a single component contract. Check local changes, dependencies and callers before updating with `add --dry-run --json`.
- Table and DataTable support stable width allocation, independent cell overflow, disclosure, sticky headers and columns, column visibility and resizing. Pagination can reserve focus while a request is pending. Existing unsized tables retain automatic layout.
- Button supports flush text actions. PageShell accepts a caller-owned heading. Stat supports custom formatting. AddressField supports optional or omitted detail input and results without a postal code.
- Compare two stories in one dashboard preview, inspect affected components and files and undo individual theme edits. Drift handles dynamic class fragments, static property keys and aliased component imports.
- The list, queue, billing and member examples demonstrate responsive data access. Templates stay optional.

## 0.6.9 — Unreleased

This candidate includes the 0.5.6 through 0.6.8 development milestones.

- **Templates.** Refine all 17 layouts. Try the task list, narrow member cards, invoice periods, paired form headings and dashboard trends. Expand the current sort on small screens. Check shared files with `add --dry-run` before upgrading a customized page.
- **Drafts and recovery.** Keep token filters when switching inspector tabs, show edit scope and suppress stale previews in the save panel. Discard late results after access changes. Add keyboard paths for invitations, selection and plan changes.
- **Compatibility.** Add `md` and `lg` to PageShell widths. Merge these options into customized shells before updating templates. Keep theme v1, existing prop values, CLI JSON schema 1 and default examples. Brief JSON uses compact whitespace. Installation checks project files again before writing the lock. Dynamic prop values need review.

- **Theme editing.** Keep the other mode linked when editing a color. Inspect definitions, pin dimensions and restore inheritance. Use the same reference roles in the editor and save route.
- **Component inspector.** Preview density and styles, switch states and inspect local usage alongside Props, Spec and Tokens.
- **Installation.** Separate implementation and example dependencies. Preview file and API changes with `add --dry-run --json`, install with `--minimal` and restore examples with `--examples`.
- **Discovery.** Query one registry item with `pottery info button --json`. Template plans include a task, success and recovery criteria and the related stories.
- **Product workflows.** Improve narrow layouts, keyboard recovery and chart data alternatives.

- **0.5.6 · Installation and previews.** Preview dependencies and retained files with `pottery add <name> --dry-run`. See installed template pages and compare saved and draft tokens with the same story and props. Protect nested toast providers.
- **0.5.7 · Elevation and states.** Separate menu, modal, drag, tooltip and notification shadows from portal ordering. Retain press feedback with reduced motion and preserve the contrast of pending actions.
- **0.5.8 · Type, icons and touch.** Add role-based text sizes and icon dimensions. Give primary controls larger coarse-pointer targets and entry fields a 16px default. Keep desktop compact behavior.
- **0.5.9 · Workflows and verification.** Stack order, return and invoice records on narrow screens. Keep comparison tables available. Replay keyboard paths for calendar conflicts, board recovery and queue search. Add a delayed receipt example, comparison guidance and three-engine interaction checks. Human design approval is pending.
- **Theme editor.** Edit shadow geometry, colors and opacity with light and dark samples. Preview font presets, reorder fallback families and expand the full CSS value.
- **Color and keyboard fixes.** Preserve opacity when changing RGB or HEX channels, edit opacity separately and keep unsupported values in the text field. Advanced categories now use a named button group and restore the selection and focus on history navigation.

## 0.5.5 — 2026-12-14

This release includes the 0.5.2 through 0.5.4 development milestones.

**0.5.5 · Surfaces and boundaries**

- Use flat, filled, outlined or elevated cards, plain, muted or outlined items, plain field groups and filled search panels. Omitting the variant retains the previous frame.
- Use lighter separators between repeated rows and a contrast-checked edge on selected table rows. The existing focus token stays independent.
- Simplify template frames and lift a Kanban card during dragging. Keep control edges, selection and keyboard focus.
- Follow the bilingual [surface guide](design-system/SURFACES.md) and the Pottery build and review skills when choosing boundaries.
- Keep a component's stories and lock entry in sync with its local implementation when `pottery add` skips an edited implementation.

**0.5.4 · Planning templates**

- Switch between a task list and a Kanban board. Move tasks by dragging, keyboard or menu, and recover after a failed move.
- Browse appointments and deadlines on a calendar or list. Edit in the schedule's time zone and keep drafts when a booking overlaps or a save fails.
- Find both templates with Korean or English queries. Avoid matching the last syllable of 캘린더 in the Korean phrase 한 번 더.

**0.5.3 · Dashboard experience**

- Load secondary screens on demand and ignore stale dashboard refreshes.
- Mark the active screen on both navigation layouts, enlarge switch targets and preserve controls in forced colors. Use arrow keys, Home and End in editor tabs.
- Keep dropdown menu focus stops available to keyboard users on scrolled pages.

**0.5.2 · Review changes before applying**

- Preview another component with draft tokens. Return to the original story with its Props, search and keyboard focus intact.
- Narrow Drift results by severity, rule or file and group active findings by file, rule or element.
- Check a package project's theme with `pnpm pottery tokens check` before rebuilding. The check leaves files untouched.
- Verify keyboard-only flows, compact density and delayed data requests on participating stories. Report coverage gaps explicitly.

## 0.5.1 — 2026-12-14

**Light and dark modes**

- Compare a story in both modes with shared Props and token edits. Toggle comparison off to restore the previous preview mode.
- Reload either preview without resetting the other. Keep both previews usable on narrow screens and preserve keyboard controls in device mode.
- Keep selections, focus and progress visible in forced colors. Use the theme's text color for chart axis labels and keep gallery search instructions visible at 200% text size.
- Separate cards and floating panels from the page, adjust shadows and status colors by mode, and keep selected rows and read-only fields identifiable without color.
- Check more foreground and background pairs before applying a theme. Temper vivid colors in dark palette steps and adapt chart series, chart tooltips and effect colors to the active mode.
- Optionally set `darkSrc` on card grid images and local effect posters. The default image remains available as a fallback.

**Dashboard**

- Save package-based themes to the project. Review the files before applying and revert an edit from Changes. Rebuild the stylesheet after an upgrade with `pnpm pottery tokens build`.
- Adjust Stat, Description List and Timeline spacing independently. Inspect related project files and try editable examples across all 14 experimental UI components used by the templates.
- Check contrast after compositing translucent foreground colors. Treat a translucent backdrop as unverified.
- Clamp out-of-range RGB channels before checking contrast and report missing background tokens.

**Components and search**

- Reset disclosure and verification state on record changes. Support touch time entry, prevent stale address results, and skip hidden or disabled controls when following a form error.
- Restore dialog spacing and scrolling, match import recovery actions to available downloads, respect one-column lists, and enforce the queue's search limit.
- Recognize Korean phrases for specialized inputs, metrics and table spacing in `pottery find`.

**Story controls**

- Edit component styles and shared tokens beside a live story. Search by value or token, compare with the original and inspect affected components before applying. Keep drafts when the source changes on disk.
- Limit story controls to supported inputs. Restore a single prop or all story values. Open an editable example from a fixed comparison.
- Trace indirect token references in the draft. Preview and Apply now validate dimensions, control sizes, weights and other token values before writing files.
- Adjust table density and overflow, form controls, badges, dialogs, tabs and calendars in their examples. Table cells follow the existing padding token until vertical padding is set separately.
- Distinguish the clay-colored dashboard controls from the project's preview. Cache the React runtime separately.

**List examples and generation**

- Keep invoice ID, amount and status together on narrow screens. Expand customer and dates on demand. Compare groups across pages in `GroupedInvoices`.
- Edit minutes and assignees in `WorkLog`. The local examples cover validation, cancellation, duplicate submissions, retry, concurrent edits and lost permission.
- Add Korean touch and enlarged text coverage to the list stories. Clarify container widths, button variants, subtotals and drafts in both editions of `pottery-build`.

## 0.4.0 — 2026-12-13

**Components and verification**

- Button supports `iconOnly` for square buttons that follow the control size. NumberField fits its stepper controls.
- Dialog keeps keyboard focus visible when text is enlarged. ExportDialog uses the visible scope and count as the accessible name of each option.
- The dashboard recovers from unresponsive previews and supports links to individual examples.
- Calendars, menus, form controls and grouped actions adapt to narrow containers and enlarged text. Selected toggles stay distinct on hover, scroll areas show keyboard focus and switches follow the reading direction.
- FileUpload keeps the existing selection after an invalid replacement. DatePicker and DateRangePicker clear when a controlled value becomes `undefined`.
- `pottery verify` checks portal content and adds a 360px Korean touch run with doubled text for stories tagged `reflow`. Its summary counts the extra runs separately.

**Page templates**

- `list-page` accepts `responsive`. Below 40rem of container width, cards share the table's formatting, sorting, selection and actions. Opting in limits selection to the current page. The default table and the DataTable API are unchanged.
- New examples cover masked member totals, invoice comparison, sequential detail views and customer purchase history. Back returns to the last record. The Table stories show keyboard-accessible expansion for project budgets.
- English and Korean template recommendations distinguish customer records from team administration, invoice comparison from account billing and unified search from filtering one collection.
- Three new experimental templates bring the total to 15. Browse projects by cover and save favorites with `card-grid`, follow messages to their source with `inbox-page` and filter across collections with `unified-results`. All three include English and Korean examples.

## 0.3.0 — 2026-12-13

**Agent skills**

- `pottery-immersive` helps choose shader layers and interaction recipes within a page's budget and check the result in a filmstrip.
- `pottery-variants` compares alternatives on one design question and waits for the user's choice. `pottery-extend` records gaps and asks how to fill them, including how to start a one-off with `pottery add button --as status-button` and move the component and story beside its screen.
- `pottery-flow` connects shape → variants → build → states → independent review. It records approvals and skip reasons under `.pottery/work/<task>/` so a new session can resume. The user approves the brief when needed, chooses among open design alternatives, and decides what to do with the final review.
- The skills scope verification to the changed screens and reuse matching results across stages. Local wording and layout edits skip workflow files and independent review. New pages call for checking missing business rules before editing and previewing required providers outside the app.
- Skills can read a compact project summary without changing the CLI JSON format. A fresh reviewer checks the assigned screenshots once. Build and review trace custom reasons through confirmation and submission.
- The [evaluation log](skills/evals/results/ledger.md) covers all three skills. The initial flow comparison found that task 28 waited for both required decisions and task 30 stopped only at final review in all three runs each. On task 30 the estimated API cost with flow was 2.45× the cost without it, above the proposed 1.5× target. Later targeted checks do not establish a cost reduction.

**Effects, recipes and rendering checks**

- The experimental catalog has 36 shader effects composed inside `EffectCanvas` and 19 installable motion and interaction recipes, including scroll scenes and pointer-lit cards. Look them up with `pottery find --kind effect` or `pottery find --kind recipe`. The design-system package includes the effects reference, 14 technique cards in English and Korean, and source acknowledgments.
- `pottery verify` produces time and scroll filmstrips for stories tagged `immersive`. It checks rendering cost against the declared tier, text contrast, and behavior under reduced motion and context loss. `pottery verify --effect <name>` targets the stories for one effect.

**Page templates**
- Four experimental templates cover workspace membership and invitations (`members-page`), resumable setup (`form-wizard`), the account’s plan, usage and invoices (`billing-page`), and sign-in and recovery (`auth-page`). The existing templates link to these alternatives. Public plan comparisons start with PageShell and finance-wide invoice searches start with `list-page`.
- A wizard can explain a return to an earlier step inside `ErrorSummary` and give a failed submission its own `SaveError` title. Category values survive language changes and pseudo-localization.
- A restored wizard rechecks required fields before submitting. The error summary keeps focus on return with a single inset error outline. Its links retain their keyboard focus rings. Lists filter before paging and keep loading and error previews available for sparse data.
- Form drafts reject impossible dates and preserve four-digit years such as `0099`. Form labels and permission rows use the registered font weight. Alert content can shrink on narrow screens and pagination wraps when space runs out.
- At 360px with enlarged text, dashboard measures and failed request IDs wrap. The date range picker stacks the two inputs and keeps horizontal scrolling inside the calendar.
- The experimental `PasswordField` supports password managers, shows Caps Lock, and can display the rules for a new password before typing. In narrow layouts with enlarged text, long Select values wrap, the business-number lookup button moves below the number, and long dialogs scroll to their actions.
- Templates can declare an app or marketing surface for Drift, and `pottery maturity` checks template metadata and specs.

**Drift**
- 21 rules for effects, scroll and motion (`docs/drift.md`, "Effects, scroll and motion rules"). Errors: `immersive-import`, `raw-webgl`, `effect-color-literal`, `effect-remote-asset`, `scroll-hidden-base`, `animation-timeline-order`, `non-passive-scroll-listener`, `split-without-sr-text`, `canvas-unlabeled`, `cursor-hidden`, `global-side-effect`. Warnings: `effect-hidden-by-opacity`, `effect-nesting`, `effect-page-budget`, `scene-in-app`, `scroll-style-read`, `motion-config-reduced`, `scroll-linked-motion-value`, `pointer-effect-ungated`, `naive-text-split`, `raf-without-cleanup`. None runs in the effects runtime or the motion base; recipes skip the three that judge a page.
- A file that starts as a copy (`pottery add <name> --as <new-name>`) is the product's own code to Drift, though it sits in the components folder: usage rules (`layout-only-classname`, `no-reach-in-selectors`, required parts) do not apply where it is used, and the file is checked like a page, so `raw-html` and `no-theme-overrides` hold in it.
- `drift.appPaths` in `pottery.config.ts` names the app screens where `scene-in-app` warns about scroll scenes and marketing recipes; pages installed from an app template count without it.

**CLI**
- `pottery add <name> --as <new-name>` copies a component under a new name as the start of a one-off, as it already did for a catalog effect (`pottery add effect grain --as film-grain`; the word `effect` is now optional). The files, the exports and their types, `data-slot` values, the stories' title and the imports between its files take the new name; each file starts with a line saying which component and version it came from. The copy is the product's own code: it is not in `pottery.lock`, `pottery add` never touches it, and the original stays as it is. Page templates, recipes and library items (`utils`, `effects`, `motion-base`) are refused with what to run instead (`docs/components.md`, "Starting a one-off from a component").
- `pottery build` says no template matches the idea's words when none does, instead of "— scored 0, below 8", and leaves PageShell out when it names the closest template. The Korean line no longer glues a particle to the template's name.
- `pottery find` writes a lib export's import from its own file under `@/lib` instead of under the component alias: `cn` from `@/lib/utils`, `formatMoney` from `@/lib/format`, `useTableQuery` from `@/lib/table-query`. For an item with several lib files (`utils`) the line names the export the query asked for, and `--json` lists every file's exports in `modules`.
- `pottery skills add --dir <folder>` adds a copy for another agent and leaves the skills already in `.claude/skills` in place; before, it moved them. `pottery skills update` updates every folder a skill is installed in.
- `pottery build` reads "issue", "survey" and "look up" ideas in Korean: `form-page` answers to 발급, 발행, 제출, 신청서 and 설문 (and to "submit" and "survey"), `list-page` to 내역 and 조회. A template's example domain still does not pull an idea to it.

## 0.2.0 — agent skills, verify, motion and page templates

**Upgrading from 0.1.0**
- Existing projects get the agent skills with `pottery skills add` (new projects get them from `pottery init`).
- `pottery verify` needs Playwright, an optional peer: `pnpm add -D playwright` and `pnpm exec playwright install chromium`.
- A component in `src/pages` (or another `preview.pages` folder) whose props are required no longer counts as a page: give it a story.
- Transitions and animations now run on the motion tokens, so durations, easings and movement in the default components change (see Motion).

**Page templates**
- Eight experimental page templates to start a page from instead of composing it, each for one question: `list-page` (which records are there), `queue-page` (which requests are waiting, and how do I move them on), `detail-page` (what state is this record in, and what happens next), `form-page` (what do I enter to create or change a record), `status-page` (why can't I see this page, and where do I go), `settings-page`, `dashboard-overview` and `dashboard-comparison`. A template fixes the frame (in `PageShell`) and guides the composition: each part is marked required, optional or example, and `template.md` says when not to use the template and what to start from instead. Every state ships as a story, those after a click with a flow. The contract is `design-system/templates/README.md`.
- `queue-page` (return and exchange requests) has status tabs with counts, a search panel with a date basis and pasted lists of numbers, bulk actions that say which rows moved and which failed with the server's reason and retry only the failed ones, and export and import (a reason and file password for personal data in the Korean stories). `list-page` keeps its page, sort, search and filters in the URL through `table-query` and runs on the server-mode `DataTable`; `queue-page` imports its parts instead of copying them.
- `detail-page` (a member account) shows the record's state and only the moves that state allows, asking first for those that take something away; fields in a `DescriptionList`, a history that loads and fails on its own, and personal data hidden behind `MaskedValue` until a reveal the product allows. `form-page` (a product listing) creates and edits with the same fields: errors show when a field is left and, on submit, in an `ErrorSummary` that links to each field, server rejections land in the same places, and nothing typed is lost when saving fails. `status-page` covers 404, 403, 500 and maintenance in plain words, with the way out first and the code and reference number under what to tell support. Settings-page's `SaveBar` takes its own label and a secondary action, so `form-page` shares it.
- `pottery build "<idea>"` names the template to start from, the next two, what in each does not fit the idea and the parts it lacks, and falls back to `PageShell` when none fits. `pottery add <template>` installs a template into the first pages folder with its parts and components, recorded in `pottery.lock`; `pottery find` and `pottery info` list templates. A format check keeps `template.md` and its Korean copy in line with the contract.
- New experimental components: `PageShell` (the page frame: header, actions, one filters row, content width and section spacing, with navigation that collapses on narrow screens) and `Stat` / `StatGroup` (a headline number from a raw value and a format, with the change in words and which direction is good news).
- Templates take the request's context: each keeps its example domain in one `content.ts`, declares the context it needs (`## Context`, `meta.template.context`) and its sample terms, and `pottery build` lists what to fill from the brief and which words to replace. `notFor` names the template to use instead, and installed files carry a line saying which template and version they came from.

**Components for back-office pages** (experimental)
- `DataTable` server mode (controlled sorting, loading rows) and `@/lib/table-query`, which keeps a list page's page, sort, tab and filters in the URL without fetching anything itself.
- `SearchPanel` with `MultiValueInput`, the condition panel on top of a back-office list; `DateRangePicker` with presets and a date basis, year navigation in `DatePicker`, `TimeField`, and `multiple` in `Combobox`.
- `ErrorSummary`, `DescriptionList`, `Timeline`, `MaskedValue`, `BusinessNumberField` and `AddressField`, which ships the address flow with a slot for the product's own search provider.
- `ExportDialog` and `ImportDialog`: scopes, columns, an optional reason and file password for personal data, and partial-success import reports; making and reading files stays with the product.
- Enter during an IME composition (Korean and others) no longer submits in inputs, comboboxes, the command palette or message inputs.

**Agent skills**
- The CLI ships eight skills for coding agents, each with a Korean copy for people. Knowledge: `pottery` (ground the work in the project's components, tokens and Drift rules, and report each check's result as the command's own summary line), `pottery-a11y` (the accessibility floor and which check proves each part), `pottery-motion` (decide by frequency and purpose, build with the motion tokens) and `pottery-copy` (the design system's voice in Korean and English). Procedures: `pottery-shape` (a brief in words, stopping for approval; concrete requests are built directly), `pottery-build` (a brief, Figma frame, image or description into a screen, asking about every value that does not map to a token), `pottery-states` (every state off the normal path as a story with realistic worst-case data, including those after a click) and `pottery-review` (Drift, the floor, a copy pass and the rendered screens, in a fresh context, split into Fixed, Blocking, Recommended and Not verified).
- `pottery init` installs them into `.claude/skills` (`--no-skills` skips it, `--hook` adds a Claude Code SessionStart hook that loads `pottery info --json --brief`). `pottery skills` lists, adds and updates them like components: recorded in `pottery.lock`, with edited files left alone. They also install with `npx skills add Aitopeople/Pottery`.
- A format check runs with the tests: sections, a judgment line, a "Before you finish" table, each rule in one skill, Korean copies that mirror the rules and rows, and every command, flag, Drift rule and skill a skill names must exist.
- Text cut short with `truncate` or `line-clamp` must keep its full text within reach of a keyboard, a touch screen and a screen reader; a `title` attribute alone does not count (`pottery-a11y` A13).
- `skills/evals` measures whether the skills help: naive prompts, isolated runs, a blind judge, and tiers sized to the question (`targeted`, `screen`, `confirm`). It is not shipped.
- `pottery-build` starts a page from `pottery build` and a template, or from `PageShell` when none fits (B5): the frame stays, parts that do not serve the job go. `pottery-shape` decides the structure from the job, not from a template's name, and `pottery-review` checks the template fits the brief and the frame was kept.
- The evals score whether a result's structure fits the request (`fit`), add a dashboard task a template fits and a page no template fits, and a `full-no-templates` configuration to measure what templates add.

**pottery verify**
- Renders stories and pages in Chromium under the design system's device matrix (one axis at a time, plus Korean, pseudo-translated and reduced motion) and reports axe violations with contrast, runtime errors, sideways overflow, text cut off in its box and console errors, with a screenshot per run in `.pottery/cache/verify`. `--changed` takes the stories and pages next to what changed.
- `lang:pseudo` pads English to the length a translation of the Korean may reach (SEED's expansion ranges), so cut-off text shows before anyone translates.
- A story may carry a `flow`: the clicks, typing, selections and key presses that lead to its state, each finding its target by role and accessible name or by label. Verify plays it with real input (a tap under touch) in every condition and checks where it leads; a step it cannot do is reported as a `flow` error naming the step. The dashboard notes the flow and shows the story where it starts.
- Conditions it cannot run yet (keyboard input, slow network) are listed as not checked. The CLI prints the install lines when Playwright is missing.
- It waits for entrances that start a frame after their element appears (as Base UI dialogs do) before checking, so axe no longer measures a dialog mid-fade and reports a half-transparent button.

**Lookup for agents**
- `pottery info` reports what an agent needs before it writes UI code: installed versions of React, Tailwind, Base UI, Vite and Motion, the package manager and import alias, the config, installed and available components (with maturity and edits), every token name with the utility to write, deprecated tokens, the Drift categories and their levels, installed skills and whether they are out of date, and the checks to run before finishing. `--json` gives a stable shape, `--values` adds token values, and `--brief` leaves out descriptions for session start (15 KB instead of 35 KB for the example).
- `pottery find` looks up tokens and components by words in English or Korean (`pottery find 날짜 선택`), or tokens by value (`--value 16px`, `#2f6fed`, `150ms`) with exact matches first and the nearest within a tolerance marked with their distance. Each hit says what to write and whether a component is installed; when the top two are within 10% it says the result is ambiguous instead of picking one.

**Copy**
- The design system's voice lives in `copy.json`: the Korean speech level (해요체 by default), spelling choices (status spacing, the range mark) and `terms`, words its products do not use with what to write instead and why. A product overrides it with `copy` in `pottery.config.ts`; `pottery info` reports it.
- The `utils` item adds `@/lib/format`: `formatMoney` ("1,234,567원"), `formatCompact` ("1.23만"), `formatDate` (long, short, "2015. 7. 16."), `formatDateTime`, `formatRelative` ("방금", "3분 전"), `formatRange`, `formatCount` ("후기 3개", "3 reviews") and `josa()`.

**Motion**
- Motion tokens: `transition-duration.instant`, `fast`, `normal` and `slow` (100, 150, 200 and 300 ms, written `duration-instant` … `duration-slow`), `ease.out`, `in-out` and `in`, and `motion.scale-enter`, `scale-press`, `offset-enter` and `slide` for the movement itself. They fall back under `prefers-reduced-motion` and under `data-motion="reduce"` on an ancestor.
- The default components move by how often they are seen. Popovers, hover cards, navigation menus and selects grow out of their trigger and leave faster than they enter; dialogs and alert dialogs fade and grow, with a `still` Dialog for the command palette; drawers and sheets slide (a fade in place under reduced motion), and a swiped drawer leaves from where it was let go; accordion and collapsible panels and the Tabs indicator are timed with the tokens; toasts slide in and leave in the direction they were swiped; Button, Toggle and Toggle Group shrink while pressed.
- The dashboard's preview has an animation speed picker (down to 0.1×), a reduced-motion switch and a Replay button, and the theme screen edits the motion tokens.

**Drift**
- Motion: `duration-[350ms]`, a bare `duration-300`, `ease-[cubic-bezier(…)]` and raw durations or `cubic-bezier()` in CSS are reported with a token to swap in (warnings by default; `severityByCategory` in `drift-rules.ts` changes that). New rule `transition-all` (warn).
- Copy (warn): `copy-terms` (a term from `copy.json`, or a sentence in the other speech level), `hardcoded-josa` (a particle glued to an inserted value) and `locale-free-format` (`toLocaleString()` without a locale, `${n}원`, dates built from `getMonth()`).
- Using components as they are meant: `layout-only-classname` (warn: a `className` that restyles a design-system component instead of placing it; a component lists the look classes it does take in `meta.classNameAccepts`), `no-theme-overrides` (warn: a colour set for dark mode only), `no-reach-in-selectors` (warn: `[&_svg]:`, `[&>*]:`, `*:` and `**:` on a component's `className`), `icon-button-label` (error: an icon-only button with no accessible name) and `complete-composition` (warn: a composable component without a part it requires, from `meta.composition`).
- Suggested replacements for deprecated tokens, unknown variables and primitive variables. A class the component already applies is recommended for deletion, and deleting it leaves the class list clean. A suggestion for a CSS declaration or a JSX `style` value is the whole `property: value`. Spec rules on sizes match `h-*`, `w-*`, `size-*` and the min/max forms, with `layout.*` and `container.*` tokens offered for arbitrary sizes.
- Unfinished pages (warn): `filler-copy` (lorem ipsum, `Item 1`, a lone `Test`, `placeholder text` and their Korean counterparts), `emoji-icon` (an emoji standing in for an icon in a heading, button or menu item; use a `lucide-react` icon), `invented-metric` (a boast with a number written into copy, such as `10× faster`, `99.9% uptime` or `3배 빠른`; numbers from data are left alone) and `formatted-number-prop` (a formatted string passed as `Stat`'s `value` or `previous`, with the raw number and `format` to pass instead).

**Registry**
- `pottery registry build` fails when a file an item installs, its stories included, imports a component or library module the item does not install, directly or through its dependencies. Sixteen items now list what their stories import (Dialog's stories use Input, Checkbox's use Field, PageShell's use Stat, Sidebar and others), so adding one of them to a project that lacks those no longer breaks its typecheck.

**Dashboard and CLI**
- Faster first preview, a colour drag previews as it moves, fewer repeated requests, and the light/dark choice holds across screens.
- The preview server restarts when `pottery.config.ts` changes, and a config that fails to load is shown.
- `pottery add` asks for a newer dependency when the installed version is below what an item needs.
- `pottery --version` reads the version from the package instead of a hard-coded one.

**Default design system**
- A Table wider than its container (and so every Data Table on a narrow screen) can be scrolled from the keyboard: the scroll container takes focus only while it scrolls, shows the focus ring, and is a region named by the table's caption or `aria-label`.
- New `color.primary.fg` for primary text on `primary-subtle`: the selected Pagination page, Sidebar and Tree items, primary Badge, Marker, Attachment and Trace now pass 4.5:1 contrast in light and dark. Calendar days outside the month are readable too.
- Calendar day buttons start their name with the number they show, so speech input can name them (axe `label-content-name-mismatch`). The HoverCard trigger is always underlined, so it is not told apart by colour alone.
- A ghost Button with `aria-current="page"` shows as the current item, and a TableHead or TableCell holding a checkbox drops its end padding, so Pagination and DataTable no longer restyle Button and Table cells through `className`.
- Dialog, AlertDialog, Sheet and Drawer declare their Title as a required part of the Content; Box, Center, AspectRatio, ScrollArea and MessageScroller declare which look classes their `className` takes.
- ButtonGroup keeps the focused button's ring above its neighbours; Chart shows a focus ring; DatePicker inside a Field takes its name from FieldLabel.
- An empty DatePicker keeps its placeholder in its accessible name after the label, so the name contains the text it shows (axe `label-content-name-mismatch`).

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

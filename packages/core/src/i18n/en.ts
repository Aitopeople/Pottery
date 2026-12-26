/** English messages for @ptry/core. `ko.ts` must have the same shape (typed as `CoreMessages`). */
export const en = {
  files: {
    changed: (file: string) => `${file} changed before saving finished. Review it and try again.`,
    duplicate: (file: string) => `Conflicting changes for the same file ${file}`,
    incomplete: (reason: string, files: string) => `${reason} Check files that could not be restored safely. ${files}`,
  },
  drift: {
    arbitraryValue: (cls: string, category: string) => `Arbitrary value ${cls}: ${category} values must use a token`,
    bareValue: (cls: string, value: string, category: string) => `${cls}: Tailwind reads the number as a raw ${value}; ${category} values must use a token`,
    spacingShadowsContainer: (cls: string, name: string, prefix: string) =>
      `${cls}: spacing.${name} shares a name with a container. Check the rendered width or use ${prefix}-(--container-${name}) for the container`,
    deprecatedToken: (path: string, replacement?: string) => `Deprecated token ${path}${replacement ? ` (use ${replacement})` : ""}`,
    offThemeUtility: (cls: string) => `${cls}: no matching token in the checked theme. Check the name, or declare it in the product's @theme`,
    noCss: (cls: string, variable: string) => `${cls}: makes no CSS, because the checked theme has no ${variable}. Use a name the theme has, or declare it in the product's @theme`,
    pageOnly: (cls: string) => `${cls}: one of Tailwind's default values, which only marketing pages use. Use a token here, or list the file under surfaces.marketing if it shows the brand`,
    primitiveVar: (subject: string) => `${subject}: references a Primitive variable directly. Use a Semantic token`,
    unknownVar: (subject: string) => `${subject}: variable is not in the token source`,
    deprecatedVar: (subject: string) => `${subject}: deprecated token`,
    parseError: (message: string) => `Could not check this file because of a syntax error: ${message}`,
    fixedTokenOverride: (prop: string, token: string) =>
      `${prop}: fixed token (${token}) cannot be redefined in a product stylesheet. Change its value in pottery/theme.json or the design system, or declare a new name in @theme`,
    hardcoded: (subject: string, value: string) => `${subject}: ${value} — hardcoded value on a property that requires a token`,
    embeddedColor: (subject: string, value: string) => `${subject}: ${value} — raw color inside the value; use a color token`,
    pageColor: (name: string, value: string) => `${name}: ${value} — a color of this page. Put it in pottery/themes/<name>.json with data-page-theme on the page's root: the build checks its contrast, and menus and dialogs get it too`,
    gridSpan: (at: string, span: number, columns: number) => `GridItem spans ${span} of ${columns} columns at ${at}. Set span for that breakpoint to avoid implicit tracks.`,
    gridDynamic: "Check GridItem span against Grid columns at base, md and lg in the rendered view.",
    dynamicClass: "Class cannot be determined statically",
    dynamicStyle: (key: string) => `style.${key}: value cannot be determined statically`,
    transitionAll: (subject: string) =>
      `${subject}: animates every property, layout and paint ones included. Name the properties that change, e.g. transition-[opacity,scale] or transition-property: opacity, scale`,
    rawHtml: (name: string) => `<${name}>: raw element with a design-system component available`,
    layoutOnlyClassName: (cls: string, element: string, source: string) =>
      `${cls} changes the appearance of ${element}. Keep className for placement and check the props and variants in ${source}.`,
    lookNeedsImportant: (cls: string, element: string) =>
      `${cls} on ${element} may change nothing: the component's own class can win, whatever the order. Write ${cls}! so this page's look applies`,
    themeOverride: (cls: string) =>
      `${cls}: sets a colour for dark mode only. Tokens already switch between light and dark with light-dark(); use a semantic token that has both values`,
    reachIn: (cls: string, element: string, source: string) =>
      `${cls} styles the internals of ${element}. Check the props and variants in ${source}.`,
    iconButtonLabel: (element: string, empty?: string) =>
      `<${element}> shows only an icon and has no accessible name${empty ? ` (${empty} is empty)` : ""}: add aria-label, or text (visible or sr-only) next to the icon`,
    missingPart: (element: string, parts: string[], props: string[]) =>
      `<${element}> is used without ${parts.map((p) => `<${p}>`).join(" and ")}, which it requires${props.length ? `. Add it, or set ${props.join(" or ")} when the part does not fit` : ""}`,
    copyTerm: (found: string, use: string, why: string) => `"${found}": write ${use} instead. ${why}`,
    copyRegister: (text: string, register: "haeyo" | "hapnida") =>
      register === "haeyo"
        ? `"${text}" ends in 합니다체; this design system writes 해요체 (copy.json ko.register)`
        : `"${text}" ends in 해요체; this design system writes 합니다체 (copy.json ko.register)`,
    hardcodedJosa: (particle: string, pair: string) =>
      `"${particle}" is glued to an inserted value, but the right particle depends on the value's last sound. Use josa(value, "${pair}") from @/lib/format`,
    localeFreeMoney: () => "Money written by hand after a value: use formatMoney() from @/lib/format",
    localeFreeDate: () => "A date put together from its parts: use formatDate() or formatDateTime() from @/lib/format",
    localeFreeCall: (name: string) => `${name}() without a locale follows the browser's language, not the screen's: pass the locale, or use @/lib/format`,
    experimentalComponent: (name: string) => `${name} is experimental: its API and look may change in any release`,
    experimentalComponents: (names: string[]) =>
      `${names.length} installed items are experimental: their API and look may change in any release (${names.slice(0, 8).join(", ")}${names.length > 8 ? ` and ${names.length - 8} more` : ""})`,
    deprecatedComponent: (name: string) => `${name} is deprecated: move to its replacement before it is removed`,
    fillerCopy: (text: string) => `"${text}" is filler: write the words this page needs, or realistic text in sample({ en, ko })`,
    emojiIcon: (emoji: string, element: string) =>
      `"${emoji}" in <${element}> stands in for an icon: screen readers read its name aloud and it looks different on every platform. Use an icon from lucide-react with aria-hidden, or drop it`,
    inventedMetric: (text: string) => `"${text}" claims a number nobody measured: say what the product does, or cite the source and pass the figure from data`,
    formattedNumberProp: (component: string, prop: string, shown: string, hint?: { value?: number; format: string }) =>
      `${component} ${prop} is a formatted string (${shown}): pass the raw number${hint?.value !== undefined ? ` (${prop}={${hint.value}})` : ""}${
        hint ? ` with format="${hint.format}"` : ` and set format ("number", "compact", "currency" or "percent")`
      }. ${component} writes it with @/lib/format in the screen's language`,
    immersiveImport: (source: string) =>
      `${source}: this project's Drift rules keep outside animation and 3D engines out. Draw shaders with @/lib/effects (EffectCanvas, defineEffect) and move the DOM with CSS or motion recipes, or turn immersive-import off`,
    rawWebgl: (kind: string) =>
      `getContext("${kind}") outside @/lib/effects: a context of its own skips the budgets, the poster, context-loss recovery and reduced motion. Use EffectCanvas with a catalog effect, defineEffect for a new one, or the art-stage recipe for a picture of the page's own`,
    effectColorLiteral: (element: string, prop: string, value: string) =>
      `<${element}> ${prop}: "${value}" is a color literal. Effect colors are token variables (--color-…), so they follow the theme and dark mode`,
    effectRemoteAsset: (element: string, prop: string, url: string) =>
      `<${element}> ${prop} loads ${url} from another origin: effects fetch nothing at runtime. Put the file in the project and use a local path, or poster="tokens"`,
    scrollHiddenBase: (hiding: string, marker: string) =>
      `${hiding} hides an element that ${marker} reveals on scroll: without JS, or where scroll timelines are missing, it stays hidden. Hide it only in the keyframe's from (the scroll-reveal recipe does)`,
    animationTimelineOrder: () => "The animation shorthand after animation-timeline resets the timeline to auto: write the shorthand first, then animation-timeline",
    animationTimelineClasses: (shorthand: string, timeline: string) =>
      `${shorthand} and ${timeline} on one element: Tailwind picks their order, and the animation shorthand resets animation-timeline. Put both in one @utility, shorthand first`,
    nonPassiveScrollListener: (event: string, why: "passive" | "prevent") =>
      `${event} ${why === "passive" ? "listener with passive: false" : "handler calls preventDefault()"}: it holds up or cancels native scrolling, which keyboard, touch and assistive tech rely on. Listen passively and never cancel scroll`,
    splitWithoutSrText: (element: string) =>
      `<${element}> splits text into aria-hidden pieces with no sr-only original next to them: screen readers read nothing. Add <span className="sr-only">the whole text</span> beside the pieces`,
    canvasUnlabeled: () =>
      `<canvas> with neither aria-hidden nor role="img" and a label: assistive tech meets an unnamed graphic. Add aria-hidden when it is decoration, or role="img" with aria-label (EffectCanvas does this from label)`,
    cursorHidden: (text: string) => `${text} hides the system cursor: people lose the pointer, and screen magnifiers follow it. Keep the cursor; draw an effect beside it if needed`,
    globalSideEffect: (target: string, kind: "handler" | "style") =>
      kind === "handler"
        ? `${target} = …: replaces the page's only ${target.split(".").pop()} handler and outlives the component. Use addEventListener and remove it in the cleanup`
        : `${target}: a component writes the whole page's style, which outlives it and fights other components. Style the element, or use a design-system overlay (it locks scrolling for dialogs)`,
    effectHiddenByOpacity: (element: string) => `<${element}> opacity={0} still draws every frame: use visible={false}, which costs nothing and still works as a mask`,
    effectNesting: (element: string) =>
      `<${element}> wraps the bottom of its stack: with nothing below it, its children placed before it as siblings give the same picture in a flatter tree that reads as one stack. Move them out`,
    effectBudgetCost: (cost: number, max: number) =>
      `The layers of this EffectCanvas cost ${cost} (T1 = 1, T2 = 3, T3 = 5); a canvas allows ${max}. Drop a layer or pick a lower-tier effect`,
    effectBudgetT2: (element: string) => `<${element}> is a second T2 layer in one EffectCanvas: a viewport allows one. Use a T1 effect here, or a canvas further down the page`,
    effectBudgetT3: (element: string) => `<${element}> is a second T3 layer in this file: a page allows one`,
    sceneInApp: (what: string, why: string) =>
      `${what} is for marketing surfaces (landing, product, campaign pages), and this is an app screen (${why}). App screens use state-change motion only`,
    appPathReason: "under drift.appPaths",
    appTemplateReason: (template: string) => `built from the ${template} template`,
    scrollStyleRead: (fn: string, where: "raf" | "scroll") =>
      `${fn}() in a ${where === "raf" ? "requestAnimationFrame callback" : "scroll handler"} forces a layout on every frame. Measure on resize with ResizeObserver or IntersectionObserver, and read only scrollY per frame`,
    motionConfigReduced: (source: string) =>
      `${source} is used, but the project renders no <PotteryMotionConfig> (or MotionConfig with reducedMotion): Motion then ignores reduced motion. Wrap the app in PotteryMotionConfig from @/lib/motion`,
    scrollLinkedMotionValue: (prop: string, value: string) =>
      `${prop}: ${value} moves with scroll and has no reduced-motion branch, so it still moves under reduced motion. Read useReducedMotionPreference() from @/lib/motion and pass a still value then`,
    pointerEffectUngated: (event: string) =>
      `${event} moves things with the pointer without a (pointer: fine) or pointerType check: on touch it jumps on every tap. Gate it with matchMedia("(hover: hover) and (pointer: fine)")`,
    naiveTextSplit: (expr: string) =>
      `${expr} cuts text into UTF-16 units: it breaks emoji, flags and combining marks. Use Intl.Segmenter (granularity "grapheme" or "word")`,
    rafWithoutCleanup: () => "This effect starts a requestAnimationFrame loop and its cleanup never calls cancelAnimationFrame: the loop runs on after unmount. Keep the id and cancel it in the cleanup",
  },
  report: {
    status: { exception: "exception", baseline: "baseline" },
    recommended: "recommended",
    candidate: "candidate",
    removeClass: "delete the class",
    reason: { current: "matches current value", previous: "matches previous value", nearest: "closest value", replacement: "declared replacement", spec: "named in the component spec", similar: "similar name", "same-primitive": "uses the same primitive", "already-applied": "the component already applies this token" },
    changesTo: (from: string, to: string) => `, applying changes ${from} → ${to}`,
    invalidException: (until?: string) => `Invalid exception comment: ${until !== undefined ? `expired (${until})` : "no reason given"}`,
    ruleOverrides: "Rule levels changed in pottery.config.ts",
    marketing: (files: number) => `${files} ${files === 1 ? "file" : "files"} checked as marketing pages: sizes, spacing, corners, shadows and timing are theirs to set and a raw color is a warning, except where drift.rules sets a level`,
    summary: (s: { files: number; errors: number; warnings: number; baseline: number; exceptions: number; review: number }) =>
      `${s.files} ${s.files === 1 ? "file" : "files"} checked · error ${s.errors} · warn ${s.warnings} · baseline ${s.baseline} · exceptions ${s.exceptions} · needs review ${s.review}`,
  },
  source: {
    unreadable: (message: string) => `The file has a syntax error and could not be read: ${message}. Fix it in your editor, then select again.`,
    notWritten: (message: string) => `The file has a syntax error, so it was not changed: ${message}. Fix it in your editor, then try again.`,
    elementNotFound: (line: number, column: number) => `No JSX element at ${line}:${column}. If the file changed, select again.`,
    elementMismatch: (line: number, column: number, expected: string, actual: string) =>
      `The element at ${line}:${column} is ${actual}, not ${expected}. Select again.`,
    computedChildren: "children is computed in code. Edit it in the source.",
    computedProp: (key: string, code: string) => `${key} is computed in code (${code}). Edit it in the source.`,
    storyNotFound: (story: string) => `Story ${story} was not found as an object.`,
    argsNotLiteral: "args is not an object literal. Edit it in the source.",
    computedArg: (key: string) => `args.${key} is computed in code. Edit it in the source.`,
  },
  maturity: {
    unknownComponent: (names: string) => `No such component: ${names}`,
    missingOwner: "registry-item.json: meta.owner is empty",
    missingExports: "registry-item.json: meta.exports is empty",
    missingTokens: "registry-item.json: meta.tokens is missing (write [] when the component uses no tokens)",
    unknownTokens: (list: string) => `registry-item.json: meta.tokens names tokens that do not exist: ${list}`,
    unlistedTokens: (list: string) => `registry-item.json: meta.tokens does not list tokens the source uses: ${list}`,
    missingKoDescription: "registry-item.json: i18n.ko.description is missing",
    missingFile: (file: string) => `${file} is missing`,
    missingSection: (file: string, heading: string) => `${file}: no "## ${heading}" section`,
    missingRulesBlock: (file: string) => `${file}: the spacing section has no \`\`\`pottery-rules block`,
    badRulesBlock: (file: string, error: string) => `${file}: the pottery-rules block is not a JSON object (${error})`,
    noListedStates: (file: string) => `${file}: the states section lists no state (bullets that start with \`name\`)`,
    languagesDisagree: (kind: string, en: string, ko: string) => `spec.md and spec.ko.md list different ${kind}: [${en}] vs [${ko}]`,
    missingStories: "no stories file",
    missingStory: (story: string, item: string) => `no story ${story} for \`${item}\``,
    missingKeyboardTest: (file: string) => `interactive, but ${file} is missing (needs a keyboard interaction test)`,
    noKeyboardInteraction: (file: string) => `${file} has no keyboard interaction (user.keyboard / user.tab)`,
    missingWhenNot: (file: string, heading: string) => `${file}: no "## ${heading}" section`,
    notTaggedImmersive: (file: string) => `${file}: no story is tagged "immersive" (tags: ["immersive"] on the default export)`,
    missingReducedStory: (file: string) => `${file}: no reduced-motion story (an export named ReducedMotion)`,
    reducedStoryNotReduced: (file: string) => `${file}: the ReducedMotion story does not render under data-motion="reduce"`,
    missingScrollStory: (file: string) => `${file}: the recipe reads scroll, but no story has a flow with a { scroll: … } step`,
    badMetaTier: "registry-item.json: meta.effect.tier is missing or not one of T0, T1, T2, T3",
    noSourceTier: (files: string) => `${files}: defineEffect declares no tier`,
    tierMismatch: (file: string, source: string, meta: string) => `${file} declares tier ${source}, but meta.effect.tier is ${meta}`,
    reviewPending: "design review pending",
    badDesignReview: 'registry-item.json: meta.reviews.design needs "by" and a "date" written YYYY-MM-DD (see MATURITY.md)',
    notApplicable: "library item, component gates do not apply",
    readyForBeta: (names: string) => `Experimental and passing every machine gate (promote after design review): ${names}`,
    summary: (s: { total: number; ready: number; blocking: number; reviewPending: number; byMaturity: Record<string, number> }) =>
      `${s.total} components · experimental ${s.byMaturity.experimental} · beta ${s.byMaturity.beta} · stable ${s.byMaturity.stable} · deprecated ${s.byMaturity.deprecated} · passing every gate ${s.ready} · beta/stable failing ${s.blocking} · design review pending ${s.reviewPending}`,
    immersiveSummary: (s: { total: number; ready: number; blocking: number }) =>
      `${s.total} effects and recipes · passing every gate ${s.ready} · failing their level ${s.blocking}`,
    templateLabel: (name: string, level: string | null) => `template ${name}${level ? ` (${level})` : ""}`,
    templateSummary: (s: { total: number; passing: number; blocking: number }) =>
      `${s.total} page template${s.total === 1 ? "" : "s"} · passing template lint ${s.passing} · beta/stable failing ${s.blocking}`,
  },
  install: {
    conflictingModes: "Choose either --minimal or --examples.",
    changedDuringInstall: (path: string) => `${path} changed during installation. Review the new plan before retrying.`,
    installFailed: (reason: string, files: string, scope: "components" | "skills" | "copy" = "components") => {
      const recovery = files ? "Check files that could not be restored: " + files : "File changes were rolled back.";
      const next = scope === "copy" ? "Check the copy destination and its dependencies before retrying."
        : `Repeat the ${scope === "skills" ? "pottery skills" : "pottery add"} command with --dry-run.`;
      return `Installation stopped. ${reason} ${recovery} ${next}`;
    },
    unverifiedBase: (base: string) => `Local edits kept. The original at ${base} is missing or differs from pottery.lock. Review the files manually.`,
    noImplementation: (impl: string) => `no ${impl} implementation`,
    ownFile: "a hand-made file with the same name exists, so it was not installed (--overwrite replaces it)",
    blockedUI: "the component implementation was kept locally, so its companion files were also left unchanged",
    dependencyHold: (file: string, symbol: string, caller: string) => `Held ${caller}. Could not verify ${symbol} in the retained ${file}. Reconcile the dependency before retrying.`,
    implementationHold: (file: string) => `Update held. Reconcile the local and incoming implementation of ${file} before retrying.`,
    templateConflict: (file: string) => `Template update held. Reconcile the project and incoming versions of ${file} together before retrying.`,
    partMoved: (file: string, to?: string) =>
      `Template update held. Your team edited ${file}, and the new version ${to ? `uses ${to} instead` : "no longer uses it"}. To update, carry the edit over: run add again with --overwrite, which keeps ${file} but replaces other edited files, then apply the edit ${to ? `in ${to}` : "where the new page needs it"}.`,
    partLeft: (file: string, to?: string) =>
      `your team's edited copy stays here, but the page no longer uses it. Carry the edit over ${to ? `to ${to}` : "where the new page needs it"}`,
    templateShared: (file: string, page: string) => `Template update held because ${file} is shared with the pending ${page} update.`,
    templateOutside: (file: string, page: string) => `Template update held. Include ${page} in the same add command to upgrade ${file} together.`,
    teamEdited: (base: string) => `edited by the team, so it was not overwritten. Compare it with the installed original at ${base}, or pass --overwrite to replace it`,
    copyUnknown: (name: string, components: string) => `"${name}" is not a component of this design system. Components: ${components}`,
    copyTemplate: (name: string) =>
      `"${name}" is a page template, and --as copies a component or a catalog effect. A template is installed as the product's own page: run pottery add ${name}, then rename and edit the page`,
    copyRecipe: (name: string) => `"${name}" is a recipe, and --as copies a component or a catalog effect. A recipe is installed and used as it is: pottery add ${name}`,
    copyEffect: (name: string) => `"${name}" is a catalog effect: copy it with pottery add effect ${name} --as <new-name>`,
    copyLib: (name: string) =>
      `"${name}" is library code the components share, not a component to start a one-off from, so --as does not copy it. pottery add ${name} installs it`,
    copyBadName: (name: string) => `The copy's name must be kebab-case and say what it does, e.g. status-button: ${name}`,
    copySameName: (from: string) => `--as needs a new name; to install ${from} itself, run pottery add ${from}`,
    copyNameTaken: (name: string) => `"${name}" is already the name of a registry item; pick another, or \`pottery add ${name}\` would mean two things`,
    copyNameInUse: (id: string, file: string, from: string) => `${file} already uses the name ${id} for something else, so ${from} cannot become ${id}; pick another name for the copy`,
    copyKeepsPath: (from: string, file: string) => `"${from}" cannot be copied under a new name: ${file} is not named after the component, so the copy would overwrite the original's file`,
    copyInTheWay: (files: string) => `${files} already exists; pass --overwrite to replace it`,
  },
};

type Widen<T> = T extends string ? string : T extends (...args: infer A) => infer R ? (...args: A) => R : { [K in keyof T]: Widen<T[K]> };
export type CoreMessages = Widen<typeof en>;

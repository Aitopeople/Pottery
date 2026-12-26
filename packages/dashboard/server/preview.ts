import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { findFiles, findPageExports, findUiUsages, readLock, readMetaTitle, StampCache, toPosix, type Lockfile, type ResolvedConfig } from "@ptry/core";
import MagicString from "magic-string";
import type { Plugin, ViteDevServer } from "vite";
import { catalogs, t } from "./messages.js";

export const PREVIEW_PATH = "/__pottery/preview";
/**
 * Version of the messages between the dashboard and the preview runtime. The runtime is generated when
 * `pottery dev` starts, while the dashboard page reloads from disk, so after an update the two can
 * differ until the server restarts. Bump together with PREVIEW_PROTOCOL in app/PreviewFrame.tsx.
 */
export const PREVIEW_PROTOCOL = 13;
const VIRTUAL_ID = "virtual:pottery-preview";
const RESOLVED_ID = "\0" + VIRTUAL_ID;
const INSPECT_ID = "virtual:pottery-inspect";
const RESOLVED_INSPECT_ID = "\0" + INSPECT_ID;
// Built, this file is dist/server/preview.js; run from source (tests), server/preview.ts.
const RUNTIME_DIR = [new URL("../../runtime/", import.meta.url), new URL("../runtime/", import.meta.url)].map((u) => fileURLToPath(u)).find((dir) => existsSync(join(dir, "inspect.js")))!;
const INSPECT_RUNTIME = join(RUNTIME_DIR, "inspect.js");
const ARGS_ID = "virtual:pottery-args";
const LAYOUT_ID = "virtual:pottery-layout";
const EFFECT_EDITOR_ID = "virtual:pottery-effect-editor";
const MOTION_ID = "virtual:pottery-motion";
const RESOLVED_MOTION_ID = "\0" + MOTION_ID;
const MOTION_RUNTIME = join(RUNTIME_DIR, "motion.js");

/**
 * Runs before React loads: a minimal DevTools hook (or the real one, when installed) wrapped to keep
 * the renderer, whose dev build exposes overrideProps, and every committed root for inspect mode.
 */
const DEVTOOLS_HOOK = `
window.__POTTERY_ROOTS__ = new Set();
window.__POTTERY_RENDERERS__ = [];
if (!window.__REACT_DEVTOOLS_GLOBAL_HOOK__) {
  window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = {
    renderers: new Map(), supportsFiber: true, isDisabled: false,
    inject(r) { const id = this.renderers.size + 1; this.renderers.set(id, r); return id; },
    onScheduleFiberRoot() {}, onCommitFiberRoot() {}, onCommitFiberUnmount() {}, onPostCommitFiberRoot() {}, checkDCE() {},
  };
}
(function (hook) {
  const inject = hook.inject;
  hook.inject = function (r) { window.__POTTERY_RENDERERS__.push(r); return inject.apply(this, arguments); };
  const commit = hook.onCommitFiberRoot;
  hook.onCommitFiberRoot = function (id, root) {
    window.__POTTERY_ROOTS__.add(root);
    if (window.__POTTERY_ON_COMMIT__) window.__POTTERY_ON_COMMIT__(root);
    return commit && commit.apply(this, arguments);
  };
})(window.__REACT_DEVTOOLS_GLOBAL_HOOK__);
`;

export interface StoryEntry {
  id: string;
  file: string;
  title: string;
  name: string;
  /** This story also opens a template whose page cannot be called without props. */
  pageFile?: string;
}

export const STORY_GLOBS = ["src/**/*.stories.tsx", "src/**/*.stories.jsx"];

/** The default export's title, read from the AST so a `title` elsewhere in the file is never taken. */
function metaTitle(code: string): string | undefined {
  try {
    return readMetaTitle(code);
  } catch {
    return undefined;
  }
}

/** List stories by reading CSF files: the default export's title and every named export. */
// Every state request lists stories and pages; parse a file again only when it changes.
const storyFiles = new StampCache<StoryEntry[]>();
const pageExports = new StampCache<string[] | undefined>();

export function listStories(root: string): StoryEntry[] {
  const entries: StoryEntry[] = [];
  for (const file of findFiles(root, STORY_GLOBS, ["**/node_modules/**"])) {
    const read = () => {
      const code = readFileSync(join(root, file), "utf8");
      const title = metaTitle(code) ?? file.replace(/^.*\//, "").replace(/\.stories\.\w+$/, "");
      return [...code.matchAll(/export\s+const\s+([A-Z]\w*)/g)].map((m) => ({ id: `${file}::${m[1]}`, file, title, name: m[1] }));
    };
    entries.push(...storyFiles.get(join(root, file), read));
  }
  return entries;
}

export const PAGE_PREFIX = "page:";

function installedTemplates(lock?: Lockfile) {
  const entries = new Map<string, { story?: string; toast?: boolean }>();
  const parts = new Set<string>();
  for (const [name, entry] of Object.entries(lock?.components ?? {})) {
    if (entry.kind !== "template") continue;
    const files = Object.keys(entry.files);
    // Earlier installations recorded file hashes but no entry points.
    const page = entry.preview?.page ?? files.find(f => basename(f) === name + ".tsx");
    const story = entry.preview?.story ?? files.find(f => basename(f) === name + ".stories.tsx");
    if (page && files.includes(page)) entries.set(page, {
      story: story && files.includes(story) ? story : undefined,
      toast: entry.preview?.toast ?? (name === "billing-page" || name === "members-page"),
    });
    for (const file of files) if (file !== page && file !== story) parts.add(file);
  }
  return { entries, parts };
}

/** A representative story remains a single verify target, even when linked from two screens. */
export function dashboardPreviews(config: ResolvedConfig, lock = readLock(config.root)): StoryEntry[] {
  const stories = listStories(config.root);
  const examples = new Map<string, string>();
  const pages = listPages(config, lock, examples);
  for (const [storyFile, pageFile] of examples) {
    const matches = stories.filter(s => s.file === storyFile);
    const example = matches.find(s => s.name === "Default") ?? matches[0];
    // listStories caches its entries. Never attach project metadata to a shared object.
    if (example) stories[stories.indexOf(example)] = { ...example, pageFile };
  }
  return [...stories, ...pages];
}

/**
 * Page files rendered without a story: every component a file under `preview.pages` exports that
 * renders without props (findPageExports), as `page:<file>::<export>`. A dialog or row that needs its
 * data is part of a page, not one. Stories, tests and component implementations are left out.
 */
export function listPages(config: ResolvedConfig, lock = readLock(config.root), examples?: Map<string, string>): StoryEntry[] {
  const templates = installedTemplates(lock);
  const componentsDir = `${toPosix(config.components.dir).replace(/\/$/, "")}/`;
  const files = findFiles(config.root, config.preview.pages, ["**/node_modules/**", "**/*.stories.*", "**/*.test.*", "**/*.spec.*"]).filter((f) => !f.startsWith(componentsDir));
  const entries: StoryEntry[] = [];
  for (const file of files) {
    const template = templates.entries.get(file);
    if (!template && templates.parts.has(file)) continue;
    const abs = join(config.root, file);
    const names = pageExports.get(abs, () => {
      try {
        return findPageExports(readFileSync(abs, "utf8"));
      } catch {
        return undefined;
      }
    });
    if (!names) continue;
    if (!names.length && template?.story) examples?.set(template.story, file);
    const title = `${t().pagesSection}/${file.replace(/^src\//, "").replace(/\.[jt]sx$/, "").split("/").join(" › ")}`;
    for (const name of names) entries.push({ id: `${PAGE_PREFIX}${file}::${name}`, file, title, name: name === "default" ? t().defaultExport : name });
  }
  return entries;
}

/** Story renderer that runs inside the user's Vite build, so aliases, plugins and global CSS all apply. */
function runtimeSource(config: ResolvedConfig): string {
  const setup = config.preview.setup && existsSync(join(config.root, config.preview.setup)) ? `/${toPosix(config.preview.setup)}` : undefined;
  const storybookPreview = [".storybook/preview.tsx", ".storybook/preview.ts", ".storybook/preview.jsx", ".storybook/preview.js", ".storybook/preview.mjs"].find((f) => existsSync(join(config.root, f)));
  const setupModule = storybookPreview ? `/${storybookPreview}` : setup;
  const { entries } = installedTemplates(readLock(config.root));
  const toastPages = [...entries].filter(([, entry]) => entry.toast).map(([file]) => file);
  const toastFile = "/" + toPosix(join(config.components.dir, "toast.tsx"));
  const previewSetup = setupModule?.slice(1) ?? config.preview.setup ?? ".pottery/preview.tsx";
  return `
import { createElement, Fragment, Component } from "react";
import { createRoot } from "react-dom/client";
import { setupInspect } from "${INSPECT_ID}";
import { storyControls } from "${ARGS_ID}";
import { measureLayout, focusVisibility, setupLayoutLab } from "${LAYOUT_ID}";
import { setupMotion } from "${MOTION_ID}";
import { setupEffectEditor } from "${EFFECT_EDITOR_ID}";
import "/${toPosix(config.styles.global)}";
${setupModule ? `import * as setup from "${setupModule}";` : "const setup = {};"}

const stories = import.meta.glob(${JSON.stringify(STORY_GLOBS.map((g) => `/${g}`))});
const pages = import.meta.glob(${JSON.stringify(config.preview.pages.map((g) => `/${g}`))});
const toastPages = new Set(${JSON.stringify(toastPages)});
const toastModules = import.meta.glob(${JSON.stringify(toastFile)});
const previewSetup = ${JSON.stringify(previewSetup)};
// The page sets the dashboard's language (?lang=) before this module runs; the preview's own few messages use it too.
const L = ${JSON.stringify(catalogs)}[document.documentElement.lang === "ko" ? "ko" : "en"].runtime;
window.__POTTERY_LAYOUT__ = measureLayout;
window.__POTTERY_FOCUS__ = focusVisibility;
const rootEl = document.getElementById("root");
const root = createRoot(rootEl);


// The story that threw, and a counter that gives its next boundary a fresh key.
let failedId = null;
let attempt = 0;

// data-pottery-error marks what the preview draws instead of a story, so \`pottery verify\` can report it.
class Boundary extends Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch() { failedId = this.props.storyId; }
  render() {
    if (this.state.error) {
      const error = this.state.error;
      return createElement("section", { role: "alert", style: { overflowWrap: "anywhere" } },
        createElement("p", { "data-pottery-error": "" }, String(error)),
        createElement("p", null, L.setupHelp, createElement("code", null, previewSetup)),
        createElement("details", null, createElement("summary", null, L.errorDetails),
          createElement("pre", { style: { whiteSpace: "pre-wrap" } }, String(error.stack || error))));
    }
    return this.props.children;
  }
}

let currentId = null;
let overrides = {};
// Each render request takes a number; an import that resolves after a newer request is dropped.
let renderSeq = 0;

// Direct previews have no editor. An iframe has one parent, even when the dev server accepts
// several loopback names. Under no-referrer the editor supplies a handshake on iframe load.
let editorOrigin;
if (window.parent !== window && document.referrer) {
  const origin = new URL(document.referrer).origin;
  if (window.__POTTERY_PARENTS__.includes(origin)) editorOrigin = origin;
}
const post = (msg) => { if (editorOrigin) window.parent.postMessage(msg, editorOrigin); };
window.__POTTERY_TEXT__ = L;
const inspect = setupInspect(post);
const motion = setupMotion(window);
const editor = window.parent === window ? null : setupEffectEditor(window, post, () => currentId);
const layout = setupLayoutLab(post, () => currentId);
let sceneFrame = null;
let lastSample = -Infinity;
let sampleTimer;
function sampleFrame(canvas) {
  editor?.sample();
  if (canvas.state !== "live" || !canvas.rendered || canvas !== window.__POTTERY_EFFECTS__?.canvases[0]) return;
  const now = performance.now();
  clearTimeout(sampleTimer);
  if (now - lastSample < 150) {
    sampleTimer = setTimeout(() => sampleFrame(canvas), 150 - (now - lastSample));
    return;
  }
  lastSample = now;
  post({ type: "pottery:sample", id: currentId, time: canvas.rendered.time, progress: canvas.rendered.progress });
}
function showFrame(frame) {
  const probe = window.__POTTERY_EFFECTS__;
  if (!probe?.preview || !probe.canvases.length) return;
  const stage = rootEl.querySelector('[data-slot="scroll-scene"][data-layout="scene"], [data-effect-scroll="pin"]');
  if (stage) {
    const box = stage.getBoundingClientRect();
    const pass = stage.dataset.mode === "pass";
    const start = window.scrollY + box.top - (pass ? innerHeight : 0);
    const distance = Math.max(0, box.height + (pass ? innerHeight : -innerHeight));
    window.scrollTo({ top: start + distance * frame.progress, behavior: "instant" });
  }
  probe.preview(frame);
  editor?.sample();
}
window.addEventListener("pottery:effects", () => {
  const probe = window.__POTTERY_EFFECTS__;
  const active = !!probe?.preview && !!probe.canvases.length;
  if (probe) probe.onDraw = active ? sampleFrame : undefined;
  if (active && sceneFrame) showFrame(sceneFrame);
  post({ type: "pottery:effects", id: currentId, active });
});

async function render(id, nextOverrides) {
  if (id !== currentId) { overrides = {}; sceneFrame = null; editor?.reset(); inspect.reset(); }
  if (nextOverrides) overrides = nextOverrides;
  currentId = id;
  const seq = ++renderSeq;
  if (id.startsWith("${PAGE_PREFIX}")) {
    rootEl.style.padding = "0";
    return renderPage(id, seq);
  }
  const [file, name] = id.split("::");
  const load = stories["/" + file];
  if (!load) { root.render(createElement("p", { "data-pottery-error": "" }, L.storyNotFound + id)); return; }
  const mod = await load();
  if (seq !== renderSeq) return;
  const meta = mod.default || {};
  rootEl.style.padding = typeof meta.title === "string" && meta.title.startsWith("Templates/") ? "0" : "24px";
  if (!Object.hasOwn(mod, name) || !mod[name]) {
    root.render(createElement("p", { "data-pottery-error": "" }, L.storyNotFound + id));
    return;
  }
  const story = mod[name];
  const { args, controls } = storyControls(mod, story, overrides);
  const flow = flowOf(story);
  window.__POTTERY_FLOW__ = flow;
  const keyboard = flowOf({ flow: story.keyboardFlow });
  window.__POTTERY_KEYBOARD__ = keyboard;
  // The story's and its file's tags: \`pottery verify\` runs its immersive checks on stories tagged "immersive".
  window.__POTTERY_TAGS__ = [...new Set([...(meta.tags || []), ...(story.tags || [])])];
  if (keyboard) window.__POTTERY_TAGS__.push("keyboard-flow");
  const editableStory = controls.length ? undefined : Object.keys(mod).find(key =>
    key !== "default" && mod[key] && typeof mod[key] === "object" && storyControls(mod, mod[key]).controls.length);
  post({ type: "pottery:story", id, hasRender: !!story.render, editableStory, args: controls, flowSteps: flow ? flow.length : 0 });
  const decorators = [...(story.decorators || []), ...(meta.decorators || []), ...(setup.decorators || (setup.default && setup.default.decorators) || [])];
  // A story without render draws meta.component itself; tag it so inspect mode can edit its args.
  const tagged = { ...args, "data-pottery-src": "story:" + id, "data-pottery-module": file.split("/").pop().split(".stories.")[0] };
  let Story = () => story.render ? story.render(args) : createElement(meta.component, tagged);
  for (const d of decorators) { const Inner = Story; Story = () => d(Inner); }
  root.render(boundaryFor(id, createElement(Story)));
}

/**
 * A story's flow (the clicks and typing that lead to the state it shows), as plain data \`pottery verify\`
 * reads from the page: a RegExp name becomes { regex, flags }. A flow may be a function, so the names it
 * builds with sample() follow the language the page was opened in.
 */
function flowOf(story) {
  const raw = typeof story.flow === "function" ? story.flow() : story.flow;
  if (!Array.isArray(raw) || !raw.length) return null;
  const plain = (v) => (v instanceof RegExp ? { regex: v.source, flags: v.flags } : Array.isArray(v) ? v.map(plain) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, plain(x)])) : v);
  return raw.map(plain);
}

/**
 * A boundary keeps its error until it remounts. A story that threw gets a fresh one on its next draw
 * (new args, or new code after a hot update); any other redraw keeps the key, and the story's state with it.
 */
function boundaryFor(id, child) {
  if (failedId === id) { failedId = null; attempt++; }
  return createElement(Boundary, { key: id + "#" + attempt, storyId: id }, child);
}

/** A page component rendered as is: no props, wrapped in the preview setup's decorators. */
async function renderPage(id, seq) {
  const [file, name] = id.slice("${PAGE_PREFIX}".length).split("::");
  const load = pages["/" + file];
  if (!load) { root.render(createElement("p", { "data-pottery-error": "" }, L.pageNotFound + id)); return; }
  const mod = await load();
  const loadToast = toastPages.has(file) && toastModules[${JSON.stringify(toastFile)}];
  const ToastProvider = loadToast && (await loadToast()).ToastProvider;
  if (seq !== renderSeq) return;
  const Page = name === "default" ? mod.default : mod[name];
  window.__POTTERY_FLOW__ = null;
  window.__POTTERY_KEYBOARD__ = null;
  window.__POTTERY_TAGS__ = [];
  post({ type: "pottery:story", id, hasRender: true, args: [], flowSteps: 0 });
  if (typeof Page !== "function" && !(Page && Page.$$typeof)) { root.render(createElement("p", { "data-pottery-error": "" }, L.notComponent + id)); return; }
  const decorators = setup.decorators || (setup.default && setup.default.decorators) || [];
  const labels = document.documentElement.lang === "ko" ? { close: L.closeToast, viewport: L.notifications } : undefined;
  let View = () => ToastProvider ? createElement(ToastProvider, { labels }, createElement(Page)) : createElement(Page);
  for (const d of decorators) { const Inner = View; View = () => d(Inner); }
  root.render(boundaryFor(id, createElement(View)));
}

/** Edited tokens arrive as a stylesheet: root variables plus component-root rules. Empty text removes it. */
function applyCss(css) {
  let el = document.getElementById("pottery-preview-tokens");
  if (!el) {
    el = document.createElement("style");
    el.id = "pottery-preview-tokens";
    document.head.appendChild(el);
  }
  el.textContent = css || "";
}

// Ctrl/⌘ + wheel and trackpad pinch zoom the device in the dashboard, not this page.
window.addEventListener("wheel", (e) => {
  if (!(e.ctrlKey || e.metaKey)) return;
  e.preventDefault();
  post({ type: "pottery:zoom-wheel", deltaY: e.deltaY, x: e.clientX, y: e.clientY });
}, { passive: false });

// Keyboard events do not bubble from an iframe. Give the story's own popup or drag first refusal.
if (window.parent !== window) window.addEventListener("keydown", event => {
  if (event.key !== "Escape" || event.isComposing || event.repeat) return;
  const id = currentId;
  setTimeout(() => {
    if (!event.defaultPrevented && currentId === id) post({ type: "pottery:escape", id });
  }, 0);
});

window.addEventListener("message", (event) => {
  if (window.parent === window || event.source !== window.parent || !window.__POTTERY_PARENTS__.includes(event.origin)) return;
  const msg = event.data || {};
  if (msg.type === "pottery:connect" && !editorOrigin) {
    editorOrigin = event.origin;
    post({ type: "pottery:ready", protocol: ${PREVIEW_PROTOCOL} });
  }
  if (event.origin !== editorOrigin) return;
  if (msg.type === "pottery:render") render(msg.id);
  if (msg.type === "pottery:tune" && currentId && msg.id === currentId) editor?.tune(msg.values);
  if (msg.type === "pottery:effects" && currentId && msg.id === currentId) {
    const actual = window.__POTTERY_EFFECTS__?.canvases[0]?.rendered;
    const frame = msg.mode === "pause" ? { mode: "still", time: actual?.time ?? 0, progress: actual?.progress ?? 0 } : msg;
    if (!["still", "live", "poster"].includes(frame.mode) || !Number.isFinite(frame.time) || !Number.isFinite(frame.progress)) return;
    sceneFrame = { mode: frame.mode, time: Math.max(0, frame.time), progress: Math.min(1, Math.max(0, frame.progress)) };
    if (msg.mode === "pause") post({ type: "pottery:paused", id: currentId, ...sceneFrame });
    else showFrame(sceneFrame);
  }
  if (msg.type === "pottery:args" && currentId) render(currentId, msg.args || {});
  if (msg.type === "pottery:css") { applyCss(msg.css); editor?.theme(); }
  // Draw the story again from scratch (a new boundary key remounts it, edited args kept), so animations
  // that run on mount play again after a duration or easing changed.
  if (msg.type === "pottery:replay" && currentId) { attempt++; render(currentId); }
  layout(msg);
  inspect.handle(msg);
  motion.handle(msg);
  if (msg.type === "pottery:mode") {
    const html = document.documentElement;
    if (msg.colorScheme) html.dataset.colorScheme = msg.colorScheme; else delete html.dataset.colorScheme;
    editor?.theme();
  }
});

// Fast Refresh retries a failed boundary only after its first update has run, so a story that threw on
// its first draw would keep showing the error after the fix. Draw it again after each hot update, a
// moment later so the refresh (debounced by the React plugin) has swapped in the new code first.
if (import.meta.hot) {
  import.meta.hot.on("vite:afterUpdate", () => {
    if (failedId === null || failedId !== currentId) return;
    setTimeout(() => { if (failedId === currentId) render(currentId); }, 100);
  });
}

const initial = new URLSearchParams(location.search).get("story");
if (initial) render(initial);
post({ type: "pottery:ready", protocol: ${PREVIEW_PROTOCOL} });
`;
}

/**
 * Tag every design-system usage in project sources with `data-pottery-src="file:line:col"` and the
 * component module, so inspect mode can map a clicked element back to the JSX that wrote it. Component
 * implementation files are skipped (their internals are not usage sites); their stories are not.
 */
function locatePlugin(config: ResolvedConfig): Plugin {
  const root = resolve(config.root);
  const componentsDir = toPosix(config.components.dir).replace(/\/$/, "");
  const alias = config.components.alias.replace(/\/$/, "");
  return {
    name: "pottery:locate",
    enforce: "pre",
    transform(code, id) {
      const file = id.split("?")[0];
      if (!/\.[jt]sx$/.test(file) || file.includes("/node_modules/") || file.startsWith("\0")) return undefined;
      const rel = toPosix(relative(root, file));
      if (rel.startsWith("..") || /^[a-z]:/i.test(rel)) return undefined;
      if (rel.startsWith(`${componentsDir}/`) && !/\.stories\.[jt]sx$/.test(rel)) return undefined;
      const moduleOf = (spec: string): string | undefined => {
        if (spec.startsWith(`${alias}/`)) return spec.slice(alias.length + 1).split("/")[0];
        if (spec.startsWith(".")) {
          const target = toPosix(relative(root, resolve(dirname(file), spec)));
          if (target.startsWith(`${componentsDir}/`)) return basename(target).replace(/\.[jt]sx?$/, "");
        }
        return undefined;
      };
      let usages;
      try {
        usages = findUiUsages(code, moduleOf);
      } catch {
        return undefined;
      }
      if (!usages.length) return undefined;
      const s = new MagicString(code);
      for (const u of usages) s.appendLeft(u.insertAt, ` data-pottery-src="${rel}:${u.line}:${u.column}" data-pottery-module="${u.module}" data-pottery-name="${u.name}"`);
      return { code: s.toString(), map: s.generateMap({ hires: "boundary", source: file, includeContent: true }) };
    },
  };
}

/**
 * The dashboard's language, passed as ?lang=. Stories show sample text in it (sample() in the design
 * system's lib/sample.ts) and the runtime its own few messages. "pseudo" is pottery verify's
 * pseudo-translation: sample() pads and accents the English. "page" is verify's too: a Korean page as the
 * product serves it, with `<html lang="ko">` and no preview language. Anything else is English.
 */
export function previewLocale(url: string): "en" | "ko" | "pseudo" | "page" {
  const lang = new URL(url, "http://localhost").searchParams.get("lang");
  return lang === "ko" || lang === "pseudo" || lang === "page" ? lang : "en";
}

/**
 * Under ?lang=page the preview's language is set only while a story itself calls sample(), so what a story
 * passes in is Korean, as a Korean product's own content is, and text left in English comes from product code.
 */
const previewLanguage = (lang: ReturnType<typeof previewLocale>) =>
  lang === "page"
    ? `window.__POTTERY_STORY__ = (fn) => (...args) => { window.__POTTERY_LOCALE__ = "ko"; try { return fn(...args); } finally { delete window.__POTTERY_LOCALE__; } };`
    : `window.__POTTERY_LOCALE__ = "${lang}";`;

/** Has a story call sample() and sampleLocale() through window.__POTTERY_STORY__, on the import's own line so positions keep. */
export function storySample(code: string): string {
  return code.replace(/\bimport\s*\{([^{}]*)\}\s*from\s*(["'][^"']*\/sample(?:\.[jt]s)?["'])[ \t]*;?/g, (whole, names: string, from: string) => {
    const wrapped: string[] = [];
    const imports = names.replace(/(^|,)(\s*)(sample|sampleLocale)(?:\s+as\s+([\w$]+))?(?=\s*(?:,|$))/g, (_, start: string, space: string, name: string, alias = name) => {
      wrapped.push(`const ${alias} = window.__POTTERY_STORY__?.(__pottery_${name}) ?? __pottery_${name};`);
      return `${start}${space}${name} as __pottery_${name}`;
    });
    return wrapped.length ? `import {${imports}} from ${from}; ${wrapped.join(" ")}` : whole;
  });
}

function storyLanguagePlugin(config: ResolvedConfig): Plugin {
  const setup = config.preview.setup && toPosix(resolve(config.root, config.preview.setup));
  return {
    name: "pottery:story-language",
    enforce: "pre",
    transform(code, id) {
      const file = toPosix(id.split("?")[0]);
      if (file.includes("/node_modules/") || (!/\.stories\.[jt]sx$/.test(file) && file !== setup)) return undefined;
      const next = storySample(code);
      return next === code ? undefined : { code: next, map: null };
    },
  };
}

function previewPlugin(config: ResolvedConfig, parentOrigins: string[]): Plugin {
  return {
    name: "pottery:preview",
    resolveId(id) {
      if (id === VIRTUAL_ID) return RESOLVED_ID;
      if (id === INSPECT_ID) return RESOLVED_INSPECT_ID;
      if (id === ARGS_ID) return "\0" + ARGS_ID;
      if (id === EFFECT_EDITOR_ID) return "\0" + EFFECT_EDITOR_ID;
      if (id === LAYOUT_ID) return "\0" + LAYOUT_ID;
      if (id === MOTION_ID) return RESOLVED_MOTION_ID;
      return undefined;
    },
    load(id) {
      if (id === RESOLVED_ID) return runtimeSource(config);
      if (id === RESOLVED_INSPECT_ID) return readFileSync(INSPECT_RUNTIME, "utf8");
      if (id === "\0" + ARGS_ID) return readFileSync(join(RUNTIME_DIR, "args.js"), "utf8");
      if (id === "\0" + EFFECT_EDITOR_ID) return readFileSync(join(RUNTIME_DIR, "effect-editor.js"), "utf8");
      if (id === "\0" + LAYOUT_ID) return readFileSync(join(RUNTIME_DIR, "layout.js"), "utf8");
      if (id === RESOLVED_MOTION_ID) return readFileSync(MOTION_RUNTIME, "utf8");
      return undefined;
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith(PREVIEW_PATH)) return next();
        const lang = previewLocale(req.url);
        // __POTTERY_LOCALE__ is set before any story module loads: sample() in story args reads it at import.
        const html = `<!doctype html>
<html lang="${lang === "pseudo" ? "en-XA" : lang === "page" ? "ko" : lang}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Pottery preview</title>
    <script>window.__POTTERY_PARENTS__ = ${JSON.stringify(parentOrigins)};${previewLanguage(lang)}${DEVTOOLS_HOOK}</script>
  </head>
  <body>
    <div id="root" style="padding: 24px"></div>
    <script type="module">import "${VIRTUAL_ID}";</script>
  </body>
</html>`;
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.end(await server.transformIndexHtml(req.url, html));
      });
    },
  };
}

/** Prefer the project's own Vite so its plugins run with the version they were written for. */
async function importVite(root: string): Promise<typeof import("vite")> {
  try {
    const require = createRequire(join(root, "package.json"));
    return (await import(pathToFileURL(require.resolve("vite")).href)) as typeof import("vite");
  } catch {
    return import("vite");
  }
}

/**
 * `strictPort`: a restart must come back on the same port, because the open dashboard page's iframe
 * points at it; the first start may move to a free one.
 */
export async function startPreviewServer(config: ResolvedConfig, port: number, parentOrigins: string[], { strictPort = false, live = true }: { strictPort?: boolean; live?: boolean } = {}): Promise<ViteDevServer> {
  const vite = await importVite(config.root);
  const configFile = config.preview.viteConfig
    ? join(config.root, config.preview.viteConfig)
    : ["vite.config.ts", "vite.config.mts", "vite.config.js", "vite.config.mjs"].map((f) => join(config.root, f)).find((f) => existsSync(f));
  // Inline config wins over the user's file for root/server: the preview runs on its own port and only on loopback.
  const server = await vite.createServer({
    root: config.root,
    configFile: configFile ?? false,
    appType: "custom",
    clearScreen: false,
    logLevel: "warn",
    server: {
      host: "127.0.0.1",
      port,
      strictPort,
      // A verification run must keep the same document from navigation through
      // the accessibility audit. Only the interactive editor needs live reload.
      ...(!live && { hmr: false, watch: null }),
      // "extended" (Vite 8.4+) also checks modules requested by URL before plugin load hooks, so a file
      // outside the allow-list cannot be read through a module request. Modules reached by imports
      // stay allowed. An older Vite reads it as `true`.
      fs: { strict: "extended", allow: [config.root, config.systemDir] },
      cors: false,
      // Transform the stories while the dashboard is still opening, so the first preview does not wait
      // for its whole module graph to be compiled on demand.
      warmup: { clientFiles: warmupFiles(config) },
    },
    // Scan every story up front so all dependencies are pre-bundled once. Discovering them later makes
    // Vite re-optimize mid-session, and a page can end up with two copies of React.
    optimizeDeps: {
      entries: [...STORY_GLOBS, ...config.preview.pages, ...(config.preview.setup ? [config.preview.setup] : [])],
      include: ["react", "react-dom", "react-dom/client", "react/jsx-runtime", "react/jsx-dev-runtime"],
    },
    plugins: [storyLanguagePlugin(config) as never, locatePlugin(config) as never, previewPlugin(config, parentOrigins) as never],
  });
  await server.listen();
  return server;
}

/**
 * Files a first preview needs: the stories (each pulls in its components; the theme screen opens on
 * one) and the setup module. Page files are left out: their globs can match a whole application.
 */
export function warmupFiles(config: ResolvedConfig): string[] {
  return [...STORY_GLOBS, ...(config.preview.setup ? [config.preview.setup] : [])];
}

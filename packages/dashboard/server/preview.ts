import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { findFiles, toPosix, type ResolvedConfig } from "@pottery/core";
import type { Plugin, ViteDevServer } from "vite";

export const PREVIEW_PATH = "/__pottery/preview";
const VIRTUAL_ID = "virtual:pottery-preview";
const RESOLVED_ID = "\0" + VIRTUAL_ID;

export interface StoryEntry {
  id: string;
  file: string;
  title: string;
  name: string;
}

export const STORY_GLOBS = ["src/**/*.stories.tsx", "src/**/*.stories.jsx"];

/**
 * The default export's title: `export default { title }` or `const meta = { title }; export default meta`.
 * Only the meta object counts, so a `title` passed to a function earlier in the file is ignored.
 */
function metaTitle(code: string): string | undefined {
  const TITLE = /^\s*\{[^]*?\btitle:\s*["'`]([^"'`]+)["'`]/;
  const named = /export\s+default\s+([A-Za-z_$][\w$]*)\s*(?:satisfies\s+\w+(?:<[^>]*>)?)?\s*;?\s*$/m.exec(code);
  if (named) {
    const decl = new RegExp(`(?:const|let|var)\\s+${named[1]}\\b[^=]*=`).exec(code);
    return decl ? TITLE.exec(code.slice(decl.index + decl[0].length))?.[1] : undefined;
  }
  const inline = /export\s+default\s*/.exec(code);
  return inline ? TITLE.exec(code.slice(inline.index + inline[0].length))?.[1] : undefined;
}

/** List stories by reading CSF files: the default export's title and every named export. */
export function listStories(root: string): StoryEntry[] {
  const entries: StoryEntry[] = [];
  for (const file of findFiles(root, STORY_GLOBS, ["**/node_modules/**"])) {
    const code = readFileSync(join(root, file), "utf8");
    const title = metaTitle(code) ?? file.replace(/^.*\//, "").replace(/\.stories\.\w+$/, "");
    for (const m of code.matchAll(/export\s+const\s+([A-Z]\w*)/g)) {
      entries.push({ id: `${file}::${m[1]}`, file, title, name: m[1] });
    }
  }
  return entries;
}

/** Story renderer that runs inside the user's Vite build, so aliases, plugins and global CSS all apply. */
function runtimeSource(config: ResolvedConfig): string {
  const setup = config.preview.setup && existsSync(join(config.root, config.preview.setup)) ? `/${toPosix(config.preview.setup)}` : undefined;
  const storybookPreview = [".storybook/preview.tsx", ".storybook/preview.ts", ".storybook/preview.jsx"].find((f) => existsSync(join(config.root, f)));
  const setupModule = storybookPreview ? `/${storybookPreview}` : setup;
  return `
import { createElement, Fragment, Component } from "react";
import { createRoot } from "react-dom/client";
import "/${toPosix(config.styles.global)}";
${setupModule ? `import * as setup from "${setupModule}";` : "const setup = {};"}

const stories = import.meta.glob(${JSON.stringify(STORY_GLOBS.map((g) => `/${g}`))});
const rootEl = document.getElementById("root");
const root = createRoot(rootEl);


class Boundary extends Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  render() {
    if (this.state.error) return createElement("pre", { style: { color: "crimson", whiteSpace: "pre-wrap", font: "12px monospace" } }, String(this.state.error.stack || this.state.error));
    return this.props.children;
  }
}

let currentId = null;
let overrides = {};

const post = (msg) => { for (const o of window.__POTTERY_PARENTS__) window.parent.postMessage(msg, o); };

/** Describe args the dashboard can edit. Options come from argTypes or from values other stories in the file use. */
function describeArgs(mod, meta, args) {
  const seen = {};
  for (const [key, value] of Object.entries(mod)) {
    if (key === "default" || !value || typeof value !== "object") continue;
    for (const [k, v] of Object.entries(value.args || {})) (seen[k] ??= new Set()).add(v);
  }
  for (const [k, v] of Object.entries(meta.args || {})) (seen[k] ??= new Set()).add(v);
  const out = [];
  const keys = new Set([...Object.keys(args), ...Object.keys(meta.argTypes || {}), ...Object.keys(seen)]);
  for (const key of keys) {
    const value = args[key];
    const declared = meta.argTypes && meta.argTypes[key] && meta.argTypes[key].options;
    // Values like "primary" or "sm" are choices; free text like "저장" is content and stays a text field.
    const observed = [...(seen[key] || [])].filter((v) => typeof v === "string");
    const options = declared || (observed.every((v) => /^[a-z0-9][a-z0-9-]*$/i.test(v) && !/[가-힣]/.test(v)) ? observed : []);
    const type = typeof value === "boolean" || [...(seen[key] || [])].some((v) => typeof v === "boolean") ? "boolean"
      : options.length > 1 ? "select"
      : typeof value === "number" ? "number"
      : typeof value === "string" || value === undefined ? "text"
      : "readonly";
    out.push({ key, type, value: type === "readonly" ? (Array.isArray(value) ? "[" + value.length + "개]" : typeof value) : value ?? null, options: type === "select" ? options : undefined });
  }
  return out;
}

async function render(id, nextOverrides) {
  if (id !== currentId) overrides = {};
  if (nextOverrides) overrides = nextOverrides;
  currentId = id;
  const [file, name] = id.split("::");
  const load = stories["/" + file];
  if (!load) { root.render(createElement("p", null, "예제를 찾을 수 없다: " + id)); return; }
  const mod = await load();
  const meta = mod.default || {};
  const story = mod[name] || {};
  const baseArgs = { ...(meta.args || {}), ...(story.args || {}) };
  const args = { ...baseArgs, ...overrides };
  post({ type: "pottery:story", id, hasRender: !!story.render, args: describeArgs(mod, meta, args) });
  const decorators = [...(story.decorators || []), ...(meta.decorators || []), ...(setup.decorators || (setup.default && setup.default.decorators) || [])];
  let Story = () => story.render ? story.render(args) : createElement(meta.component, args);
  for (const d of decorators) { const Inner = Story; Story = () => d(Inner); }
  root.render(createElement(Boundary, { key: id }, createElement(Story)));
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

window.addEventListener("message", (event) => {
  if (!window.__POTTERY_PARENTS__.includes(event.origin)) return;
  const msg = event.data || {};
  if (msg.type === "pottery:render") render(msg.id);
  if (msg.type === "pottery:args" && currentId) render(currentId, msg.args || {});
  if (msg.type === "pottery:css") applyCss(msg.css);
  if (msg.type === "pottery:mode") {
    const html = document.documentElement;
    if (msg.colorScheme) html.dataset.colorScheme = msg.colorScheme; else delete html.dataset.colorScheme;
  }
});

const initial = new URLSearchParams(location.search).get("story");
if (initial) render(initial);
post({ type: "pottery:ready" });
`;
}

function previewPlugin(config: ResolvedConfig, parentOrigins: string[]): Plugin {
  return {
    name: "pottery:preview",
    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_ID : undefined;
    },
    load(id) {
      return id === RESOLVED_ID ? runtimeSource(config) : undefined;
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith(PREVIEW_PATH)) return next();
        const html = `<!doctype html>
<html lang="ko">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Pottery preview</title>
    <script>window.__POTTERY_PARENTS__ = ${JSON.stringify(parentOrigins)};</script>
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

export async function startPreviewServer(config: ResolvedConfig, port: number, parentOrigins: string[]): Promise<ViteDevServer> {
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
      strictPort: false,
      fs: { allow: [config.root, config.systemDir] },
      cors: false,
    },
    // Scan every story up front so all dependencies are pre-bundled once. Discovering them later makes
    // Vite re-optimize mid-session, and a page can end up with two copies of React.
    optimizeDeps: {
      entries: [...STORY_GLOBS, ...(config.preview.setup ? [config.preview.setup] : [])],
      include: ["react", "react-dom", "react-dom/client", "react/jsx-runtime", "react/jsx-dev-runtime"],
    },
    plugins: [previewPlugin(config, parentOrigins) as never],
  });
  await server.listen();
  return server;
}

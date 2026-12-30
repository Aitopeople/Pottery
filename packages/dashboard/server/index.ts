import { caseSource, evidenceStamp } from "./case-links.js";
import { sourceRuns, checkViews, readChecks, readReviews, reviewUpdate } from "./check-history.js";
import type { ReviewDecision } from "./check-view.js";
import { readKeyboardRecords, readVerification } from "./verification-view.js";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { existsSync, lstatSync, globSync, readFileSync, statSync, watch, type FSWatcher } from "node:fs";
import { basename, dirname, extname, join, normalize, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { tokenDraft } from "./tokenDraft.js";
import { literalRange, projectStyle } from "./project-style.js";
import { replaceInLine } from "./edit.js";
import type { ViteDevServer } from "vite";
import {
  reviewComponents,
  commitFileChanges,
  planTokenOutputs,
  CheckSession,
  CONFIG_FILES,
  fileStamp,
  componentStatus,
  installRecovery,
  planInstall,
  findConfigFile,
  GENERATED_FILES,
  gitShowHead,
  extractPropsSchema,
  readJsxElement,
  readStoryArgs,
  setJsxProps,
  setStoryArgs,
  SourceEditError,
  getLocale,
  localized,
  type TokenSet,
  localeFromAcceptLanguage,
  parseLocale,
  withLocale,
  type JsxAttribute,
  type PropValue,
  fileHash,
  generateTokens,
  loadConfig,
  previewCss,
  formatJsonPreserving,
  parseJson,
  type SeedsPatch,
  readLock,
  readContract, registryGuide,
  readRegistryIndex,
  readRegistryItem,
  PROJECT_THEME,
  projectThemeHash,
  sha256,
  readProjectTokens,
  projectThemePlan,
  pageThemeFile,
  planPageThemes,
  type PageThemeContrast,
  usesProjectTheme,
  runCheckWith,
  TOKEN_FILES,
  type ResolvedConfig,
} from "@ptry/core";
import { parseReview, reviewStyles } from "./style-review.js";
import { compactDiff, lineDiff } from "./diff.js";
import { ChangeHistory, type ChangeDetail } from "./history.js";
import { isUnder, pathKey, samePath, workingChanges, workingContents } from "./working.js";
import { dashboardPreviews, listPages, listStories, PREVIEW_PATH, startPreviewServer, type StoryEntry } from "./preview.js";
import { t } from "./messages.js";
import { allowedHosts, checkRequest, createSessionToken } from "./security.js";

export { changedFiles, DEFAULT_MATRIX, FILMSTRIP_DIR, loadMatrix, OUTPUT_DIR, planConditions, planVerify, runVerify, selectTargets, VerifySetupError } from "./verify.js";
export type { Condition, DeviceMatrix, FlowStep, ScrollTarget, VerifyCoverage, VerifyFinding, VerifyOptions, VerifyReport, VerifyRun, VerifySet } from "./verify.js";
export type { FilmstripJson, Measured } from "./immersive.js";

export interface DashboardOptions {
  root: string;
  port?: number;
}

export interface DashboardServer {
  url: string;
  previewUrl: string;
  close(): Promise<void>;
}

type Edits = Record<string, string | { light: string; dark: string } | null>;

const appDir = resolve(dirname(fileURLToPath(import.meta.url)), "../app");
const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json",
};

class HttpError extends Error {
  constructor(public status: number, message: string, public data?: unknown) {
    super(message);
  }
}

async function readBody<T>(req: IncomingMessage): Promise<T> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 1_000_000) throw new HttpError(413, "Body too large");
    chunks.push(chunk as Buffer);
  }
  if (!chunks.length) return {} as T;
  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new HttpError(400, "Body is not JSON");
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new HttpError(400, "Body must be a JSON object");
  return parsed as T;
}

function send(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(body));
}

/** Writes are limited to the token source files and files inside the Drift scope. */
function assertWritableSource(config: ResolvedConfig, rel: string, scope: Set<string>): string {
  const abs = normalize(resolve(config.root, rel));
  if (!abs.startsWith(normalize(config.root) + sep)) throw new HttpError(403, "Path outside the project");
  if (/[\\/](node_modules|dist)[\\/]/.test(abs)) throw new HttpError(403, "Generated or dependency path");
  if (!scope.has(rel)) throw new HttpError(403, "File is outside the Drift scope");
  return abs;
}

/** `src/pages/a.tsx:12:5` (a JSX usage) or `story:src/x.stories.tsx::Default` (a story's own args). */
type SourceRef = { kind: "jsx"; file: string; line: number; column: number } | { kind: "story"; file: string; story: string };

function parseSourceRef(src: unknown): SourceRef {
  if (typeof src !== "string" || !src) throw new HttpError(400, t().noSourceLocation);
  if (src.startsWith("story:")) {
    const [file, story] = src.slice("story:".length).split("::");
    if (!file || !story) throw new HttpError(400, "Bad story reference");
    return { kind: "story", file, story };
  }
  const m = /^(.+):(\d+):(\d+)$/.exec(src);
  if (!m) throw new HttpError(400, "Bad source reference");
  return { kind: "jsx", file: m[1], line: Number(m[2]), column: Number(m[3]) };
}

/** Inspect edits may touch project sources and stories, never component implementations or deps. */
function assertEditableSource(config: ResolvedConfig, rel: string): string {
  const abs = normalize(resolve(config.root, rel));
  if (!abs.startsWith(normalize(config.root) + sep)) throw new HttpError(403, "Path outside the project");
  if (/[\\/](node_modules|dist)[\\/]/.test(abs)) throw new HttpError(403, "Generated or dependency path");
  if (!/\.[jt]sx$/.test(abs)) throw new HttpError(403, "Only JSX sources can be edited");
  const componentsDir = resolve(config.root, config.components.dir);
  if (isUnder(abs, componentsDir) && !/\.stories\.[jt]sx$/i.test(abs)) throw new HttpError(403, "Component implementations are edited in the design system");
  if (!existsSync(abs)) throw new HttpError(404, "File not found");
  return abs;
}

function inspectSchema(config: ResolvedConfig, module: string | undefined, name: string) {
  if (!module || !/^[\w-]+$/.test(module) || !name) return [];
  const file = ["tsx", "jsx"].map(ext => join(config.root, config.components.dir, module + "." + ext)).find(f => existsSync(f));
  if (!file) return [];
  const lib = join(config.root, config.raw.components?.libDir ?? "src/lib", "layout.ts");
  const code = readFileSync(file, "utf8");
  const layoutSource = code.includes("lib/layout") && existsSync(lib) ? readFileSync(lib, "utf8") : undefined;
  return extractPropsSchema(code, name.split(".").pop()!, { layoutSource });
}

function validatedDraft(...args: Parameters<typeof tokenDraft>) {
  try {
    return tokenDraft(...args);
  } catch (error) {
    const reason = error instanceof Error ? error.message : "";
    const paths = Object.keys(args[1] ?? {}).filter(path => reason.includes(path));
    throw new HttpError(400, t().invalidToken(reason), { paths });
  }
}

export async function startDashboard(options: DashboardOptions): Promise<DashboardServer> {
  const port = options.port ?? 4100;
  const token = createSessionToken();
  let config = await loadConfig(options.root);
  const configStamp = () => {
    const file = findConfigFile(options.root);
    return file ? `${file}:${statSync(file).mtimeMs}` : "";
  };
  let loadedStamp = configStamp();
  const origins = [...allowedHosts(port)].map((h) => `http://${h}`);
  const addressOf = (server: ViteDevServer, fallbackPort: number) => server.resolvedUrls?.local[0]?.replace(/\/$/, "") ?? `http://127.0.0.1:${fallbackPort}`;
  let preview = await startPreviewServer(config, port + 1, origins);
  let previewAddress = addressOf(preview, port + 1);
  // A restart takes the port the first server got, so the dashboard page's iframe keeps its address.
  const previewPort = Number(new URL(previewAddress).port) || port + 1;
  let previewRunning = true;
  let closed = false;

  /**
   * The preview server is built from the config (story and page globs, the global stylesheet, the setup
   * file, the Vite config, the fs allow-list), so a config change starts a new one. Restarts run one
   * at a time and several saves during one restart cause one more, with the newest config.
   */
  /** A config or preview-restart failure the dashboard shows until a later load or restart succeeds. */
  let configProblem: { kind: "load" | "restart"; file: string; message: string } | undefined;
  let restarting: Promise<void> = Promise.resolve();
  let restartQueued = false;
  const restartPreview = (file: string) => {
    if (restartQueued) return restarting;
    restartQueued = true;
    restarting = restarting.then(async () => {
      restartQueued = false;
      if (closed) return;
      try {
        if (previewRunning) await preview.close();
        previewRunning = false;
        // Same port or fail: the dashboard page's iframe keeps the address it has.
        preview = await startPreviewServer(config, previewPort, origins, { strictPort: true });
        previewRunning = true;
        previewAddress = addressOf(preview, previewPort);
        if (configProblem?.kind === "restart") configProblem = undefined;
        console.log(`[pottery] ${t().configReloaded(file)}`);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        configProblem = { kind: "restart", file, message };
        console.error(`[pottery] ${t().previewRestartFailed(message)}`);
      }
    });
    return restarting;
  };

  /**
   * Load the config again if its file changed, then restart the preview. The watcher calls this as soon
   * as the file is saved; API requests call it too, in case the watcher missed the change. A file that
   * fails to load is reported once and the previous config stays in use until the next save.
   */
  let syncing: Promise<void> | undefined;
  const syncConfig = (): Promise<void> => {
    if (syncing) return syncing;
    const stamp = configStamp();
    if (stamp === loadedStamp) return Promise.resolve();
    const file = basename(findConfigFile(options.root) ?? CONFIG_FILES[0]);
    syncing = (async () => {
      try {
        // Re-import only on a change: each import adds a module instance that is never freed.
        config = await loadConfig(options.root);
        if (configProblem?.kind === "load") configProblem = undefined;
        void restartPreview(file);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        configProblem = { kind: "load", file, message };
        console.error(`[pottery] ${t().configReloadFailed(file, message)}`);
      } finally {
        loadedStamp = stamp;
        syncing = undefined;
      }
    })();
    return syncing;
  };

  // Watch the project folder rather than the file: editors that save by renaming a temporary file
  // would leave a watcher on the file itself looking at a file that is gone.
  let configWatcher: FSWatcher | undefined;
  let watchTimer: ReturnType<typeof setTimeout> | undefined;
  try {
    configWatcher = watch(options.root, { persistent: false }, (_event, name) => {
      if (name && !CONFIG_FILES.includes(basename(name.toString()))) return;
      // One save can arrive as several events; read the file once they settle.
      clearTimeout(watchTimer);
      watchTimer = setTimeout(() => void syncConfig(), 100);
    });
    configWatcher.on("error", () => configWatcher?.close());
  } catch {
    // No watcher on this file system: API requests still pick the change up.
  }

  const history = new ChangeHistory(config.root);
  // Also guard absent files on undo. An archive directory can be replaced by a symlink after a scan.
  const localPath = (path: string) => {
    let here = resolve(path);
    if (!isUnder(here, config.root)) return false;
    while (here !== config.root) {
      if (lstatSync(here, { throwIfNoEntry: false })?.isSymbolicLink() || here === dirname(here)) return false;
      here = dirname(here);
    }
    return true;
  };
  const keptFile = join(config.root, ".pottery/component-review.json");
  const styleFile = join(config.root, ".pottery/style-review.json");
  const reviewFile = join(config.root, ".pottery/case-review.json");
  const decisions = (file = keptFile) => {
    if (!localPath(file)) throw new HttpError(409, t().staleCleanup);
    const before = existsSync(file) ? readFileSync(file, "utf8") : undefined;
    const kept: unknown = before === undefined ? [] : JSON.parse(before);
    if (!Array.isArray(kept) || !kept.every(id => typeof id === "string" && /^[a-f0-9]{64}$/.test(id))) {
      throw new HttpError(409, t().staleCleanup);
    }
    return { before, kept: kept as string[] };
  };
  const display = (abs: string) => {
    const inSystem = relative(config.systemDir, abs);
    return inSystem.startsWith("..") ? relative(config.root, abs).replace(/\\/g, "/") : t().designSystemPath(inSystem.replace(/\\/g, "/"));
  };
  const inScope = (abs: string) => isUnder(abs, config.root) || isUnder(abs, config.systemDir);
  const show = (v: unknown) => (v === null || v === undefined ? t().none : typeof v === "string" ? v : JSON.stringify(v));

  /**
   * Uncommitted files the dashboard's own history does not account for: edits made in an editor or by
   * other tools. Generated token outputs are left out; the token entry that rebuilt them shows the change.
   */
  const otherChanges = () => {
    const { available, files } = workingChanges([config.root, config.systemDir]);
    if (!available) return { available, files: [] };
    const generated = new Set(Object.values(GENERATED_FILES).map((f) => pathKey(join(config.systemDir, f))));
    // Story and page lists read every file; build them once per request, not per changed file.
    let lists: { stories: StoryEntry[]; pages: StoryEntry[] } | undefined;
    const storyLists = () => (lists ??= { stories: listStories(config.root), pages: listPages(config) });
    const cache = join(config.root, ".pottery", "cache");
    return {
      available,
      files: files
        .filter((f) => (isUnder(f.abs, config.root) || isUnder(f.abs, config.systemDir)) && !generated.has(pathKey(f.abs)) && !isUnder(f.abs, cache))
        .filter((f) => {
          if (f.status !== "modified") return true;
          // Only files the dashboard wrote can be explained by its history; skip the read and the git spawn for the rest.
          if (!history.touches(f.abs)) return true;
          const current = existsSync(f.abs) ? readFileSync(f.abs, "utf8") : "";
          return !history.explains(f.abs, current, gitShowHead(f.abs));
        })
        .map((f) => {
          const inProject = isUnder(f.abs, config.root) ? relative(config.root, f.abs).replace(/\\/g, "/") : undefined;
          return { rel: f.rel, display: display(f.abs), status: f.status, projectPath: inProject, storyId: inProject ? storyFor(inProject, undefined, storyLists()) : undefined };
        }),
    };
  };

  /** The story that shows a source location: the export around the line in a CSF file, or the file's own stories. */
  const storyFor = (file: string, line?: number, lists?: { stories: StoryEntry[]; pages: StoryEntry[] }): string | undefined => {
    const stories = lists?.stories ?? listStories(config.root);
    if (/\.stories\.[jt]sx$/.test(file)) {
      const abs = join(config.root, file);
      if (!existsSync(abs) || line === undefined) return stories.find((s) => s.file === file)?.id;
      const text = readFileSync(abs, "utf8");
      let best: string | undefined;
      for (const m of text.matchAll(/export\s+const\s+([A-Z]\w*)/g)) {
        const at = text.slice(0, m.index).split("\n").length;
        if (at <= line) best = m[1];
      }
      return best ? `${file}::${best}` : stories.find((s) => s.file === file)?.id;
    }
    const own = file.replace(/\.([jt]sx)$/, ".stories.$1");
    // No story of its own: a page file renders directly.
    return stories.find((s) => s.file === own)?.id ?? (lists?.pages ?? listPages(config)).find((p) => p.file === file)?.id;
  };
  const overridesFile = () => join(config.systemDir, TOKEN_FILES.overrides);
  const seedsFile = () => join(config.systemDir, TOKEN_FILES.seeds);
  const tokenHash = () => usesProjectTheme(config) ? projectThemeHash(config)
    : sha256([fileHash(seedsFile()), fileHash(overridesFile())].join("|"));
  const reviewTheme = (source = readProjectTokens(config.systemDir, config)) =>
    sha256(JSON.stringify([source, projectThemeHash(config)]));
  const sourceFiles = (edits: Edits, seeds: SeedsPatch | undefined, draft: ReturnType<typeof validatedDraft>) => {
    const edit = (name: string, value: unknown) => {
      const abs = join(config.systemDir, name);
      const created = !existsSync(abs);
      const before = created ? "{}\n" : readFileSync(abs, "utf8");
      return { abs, name, display: display(abs), created, before, after: formatJsonPreserving(before, value) };
    };
    return [
      ...(seeds && Object.keys(seeds).length ? [edit(TOKEN_FILES.seeds, draft.nextSeeds)] : []),
      ...(Object.keys(edits).length ? [edit(TOKEN_FILES.overrides, draft.overrides)] : []),
    ];
  };

  /** A page theme's failures beside the product's: the file's name says which page would become hard to read. */
  const pageContrast = (failures: PageThemeContrast[]) => failures.map((c) => ({ ...c, foreground: `${pageThemeFile(c.theme)} ${c.foreground}` }));

  // Render the same prior set for the preview and for an undo. Do not persist generated outputs in history.
  const sourceBefore = (entry: { files: { abs: string; display: string; before: string; created?: boolean }[] }) => {
    const content = (abs: string) => entry.files.find(f => f.abs === abs)?.before;
    const source = readProjectTokens(config.systemDir, config, content(join(config.root, PROJECT_THEME)) || undefined);
    if (usesProjectTheme(config)) {
      const initial = entry.files.some(f => f.display === PROJECT_THEME && f.created);
      return initial ? readProjectTokens(config.systemDir) : source;
    }
    const seeds = content(seedsFile());
    const overrides = content(overridesFile());
    return {
      ...source,
      seeds: seeds ? parseJson<typeof source.seeds>(seeds, seedsFile()) : source.seeds,
      overrides: overrides ? parseJson<typeof source.overrides>(overrides, overridesFile()) : source.overrides,
    };
  };

  // One check session for the server's life: the state, Drift, inspect and replace routes all reuse
  // the analysis of files that did not change, instead of re-reading and re-parsing the whole project.
  const checks = new CheckSession();
  const drift = async (only?: string[]) => runCheckWith(await checks.environment(config), only, checks);
  const styleReview = async () => {
    const report = await drift();
    if (!localPath(styleFile)) throw new HttpError(409, t().staleCleanup);
    const before = existsSync(styleFile) ? readFileSync(styleFile, "utf8") : undefined;
    const saved = parseReview(before);
    if (!saved) throw new HttpError(409, t().staleCleanup);
    const { rows, sites, update } = reviewStyles(report.findings, saved, file => {
      const abs = join(config.root, file);
      if (localPath(abs) && existsSync(abs)) return readFileSync(abs, "utf8");
    });
    return { report: { ...report, findings: rows }, before, sites, update };
  };
  const reviewedDrift = async () => (await styleReview()).report;

  // The catalog reads the registry and guides; rebuild it only when one of them changes.
  let catalogCache: { key: string; value: ReturnType<typeof readCatalog> } | undefined;
  const catalog = () => {
    const registry = config.components.registry;
    const specs = globSync(["components/*/spec.md", "recipes/*/recipe*.md", "effects/*/effect*.md"], { cwd: config.systemDir }).sort();
    const registryFiles = globSync("**/*.json", { cwd: registry }).sort();
    const key = [
      getLocale(),
      ...registryFiles.map((f) => `${f}=${fileStamp(join(registry, f))}`),
      ...specs.map((f) => `${f}=${fileStamp(join(config.systemDir, f))}`),
    ].join("|");
    if (catalogCache?.key !== key) catalogCache = { key, value: readCatalog() };
    return catalogCache.value;
  };

  /** Token descriptions in the request language (English is the base text). */
  const localizeTokens = (set: TokenSet): TokenSet => ({
    ...set,
    semantic: set.semantic.map((t) => (t.i18n ? { ...t, description: localized(t.description, t.i18n, "description") } : t)),
  });

  /** Component catalog from the registry, with the spec text and the tokens each component reads. */
  const readCatalog = () => {
    try {
      const index = readRegistryIndex(config.components.registry);
      const entries = [...index.items, ...index.recipes ?? [], ...index.effects ?? []].map((item) => {
        const impl = item.implementations[config.components.primitives] ? config.components.primitives : Object.keys(item.implementations)[0];
        const built = readRegistryItem(config.components.registry, index.version, impl, item.name);
        const contract = readContract(built.meta.pottery.contract);
        const guide = registryGuide(config.systemDir, item.name, "kind" in item ? item.kind : "component", getLocale());
        return {
          name: item.name,
          title: item.title,
          description: localized(item.description, item.i18n, "description") ?? item.description,
          maturity: item.implementations[impl],
          exports: item.exports,
          tokens: built.meta.pottery.tokens,
          contract,
          roles: built.meta.pottery.roles,
          features: built.meta.pottery.features,
          previewGroups: built.meta.pottery.previewGroups,
          specLocale: guide.locale,
          designReview: built.meta.pottery.reviews?.design,
          spec: guide.source,
        };
      });
      return { entries, discovery: index.discovery };
    } catch {
      return { entries: [], discovery: undefined };
    }
  };

  /** How many project files reference each token, from the same analysis `check` runs. */
  const usage = async () => {
    const report = await drift();
    const counts: Record<string, number> = {};
    const references = [];
    for (const f of report.files) {
      for (const t of f.tokens) counts[t] = (counts[t] ?? 0) + 1;
      if (f.file.startsWith(config.components.dir + "/") || /\.(?:stories|test|spec)\.[jt]sx?$/.test(f.file)) continue;
      if (f.tokens.length || f.components.length) references.push({ file: f.file, tokens: f.tokens, components: f.components });
    }
    return { usage: counts, references };
  };

  const state = async () => {
    const source = readProjectTokens(config.systemDir, config);
    const set = generateTokens(source);
    const lock = readLock(config.root);
    const history = readKeyboardRecords(config.root);
    const checks = readChecks(config.root);
    const reviews = localPath(reviewFile) ? readReviews(existsSync(reviewFile) ? readFileSync(reviewFile, "utf8") : undefined) : undefined;
    const stamp = checks.records.length || Object.keys(history).length ? evidenceStamp(config) : undefined;
    const theme = reviewTheme(source);
    const { entries, discovery } = catalog();
    return {
      discovery,
      catalog: entries.map(item => {
        const previews = Object.keys(lock?.components[item.name]?.files ?? {}).filter(path => /\.stories\.[jt]sx?$/.test(path));
        const keyboard = Object.fromEntries((item.contract?.verificationCases ?? []).flatMap(c => {
          const record = history[c.id];
          if (c.evidence.kind !== "keyboard" || record?.expected !== c.expected || !record.source || !stamp ||
            caseSource(config.root, lock?.components[item.name], c, stamp) !== record.source) return [];
          const targets = c.evidence.targets;
          const runs = record.runs.filter(row => previews.includes(row.target.split("::")[0]) &&
            targets.some(target => row.target === target || row.target.endsWith("/" + target)));
          return runs.length ? [[c.id, { ...record, runs }]] : [];
        }));
        const views = checkViews(config.root, lock?.components[item.name], item.contract?.verificationCases ?? [], stamp, checks, reviews, theme);
        return { ...item, installedFeatures: lock?.components[item.name]?.features, previews, keyboard, checks: views, sourceRuns: sourceRuns(config.systemDir, item.contract?.verificationCases ?? []) };
      }),
      ...await usage(),
      project: { root: config.root, name: config.root.split(/[\\/]/).pop() },
      system: { dir: config.systemDir },
      previewUrl: `${previewAddress}${PREVIEW_PATH}`,
      tokens: localizeTokens(set),
      seeds: source.seeds,
      overrides: source.overrides,
      overridesHash: tokenHash(),
      stories: dashboardPreviews(config),
      // In the request's language; the dashboard shows it until the config loads again.
      configError: configProblem ? (configProblem.kind === "load" ? t().configReloadFailed(configProblem.file, configProblem.message) : t().previewRestartFailed(configProblem.message)) : undefined,
      components: lock ? componentStatus(config.root, lock).map((c) => ({ name: c.name, version: c.entry.version, maturity: c.entry.maturity, implementation: c.entry.implementation, examples: c.entry.examples, modified: c.modified, missing: c.missing })) : [],
    };
  };

  const routes: Record<string, (req: IncomingMessage, url: URL) => Promise<unknown>> = {
    "GET /api/state": async () => state(),

    "POST /api/tokens/preview": async (req) => {
      const { edits = {}, seeds } = await readBody<{ edits?: Edits; seeds?: SeedsPatch }>(req);
      const source = readProjectTokens(config.systemDir, config);
      const draft = validatedDraft(source, edits, seeds);
      const { set, overrides, nextSeeds } = draft;
      if (usesProjectTheme(config)) {
        const { files, pageContrastFailures } = projectThemePlan(config, { ...source, overrides, seeds: nextSeeds });
        return {
          css: previewCss(set),
          tokens: localizeTokens(set).semantic,
          contrast: [...set.contrast.filter(c => !c.pass), ...pageContrast(pageContrastFailures)],
          diffs: files.map(f => ({ file: f.display, lines: compactDiff(lineDiff(f.before, f.after)) })),
          generated: [],
        };
      }
      const pages = planPageThemes(config, { ...source, overrides, seeds: nextSeeds });
      const diffs = sourceFiles(edits, seeds, draft).map(f => ({ file: f.name, lines: compactDiff(lineDiff(f.before, f.after)) }));
      return {
        css: previewCss(set),
        tokens: localizeTokens(set).semantic,
        contrast: [...set.contrast.filter((c) => !c.pass), ...pageContrast(pages.contrastFailures)],
        diffs,
        generated: [...Object.values(GENERATED_FILES), ...pages.files.map((f) => f.display)],
      };
    },

    "POST /api/tokens/apply": async (req) => {
      const { edits = {}, seeds, hash } = await readBody<{ edits?: Edits; seeds?: SeedsPatch; hash?: string }>(req);
      const source = readProjectTokens(config.systemDir, config);
      const draft = validatedDraft(source, edits, seeds);
      const { set, overrides, nextSeeds } = draft;
      const next = { ...source, overrides, seeds: nextSeeds };
      // The sheet of page themes holds what they change against these tokens, so it is planned, and checked, with them.
      const pages = planPageThemes(config, next);
      const failures = [...set.contrast.filter((c) => !c.pass), ...pageContrast(pages.contrastFailures)];
      if (failures.length) throw new HttpError(409, t().contrastBlocked, { contrast: failures });
      if (hash && tokenHash() !== hash) {
        throw new HttpError(409, t().overridesChanged, { conflict: true });
      }
      const previous = generateTokens(source);
      const details: ChangeDetail[] = [];
      for (const [group, value] of Object.entries(seeds ?? {})) {
        if (value && typeof value === "object") {
          for (const [k, v] of Object.entries(value)) details.push({ label: `seeds.${group}.${k}`, from: show((source.seeds as unknown as Record<string, Record<string, unknown>>)[group]?.[k]), to: show(v) });
        } else details.push({ label: `seeds.${group}`, from: show((source.seeds as unknown as Record<string, unknown>)[group]), to: show(value) });
      }
      for (const [path, value] of Object.entries(edits)) {
        const old = previous.semantic.find((t) => t.path === path);
        details.push({ label: path, from: old ? (old.light === old.dark ? old.light : `${old.light} / ${old.dark}`) : undefined, to: value === null ? t().defaultValue : typeof value === "string" ? value : `${value.light} / ${value.dark}` });
      }
      const title = details.length === 1 ? t().tokenChangeTitle(details[0].label) : t().tokensChangeTitle(details.length);
      if (usesProjectTheme(config)) {
        const { files } = projectThemePlan(config, next);
        history.apply({ kind: "tokens", title, details, files });
        return { files: files.map(f => f.display), overridesHash: tokenHash() };
      }
      const files = sourceFiles(edits, seeds, draft);
      const outputs = [...planTokenOutputs(config.systemDir, set), ...pages.files.map((f) => ({ ...f, before: f.created ? undefined : f.before }))];
      history.apply({ kind: "tokens", title, details, files, rebuild: true }, outputs);
      return { files: [...files.map(f => f.name), ...outputs.map(f => f.display)], overridesHash: tokenHash() };
    },

    "GET /api/verification": async () => readVerification(config.root),
    "POST /api/verification/review": async req => {
      const request = await readBody<ReviewDecision>(req);
      if (configProblem || !localPath(reviewFile) || typeof request?.id !== "string") throw new HttpError(409, t().staleCleanup);
      const item = catalog().entries.find(item => item.name === request.id.split(".")[0]);
      const entry = item && readLock(config.root)?.components[item.name];
      const before = existsSync(reviewFile) ? readFileSync(reviewFile, "utf8") : undefined;
      const view = checkViews(config.root, entry, item?.contract?.verificationCases ?? [], undefined, readChecks(config.root), readReviews(before), reviewTheme())[request.id];
      const after = reviewUpdate(before, request, view);
      if (!after) throw new HttpError(409, t().staleCleanup);
      commitFileChanges([{ abs: reviewFile, before, after }]);
      return { ok: true };
    },
    "GET /api/drift": reviewedDrift,
    "POST /api/drift/keep": async req => {
      const { ids, keep } = await readBody<{ ids: string[]; keep: boolean }>(req);
      const { before, sites: valid, update } = await styleReview();
      if (configProblem || typeof keep !== "boolean" || !Array.isArray(ids) || !ids.length || ids.length > 100 ||
        ids.some(id => typeof id !== "string" || !valid.has(id))) throw new HttpError(409, t().staleCleanup);
      commitFileChanges([{ abs: styleFile, before, after: update(ids, keep) }]);
      return { ok: true };
    },

    "GET /api/components/review": async () => ({ ...reviewComponents(config).report, kept: decisions().kept }),

    "POST /api/components/keep": async req => {
      const { id, keep } = await readBody<{ id: string; keep: boolean }>(req);
      const { report } = reviewComponents(config);
      if (configProblem || typeof keep !== "boolean" || !report.parts.some(p => p.revision === id)) throw new HttpError(409, t().staleCleanup);
      const { before, kept } = decisions();
      const next = new Set(kept);
      if (keep) next.add(id);
      else next.delete(id);
      const result = [...next].sort();
      commitFileChanges([{ abs: keptFile, before, after: JSON.stringify(result, null, 2) + "\n" }]);
      return result;
    },

    "POST /api/components/compare": async req => {
      const { id, other } = await readBody<{ id: string; other: string }>(req);
      const pair = reviewComponents(config).compare(id, other);
      if (!pair) throw new HttpError(409, t().staleCleanup);
      return compactDiff(lineDiff(pair.before, pair.after));
    },

    // Rescan at apply time. Accept only current action IDs and never caller-supplied paths or content.
    ...Object.fromEntries(["preview", "apply"].map(mode => [`POST /api/components/${mode}`, async (req: IncomingMessage) => {
      const { id } = await readBody<{ id: string | string[] }>(req);
      const ids = Array.isArray(id) ? id : [id];
      const reject = (): never => { throw new HttpError(409, t().staleCleanup); };
      if (!ids.length || ids.length > 50 || new Set(ids).size !== ids.length || configProblem) reject();
      const { report, edits } = reviewComponents(config);
      const kept = new Set(decisions().kept);
      const plans = ids.map(key => edits.get(key) ?? reject());
      const files: Parameters<typeof history.apply>[0]["files"] = [];
      const details: { label: string; from: string; to: string }[] = [];
      const seen = new Set<string>();
      let lock: string | undefined;
      const uninstall: string[] = [];
      const add = (name: string, before: string, after?: string) => {
        const abs = join(config.root, name);
        if (!localPath(abs) || seen.has(abs)) reject();
        seen.add(abs);
        const archive = ".pottery/archive/" + sha256(JSON.stringify([ids, name])) + ".txt";
        if (after === undefined) {
          const backup = join(config.root, archive);
          if (!localPath(backup) || existsSync(backup)) reject();
          files.push({ abs: backup, display: archive, created: true, before: "", after: before });
        }
        files.push({ abs, display: name, before, after: after ?? "", archived: after === undefined });
        return archive;
      };
      for (const edit of plans) {
        const { file, before, after, target, installation } = edit;
        if (target && ids.length !== 1 || report.parts.some(p => p.file === file && kept.has(p.revision))) reject();
        let destination = target;
        if (installation) {
          lock = installation.lock;
          uninstall.push(installation.name);
          for (const source of installation.files) {
            const archive = add(source.file, source.before);
            if (source.file === file) destination = archive;
          }
        } else {
          const archive = add(file, before, after);
          destination ??= archive;
        }
        details.push({ label: file, from: file, to: destination ?? reject() });
      }
      if (lock) {
        const data = JSON.parse(lock.replace(/^\uFEFF/, ""));
        for (const name of uninstall) delete data.components[name];
        add("pottery.lock", lock, JSON.stringify(data, null, 2) + "\n");
      }
      const { file, target } = plans[0];
      if (mode === "preview") {
        const diffs = files.filter(f => !f.created).map(f => ({ file: f.display, lines: compactDiff(lineDiff(f.before, f.after)) }));
        return { diff: diffs[0].lines, diffs, archive: target ? undefined : details[0].to };
      }
      history.apply({ kind: "cleanup", title: target ? t().mergePart(file, target) : t().archivePart(details.map(d => d.label).join(", ")), details, files });
      return { file };
    }])),

    /** What inspect mode needs for a selected usage: its attributes as written, the prop schema, Drift hits. */
    "POST /api/source/inspect": async (req) => {
      const body = await readBody<{ src: string; component?: string; module?: string }>(req);
      const ref = parseSourceRef(body.src);
      const abs = assertEditableSource(config, ref.file);
      const code = readFileSync(abs, "utf8");
      let element: { name: string; exportName?: string; line?: number; endLine?: number; attributes: JsxAttribute[] };
      if (ref.kind === "jsx") {
        const info = readJsxElement(code, ref.line, ref.column);
        if (!info) throw new HttpError(409, t().elementNotInSource);
        element = info;
      } else {
        const attributes = readStoryArgs(code, ref.story);
        if (!attributes) throw new HttpError(409, t().storyNotFound(ref.story));
        element = { name: body.component ?? "", attributes };
      }
      const schema = inspectSchema(config, body.module, element.exportName ?? element.name);
      let findings: unknown[] = [];
      if (ref.kind === "jsx" && element.line) {
        const report = await drift([ref.file]);
        findings = report.findings.filter((f) => f.file === ref.file && f.line >= element.line! && f.line <= element.endLine!);
      }
      return { ref, element, schema, findings, revision: sha256(code) };
    },

    "POST /api/source/props": async (req) => {
      const body = await readBody<{ src: string; revision: string; name: string; module?: string; props: Record<string, PropValue> }>(req);
      const ref = parseSourceRef(body.src);
      const abs = assertEditableSource(config, ref.file);
      const before = readFileSync(abs, "utf8");
      if (body.revision !== sha256(before)) throw new HttpError(409, t().staleInspect);
      let changeId: string | undefined;
      let after: string;
      try {
        const points = Object.keys(body.props).some(k => k.includes(".") && !k.startsWith("classNames."));
        if (points && ref.kind !== "jsx") throw new HttpError(409, t().elementNotInSource);
        const schema = points && ref.kind === "jsx"
          ? inspectSchema(config, body.module, readJsxElement(before, ref.line, ref.column)?.exportName ?? body.name) : [];
        after = ref.kind === "jsx" ? setJsxProps(before, ref.line, ref.column, body.name, body.props, schema) : setStoryArgs(before, ref.story, body.props);
      } catch (error) {
        if (error instanceof SourceEditError) throw new HttpError(409, error.message);
        throw error;
      }
      if (after !== before) {
        const attrs = (ref.kind === "jsx" ? readJsxElement(before, ref.line, ref.column)?.attributes : readStoryArgs(before, ref.story)) ?? [];
        const rootKey = (k: string) => k.startsWith("classNames.") ? k : k.split(".")[0];
        const old = (k: string) => attrs.find((a) => a.name === rootKey(k));
        const beforeProps: Record<string, PropValue | Record<string, string | number>> = {};
        for (const k of Object.keys(body.props)) {
          const a = old(k);
          beforeProps[rootKey(k)] = a?.points ?? a?.value ?? null;
        }
        changeId = history.apply({
          kind: "props",
          title: t().propsChangeTitle(body.name, Object.keys(body.props).join(", ")),
          details: Object.entries(body.props).map(([k, v]) => ({ label: k, from: old(k) ? old(k)!.source : t().none, to: v === null ? t().removedDefault : show(v) })),
          files: [{ display: ref.file, abs, before, after }],
          src: body.src,
          storyId: ref.kind === "story" ? `${ref.file}::${ref.story}` : storyFor(ref.file, ref.line),
          beforeProps,
        });
      }
      return { file: ref.file, changeId, diff: compactDiff(lineDiff(before, after)) };
    },

    "POST /api/source/undo": async (req) => {
      const { id } = await readBody<{ id: string }>(req);
      const last = history.get(id);
      if (last?.kind !== "props") throw new HttpError(409, t().nothingToUndo);
      try {
        history.revert(last.id, inScope);
      } catch (error) {
        throw new HttpError(409, (error as Error).message);
      }
      return { file: last.files[0]?.display };
    },

    "GET /api/installation": async (_req, url) => {
      const name = url.searchParams.get("name");
      if (!name) return { recovery: installRecovery(config.root) ?? null };
      const lock = readLock(config.root);
      if (!lock || !Object.hasOwn(lock.components, name)) throw new HttpError(404, "Unknown installed item");
      const minimal = lock.components[name].examples === "omitted";
      const plan = planInstall(config, [name], { minimal, examples: !minimal });
      // Reuse core decisions. Never send comparison bodies or stored originals here.
      return {
        version: plan.version, mode: plan.mode, revision: plan.revision,
        items: plan.items.map(({ name, hold, blocker, paths, files }) => ({
          name, hold, blocker, paths, files: files.map(({ file, action, local, base, upgrade }) => ({
            file, action, local, base, callers: upgrade?.callers.map(c => c.file),
          })),
        })),
        review: plan.review,
      };
    },
    "GET /api/changes": async () => ({ entries: history.list(), working: otherChanges() }),

    /** Diff of one uncommitted file from the "그 밖에" list, against HEAD. */
    "GET /api/changes/working-diff": async (_req, url) => {
      const rel = url.searchParams.get("rel") ?? "";
      const { files } = workingChanges([config.root, config.systemDir]);
      const file = files.find((f) => f.rel === rel);
      if (!file) throw new HttpError(404, t().notInWorkingChanges);
      const contents = workingContents(file);
      if ("skipped" in contents) return { skipped: contents.skipped };
      return { diff: compactDiff(lineDiff(contents.before, contents.after)) };
    },

    "POST /api/changes/revert": async (req) => {
      const { id } = await readBody<{ id: string }>(req);
      try {
        history.revert(id, abs => (history.get(id)?.kind !== "cleanup" || localPath(abs)) && inScope(abs) && !(usesProjectTheme(config) && isUnder(abs, config.systemDir)),
          entry => {
            if (usesProjectTheme(config)) return [];
            const source = sourceBefore(entry);
            const pages = planPageThemes(config, source).files.map((f) => ({ ...f, before: f.created ? undefined : f.before }));
            return [...planTokenOutputs(config.systemDir, generateTokens(source)), ...pages];
          });
      } catch (error) {
        throw new HttpError(409, (error as Error).message);
      }
      return { id };
    },

    /** Token CSS as it was before a token change, to show the "before" state in the preview. */
    "GET /api/changes/before-css": async (_req, url) => {
      const entry = history.get(url.searchParams.get("id") ?? "");
      if (!entry || entry.kind !== "tokens") throw new HttpError(404, t().notTokenChange);
      return { css: previewCss(generateTokens(sourceBefore(entry))) };
    },

    "POST /api/drift/reuse": async req => {
      const { token, locations, revision } = await readBody<{ token: string; locations: string[]; revision?: string }>(req);
      const stale = (): never => { throw new HttpError(409, t().staleCleanup); };
      if (!Array.isArray(locations) || locations.length < 2 || locations.length > 100 || configProblem) stale();
      const report = await reviewedDrift();
      const scope = new Set(report.files.map(f => f.file));
      const wanted = new Set(locations);
      const matches = report.findings.filter(f => f.designReview && !f.styleKept && !f.baseline && !f.grouped && !f.exception &&
        ["hardcoded", "arbitrary-value"].includes(f.rule) && wanted.has(JSON.stringify([f.file, f.line, f.column, f.text])));
      if (matches.length !== locations.length || wanted.size !== locations.length) stale();
      const changes = new Map<string, { abs: string; display: string; before: string; after: string }>();
      if (typeof token !== "string") stale();
      const create = /^--project-[a-z][a-z0-9-]{0,47}$/.test(token);
      const editFile = (file: string) => {
        const abs = assertWritableSource(config, file, scope);
        if (!localPath(abs) || isUnder(abs, config.systemDir)) stale();
        if (!changes.has(abs)) {
          const before = readFileSync(abs, "utf8");
          changes.set(abs, { abs, display: file, before, after: before });
        }
        return changes.get(abs)!;
      };
      const limits = new Map<string, number>();
      let value: string | undefined;
      // Work right to left so earlier columns never move under a later edit.
      for (const f of matches.sort((a, b) => b.column - a.column)) {
        const edit = editFile(f.file);
        const parts = edit.after.split(/(\r?\n)/);
        const i = 2 * (f.line - 1);
        const line = parts[i];
        if (!line || !f.text) stale();
        const key = JSON.stringify([f.file, f.line]);
        const limit = limits.get(key) ?? Infinity;
        let start: number, end: number, replacement: string;
        if (create) {
          const literal = literalRange(line, f) ?? stale();
          if (f.property !== matches[0].property) stale();
          value ??= literal.value;
          if (literal.value !== value) stale();
          ({ start, end } = literal);
          replacement = "var(" + token + ")";
        } else {
          const candidate = f.candidates?.find(c => c.token === token && c.from === c.to && c.replacement) ?? stale();
          value ??= candidate.from;
          if (candidate.from !== value) stale();
          start = f.column - 1;
          if (!line.startsWith(f.text, start)) {
            // Some older findings point to the containing attribute.
            if (line.split(f.text).length !== 2 || limit !== Infinity) stale();
            start = line.indexOf(f.text);
          }
          end = start + f.text.length;
          replacement = candidate.replacement;
        }
        if (start < 0 || end > limit) stale();
        limits.set(key, start);
        parts[i] = line.slice(0, start) + replacement + line.slice(end);
        edit.after = parts.join("");
      }
      if (create) {
        const global = config.styles.global.replaceAll("\\", "/").replace(/^\.\//, "");
        if (!global.endsWith(".css") || !scope.has(global) || !projectStyle(matches[0])) stale();
        const stylesheet = editFile(global);
        for (const file of scope) {
          const path = assertWritableSource(config, file, scope);
          if (!localPath(path) || readFileSync(path, "utf8").includes(token)) stale();
        }
        const nl = stylesheet.before.includes("\r\n") ? "\r\n" : "\n";
        stylesheet.after += nl + ":root { " + token + ": " + value + "; }" + nl;
      }
      const files = [...changes.values()];
      const hash = sha256(JSON.stringify(files));
      const diffs = files.map(f => ({ file: f.display, lines: compactDiff(lineDiff(f.before, f.after)) }));
      if (revision === undefined) return { diffs, revision: hash };
      if (revision !== hash) stale();
      history.apply({ kind: "drift", title: value + " → " + token, details: matches.map(f => ({ label: f.file, from: f.text, to: token })), files });
      return { diffs, revision: hash };
    },

    "POST /api/drift/replace": async (req) => {
      const body = await readBody<{ file: string; line: number; column: number; from: string; to: string }>(req);
      const scope = new Set((await drift()).files.map((f) => f.file));
      const abs = assertWritableSource(config, body.file, scope);
      const text = readFileSync(abs, "utf8");
      // Split keeping each line's own ending, so a mixed-EOL file changes on one line only.
      const parts = text.split(/(\r?\n)/);
      const lines = parts.filter((_, i) => i % 2 === 0);
      const line = lines[body.line - 1];
      if (line === undefined) throw new HttpError(409, t().lineMissing);
      const next = replaceInLine(line, body.column, body.from, body.to);
      if (next === undefined) throw new HttpError(409, t().textNotOnLine(body.from, body.line));
      const before = text;
      parts[(body.line - 1) * 2] = next;
      const after = parts.join("");
      history.apply({
        kind: "drift",
        title: `${body.from} → ${body.to}`,
        details: [{ label: `${body.file}:${body.line}`, from: body.from, to: body.to }],
        files: [{ display: body.file, abs, before, after }],
        storyId: storyFor(body.file, body.line),
      });
      return { diff: compactDiff(lineDiff(before, after)), report: await reviewedDrift() };
    },
  };

  const handle = async (req: IncomingMessage, res: ServerResponse) => {
    try {
      const check = checkRequest(req, port, token);
      if (!check.ok) {
        res.writeHead(check.status, { "Content-Type": "text/plain" });
        res.end(check.reason);
        return;
      }
      const url = new URL(req.url ?? "/", `http://${req.headers.host}`);
      if (url.pathname.startsWith("/api/")) {
        const handler = routes[`${req.method} ${url.pathname}`];
        if (!handler) throw new HttpError(404, "Not found");
        await syncConfig();
        send(res, 200, await handler(req, url));
        return;
      }
      // Static SPA. The session token rides in a meta tag that only same-origin scripts can read.
      const rel = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
      let file = normalize(join(appDir, rel));
      if (!file.startsWith(appDir) || !existsSync(file)) file = join(appDir, "index.html");
      let body: string | Buffer = readFileSync(file);
      if (file.endsWith("index.html")) body = body.toString("utf8").replace("</head>", `<meta name="pottery-token" content="${token}" /></head>`);
      res.writeHead(200, { "Content-Type": MIME[extname(file)] ?? "application/octet-stream", "Cache-Control": "no-store", "X-Frame-Options": "DENY" });
      res.end(body);
    } catch (error) {
      // An async request listener that throws becomes an unhandled rejection, which ends the process
      // (and the preview server with it). Every failure has to end here as a response.
      if (res.headersSent) {
        res.destroy();
        return;
      }
      if (error instanceof HttpError) send(res, error.status, { error: error.message, ...((error.data as object) ?? {}) });
      else if (error instanceof SourceEditError) send(res, 409, { error: error.message });
      else send(res, 500, { error: error instanceof Error ? error.message : String(error) });
    }
  };
  // Each request runs in the dashboard's chosen language (x-pottery-lang), then the browser's, then the
  // process default: Drift findings, errors and change titles all come back in it.
  const server = createServer((req, res) => {
    const header = req.headers["x-pottery-lang"];
    const locale = parseLocale(typeof header === "string" ? header : undefined) ?? localeFromAcceptLanguage(req.headers["accept-language"]) ?? getLocale();
    void withLocale(locale, () => handle(req, res));
  });

  try {
    await new Promise<void>((done, fail) => {
      server.once("error", fail);
      server.listen(port, "127.0.0.1", () => {
        server.off("error", fail);
        done();
      });
    });
  } catch (error) {
    // The preview server is already running; left open, its watcher keeps the process alive with no dashboard.
    closed = true;
    configWatcher?.close();
    await preview.close().catch(() => {});
    if ((error as NodeJS.ErrnoException).code === "EADDRINUSE") {
      throw new Error(t().portInUse(port), { cause: error });
    }
    throw error;
  }
  server.on("error", (error) => console.error("[pottery] dashboard server error:", error));
  // Fill the caches while the browser is still opening, so the first state request is not a cold scan.
  setImmediate(() => void state().catch(() => undefined));

  return {
    url: `http://127.0.0.1:${port}`,
    get previewUrl() {
      return previewAddress;
    },
    async close() {
      closed = true;
      configWatcher?.close();
      clearTimeout(watchTimer);
      const done = new Promise<void>((resolve) => server.close(() => resolve()));
      // Open keep-alive connections would otherwise hold server.close() open.
      server.closeAllConnections();
      // A restart in progress finishes first, so the server it starts is the one closed here.
      await restarting;
      await Promise.all([previewRunning ? preview.close() : undefined, done]);
    },
  };
}

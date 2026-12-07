import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildTokens,
  componentStatus,
  fileHash,
  generateTokens,
  loadCheckEnvironment,
  loadConfig,
  mergeSeeds,
  previewCss,
  writeOverrides,
  writeSeeds,
  type SeedsPatch,
  readLock,
  readRegistryIndex,
  readRegistryItem,
  readTokenSource,
  runCheckWith,
  TOKEN_FILES,
  type Overrides,
  type ResolvedConfig,
} from "@pottery/core";
import { compactDiff, lineDiff } from "./diff.js";
import { listStories, PREVIEW_PATH, startPreviewServer } from "./preview.js";
import { allowedHosts, checkRequest, createSessionToken } from "./security.js";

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
  return (chunks.length ? JSON.parse(Buffer.concat(chunks).toString("utf8")) : {}) as T;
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

function mergeOverrides(current: Overrides, edits: Edits): Overrides {
  const next: Overrides = { ...current };
  for (const [path, value] of Object.entries(edits)) {
    if (value === null) delete next[path];
    else next[path] = value;
  }
  return next;
}

export async function startDashboard(options: DashboardOptions): Promise<DashboardServer> {
  const port = options.port ?? 4100;
  const token = createSessionToken();
  let config = await loadConfig(options.root);
  const origins = [...allowedHosts(port)].map((h) => `http://${h}`);
  const preview = await startPreviewServer(config, port + 1, origins);
  const previewAddress = preview.resolvedUrls?.local[0]?.replace(/\/$/, "") ?? `http://127.0.0.1:${port + 1}`;

  const overridesFile = () => join(config.systemDir, TOKEN_FILES.overrides);
  const seedsFile = () => join(config.systemDir, TOKEN_FILES.seeds);
  const readOr = (file: string, fallback: string) => (existsSync(file) ? readFileSync(file, "utf8") : fallback);

  /** Component catalog from the registry, with the spec text and the tokens each component reads. */
  const catalog = () => {
    try {
      const index = readRegistryIndex(config.components.registry);
      return index.items.map((item) => {
        const impl = item.implementations[config.components.primitives] ? config.components.primitives : Object.keys(item.implementations)[0];
        const built = readRegistryItem(config.components.registry, index.version, impl, item.name);
        const specFile = join(config.systemDir, "components", item.name, "spec.md");
        return {
          name: item.name,
          title: item.title,
          description: item.description,
          maturity: item.implementations[impl],
          exports: item.exports,
          tokens: built.meta.pottery.tokens,
          spec: existsSync(specFile) ? readFileSync(specFile, "utf8") : undefined,
        };
      });
    } catch {
      return [];
    }
  };

  /** How many project files reference each token, from the same analysis `check` runs. */
  const usage = async () => {
    const report = runCheckWith(await loadCheckEnvironment(config.root, config));
    const counts: Record<string, number> = {};
    for (const f of report.files) for (const t of f.tokens) counts[t] = (counts[t] ?? 0) + 1;
    return counts;
  };

  const state = async () => {
    const source = readTokenSource(config.systemDir);
    const set = generateTokens(source);
    const lock = readLock(config.root);
    return {
      catalog: catalog(),
      usage: await usage(),
      project: { root: config.root, name: config.root.split(/[\\/]/).pop() },
      system: { dir: config.systemDir },
      previewUrl: `${previewAddress}${PREVIEW_PATH}`,
      tokens: set,
      seeds: source.seeds,
      overrides: source.overrides,
      overridesHash: fileHash(overridesFile()),
      stories: listStories(config.root),
      components: lock ? componentStatus(config.root, lock).map((c) => ({ name: c.name, version: c.entry.version, maturity: c.entry.maturity, implementation: c.entry.implementation, modified: c.modified, missing: c.missing })) : [],
    };
  };

  const routes: Record<string, (req: IncomingMessage, url: URL) => Promise<unknown>> = {
    "GET /api/state": async () => state(),

    "POST /api/tokens/preview": async (req) => {
      const { edits = {}, seeds } = await readBody<{ edits?: Edits; seeds?: SeedsPatch }>(req);
      const source = readTokenSource(config.systemDir);
      const overrides = mergeOverrides(source.overrides, edits);
      const nextSeeds = mergeSeeds(source.seeds, seeds);
      const set = generateTokens({ ...source, seeds: nextSeeds, overrides });
      const diffs: { file: string; lines: ReturnType<typeof compactDiff> }[] = [];
      if (Object.keys(edits).length) {
        diffs.push({ file: TOKEN_FILES.overrides, lines: compactDiff(lineDiff(readOr(overridesFile(), "{}\n"), JSON.stringify(overrides, null, 2) + "\n")) });
      }
      if (seeds && Object.keys(seeds).length) {
        diffs.push({ file: TOKEN_FILES.seeds, lines: compactDiff(lineDiff(readOr(seedsFile(), ""), JSON.stringify(nextSeeds, null, 2) + "\n")) });
      }
      return {
        css: previewCss(set),
        tokens: set.semantic,
        contrast: set.contrast.filter((c) => !c.pass),
        diffs,
        generated: ["tokens/generated/primitive.json", "tokens/generated/semantic.json", "tokens/pottery.resolver.json", "dist/tokens.css"],
      };
    },

    "POST /api/tokens/apply": async (req) => {
      const { edits = {}, seeds, hash } = await readBody<{ edits?: Edits; seeds?: SeedsPatch; hash?: string }>(req);
      const source = readTokenSource(config.systemDir);
      const set = generateTokens({ ...source, seeds: mergeSeeds(source.seeds, seeds), overrides: mergeOverrides(source.overrides, edits) });
      const failures = set.contrast.filter((c) => !c.pass);
      if (failures.length) throw new HttpError(409, "대비 기준 미달 토큰이 있어 Apply하지 않았다", { contrast: failures });
      if (hash && fileHash(overridesFile()) !== hash) {
        throw new HttpError(409, "overrides.json이 편집 중에 바뀌었다. 최신 내용으로 다시 검토한다", { conflict: true });
      }
      const changed: string[] = [];
      if (seeds && Object.keys(seeds).length) {
        writeSeeds(config.systemDir, seeds);
        changed.push(TOKEN_FILES.seeds);
      }
      if (Object.keys(edits).length) {
        writeOverrides(config.systemDir, edits, hash);
        changed.push(TOKEN_FILES.overrides);
      }
      const result = buildTokens(config.systemDir);
      return { files: [...changed, ...result.files], overridesHash: fileHash(overridesFile()) };
    },

    "GET /api/drift": async () => runCheckWith(await loadCheckEnvironment(config.root, config)),

    "POST /api/drift/replace": async (req) => {
      const body = await readBody<{ file: string; line: number; column: number; from: string; to: string }>(req);
      const env = await loadCheckEnvironment(config.root, config);
      const scope = new Set(runCheckWith(env).files.map((f) => f.file));
      const abs = assertWritableSource(config, body.file, scope);
      const text = readFileSync(abs, "utf8");
      const eol = text.includes("\r\n") ? "\r\n" : "\n";
      const lines = text.split(/\r?\n/);
      const line = lines[body.line - 1];
      if (line === undefined) throw new HttpError(409, "줄을 찾을 수 없다. 파일이 바뀌었다");
      const at = line.indexOf(body.from, Math.max(0, body.column - 1)) >= 0 ? line.indexOf(body.from, Math.max(0, body.column - 1)) : line.indexOf(body.from);
      if (at < 0) throw new HttpError(409, `${body.from}이(가) ${body.line}번째 줄에 없다. 파일이 바뀌었다`);
      const before = text;
      lines[body.line - 1] = line.slice(0, at) + body.to + line.slice(at + body.from.length);
      const after = lines.join(eol);
      writeFileSync(abs, after);
      return { diff: compactDiff(lineDiff(before, after)), report: runCheckWith(env) };
    },
  };

  const server = createServer(async (req, res) => {
    const check = checkRequest(req, port, token);
    if (!check.ok) {
      res.writeHead(check.status, { "Content-Type": "text/plain" });
      res.end(check.reason);
      return;
    }
    const url = new URL(req.url ?? "/", `http://${req.headers.host}`);
    try {
      if (url.pathname.startsWith("/api/")) {
        const handler = routes[`${req.method} ${url.pathname}`];
        if (!handler) throw new HttpError(404, "Not found");
        config = await loadConfig(options.root);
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
      if (error instanceof HttpError) send(res, error.status, { error: error.message, ...((error.data as object) ?? {}) });
      else send(res, 500, { error: error instanceof Error ? error.message : String(error) });
    }
  });

  await new Promise<void>((done, fail) => {
    server.once("error", fail);
    server.listen(port, "127.0.0.1", done);
  });

  return {
    url: `http://127.0.0.1:${port}`,
    previewUrl: previewAddress,
    async close() {
      await preview.close();
      await new Promise<void>((done) => server.close(() => done()));
    },
  };
}

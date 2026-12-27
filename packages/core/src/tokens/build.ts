import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { stripBom } from "../util.js";
import { commitFileChanges } from "../file-changes.js";
import { renderTokensCss } from "./css.js";
import { generateTokens } from "./generate.js";
import { readTokenSource, sha256 } from "./source.js";
import type { TokenSet } from "./types.js";

export const GENERATED_FILES = {
  primitive: "tokens/generated/primitive.json",
  semantic: "tokens/generated/semantic.json",
  resolver: "tokens/pottery.resolver.json",
  css: "dist/tokens.css",
} as const;

export class HandEditedError extends Error {}

function nest(entries: [string, unknown][]): Record<string, unknown> {
  const root: Record<string, unknown> = {};
  for (const [path, leaf] of entries) {
    const parts = path.split(".");
    let node = root;
    for (const part of parts.slice(0, -1)) node = (node[part] ??= {}) as Record<string, unknown>;
    node[parts[parts.length - 1]] = leaf;
  }
  return root;
}

const jsonBody = (data: unknown) => JSON.stringify(data, null, 2);

/** Generated JSON carries `$generated.sha256` of its own body; CSS carries it in the banner comment. */
function renderGenerated(rel: string, data: unknown): string {
  if (rel.endsWith(".css")) {
    const body = data as string;
    return `/* pottery:generated sha256=${sha256(body)} */\n${body}`;
  }
  return jsonBody({ $generated: { by: "pottery", sha256: sha256(jsonBody(data)) }, ...(data as object) }) + "\n";
}

function isUntouched(raw: string, rel: string): boolean {
  // An editor that only added a BOM or converted line endings did not change the content.
  const text = stripBom(raw).replace(/\r\n/g, "\n");
  if (rel.endsWith(".css")) {
    const firstBreak = text.indexOf("\n");
    const header = /pottery:generated sha256=([0-9a-f]{64})/.exec(text.slice(0, firstBreak));
    return !header || sha256(text.slice(firstBreak + 1)) === header[1];
  }
  try {
    const { $generated, ...rest } = JSON.parse(text) as { $generated?: { sha256: string } };
    return !$generated || sha256(jsonBody(rest)) === $generated.sha256;
  } catch {
    return false;
  }
}

/** A generated file whose hash no longer matches was edited by hand; the build refuses to overwrite it. */
export function assertUntouched(systemDir: string, rel: string): void {
  const file = join(systemDir, rel);
  if (!existsSync(file)) return;
  checkGenerated(readFileSync(file, "utf8"), rel);
}

function checkGenerated(raw: string, rel: string) {
  if (!isUntouched(raw, rel)) {
    throw new HandEditedError(
      `${rel} was edited by hand. Generated files are overwritten on every build; edit tokens/seeds.json, overrides.json or definitions.json instead (or rerun with --force to discard the edit).`,
    );
  }
}

export interface BuildResult {
  set: TokenSet;
  files: string[];
  contrastFailures: TokenSet["contrast"];
}

export function buildTokens(systemDir: string, options: { force?: boolean } = {}): BuildResult {
  const set = generateTokens(readTokenSource(systemDir));
  const files = planTokenOutputs(systemDir, set, options);
  commitFileChanges(files);
  return { set, files: files.map(f => f.display), contrastFailures: set.contrast.filter((c) => !c.pass) };
}

/** The dashboard commits these outputs with their editable inputs, without storing generated diffs in history. */
export function planTokenOutputs(systemDir: string, set: TokenSet, options: { force?: boolean } = {}) {
  const primitive = nest(set.primitives.map((p) => [p.path, { $value: p.value }]));
  const semantic = nest(
    set.semantic.map((t) => [
      t.path,
      {
        $type: t.type,
        $value: t.light,
        ...(t.description ? { $description: t.description } : {}),
        ...(t.dark !== t.light || t.i18n
          ? { $extensions: { pottery: { ...(t.dark !== t.light ? { modes: { dark: t.dark } } : {}), ...(t.i18n ? { i18n: t.i18n } : {}) } } }
          : {}),
      },
    ]),
  );
  const resolver = {
    name: "pottery",
    version: "2025.10",
    sets: {
      primitive: { sources: [{ $ref: "generated/primitive.json" }] },
      semantic: { sources: [{ $ref: "generated/semantic.json" }] },
    },
    modifiers: {
      "color-scheme": { default: "light", contexts: { light: [], dark: [] } },
    },
    resolutionOrder: [{ $ref: "#/sets/primitive" }, { $ref: "#/sets/semantic" }, { $ref: "#/modifiers/color-scheme" }],
  };

  const outputs: [string, unknown][] = [
    [GENERATED_FILES.primitive, primitive],
    [GENERATED_FILES.semantic, semantic],
    [GENERATED_FILES.resolver, resolver],
    [GENERATED_FILES.css, renderTokensCss(set)],
  ];
  return outputs.map(([display, data]) => {
    const abs = join(systemDir, display);
    const before = existsSync(abs) ? readFileSync(abs, "utf8") : undefined;
    if (!options.force && before !== undefined) checkGenerated(before, display);
    return { display, abs, before, after: renderGenerated(display, data) };
  });
}

/** Exact stylesheet produced by the generator, including its provenance header. */
export function generatedCss(set: TokenSet) {
  return renderGenerated(GENERATED_FILES.css, renderTokensCss(set));
}

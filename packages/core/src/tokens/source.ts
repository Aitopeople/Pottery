import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { readJson, writeFileAtomic } from "../util.js";
import type { DefinitionGroup, Overrides, Seeds, SeedsPatch } from "./types.js";

export const TOKEN_FILES = {
  seeds: "tokens/seeds.json",
  definitions: "tokens/definitions.json",
  overrides: "tokens/overrides.json",
} as const;

export interface TokenSource {
  seeds: Seeds;
  definitions: DefinitionGroup;
  overrides: Overrides;
}

/** The dtcg-json source adapter: reads the three editable token files of a design system. */
export function readTokenSource(systemDir: string): TokenSource {
  const read = <T>(rel: string, fallback?: T): T => {
    const file = join(systemDir, rel);
    if (!existsSync(file)) {
      if (fallback !== undefined) return fallback;
      throw new Error(`Missing token source: ${file}`);
    }
    return readJson<T>(file);
  };
  return {
    seeds: read<Seeds>(TOKEN_FILES.seeds),
    definitions: read<DefinitionGroup>(TOKEN_FILES.definitions),
    overrides: read<Overrides>(TOKEN_FILES.overrides, {}),
  };
}

export function sha256(content: string | Buffer): string {
  return createHash("sha256").update(content).digest("hex");
}

/** Detect the indent of an existing JSON file so rewriting it keeps the same style. */
function detectIndent(text: string): string | number {
  const match = /^[ \t]+(?=")/m.exec(text);
  return match ? match[0] : 2;
}

/** Use the same formatting for the saved file and for a multi-file preview. */
export function formatJsonPreserving(existing: string | undefined, data: unknown): string {
  const indent = existing ? detectIndent(existing) : 2;
  const text = JSON.stringify(data, null, indent) + "\n";
  return existing?.includes("\r\n") ? text.replace(/\n/g, "\r\n") : text;
}

/**
 * Write JSON keeping key order and indentation, so a one-value change is a one-line diff.
 * Writes atomically: temp file, then rename. `expectedHash` guards against a file that
 * changed after the caller read it.
 */
export function writeJsonPreserving(file: string, data: unknown, expectedHash?: string): void {
  const existing = existsSync(file) ? readFileSync(file, "utf8") : undefined;
  if (expectedHash && existing !== undefined && sha256(existing) !== expectedHash) {
    throw new Error(`${file} changed since it was read. Reload and try again.`);
  }
  const text = formatJsonPreserving(existing, data);
  mkdirSync(dirname(file), { recursive: true });
  writeFileAtomic(file, text);
}

/** Apply a set of override edits (value `null` removes the override) to tokens/overrides.json. */
export function writeOverrides(
  systemDir: string,
  edits: Record<string, string | { light: string; dark: string } | null>,
  expectedHash?: string,
): Overrides {
  const file = join(systemDir, TOKEN_FILES.overrides);
  const current: Overrides = existsSync(file) ? readJson<Overrides>(file) : {};
  for (const [path, value] of Object.entries(edits)) {
    if (value === null) delete current[path];
    else current[path] = value;
  }
  writeJsonPreserving(file, current, expectedHash);
  return current;
}

export function fileHash(file: string): string | undefined {
  return existsSync(file) ? sha256(readFileSync(file)) : undefined;
}

/** Merge a partial seed edit into the current seeds, one level deep. */
export function mergeSeeds(base: Seeds, patch: SeedsPatch | undefined): Seeds {
  if (!patch) return base;
  const out = { ...base } as Record<string, unknown>;
  for (const [key, value] of Object.entries(patch)) {
    const current = out[key];
    out[key] = value && typeof value === "object" && current && typeof current === "object" && !Array.isArray(value) ? { ...current, ...value } : value;
  }
  return out as unknown as Seeds;
}

/** Write seed edits to tokens/seeds.json, keeping key order and indentation. */
export function writeSeeds(systemDir: string, patch: SeedsPatch, expectedHash?: string): Seeds {
  const file = join(systemDir, TOKEN_FILES.seeds);
  const next = mergeSeeds(readJson<Seeds>(file), patch);
  writeJsonPreserving(file, next, expectedHash);
  return next;
}

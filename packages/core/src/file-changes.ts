import { existsSync, mkdirSync, readFileSync, unlinkSync } from "node:fs";
import { dirname } from "node:path";
import { coreMessages } from "./i18n/index.js";
import { writeFileAtomic } from "./util.js";

export interface FileChange {
  abs: string;
  /** Undefined represents an absent file. An empty string represents an existing empty file. */
  before: string | undefined;
  after: string | undefined;
}

export class FileChangedError extends Error {
  constructor(readonly path: string) {
    super(coreMessages().files.changed(path));
  }
}

export class IncompleteRollbackError extends Error {
  constructor(readonly paths: string[], cause: unknown) {
    const reason = cause instanceof Error ? cause.message : String(cause);
    super(coreMessages().files.incomplete(reason, paths.join(", ")), { cause });
  }
}

function matches(abs: string, text: string | undefined) {
  return existsSync(abs) ? text !== undefined && readFileSync(abs, "utf8") === text : text === undefined;
}

function write(abs: string, text: string | undefined, expected: string | undefined, validate?: (path: string) => void) {
  const check = () => {
    validate?.(abs);
    if (!matches(abs, expected)) throw new FileChangedError(abs);
  };
  check();
  if (text === undefined) unlinkSync(abs);
  else {
    mkdirSync(dirname(abs), { recursive: true });
    writeFileAtomic(abs, text, { check, create: expected === undefined });
  }
}

/**
 * Apply already authorized paths and then synchronously persist a single lock or history record.
 * Unchanged inputs are guards. Rollback only touches bytes still owned by this attempt.
 * This is recovery from write failures, not a file lock or a journal for process crashes.
 */
export function commitFileChanges(files: readonly FileChange[], finish?: () => void, validate?: (path: string) => void) {
  const completed: FileChange[] = [];
  const seen = new Set<string>();
  const messages = coreMessages().files;
  try {
    for (const file of files) {
      const { abs, before, after } = file;
      if (seen.has(abs)) throw new Error(messages.duplicate(abs));
      seen.add(abs);
      if (before === after) continue;
      if (!matches(abs, before)) throw new FileChangedError(abs);
      write(abs, after, before, validate);
      completed.push(file);
    }
    for (const { abs, after } of files) {
      validate?.(abs);
      if (!matches(abs, after)) throw new FileChangedError(abs);
    }
    finish?.();
  } catch (error) {
    const failed: string[] = [];
    for (const { abs, before, after } of completed.reverse()) {
      try {
        if (matches(abs, after)) write(abs, before, after, validate);
        else failed.push(abs);
      } catch {
        failed.push(abs);
      }
    }
    if (failed.length) throw new IncompleteRollbackError(failed, error);
    throw error;
  }
}

/**
 * Change history for the dashboard: every write it makes (token Apply, inspect prop saves, Drift
 * replacements) is recorded with the files' content before and after, so the 변경사항 screen can show
 * the change and revert it. Kept in .pottery/cache/history.json: local to this checkout, not committed.
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { commitFileChanges, PAGE_THEMES_CSS, type FileChange } from "@ptry/core";
import { compactDiff, lineDiff, type DiffLine } from "./diff.js";
import { t } from "./messages.js";
import { diffable, samePath } from "./working.js";

export type ChangeKind = "tokens" | "props" | "drift" | "cleanup";

export interface ChangeDetail {
  label: string;
  from?: string;
  to?: string;
}

interface StoredFile {
  /** Shown path: project-relative, or `디자인 시스템/<path>` for files in the system dir. */
  display: string;
  abs: string;
  before: string;
  after: string;
  created?: boolean;
  archived?: boolean;
}

interface StoredEntry {
  id: string;
  at: string;
  kind: ChangeKind;
  title: string;
  details: ChangeDetail[];
  files: StoredFile[];
  /** Inspect source reference (`file:line:col` or `story:…`) the change belongs to. */
  src?: string;
  /** Story to preview the change in. */
  storyId?: string;
  /** Props as they were, to show the "before" state live in the preview. */
  beforeProps?: Record<string, string | number | boolean | null | Record<string, string | number>>;
  /** Token changes rebuild dist/tokens.css after a revert. */
  rebuild?: boolean;
  revertedAt?: string;
}

export interface ChangeEntry extends Omit<StoredEntry, "files"> {
  files: { display: string; diff: DiffLine[] }[];
  /** False once a file changed again after this write: reverting would overwrite newer work. */
  revertable: boolean;
}

const LIMIT = 100;

export class ChangeHistory {
  private entries: StoredEntry[] = [];
  private readonly file: string;
  private saved?: string;
  private unreadable = false;
  /** before/after never change once recorded, so each file diff is computed once per entry. */
  private readonly diffs = new Map<string, DiffLine[]>();

  constructor(root: string) {
    this.file = join(root, ".pottery", "cache", "history.json");
    try {
      if (existsSync(this.file)) {
        this.saved = readFileSync(this.file, "utf8");
        const entries = JSON.parse(this.saved);
        if (!Array.isArray(entries) || entries.some(e => !Array.isArray(e?.files))) throw Error(this.file);
        this.entries = entries;
      }
    } catch {
      this.unreadable = true;
    }
  }

  private save(entries: StoredEntry[]) {
    if (this.unreadable) throw new Error(t().history.unreadable);
    const after = JSON.stringify(entries);
    commitFileChanges([{ abs: this.file, before: this.saved, after }]);
    this.saved = after;
    this.entries = entries;
  }

  /** Keep generated outputs in the same write attempt, outside the editable diff history. */
  apply(entry: Omit<StoredEntry, "id" | "at">, generated: FileChange[] = []) {
    const files = entry.files.map(f => ({ abs: f.abs, before: f.created ? undefined : f.before, after: f.archived ? undefined : f.after }));
    let id: string | undefined;
    commitFileChanges([...files, ...generated], () => { id = this.record(entry).id; });
    return id;
  }

  record(entry: Omit<StoredEntry, "id" | "at">): StoredEntry {
    const files = entry.files.filter((f) => f.before !== f.after);
    const stored: StoredEntry = { ...entry, files, id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, at: new Date().toISOString() };
    if (!files.length) return stored;
    this.save([stored, ...this.entries].slice(0, LIMIT));
    return stored;
  }

  private current(f: StoredFile) {
    return existsSync(f.abs) ? readFileSync(f.abs, "utf8") : undefined;
  }

  list(): ChangeEntry[] {
    // Read each touched file once per call, not once per entry that touched it.
    const now = new Map<string, string | undefined>();
    const current = (f: StoredFile) => {
      if (!now.has(f.abs)) now.set(f.abs, this.current(f));
      return now.get(f.abs);
    };
    return this.entries.map(({ files, ...e }) => ({
      ...e,
      files: files.map((f, i) => ({ display: f.display, diff: this.diffOf(e.id, i, f) })),
      revertable: !e.revertedAt && files.every((f) => current(f) === (f.archived ? undefined : f.after)),
    }));
  }

  private diffOf(id: string, index: number, f: StoredFile): DiffLine[] {
    const key = `${id}#${index}`;
    let diff = this.diffs.get(key);
    if (!diff) this.diffs.set(key, (diff = diffable(f.before, f.after) ? compactDiff(lineDiff(f.before, f.after)) : []));
    return diff;
  }

  /** Whether any recorded write touched this file (a cheap check before reading it and asking git). */
  touches(abs: string): boolean {
    return this.entries.some((e) => !e.revertedAt && e.files.some((f) => samePath(f.abs, abs)));
  }

  get(id: string): StoredEntry | undefined {
    return this.entries.find((e) => e.id === id);
  }

  latest(kind: ChangeKind): StoredEntry | undefined {
    return this.entries.find((e) => e.kind === kind && !e.revertedAt);
  }

  /**
   * Whether the dashboard's own writes account for a file's whole uncommitted change: walking back
   * from the current content through each recorded write must land exactly on the HEAD version.
   */
  explains(abs: string, current: string, head: string | undefined): boolean {
    if (head === undefined) return false;
    // git show prints the blob (LF); a CRLF checkout must still match.
    const lf = (t: string) => t.replace(/\r\n/g, "\n");
    const target = lf(head);
    let content = lf(current);
    for (const e of this.entries) {
      if (e.revertedAt) continue;
      const f = e.files.find((x) => samePath(x.abs, abs));
      if (!f) continue;
      if (lf(f.after) !== content) return false;
      content = lf(f.before);
      if (content === target) return true;
    }
    return false;
  }

  /** Write the files back as they were. Refused when any of them changed after this write. */
  revert(id: string, allowed: (abs: string) => boolean, regenerate?: (entry: StoredEntry) => FileChange[]): StoredEntry {
    const e = this.get(id);
    if (!e) throw new Error(t().history.notFound);
    if (e.revertedAt) throw new Error(t().history.alreadyReverted);
    // history.json is a plain file; never write outside the project or the design system on its say-so.
    const outside = e.files.find((f) => !allowed(f.abs));
    if (outside) throw new Error(t().history.outsideProject(outside.display));
    const moved = e.files.find((f) => this.current(f) !== (f.archived ? undefined : f.after));
    if (moved) throw new Error(t().history.changedSince(moved.display));
    // Undo imports before removing their targets. A locked file must leave the entry retryable.
    const restored = [...e.files].reverse().map(f => {
      const remove = f.created && !f.before && (["pottery/theme.css", "pottery/theme.json", PAGE_THEMES_CSS].includes(f.display) ||
        (e.kind === "cleanup" && /^\.pottery\/archive\/[a-f0-9]{64}\.txt$/.test(f.display))) &&
        samePath(f.abs, join(dirname(this.file), "../..", f.display));
      return { abs: f.abs, before: f.archived ? undefined : f.after, after: remove ? undefined : f.before };
    });
    const next = { ...e, revertedAt: new Date().toISOString() };
    const generated = e.rebuild && regenerate ? regenerate(e) : [];
    commitFileChanges([...restored, ...generated], () => this.save(this.entries.map(entry => entry === e ? next : entry)));
    return next;
  }
}

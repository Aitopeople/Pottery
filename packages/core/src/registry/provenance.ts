import { sha256 } from "../tokens/source.js";

/**
 * The provenance line `pottery add` writes at the top of every file it installs for a page template
 * (templates/README.md, "Installed files"):
 *
 *   // pottery: list-page@0.2.0 base-ui sha256:3f9a1c2b7d4e (edit freely; pottery.lock compares against this)
 *
 * The hash is the first 12 hex characters of the sha256 of the file as installed without this line;
 * pottery.lock records the whole sha256 of the same text, so `modified` and the next add compare the
 * file's body against it, and editing or removing the line alone changes nothing.
 */

/** Files a `//` line comment can open. */
const COMMENTABLE = /\.(tsx|ts|jsx|js|mjs|cjs|mts|cts)$/;
const LINE = /^\/\/ pottery: (\S+)@(\S+) (\S+) sha256:([0-9a-f]{12})\b[^\n]*\n/;

export interface Provenance {
  name: string;
  version: string;
  implementation: string;
  /** The first 12 hex characters of the body's sha256. */
  hash: string;
}

export const canCarryProvenance = (file: string) => COMMENTABLE.test(file);

export function provenanceLine(p: Provenance): string {
  return `// pottery: ${p.name}@${p.version} ${p.implementation} sha256:${p.hash} (edit freely; pottery.lock compares against this)`;
}

/** The body with the provenance line put on top, and the body's full hash for pottery.lock. */
export function withProvenance(body: string, item: Omit<Provenance, "hash">): { content: string; hash: string } {
  const hash = sha256(body);
  return { content: `${provenanceLine({ ...item, hash: hash.slice(0, 12) })}\n${body}`, hash };
}

/** The provenance a file starts with, if any. */
export function readProvenance(content: string): Provenance | undefined {
  const m = LINE.exec(content.replace(/\r\n/g, "\n"));
  return m ? { name: m[1], version: m[2], implementation: m[3], hash: m[4] } : undefined;
}

/** The file without its provenance line: what pottery.lock's hash is of. A file without one is returned as it is. */
export function stripProvenance(content: string): string {
  return content.replace(LINE, "");
}

/** The hash pottery.lock compares a file's current content with (line endings normalised, provenance left out). */
export function lockHash(content: string): string {
  return sha256(stripProvenance(content.replace(/\r\n/g, "\n")));
}

/**
 * The first line of each file `pottery add <from> --as <name>` writes: the copy's own name and the catalog
 * effect or component it started from. It is not a provenance line (the file is not in pottery.lock, and add
 * and update never touch it), so `readProvenance` does not read it. Drift reads it: a file that starts with
 * this line is the product's own code, not the design system's.
 *
 *   // pottery: film-grain started as a copy of grain@0.3.0 base-ui (your own effect now; pottery add leaves it alone)
 *   // pottery: status-button started as a copy of button@0.3.0 base-ui (your own component now; pottery add leaves it alone)
 */
export interface CopyProvenance {
  name: string;
  from: string;
  version: string;
  implementation: string;
}

const COPY_LINE = /^\/\/ pottery: (\S+) started as a copy of (\S+)@(\S+) (\S+)[^\n]*\n/;

export function copyLine(c: CopyProvenance, kind: "effect" | "component" = "effect"): string {
  return `// pottery: ${c.name} started as a copy of ${c.from}@${c.version} ${c.implementation} (your own ${kind} now; pottery add leaves it alone)`;
}

/** Where a copied effect's or component's file started, if it has the line. */
export function readCopyProvenance(content: string): CopyProvenance | undefined {
  const m = COPY_LINE.exec(content.replace(/\r\n/g, "\n"));
  return m ? { name: m[1], from: m[2], version: m[3], implementation: m[4] } : undefined;
}

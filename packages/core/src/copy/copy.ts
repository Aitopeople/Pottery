import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * The design system's voice: how its products write Korean, and words they do not use. It lives with the
 * design system (copy.json), like tokens, and a product can override it in pottery.config.ts. Agents read
 * it through `pottery info`; Drift checks product strings against it.
 */

export interface CopyKo {
  /** Speech level for every UI string: 해요체 (default) or 합니다체. */
  register: "haeyo" | "hapnida";
  /** Allow 합니다체 for automatic notices that need care (a warning before something irreversible). */
  formalForWarnings: boolean;
  /** Status values: "standard" spells 예약 중 as the dictionary does, "closed" writes 예약중. */
  statusSpacing: "standard" | "closed";
  /** Mark between the ends of a range: "~" in standard Korean, or "-". */
  rangeMark: string;
}

export interface CopyTerm {
  /** Text to find, case-insensitive. Either `find` or `pattern`. */
  find?: string;
  /** A regular expression (source) instead of literal text. */
  pattern?: string;
  /** What to write instead, or how to rewrite it. */
  use: string;
  /** Why, in both languages. */
  why: { en: string; ko: string };
}

export interface CopyFile {
  ko?: Partial<CopyKo>;
  terms?: CopyTerm[];
}

export interface CopyRules {
  projectRegister?: boolean;
  ko: CopyKo;
  terms: (CopyTerm & { regex: RegExp })[];
  /** Where the rules came from: the design system's copy.json, or Pottery's defaults. */
  source: "system" | "default";
}

export const DEFAULT_COPY_KO: CopyKo = { register: "haeyo", formalForWarnings: false, statusSpacing: "standard", rangeMark: "~" };

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function compile(term: CopyTerm): RegExp {
  return new RegExp(term.pattern ?? escape(term.find ?? ""), "iu");
}

/** The design system's copy.json, with the product's `copy` from pottery.config.ts on top. */
export function resolveCopy(file: CopyFile | undefined, override: CopyFile = {}, source: CopyRules["source"] = file ? "system" : "default"): CopyRules {
  const terms = [...(file?.terms ?? []), ...(override.terms ?? [])].filter((t) => t.find || t.pattern);
  return { projectRegister: override.ko?.register !== undefined, ko: { ...DEFAULT_COPY_KO, ...file?.ko, ...override.ko }, terms: terms.map((t) => ({ ...t, regex: compile(t) })), source };
}

export function loadCopyRules(systemDir: string, override?: CopyFile): CopyRules {
  const file = join(systemDir, "copy.json");
  return existsSync(file) ? resolveCopy(JSON.parse(readFileSync(file, "utf8")) as CopyFile, override, "system") : resolveCopy(undefined, override, "default");
}

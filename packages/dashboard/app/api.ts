import type { CheckReport, ContrastResult, PrimitiveToken, ResolvedToken, Seeds } from "@pottery/core";

export type { CheckReport, ContrastResult, Finding, Candidate, ResolvedToken } from "@pottery/core";

export interface DiffLine {
  type: " " | "+" | "-";
  text: string;
  line: number;
}

export interface StoryEntry {
  id: string;
  file: string;
  title: string;
  name: string;
}

export interface ComponentState {
  name: string;
  version: string;
  maturity?: string;
  implementation: string;
  modified: string[];
  missing: string[];
}

export interface CatalogItem {
  name: string;
  title: string;
  description: string;
  maturity: string;
  exports: string[];
  tokens: string[];
  spec?: string;
}

export interface StoryArg {
  key: string;
  type: "boolean" | "select" | "number" | "text" | "readonly";
  value: unknown;
  options?: string[];
}

export interface StoryInfo {
  id: string;
  hasRender: boolean;
  args: StoryArg[];
}

export interface DashboardState {
  catalog: CatalogItem[];
  /** Token path → number of project files that reference it. */
  usage: Record<string, number>;
  project: { root: string; name: string };
  system: { dir: string };
  previewUrl: string;
  tokens: { semantic: ResolvedToken[]; primitives: PrimitiveToken[]; contrast: ContrastResult[] };
  seeds: Seeds;
  overrides: Record<string, unknown>;
  overridesHash?: string;
  stories: StoryEntry[];
  components: ComponentState[];
}

export type Edits = Record<string, string | { light: string; dark: string } | null>;

export interface PreviewResult {
  css: string;
  tokens: ResolvedToken[];
  contrast: ContrastResult[];
  diffs: { file: string; lines: DiffLine[] }[];
  generated: string[];
}

export type SeedsPatch = Partial<{
  color: Partial<Record<string, string | { hue: number; chroma: number }>>;
  font: Partial<{ sans: string; mono: string }>;
  type: Partial<{ base: number; ratio: number }>;
  space: Partial<{ unit: number }>;
  shape: Partial<{ radius: "square" | "medium" | "round" }>;
  density: "regular" | "compact";
}>;

const token = document.querySelector<HTMLMetaElement>('meta[name="pottery-token"]')?.content ?? "";

export class ApiError extends Error {
  constructor(message: string, public data: Record<string, unknown>) {
    super(message);
  }
}

async function call<T>(method: "GET" | "POST", path: string, body?: unknown): Promise<T> {
  const res = await fetch(path, {
    method,
    headers: { "x-pottery-token": token, ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = (await res.json()) as Record<string, unknown>;
  if (!res.ok) throw new ApiError(String(data.error ?? res.statusText), data);
  return data as T;
}

export const api = {
  state: () => call<DashboardState>("GET", "/api/state"),
  previewTokens: (edits: Edits, seeds: SeedsPatch) => call<PreviewResult>("POST", "/api/tokens/preview", { edits, seeds }),
  applyTokens: (edits: Edits, seeds: SeedsPatch, hash?: string) => call<{ files: string[]; overridesHash?: string }>("POST", "/api/tokens/apply", { edits, seeds, hash }),
  drift: () => call<CheckReport>("GET", "/api/drift"),
  replace: (body: { file: string; line: number; column: number; from: string; to: string }) =>
    call<{ diff: DiffLine[]; report: CheckReport }>("POST", "/api/drift/replace", body),
};

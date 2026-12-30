import type { ComponentReport, CheckReport, ContrastResult, PrimitiveToken, ResolvedToken, ReviewRecord, Seeds } from "@ptry/core";
import { currentLocale } from "./i18n.tsx";
import type { CheckView, ReviewDecision } from "../server/check-view.ts";

export type { CheckReport, ContrastResult, Finding, Candidate, ResolvedToken, JsxAttribute, PropSchema, PropValue } from "@ptry/core";
import type { Finding, JsxAttribute, PropSchema, PropValue } from "@ptry/core";

export interface VerificationIssue {
  change?: "new" | "regression" | "existing" | "unknown";
  comparedAt?: string;
  target: string;
  condition: string;
  engine: string;
  lang: string;
  width: number;
  height?: number;
  scale: number;
  scheme: "light" | "dark";
  kind: string;
  rule?: string;
  severity: "error" | "warn";
  observation: boolean;
  message: string;
  nodes?: string[];
}

export type VerificationView = Record<"zoom" | "reflow" | "stress" | "standard", {
  caseId?: string;
  at: string; targets: number; runs: number; reused: number; issues: VerificationIssue[];
} | null>;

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
  examples?: "omitted";
  name: string;
  version: string;
  maturity?: string;
  implementation: string;
  modified: string[];
  missing: string[];
}

export interface CatalogItem {
  previews?: string[];
  roles?: import("@ptry/core").ComponentRole[];
  contract?: import("@ptry/core").ComponentContract;
  features?: Record<string, import("@ptry/core").RegistryFeature>;
  installedFeatures?: string[];
  previewGroups?: import("@ptry/core").PreviewGroup[];
  checks?: Record<string, CheckView>;
  sourceRuns?: Record<string, { at: string; result: "passed" | "failed" | "missing" }>;
  keyboard?: Record<string, { at: string; runs: { target: string; condition: string; errors: number; reused: boolean }[] }>;
  specLocale?: string;
  name: string;
  title: string;
  description: string;
  maturity: string;
  exports: string[];
  tokens: string[];
  spec?: string;
  /** The recorded design review (MATURITY.md). Absent on a beta or stable component: review pending. */
  designReview?: ReviewRecord;
}

export interface StoryArg {
  key: string;
  type: "boolean" | "select" | "number" | "text" | "readonly";
  value: unknown;
  initial?: unknown;
  min?: number;
  max?: number;
  step?: number;
  options?: string[];
}

export interface StoryInfo {
  id: string;
  hasRender: boolean;
  editableStory?: string;
  args: StoryArg[];
  /** Steps in the story's flow, which `pottery verify` plays; 0 when it has none (or the preview predates flows). */
  flowSteps: number;
}

export interface DashboardState {
  discovery?: import("@ptry/core").DiscoveryGuide;
  catalog: CatalogItem[];
  /** Token path → number of project files that reference it. */
  usage: Record<string, number>;
  references?: { file: string; tokens: string[]; components: string[] }[];
  project: { root: string; name: string };
  system: { dir: string };
  previewUrl: string;
  tokens: { semantic: ResolvedToken[]; primitives: PrimitiveToken[]; contrast: ContrastResult[] };
  seeds: Seeds;
  overrides: Record<string, unknown>;
  overridesHash?: string;
  stories: StoryEntry[];
  components: ComponentState[];
  /** pottery.config.ts failed to load (the previous settings stay in use) or the preview could not restart. */
  configError?: string;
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

/** A prop value as the preview reports it: primitives as-is, everything else summarized. */
export type LiveValue = PropValue | { kind: "undefined" | "function" | "node" | "object" } | { kind: "array"; length: number };

/** A usage selected in inspect mode, as the preview iframe describes it. */
export interface Selection {
  chart?: {
    series: { label: string; unit?: string; color: string }[];
    position?: string; actual?: string; axis?: string; missing?: string; values: boolean;
  };
  icons?: { name: string; source: string; size: string; count: number }[];
  layout?: { verticalSpace?: string; horizontalSpace?: string; width: string; minWidth?: string; maxWidth?: string; plannedColumns?: string; columns?: string; visibleColumns?: string; repeat?: string; insetStart?: string; insetEnd?: string; basis?: string; justifyItems?: string; rowGap?: string; columnGap?: string; height: string; display: string; gap: string; padding: string; margin: string; alignItems: string; justifyContent: string; textAlign: string };
  /** `src/pages/a.tsx:12:5` or `story:<file>::<Story>`. */
  src: string;
  module?: string;
  component: string;
  props: Record<string, LiveValue>;
  /** How many rendered elements come from this same source location. */
  instances: number;
}

export interface InspectResult {
  revision: string;
  ref: { kind: "jsx"; file: string; line: number; column: number } | { kind: "story"; file: string; story: string };
  element: { name: string; line?: number; endLine?: number; attributes: JsxAttribute[] };
  schema: PropSchema[];
  findings: Finding[];
}

export interface ChangeEntry {
  id: string;
  at: string;
  kind: "tokens" | "props" | "drift" | "cleanup";
  title: string;
  details: { label: string; from?: string; to?: string }[];
  files: { display: string; diff: DiffLine[] }[];
  src?: string;
  storyId?: string;
  beforeProps?: Record<string, PropValue | Record<string, string | number>>;
  revertedAt?: string;
  revertable: boolean;
}

/** An uncommitted file the dashboard did not write: edited in an editor or by another tool. */
export interface WorkingChange {
  /** Path relative to the git root; the key for its diff. */
  rel: string;
  display: string;
  status: "modified" | "added" | "deleted" | "untracked" | "renamed";
  /** Project-relative path, when the file is in the project (not the design system). */
  projectPath?: string;
  storyId?: string;
}

/** Requests that write files; the 변경사항 badge refreshes after each. */
const WRITES = new Set(["/api/components/apply", "/api/tokens/apply", "/api/source/props", "/api/source/undo", "/api/drift/replace", "/api/changes/revert"]);
export const CHANGED_EVENT = "pottery:changed";

const token = document.querySelector<HTMLMetaElement>('meta[name="pottery-token"]')?.content ?? "";

export class ApiError extends Error {
  constructor(message: string, public data: Record<string, unknown>) {
    super(message);
  }
}

async function call<T>(method: "GET" | "POST", path: string, body?: unknown, signal?: AbortSignal): Promise<T> {
  const res = await fetch(path, {
    method,
    // The server answers in this language: Drift findings, errors, generated labels.
    headers: { "x-pottery-token": token, "x-pottery-lang": currentLocale(), ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    signal,
  });
  const data = (await res.json()) as Record<string, unknown>;
  if (!res.ok) throw new ApiError(String(data.error ?? res.statusText), data);
  if (method === "POST" && WRITES.has(path)) window.dispatchEvent(new Event(CHANGED_EVENT));
  return data as T;
}

export const api = {
  reviewComponents: (signal?: AbortSignal) => call<ComponentReport>("GET", "/api/components/review", undefined, signal),
  keepComponent: (id: string, keep: boolean) => call<string[]>("POST", "/api/components/keep", { id, keep }),
  compareComponents: (id: string, other: string) => call<DiffLine[]>("POST", "/api/components/compare", { id, other }),
  previewCleanup: (id: string | string[]) => call<{ diff: DiffLine[]; diffs: { file: string; lines: DiffLine[] }[]; archive?: string }>("POST", "/api/components/preview", { id }),
  applyCleanup: (id: string | string[]) => call<{ file: string }>("POST", "/api/components/apply", { id }),
  state: () => call<DashboardState>("GET", "/api/state"),
  previewTokens: (edits: Edits, seeds: SeedsPatch, signal?: AbortSignal) => call<PreviewResult>("POST", "/api/tokens/preview", { edits, seeds }, signal),
  applyTokens: (edits: Edits, seeds: SeedsPatch, hash?: string) => call<{ files: string[]; overridesHash?: string }>("POST", "/api/tokens/apply", { edits, seeds, hash }),
  verification: () => call<VerificationView>("GET", "/api/verification"),
  recordReview: (decision: ReviewDecision) => call<{ ok: true }>("POST", "/api/verification/review", decision),
  drift: () => call<CheckReport>("GET", "/api/drift"),
  keepStyles: (ids: string[], keep: boolean) => call<{ ok: boolean }>("POST", "/api/drift/keep", { ids, keep }),
  reuseToken: (token: string, locations: string[], revision?: string) =>
    call<{ revision: string; diffs: { file: string; lines: DiffLine[] }[] }>("POST", "/api/drift/reuse", { token, locations, revision }),
  replace: (body: { file: string; line: number; column: number; from: string; to: string }) =>
    call<{ diff: DiffLine[]; report: CheckReport }>("POST", "/api/drift/replace", body),
  inspect: (body: { src: string; component?: string; module?: string }) => call<InspectResult>("POST", "/api/source/inspect", body),
  saveProps: (body: { revision: string; src: string; name: string; module?: string; props: Record<string, PropValue> }) => call<{ file: string; changeId?: string; diff: DiffLine[] }>("POST", "/api/source/props", body),
  undoSource: (id: string) => call<{ file: string }>("POST", "/api/source/undo", { id }),
  recovery: () => call<{ recovery: import("@ptry/core").InstallRecovery | null }>("GET", "/api/installation"),
  installPlan: (name: string) => call<{
    version: string; mode: string; revision: string; review: { file: string }[];
    items: { name: string; paths: string[][]; hold?: string; blocker?: { file: string; dependency?: string };
      files: { file: string; action: import("@ptry/core").InstallFile["action"]; local?: string; base?: string; callers?: string[] }[] }[];
  }>("GET", "/api/installation?name=" + encodeURIComponent(name)),
  changes: () => call<{ entries: ChangeEntry[]; working: { available: boolean; files: WorkingChange[] } }>("GET", "/api/changes"),
  workingDiff: (rel: string) => call<{ diff?: DiffLine[]; skipped?: "binary" | "large" }>("GET", `/api/changes/working-diff?rel=${encodeURIComponent(rel)}`),
  revertChange: (id: string) => call<{ id: string }>("POST", "/api/changes/revert", { id }),
  beforeCss: (id: string) => call<{ css: string }>("GET", `/api/changes/before-css?id=${encodeURIComponent(id)}`),
};

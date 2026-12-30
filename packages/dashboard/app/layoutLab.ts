/** Only reproducible display conditions travel in links. Keep drafts, findings and selectors local. */
export interface LabSettings {
  width: number;
  height: number;
  large: boolean;
  rtl: boolean;
  compact: boolean;
  lang: "en" | "ko" | "pseudo";
}

export interface LayoutIssue {
  rule: string;
  severity: "error" | "warn";
  message: string;
  nodes: string[];
  boxes: { x: number; y: number; width: number; height: number }[];
}

export const buttonKinds = ["primary", "secondary", "soft", "text", "ghost", "danger", "custom", "unstyled", "unknown"] as const;
export interface ButtonSummary {
  groups: { variant: typeof buttonKinds[number]; total: number; rows: number }[];
  bordered: number;
  rowBorders: number;
  icons: number;
  pressed: number;
  expanded: number;
  busy: number;
  disabled: number;
}

function validButtons(s: ButtonSummary) {
  if (!s || !Array.isArray(s.groups) || s.groups.length > buttonKinds.length) return false;
  const kinds = new Set<string>();
  let total = 0, rows = 0;
  for (const group of s.groups) {
    if (!group || !buttonKinds.includes(group.variant) || kinds.has(group.variant) ||
      !Number.isSafeInteger(group.total) || group.total < 1 ||
      !Number.isSafeInteger(group.rows) || group.rows < 0 || group.rows > group.total) return false;
    kinds.add(group.variant);
    total += group.total;
    rows += group.rows;
  }
  return Number.isSafeInteger(total) && [s.bordered, s.rowBorders, s.icons, s.pressed, s.expanded, s.busy, s.disabled]
    .every(n => Number.isSafeInteger(n) && n >= 0 && n <= total) &&
    s.rowBorders <= Math.min(s.bordered, rows) && s.bordered - s.rowBorders <= total - rows;
}

const areas = ["header", "footer", "aside", "nav", "section", "group", "tree", "other"] as const;
type Area = typeof areas[number];
export interface CompositionSummary {
  partial: boolean;
  regions: { area: Area; width: number; height: number; row: number | null; column: number | null }[];
  icons: {
    area: Area; size: number; target: number; count: number;
    surface?: number | null; gap?: number | null; matched?: number | null;
    source?: "lucide" | "custom" | "other"; scale?: boolean | null;
  }[];
}

function validComposition(s: CompositionSummary) {
  const px = (n: number) => Number.isSafeInteger(n) && n >= 0;
  return !!s && typeof s.partial === "boolean" &&
    Array.isArray(s.regions) && s.regions.length <= 16 &&
    s.regions.every(r => r && areas.includes(r.area) && px(r.width) && px(r.height) &&
      (r.row === null || px(r.row)) && (r.column === null || px(r.column))) &&
    Array.isArray(s.icons) && s.icons.length <= 16 &&
    s.icons.every(i => i && areas.includes(i.area) && px(i.size) && px(i.target) && px(i.count) && i.count > 0 &&
      (i.surface == null || px(i.surface)) && (i.gap == null || Number.isSafeInteger(i.gap)) &&
      (i.matched == null || px(i.matched) && i.matched <= 5) &&
      (i.source === undefined || ["lucide", "custom", "other"].includes(i.source)) &&
      (i.scale == null || typeof i.scale === "boolean"));
}

export interface LayoutReport {
  composition?: CompositionSummary;
  buttons?: ButtonSummary;
  boundaries?: { partial: boolean; items: { container: boolean; boundary: number; measured: number; before: number }[] };
  id: string;
  revision: string;
  issues: LayoutIssue[];
  guides: { x: number; y: number; width: number; height: number; kind: "column" | "row" | "scroll" }[];
  count: number;
  failed: boolean;
  width: number;
  height: number;
}

export const limits = { width: [240, 2560], height: [180, 2160] } as const;
export type LabScheme = "dark" | "light";

export function labLink(location: Pick<Location, "origin" | "pathname" | "hash">, story: string, lab: LabSettings, scheme: LabScheme) {
  const screen = story.startsWith("page:") || location.hash.startsWith("#pages/") ? "pages" : "components";
  const settings = [lab.width, lab.height, lab.large ? 200 : 100, lab.lang, lab.rtl ? "rtl" : "ltr",
    lab.compact ? "compact" : "project", scheme].join(".");
  return `${location.origin}${location.pathname}#${screen}/${encodeURIComponent(story)}?view=${settings}`;
}

export function linkedLab(hash: string, story: string): { lab: LabSettings; scheme: LabScheme } | undefined {
  const [route, query] = hash.split("?");
  if (!story || !["#components/", "#pages/"].some(prefix => route === prefix + encodeURIComponent(story))) return;
  const parts = new URLSearchParams(query).get("view")?.split(".");
  if (!parts || parts.length !== 7) return;
  const [w, h, scale, lang, direction, density, scheme] = parts;
  const width = Number(w), height = Number(h);
  if (!/^\d+$/.test(w) || !/^\d+$/.test(h) || width < limits.width[0] || width > limits.width[1]
    || height < limits.height[0] || height > limits.height[1] || !["100", "200"].includes(scale)
    || (lang !== "ko" && lang !== "pseudo" && lang !== "en") || !["ltr", "rtl"].includes(direction)
    || !["project", "compact"].includes(density) || (scheme !== "light" && scheme !== "dark")) return;
  return { lab: { width, height, large: scale === "200", rtl: direction === "rtl", compact: density === "compact", lang }, scheme };
}

/** Reject stale/out-of-frame data and malformed geometry before rendering in the editor. */
export function validReport(data: unknown, id: string, revision: string): data is LayoutReport {
  if (!data || typeof data !== "object") return false;
  const r = data as LayoutReport;
  if (r.composition !== undefined && !validComposition(r.composition)) return false;
  if (r.buttons !== undefined && !validButtons(r.buttons)) return false;
  const b = r.boundaries;
  if (b !== undefined && (!b || typeof b.partial !== "boolean" || !Array.isArray(b.items) || b.items.length > 24 ||
    !b.items.every(i => i && typeof i.container === "boolean" && Number.isFinite(i.boundary) && Number.isFinite(i.measured)
      && Number.isInteger(i.before) && i.before >= limits.width[0] && i.before < limits.width[1]))) return false;
  return r.id === id && r.revision === revision && typeof r.failed === "boolean" && Number.isInteger(r.count)
    && Number.isInteger(r.width) && Number.isInteger(r.height) && r.width > 0 && r.height > 0
    && Array.isArray(r.guides) && r.guides.length <= 128
    && r.guides.every(b => b && ["row", "column", "scroll"].includes(b.kind) && [b.x, b.y, b.width, b.height].every(Number.isFinite))
    && Array.isArray(r.issues) && r.count >= 0 && r.issues.length === Math.min(30, r.count)
    && r.issues.every(i => i && typeof i.message === "string" && typeof i.rule === "string"
      && (i.severity === "warn" || i.severity === "error")
      && Array.isArray(i.nodes) && i.nodes.every(s => typeof s === "string")
      && Array.isArray(i.boxes) && i.boxes.every(b => b && [b.x, b.y, b.width, b.height].every(Number.isFinite)));
}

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

export interface LayoutReport {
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

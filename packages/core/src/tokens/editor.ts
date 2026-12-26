import type { ModeValue, TokenDefinition } from "./types.js";

type Role = "layout" | "space" | "radius" | "control" | "icon" | "touch" | "geometry";
export interface EditorOptions {
  role?: Role;
  /** Additional semantic paths, e.g. vertical padding following horizontal padding. */
  allow?: string[];
  range?: [number, number?];
}
export interface TokenEditorRule {
  kind: "value" | "reference" | "preview" | "internal";
  scope: "shared" | "mode" | "shadow-color";
  role?: Role;
  range?: [number, number?];
  reason?: "layer" | "build" | "derived" | "unsupported";
  targets?: string[];
  /** Active definition before local overrides, including the current density. */
  original: ModeValue;
}

const controls = new Set(["component.table-head.height", "component.calendar.cell-size", "component.number-field.button-width"]);
const geometry: Record<string, [number, number]> = {
  "component.checkbox.size": [16, 32],
  "component.switch.thumb-size": [16, 28],
  "component.slider.thumb-size": [16, 28],
  "component.slider.track-height": [2, 12],
  "component.tabs-list.indicator": [1, 6],
  "component.number-field.input-width": [48, 240],
};

function roleOf(path: string): Role | undefined {
  if (path.startsWith("spacing.control-") || controls.has(path)) return "control";
  if (path.startsWith("spacing.icon-")) return "icon";
  if (path === "spacing.touch") return "touch";
  if (path.startsWith("radius.") || path.endsWith(".radius")) return "radius";
  if (Object.hasOwn(geometry, path)) return "geometry";
  if (path.startsWith("layout.")) return "layout";
  if (path.startsWith("spacing.") || /^component\.[^.]+\.(?:.*gap|padding.*)$/.test(path)) return "space";
}

const editable = new Set(["color", "spacing", "layout", "container", "radius", "text", "font-weight",
  "shadow", "font", "tracking", "transition-duration", "ease", "motion"]);

/** Resolve once at generation. Consumers do not infer choices from labels or resolved px values. */
export function tokenEditors(defs: Map<string, TokenDefinition>, compact: boolean) {
  const rules = new Map<string, TokenEditorRule>();
  for (const [path, def] of defs) {
    const ns = path.split(".")[0];
    const ext = def.$extensions?.pottery;
    const role = ext?.editor?.role ?? roleOf(path);
    const rule: TokenEditorRule = {
      original: compact ? ext?.compact ?? def.$value : def.$value,
      scope: def.$type === "color" ? "mode" : def.$type === "shadow" ? "shadow-color" : "shared",
      kind: "value", role,
    };
    if (def.$type === "dimension") rule.range = ext?.editor?.range ?? geometry[path] ??
      [role === "control" || role === "touch" ? 24 : /^(text|breakpoint|container)$/.test(ns) ? 1 : 0];
    if (ns === "layer" || ns === "breakpoint") {
      rule.kind = "preview";
      rule.reason = ns === "layer" ? "layer" : "build";
    } else if (ns === "default" || ns === "animate") {
      rule.kind = "internal";
      rule.reason = "derived";
    } else if (ns === "component" && ["space", "radius", "control"].includes(role ?? "")) {
      rule.kind = "reference";
    } else if (!editable.has(ns) && !(ns === "component" && role === "geometry")) {
      rule.kind = "preview";
      rule.reason = "unsupported";
    }
    rules.set(path, rule);
  }
  for (const [path, rule] of rules) {
    if (rule.kind !== "reference") continue;
    const extra = defs.get(path)?.$extensions?.pottery?.editor?.allow ??
      (path === "component.table-cell.padding-y" ? ["component.table-cell.padding"] : []);
    rule.targets = [...rules].filter(([key, other]) => key !== path && other.role === rule.role &&
      defs.get(key)?.$type === defs.get(path)?.$type && (other.kind === "value" || extra.includes(key))).map(([key]) => key);
  }
  return rules;
}

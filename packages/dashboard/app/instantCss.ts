import type { Edits, ResolvedToken } from "./api.ts";

const isColor = (v: string) =>
  typeof CSS !== "undefined" && typeof CSS.supports === "function" ? CSS.supports("color", v) : /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(v.trim());

/**
 * Edited colour tokens as a stylesheet the preview can apply before the server answers, in the form
 * the server's preview CSS uses (`light-dark()` when the modes differ, `!important` to beat the built
 * CSS). Appended after the server's stylesheet, it wins while the two disagree and changes nothing once
 * they agree. A value still being typed (`#12`) is left out rather than blanking the colour.
 */
export function colorEditsCss(edits: Edits, tokens: ResolvedToken[]): string {
  const rules: string[] = [];
  for (const [path, value] of Object.entries(edits)) {
    if (value === null || value === undefined) continue;
    const token = tokens.find((t) => t.path === path);
    if (!token || token.type !== "color" || token.namespace === "component" || !token.cssVar) continue;
    const channel = (mode: "light" | "dark") => {
      if (typeof value === "string") return value;
      return /^\{[^}]+\}$/.test(value[mode]) ? token[mode] : value[mode];
    };
    const light = channel("light");
    const dark = channel("dark");
    if (!isColor(light) || !isColor(dark)) continue;
    rules.push(`${token.cssVar}: ${light === dark ? light : `light-dark(${light}, ${dark})`} !important;`);
  }
  return rules.length ? `:root { ${rules.join(" ")} }` : "";
}

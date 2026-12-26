import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import postcss from "postcss";
import { describe, expect, it } from "vitest";
import { TAILWIND_BARE, TAILWIND_KEYFRAMES, TAILWIND_THEME, tailwindDefaults } from "./tailwind.js";

const theme = createRequire(resolve(import.meta.dirname, "../../../../examples/order-table/package.json")).resolve("tailwindcss/theme.css");

describe("Tailwind's default theme", () => {
  it("is the installed Tailwind's, value for value", () => {
    const flat = (text: string) => text.replace(/\s+/g, " ").trim();
    const [main, bare] = postcss.parse(readFileSync(theme, "utf8")).nodes.filter((n) => n.type === "atrule" && n.name === "theme").map((n) => (n.type === "atrule" ? n.nodes! : []));
    const values = (nodes: typeof main) => Object.fromEntries(nodes.flatMap((n) => (n.type === "decl" && !n.prop.startsWith("--default-") ? [[n.prop, flat(n.value)]] : [])));
    expect(TAILWIND_THEME).toEqual(values(main));
    expect(TAILWIND_BARE).toEqual(values(bare));
    expect(TAILWIND_KEYFRAMES).toEqual(Object.fromEntries(main.flatMap((n) => (n.type === "atrule" ? [[n.params, n.nodes!.map((x) => flat(x.toString())).join(" ")]] : []))));
  });

  it("leaves out a name that is taken, with its line height and keyframes", () => {
    const css = tailwindDefaults(new Set(["--text-lg", "--animate-bounce", "--spacing"])).join("\n");
    expect(css).not.toMatch(/--text-lg|bounce|--spacing:/);
    expect(css).toContain("--text-7xl--line-height: 1;");
    expect(css).toContain("@keyframes ping");
  });
});

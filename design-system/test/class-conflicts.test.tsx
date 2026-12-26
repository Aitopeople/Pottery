import definitions from "../tokens/definitions.json";
import { describe, expect, it } from "vitest";
import { renderStory, storyModules, storyNames } from "./stories.tsx";

/**
 * `cn` merges layout classes only, so two other utilities that set the same CSS property under the
 * same variants (`text-fg` and `text-fg-subtle`, `p-md` and `p-sm`) leave the winner to Tailwind's
 * stylesheet order, not to the order in the class string. This check renders every story and fails on
 * any element that carries such a pair. Refinements that are not conflicts (`p-md` with `px-sm`) pass.
 */

const TEXT_SIZES = new Set(Object.keys(definitions.text));
const TEXT_ALIGN = new Set(["left", "center", "right", "start", "end", "justify"]);
const TEXT_WRAP = new Set(["wrap", "nowrap", "balance", "pretty"]);
const FONT_WEIGHTS = new Set(["thin", "extralight", "light", "normal", "medium", "semibold", "bold", "extrabold", "black"]);
const DISPLAY = new Set(["block", "inline-block", "inline", "flex", "inline-flex", "grid", "inline-grid", "contents", "hidden", "table"]);
const EXACT_PREFIXES = ["p", "px", "py", "pt", "pr", "pb", "pl", "m", "mx", "my", "mt", "mr", "mb", "ml", "w", "h", "size", "min-w", "max-w", "min-h", "max-h", "gap", "gap-x", "gap-y", "rounded", "opacity", "z", "bg", "shadow", "items", "justify"];

/** Split `a:b:[&>x]:c` into variants and utility, ignoring `:` inside brackets. */
function split(cls: string): { variants: string; utility: string } {
  let depth = 0;
  let last = -1;
  for (let i = 0; i < cls.length; i++) {
    if (cls[i] === "[" || cls[i] === "(") depth++;
    else if (cls[i] === "]" || cls[i] === ")") depth--;
    else if (cls[i] === ":" && depth === 0) last = i;
  }
  return { variants: cls.slice(0, last + 1), utility: cls.slice(last + 1).replace(/^!/, "").replace(/^-/, "") };
}

/** The property group a utility belongs to, or undefined when this check does not track it. */
function group(utility: string): string | undefined {
  if (DISPLAY.has(utility)) return "display";
  if (utility.startsWith("bg-clip-")) return "background-clip";
  if (utility.startsWith("text-")) {
    const rest = utility.slice(5);
    if (TEXT_SIZES.has(rest)) return "font-size";
    if (TEXT_ALIGN.has(rest)) return "text-align";
    if (TEXT_WRAP.has(rest)) return "text-wrap";
    return "text-color";
  }
  if (utility.startsWith("font-") && FONT_WEIGHTS.has(utility.slice(5))) return "font-weight";
  if (utility === "flex-row" || utility === "flex-col" || utility === "flex-row-reverse" || utility === "flex-col-reverse") return "flex-direction";
  // A corner or side radius (rounded-br-sm) refines the overall radius; it is not a conflict with it.
  const side = /^rounded-(t|r|b|l|s|e|tl|tr|br|bl|ss|se|es|ee)(-|$)/.exec(utility);
  if (side) return "rounded-" + side[1];
  for (const prefix of [...EXACT_PREFIXES].sort((a, b) => b.length - a.length)) {
    if (utility === prefix || utility.startsWith(prefix + "-")) return prefix;
  }
  return undefined;
}

export function conflicts(className: string): string[] {
  const seen = new Map<string, string>();
  const out: string[] = [];
  for (const cls of className.split(/\s+/).filter(Boolean)) {
    const { variants, utility } = split(cls);
    const g = group(utility);
    if (!g) continue;
    const key = variants + "|" + g;
    const prior = seen.get(key);
    if (prior && prior !== cls) out.push(`${prior} ↔ ${cls}`);
    else seen.set(key, cls);
  }
  return out;
}

describe("class conflicts", () => {
  it("spots same-property pairs and lets refinements through", () => {
    expect(conflicts("text-fg text-fg-subtle")).toEqual(["text-fg ↔ text-fg-subtle"]);
    expect(conflicts("text-body-sm text-fg")).toEqual([]);
    expect(conflicts("text-numeric text-fg")).toEqual([]);
    expect(conflicts("text-balance text-fg text-label-sm text-center")).toEqual([]);
    expect(conflicts("text-balance text-pretty")).toEqual(["text-balance ↔ text-pretty"]);
    expect(conflicts("text-numeric text-page-title")).toHaveLength(1);
    expect(conflicts("p-md px-sm")).toEqual([]);
    expect(conflicts("w-[18rem] p-md w-auto")).toEqual(["w-[18rem] ↔ w-auto"]);
    expect(conflicts("bg-primary data-selected:bg-primary-subtle")).toEqual([]);
    expect(conflicts("bg-clip-padding bg-line-strong")).toEqual([]);
    expect(conflicts("bg-clip-padding bg-clip-border")).toEqual(["bg-clip-padding ↔ bg-clip-border"]);
    expect(conflicts("rounded-xl rounded-br-sm")).toEqual([]);
    expect(conflicts("[&>button]:hover:bg-transparent [&>button]:hover:bg-primary")).toEqual(["[&>button]:hover:bg-transparent ↔ [&>button]:hover:bg-primary"]);
  });

  for (const [component, load] of Object.entries(storyModules).sort(([a], [b]) => a.localeCompare(b))) {
    describe(component, async () => {
      const mod = await load();
      for (const name of storyNames(mod)) {
        it(`${name} has no conflicting utilities on one element`, () => {
          renderStory(mod, name);
          const found = [...document.body.querySelectorAll<HTMLElement>("[class]")].flatMap((el) =>
            conflicts(el.getAttribute("class") ?? "").map((c) => `<${el.tagName.toLowerCase()} data-slot=${el.dataset.slot ?? "-"}> ${c}`),
          );
          expect(found).toEqual([]);
        });
      }
    });
  }
});

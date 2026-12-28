// Drift's answers next to the CSS the installed Tailwind makes from the generated tokens.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { resolveConfig } from "../config.js";
import { renderTokensCss } from "../tokens/css.js";
import { generateTokens } from "../tokens/generate.js";
import { readTokenSource } from "../tokens/source.js";
import { classifyClass, tokenClass } from "./classes.js";
import { loadCheckEnvironment, runCheckWith } from "./engine.js";
import { resolveRules } from "./rules.js";
import { buildThemeIndex, type ThemeIndex } from "./theme.js";

const repo = resolve(import.meta.dirname, "../../../..");
const systemDir = join(repo, "design-system");
const require = createRequire(join(repo, "tests/consumer/package.json"));
const set = generateTokens(readTokenSource(systemDir));
const theme = buildThemeIndex(set);
const rules = resolveRules();

interface Tailwind {
  getClassList(): [string, unknown][];
  getVariants(): { name: string; values: string[]; hasDash: boolean }[];
  candidatesToCss(classes: string[]): (string | null)[];
}
const load = (css: string): Promise<Tailwind> =>
  require("tailwindcss").__unstable__loadDesignSystem(`@import "tailwindcss";\n${css}`, {
    loadStylesheet: async () => ({ path: "", base: "", content: readFileSync(require.resolve("tailwindcss/index.css"), "utf8") }),
  });

const names = (tw: Tailwind) => tw.getClassList().map(([cls]) => cls);
const variants = (tw: Tailwind) => tw.getVariants().flatMap((v) => (v.values.length ? v.values.map((x) => `${v.name}${v.hasDash && v.name !== "@" ? "-" : ""}${x}`) : [v.name]));
const judge = (cls: string, index: ThemeIndex = theme) => classifyClass(cls, index, rules.tokenCategories, new Set());

let plain: Tailwind;
let pottery: Tailwind;
beforeAll(async () => {
  [plain, pottery] = await Promise.all([load(""), load(renderTokensCss(set, false))]);
});

describe("classes without CSS in a reset-only (legacy) sheet", () => {
  it("finds every class of Tailwind's own theme that Pottery's theme leaves without CSS, and no other", () => {
    const classes = [...new Set([...names(plain), ...names(pottery), ...["rounded", "rounded-t", "shadow", "blur", "backdrop-blur", "drop-shadow", "max-w-prose", "aspect-4/3", "basis-1/2", "translate-x-1/2", "inline-flex", "perspective-origin-top"]])];
    const css = pottery.candidatesToCss(classes);
    const wrong = classes.filter((cls, i) => (judge(cls)?.rule === "off-theme-class") !== (css[i] === null) && !(css[i] === null && judge(cls)?.rule));
    // `w-md` does make CSS. Drift reports it because the width is spacing's, not the container's.
    expect(wrong.filter((cls) => !/^(?:min-|max-)?[wh]-|^size-/.test(cls))).toEqual([]);
    expect(wrong.filter((cls) => css[classes.indexOf(cls)] === null)).toEqual([]);
  });

  it("finds every breakpoint and container variant the theme lacks, and no other", () => {
    const listed = [...variants(plain), "max-md", "@min-xs", "@sm/main", "not-lg", "min-[30rem]", "3xl", "@max-[20rem]"].map((v) => `${v}:flex`);
    const makesCss = (tw: Tailwind) => {
      const css = tw.candidatesToCss(listed);
      return new Set(listed.filter((_, i) => css[i] !== null));
    };
    const [before, after] = [makesCss(plain), makesCss(pottery)];
    // The list also holds bare stems such as `not-@max`, which are no variants.
    const classes = listed.filter((cls) => before.has(cls) || after.has(cls));
    const lost = classes.filter((cls) => !after.has(cls));
    expect(lost).toContain("sm:flex");
    expect(classes.filter((cls) => judge(cls))).toEqual(lost);
  });

  it.each([
    ["sm:flex", "--breakpoint-sm"], ["max-sm:p-md", "--breakpoint-sm"], ["tracking-tight", "--tracking-tight"], ["leading-snug", "--leading-snug"],
    ["backdrop-blur-md", "--backdrop-blur-md"], ["blur-xl", "--blur-xl"], ["drop-shadow-lg", "--drop-shadow-lg"], ["animate-bounce", "--animate-bounce"],
    ["aspect-video", "--aspect-video"], ["-translate-y-4", "--spacing"], ["md:basis-48", "--spacing"], ["scroll-mt-24", "--spacing"],
  ])("names what %s needs, as a warning", (cls, variable) => {
    expect(judge(cls)).toMatchObject({ rule: "off-theme-class", noCss: true, message: expect.stringContaining(variable) });
  });

  it("accepts utilities newer than the token families", () => {
    const classes = ["bg-(--surface-here,var(--color-surface))", "inset-s-md", "inset-e-full", "border-be-line", "text-shadow-primary", "text-shadow-none", "shadow-initial"];
    expect(pottery.candidatesToCss(classes)).not.toContain(null);
    expect(classes.filter((cls) => judge(cls)?.rule)).toEqual([]);
    expect(judge("bg-(--surface-here,var(--color-nope))")!.rule).toBe("unknown-token");
  });

  it("leaves the level of a finding the class already had", () => {
    expect(judge("sm:bg-blue-500")).toMatchObject({ rule: "off-theme-class" });
    expect(judge("sm:bg-blue-500")!.noCss).toBeUndefined();
    expect(judge("sm:p-[13px]")).toMatchObject({ rule: "arbitrary-value" });
  });
});

describe("the project's stylesheets", () => {
  const dirs: string[] = [];
  afterEach(() => {
    for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
  });
  async function check(css: string, classes: string, files: Record<string, string> = {}, themeReset = true) {
    const root = mkdtempSync(join(tmpdir(), "pottery-no-css-"));
    dirs.push(root);
    for (const [name, text] of Object.entries({
      "src/global.css": `@import "tailwindcss";\n@import "ds/tokens.css";\n${css}`,
      "src/a.tsx": `export const A = () => <div className="${classes}" />;`,
      ...files,
    })) {
      mkdirSync(dirname(join(root, name)), { recursive: true });
      writeFileSync(join(root, name), text);
    }
    const config = resolveConfig(root, { system: { source: systemDir }, styles: { global: "src/global.css" }, drift: { include: ["src/**/*.{ts,tsx,css}"] } });
    const env = await loadCheckEnvironment(root, config);
    config.raw.system = { package: "ds" };
    return runCheckWith({ ...env, rules: resolveRules({ tailwind: { themeReset } }) }).findings.map((f) => `${f.severity}:${f.text}`);
  }

  it("generates and accepts unclaimed defaults while preserving token and product precedence", async () => {
    const classes = "text-7xl font-black py-24 rounded-3xl bg-amber-400 sm:flex";
    const css = renderTokensCss(set);
    const tw = await load(css);
    expect(tw.candidatesToCss(classes.split(" "))).not.toContain(null);
    expect(await check("", classes)).toEqual([]);
    expect(css.match(/--spacing-md:/g)).toHaveLength(1);
    expect(await check("@theme { --color-amber-400: initial; }", "bg-amber-400")).toEqual(["error:bg-amber-400"]);
    expect(await check("", "py-[13px] bg-[#fd5a31] rounded-[2rem_0] text-[9rem]")).toEqual(
      ["warn:py-[13px]", "warn:bg-[#fd5a31]", "warn:rounded-[2rem_0]", "warn:text-[9rem]"]);
  });

  it("distinguishes working translucent colors from missing utilities and preserves their opacity", async () => {
    const own = "@theme { --color-butter: #fff3c4; }";
    const tw = await load(renderTokensCss(set) + "\n" + own);
    const names = ["data-[open=true]:bg-butter/[0.06]", "bg-butter/(--fade)", "bg-butter/[var(--fade)]", "bg-[#10121f]/(--fade)", "aria-expanded:border-[#fde68a]/70", "bg-[#10121f]/[0.2]"];
    expect(tw.candidatesToCss(names)).not.toContain(null);
    expect(await check(own + " :root { --fade: .2 }", names.join(" "))).toEqual(names.slice(3).map(cls => "warn:" + cls));
    expect(await check(own, "bg-buttr/[0.06] bg-butter/bad")).toEqual(["error:bg-buttr/[0.06]", "error:bg-butter/bad"]);
    const missing = ["focus-visible:outline-(color:var(--color-fg))", "focus-visible:outline-auto"];
    expect(tw.candidatesToCss(missing)).toEqual([null, null]);
    expect(await check(own, missing.join(" "))).toEqual(missing.map(cls => "error:" + cls));
    const primary = theme.vars.get("--color-primary")!;
    expect(tokenClass("hover:bg-[#10121f]/[0.2]", "bg", primary, theme)).toBe("hover:bg-primary/[0.2]");
    expect(tokenClass("group-data-[open=true]/art:bg-[#10121f]", "bg", primary, theme)).toBe("group-data-[open=true]/art:bg-primary");
  });

  it("accepts tokens the product adds in its own @theme, and still reports raw values and unknown names", async () => {
    const own = "@theme { --text-poster: 4rem; --spacing-band: 6rem; --color-butter: #fff3c4; --container-article: 60rem; --height-hero: 80vh; --breakpoint-sm: 40rem; --tracking-tight: -0.02em; }";
    const accepted = "text-poster md:py-band bg-butter hover:bg-butter/50 max-w-article h-hero sm:flex max-sm:hidden tracking-tight translate-y-band";
    const tw = await load(`${renderTokensCss(set)}\n${own}`);
    expect(tw.candidatesToCss(accepted.split(" "))).not.toContain(null);
    expect(await check(own, accepted)).toEqual([]);
    expect(await check(own, "text-[4rem] bg-[#fff3c4] text-p0ster tracking-wide")).toEqual(["warn:text-[4rem]", "warn:bg-[#fff3c4]", "error:text-p0ster"]);
    expect(await check("", "text-poster sm:flex")).toEqual(["error:text-poster"]);
    // A variable outside @theme makes no utility, and a token's value is still not the product's to change there.
    expect(await check(":root { --text-poster: 4rem; --color-primary: var(--color-info); }", "text-poster")).toEqual(["error:text-poster", ...(await check(":root { --color-primary: var(--color-info); }", ""))]);
  });

  it("accepts classes, utilities and variants the stylesheets define", async () => {
    const css = [
      "@utility tracking-title { letter-spacing: 0; }", "@utility columns-* { columns: --value(integer); }", "@custom-variant xs (&:hover);", "@custom-variant max-tablet { @slot; }",
      "@layer components { .animate-marquee:hover { opacity: 1; } }",
    ].join("\n");
    expect(await check(css, "tracking-title columns-wide xs:flex max-tablet:flex animate-marquee aspect-poster animate-in", {
      "src/other.css": ".aspect-poster { aspect-ratio: 2 / 3; }",
      "src/b.tsx": 'export const B = () => <div className="tracking-tight" />;',
    })).toEqual(["warn:animate-in"]);
  });

  it("reads a CSS package the entry imports, and stays quiet when a plugin or an unreadable sheet may define the class", async () => {
    const pkg = { "node_modules/motion-css/package.json": '{"exports":{".":{"style":"./dist/m.css"}}}', "node_modules/motion-css/dist/m.css": "@utility animate-in { opacity: 1; } @theme { --animate-pop: pop 1s; }" };
    expect(await check('@import "motion-css";', "animate-in animate-pop animate-bounce", pkg)).toEqual([]);
    for (const css of ['@import "not-installed";', '@plugin "tailwindcss-animate";', '@config "../tailwind.config.js";']) expect(await check(css, "animate-in sm:flex bg-nope"), css).toEqual(["error:bg-nope"]);
    expect(await check('@plugin "@tailwindcss/typography"; @import url("https://fonts.example/a.css");', "prose animate-in")).toEqual(["warn:animate-in"]);
  });

  it("allows everything when the team keeps the product's Tailwind theme", async () => {
    expect(await check("", "sm:flex tracking-tight basis-48 animate-anything", {}, false)).toEqual([]);
  });
});

describe("max-w names", () => {
  it("are the widths Tailwind documents, and the other size utilities keep their meaning", () => {
    const width = (cls: string, tw = pottery) => /(?:width|basis): ([^;]+);/.exec(tw.candidatesToCss([cls])[0] ?? "")?.[1];
    expect(renderTokensCss(set)).toContain("--max-width-md: 28rem;");
    for (const name of ["3xs", "2xs", "xs", "sm", "md", "lg", "xl", "2xl", "3xl", "4xl", "5xl", "6xl", "7xl", "prose"]) {
      expect(width(`max-w-${name}`), name).toBe(`var(--max-width-${name})`);
      expect(judge(`max-w-${name}`), name).toBeUndefined();
      const own = /--(?:container|max-width)-[\w]+: ([^;]+)/.exec(readFileSync(require.resolve("tailwindcss/theme.css"), "utf8").split("\n").find((l) => new RegExp(`--(container|max-width)-${name}:`).test(l))!)![1];
      expect(renderTokensCss(set), name).toContain(`--max-width-${name}: ${own};`);
    }
    expect(judge("max-w-(--max-width-md)")).toBeUndefined();
    // A variable can say its type, where one prefix sets several properties.
    expect(judge("font-(family-name:--font-display)")).toBeUndefined();
    expect(judge("text-(length:--text-body-md)")).toBeUndefined();
    expect(judge("[:where(&)]:font-(family-name:--font-display,revert-layer)")).toBeUndefined();
    expect(judge("font-(family-name:--font-dispaly)")!.rule).toBe("unknown-token");
    expect([width("w-md"), width("min-w-md"), width("basis-md")]).toEqual(Array(3).fill("var(--spacing-md)"));
    expect(judge("w-md")!.rule).toBe("off-theme-class");
  });
});

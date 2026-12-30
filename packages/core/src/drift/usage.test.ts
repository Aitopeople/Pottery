import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { generateTokens } from "../tokens/generate.js";
import { readTokenSource } from "../tokens/source.js";
import type { CheckContext } from "./css.js";
import { resolveRules } from "./rules.js";
import { buildThemeIndex } from "./theme.js";
import { checkTsx } from "./tsx.js";
import type { RuleId } from "./types.js";
import { defaultComponentOf, isReachIn, loadUsageIndex, restyleGroup, type UsageIndex } from "./usage.js";
import { itemOfPath } from "./engine.js";

const systemDir = resolve(import.meta.dirname, "../../../../design-system");
const theme = buildThemeIndex(generateTokens(readTokenSource(systemDir)));
const rules = resolveRules();

const usage: UsageIndex = new Map([
  ["box", { classNameAccepts: { Box: ["background", "border"] } }],
  ["popover", { classNameAccepts: { PopoverTrigger: ["*"] } }],
  ["dialog", { composition: { DialogContent: { requires: ["DialogTitle"], orProps: ["aria-label", "aria-labelledby"] } } }],
]);
const ctx = (extra: Partial<CheckContext> = {}): CheckContext => ({ file: "src/pages/x.tsx", theme, rules, spec: new Map(), localVars: new Set(), usage, ...extra });

const IMPORTS = `import { Button } from "@/components/ui/button";
import { Box } from "@/components/ui/box";
import { Popover, PopoverTrigger } from "@/components/ui/popover";
import * as UI from "@/components/ui/badge";
import { Card as Panel } from "@/components/ui/card";
import { Toggle } from "@/components/ui/toggle";
import { ToggleGroupItem } from "@/components/ui/toggle-group";
import { DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Stack } from "@/components/ui/stack";
import { Search, X as Close } from "lucide-react";
`;
const run = (jsx: string, rule: RuleId, extra?: Partial<CheckContext>) =>
  checkTsx(`${IMPORTS}const a = ${jsx};`, ctx(extra)).findings.filter((f) => f.rule === rule);
const texts = (jsx: string, rule: RuleId, extra?: Partial<CheckContext>) => run(jsx, rule, extra).map((f) => f.text);

describe("restyleGroup", () => {
  const group = (cls: string) => restyleGroup(cls, theme);

  it("sorts look classes into groups, through variants, ! and arbitrary values", () => {
    expect(group("bg-primary")).toBe("background");
    expect(group("hover:text-fg")).toBe("color");
    expect(group("text-body-sm")).toBe("typography");
    expect(group("text-center")).toBe("typography");
    expect(group("text-[13px]")).toBe("typography");
    expect(group("text-[#fff]")).toBe("color");
    expect(group("font-semibold")).toBe("typography");
    expect(group("!rounded-full")).toBe("radius");
    expect(group("shadow-lg")).toBe("shadow");
    expect(group("md:px-lg")).toBe("padding");
    expect(group("border-line")).toBe("border");
    expect(group("group-hover:opacity-100")).toBe("opacity");
    expect(group("focus-visible:ring-2")).toBe("outline");
    expect(group("transition-colors")).toBe("motion");
  });

  it("leaves placement and unknown classes alone", () => {
    for (const cls of ["mt-md", "-mx-xs", "w-full", "max-w-[20rem]", "size-lg", "absolute", "inset-0", "z-10", "flex-1", "shrink-0", "basis-1/2", "self-end", "justify-self-center", "order-2", "col-span-2", "row-start-1", "hidden", "md:block", "invisible", "sr-only", "truncate", "text-nowrap", "border-collapse", "my-widget"]) {
      expect(group(cls), cls).toBeUndefined();
    }
  });
});

describe("layout-only-classname", () => {
  it("flags look classes on a design-system component and names the file to change", () => {
    const [finding, ...rest] = run(`<Button className="mt-md rounded-full w-full" />`, "layout-only-classname");
    expect(rest).toEqual([]);
    expect(finding).toMatchObject({ text: "rounded-full", element: "Button", severity: "warn", line: IMPORTS.split("\n").length });
    expect(finding.message).toContain("@/components/ui/button");
  });

  it("allows placement: margin, size, position, flex and grid item properties, display", () => {
    expect(texts(`<Button className="m-sm md:mx-auto h-control-lg max-w-[20rem] relative top-0 z-10 grow shrink-0 basis-0 self-start order-last col-span-2 row-span-2 hidden md:inline-flex sr-only" />`, "layout-only-classname")).toEqual([]);
  });

  it("follows renamed and namespace imports, and cn() strings", () => {
    expect(texts(`<Panel className={cn("p-lg", open && "shadow-lg")} />`, "layout-only-classname")).toEqual(["p-lg", "shadow-lg"]);
    expect(texts(`<UI.Badge className="font-mono" />`, "layout-only-classname")).toEqual(["font-mono"]);
  });

  it("reviews partial classes and still checks complete neighbours and independent expressions", () => {
    const code = IMPORTS + 'const a = <Button className={`bg-${tone} text-${on ? "primary" : "danger"} p-lg ${ok && "rounded-md"}`} />;';
    const out = checkTsx(code, ctx());
    expect(out.findings.map(hit => hit.text)).toEqual(["p-lg", "rounded-md"]);
    expect(out.findings[0].column).toBe(code.split("\n").at(-1)!.indexOf("p-lg") + 1);
    expect(out.review.map(item => item.text)).toEqual([expect.stringContaining("bg-${tone}")]);
    const split = checkTsx(IMPORTS + 'const a = <Button className={`${prefix}rounded-md ${size}p-lg`} />;', ctx());
    expect(split.findings).toEqual([]);
    expect(split.review).toHaveLength(1);
  });

  it("follows only reachable class map entries and leaves unresolved lookups for review", () => {
    const map = IMPORTS + 'const styles = { ok: { row: "flex", cell: "bg-primary" }, bad: { row: "rounded-md", cell: "p-lg" } } as const;\n';
    const check = (expression: string) => checkTsx(map + `const a = <Button className={${expression}} />;`, ctx());
    expect(check('styles.ok["row"]').findings).toEqual([]);
    expect(check("styles[key].row").findings.map(hit => hit.text)).toEqual(["rounded-md"]);
    expect(check("styles.ok[key]").findings.map(hit => hit.text)).toEqual(["bg-primary"]);
    expect(check("styles.missing").review).toHaveLength(1);
  });

  it("follows only literal, unshadowed class bindings and checks the actual component", () => {
    const check = (before: string, expression = "row") =>
      checkTsx(IMPORTS + before + " const node = <Button className={" + expression + "} />;", ctx());
    const local = 'const row = "mt-md bg-primary" satisfies string;';
    expect(check(local).findings.map(f => f.text)).toEqual(["bg-primary"]);
    expect(check(local).review).toEqual([]);
    expect(check(local, 'cn("ms-xs", open && row)').findings.map(f => f.text)).toEqual(["bg-primary"]);
    for (const prefix of ['let row = "mt-md";', 'const row = getStyle();', 'const row = `mt-${size}`;']) {
      expect(check(prefix).review).toHaveLength(1);
    }
    for (const expression of ["(row) =>", "({row}) =>", "({options: {className: row}}) =>", "([row]) =>", "(row = other) =>"]) {
      const code = IMPORTS + local + " const F = " + expression + " <Button className={row} />;";
      expect(checkTsx(code, ctx()).review, expression).toHaveLength(1);
    }
  });

  it("holds unresolved map leaves, spreads and cycles while checking resolvable neighbours", () => {
    const out = checkTsx(IMPORTS + `
      const hot = "bg-primary";
      const variants = { warm: on ? hot : "mt-sm", cold: fromProps(), loop: variants.loop };
      const node = <Button className={cn(variants.warm, variants.cold, variants.loop, { [key]: ok, ...props })} />;`, ctx());
    expect(out.findings.map(f => f.text)).toEqual(["bg-primary"]);
    expect(out.review.map(r => r.text)).toEqual(["fromProps()", "variants.loop", "key", "...props"]);
    const shadow = checkTsx(IMPORTS + `
      const styles = { row: "flex" };
      const render = (styles) => <Button className={styles.row} />;`, ctx());
    expect(shadow.review.map(r => r.text)).toEqual(["styles.row"]);
  });

  it("does not check raw elements or project components", () => {
    expect(texts(`<div className="rounded-full bg-primary" />`, "layout-only-classname")).toEqual([]);
    expect(texts(`<OrderRow className="rounded-full bg-primary" />`, "layout-only-classname")).toEqual([]);
  });

  it("accepts the groups a component documents, and anything on a part with no look", () => {
    expect(texts(`<Box className="bg-surface-muted border border-line rounded-md" />`, "layout-only-classname")).toEqual(["rounded-md"]);
    expect(texts(`<PopoverTrigger className="rounded-md bg-surface" />`, "layout-only-classname")).toEqual([]);
  });

  it("checks the element a render prop puts in place, and skips one it cannot see", () => {
    expect(run(`<PopoverTrigger render={<Button />} className="rounded-full" />`, "layout-only-classname").map((f) => [f.text, f.element])).toEqual([["rounded-full", "Button"]]);
    expect(texts(`<PopoverTrigger render={<a href="/" />} className="rounded-full" />`, "layout-only-classname")).toEqual([]);
    expect(texts(`<Button render={renderLink} className="rounded-full" />`, "layout-only-classname")).toEqual([]);
  });

  it("is off when the team turns it off", () => {
    const off = resolveRules({ severity: { "layout-only-classname": "off" } });
    expect(texts(`<Button className="rounded-full" />`, "layout-only-classname", { rules: off })).toEqual([]);
  });

  it("reads accepted groups from the built registry index", () => {
    const index = loadUsageIndex(systemDir);
    expect(index.get("box")?.classNameAccepts?.Box).toContain("background");
    expect(index.get("popover")?.classNameAccepts?.PopoverTrigger).toEqual(["*"]);
    // Layout parts have no look of their own, so the caller gives them one, though not to what is inside ("*" would).
    // Section and Container keep their padding.
    for (const [item, name] of [["stack", "HStack"], ["flex", "Flex"], ["grid", "GridItem"], ["simple-grid", "SimpleGrid"], ["wrap", "Wrap"]] as const) {
      expect(index.get(item)?.classNameAccepts?.[name], name).toEqual(expect.arrayContaining(["background", "border", "padding", "radius"]));
      expect(index.get(item)?.classNameAccepts?.[name], name).not.toContain("*");
    }
    for (const [item, name] of [["section", "Section"], ["container", "Container"]] as const) {
      expect(index.get(item)?.classNameAccepts?.[name]).toContain("background");
      expect(index.get(item)?.classNameAccepts?.[name]).not.toContain("padding");
    }
  });
});

describe("no-reach-in-selectors", () => {
  it("knows reach-in variants from ancestors, states and named variants", () => {
    for (const cls of ["[&_svg]:size-sm", "[&>*]:p-0", "[&_*]:text-fg", "*:rounded-none", "**:text-fg", "hover:[&>span]:underline", "[&[data-x]_svg]:hidden", "[&+p]:mt-0"]) expect(isReachIn(cls), cls).toBe(true);
    for (const cls of ["[&:hover]:bg-surface", "[.dark_&]:bg-surface", "has-[>svg]:px-sm", "has-[[role=checkbox]]:pr-0", "group-hover:opacity-100", "data-[state=open]:rotate-180", "[&:is(>svg)]:hidden", "[&\\_svg]:hidden", "mt-md"]) expect(isReachIn(cls), cls).toBe(false);
  });

  it("flags them on a design-system component only, once, and not as a restyle", () => {
    const out = checkTsx(`${IMPORTS}const a = <><Button className="[&_svg]:text-primary w-full" /><div className="[&_svg]:hidden" /></>;`, ctx()).findings;
    expect(out.map((f) => [f.rule, f.text, f.element])).toEqual([["no-reach-in-selectors", "[&_svg]:text-primary", "Button"]]);
    expect(out[0].message).toContain("@/components/ui/button");
  });

  it("leaves a part with no look of its own alone", () => {
    expect(texts(`<PopoverTrigger className="[&_svg]:size-sm" />`, "no-reach-in-selectors")).toEqual([]);
  });
});

describe("icon-button-label", () => {
  it("flags a button whose only content is an icon and that has no name, as an error", () => {
    const out = run(`<><Button size="sm"><Search /></Button><button><svg viewBox="0 0 16 16" /></button><Toggle>  <Close />  </Toggle><ToggleGroupItem value="a"><GridIcon /></ToggleGroupItem></>`, "icon-button-label");
    expect(out.map((f) => f.text)).toEqual(["<Button>", "<button>", "<Toggle>", "<ToggleGroupItem>"]);
    expect(out[0]).toMatchObject({ severity: "error", element: "Button" });
  });

  it("says which name attribute is empty", () => {
    const [finding] = run(`<Button aria-label=" "><Search /></Button>`, "icon-button-label");
    expect(finding.message).toContain("aria-label");
    expect(texts(`<Button title={undefined}><Search /></Button>`, "icon-button-label")).toEqual(["<Button>"]);
  });

  it("accepts aria-label, aria-labelledby, title, text, sr-only text and named icons", () => {
    const named = [
      `<Button aria-label="Search"><Search /></Button>`,
      `<Button aria-labelledby="search-label"><Search /></Button>`,
      `<Button title="Search"><Search /></Button>`,
      `<Button aria-label={t("search")}><Search /></Button>`,
      `<Button><Search /> Search</Button>`,
      `<Button><Search /><span className="sr-only">Search</span></Button>`,
      `<Button><Search aria-label="Search" /></Button>`,
      `<button><svg><title>Search</title></svg></button>`,
    ];
    for (const jsx of named) expect(texts(jsx, "icon-button-label"), jsx).toEqual([]);
  });

  it("skips what it cannot see: spreads, expression children, empty buttons, aria-hidden, other components", () => {
    const skipped = [
      `<Button {...props}><Search /></Button>`,
      `<Button>{icon}</Button>`,
      `<Button size="sm" />`,
      `<Button aria-hidden><Search /></Button>`,
      `<IconButton><Search /></IconButton>`,
      `<Badge><Search /></Badge>`,
    ];
    for (const jsx of skipped) expect(texts(jsx, "icon-button-label"), jsx).toEqual([]);
  });

  it("treats a trigger rendered as a Button as one button", () => {
    expect(texts(`<DialogTrigger render={<Button variant="ghost" />}><Close /></DialogTrigger>`, "icon-button-label")).toEqual(["<DialogTrigger>"]);
    expect(texts(`<DialogTrigger render={<Button aria-label="Close" />}><Close /></DialogTrigger>`, "icon-button-label")).toEqual([]);
    expect(texts(`<DialogTrigger aria-label="Close" render={<Button />}><Close /></DialogTrigger>`, "icon-button-label")).toEqual([]);
  });
});

describe("complete-composition", () => {
  const missing = (jsx: string) => texts(jsx, "complete-composition");

  it("flags a composable component without a required part, naming the part and the props that stand in", () => {
    const [finding] = run(`<DialogContent><h2>{t("title")}</h2><DialogDescription>{t("body")}</DialogDescription><DialogFooter><Button>OK</Button></DialogFooter></DialogContent>`, "complete-composition");
    expect(finding).toMatchObject({ text: "<DialogContent>", element: "DialogContent", severity: "warn" });
    expect(finding.message).toContain("<DialogTitle>");
    expect(finding.message).toContain("aria-label");
  });

  it("finds the part anywhere in the subtree: wrappers, design-system layout, conditional branches, render props", () => {
    expect(missing(`<DialogContent><div><Stack><DialogTitle>Edit</DialogTitle></Stack></div></DialogContent>`)).toEqual([]);
    expect(missing(`<DialogContent>{editing ? <DialogTitle>Edit</DialogTitle> : <DialogTitle>New</DialogTitle>}</DialogContent>`)).toEqual([]);
    expect(missing(`<DialogContent>{open && <><DialogTitle>Edit</DialogTitle></>}</DialogContent>`)).toEqual([]);
    expect(missing(`<DialogContent><DialogTitle render={<h2 />}>Edit</DialogTitle></DialogContent>`)).toEqual([]);
  });

  it("accepts the props that name it instead", () => {
    expect(missing(`<DialogContent aria-label="Command palette"><input /></DialogContent>`)).toEqual([]);
    expect(missing(`<DialogContent aria-labelledby={headingId}><h2 id={headingId}>Edit</h2></DialogContent>`)).toEqual([]);
    expect(missing(`<DialogContent aria-label=""><p>Body</p></DialogContent>`)).toEqual(["<DialogContent>"]);
  });

  it("skips what could hold the part out of sight", () => {
    const skipped = [
      `<DialogContent {...props}><p>Body</p></DialogContent>`,
      `<DialogContent>{children}</DialogContent>`,
      `<DialogContent>{renderHeader()}<p>Body</p></DialogContent>`,
      `<DialogContent><div>{header}</div></DialogContent>`,
      `<DialogContent><EditHeader /><p>Body</p></DialogContent>`,
      `<DialogContent>{items.map((i) => <p key={i}>{i}</p>)}</DialogContent>`,
    ];
    for (const jsx of skipped) expect(missing(jsx), jsx).toEqual([]);
  });

  it("does not treat text inside the component's own parts or text elements as hidden parts", () => {
    expect(missing(`<DialogContent><p>{t("body")}</p><DialogDescription>{t("more")}<Trans /></DialogDescription></DialogContent>`)).toEqual(["<DialogContent>"]);
    expect(missing(`<DialogContent><Button aria-label="Search"><Search /></Button><Stack><CheckIcon /></Stack></DialogContent>`)).toEqual(["<DialogContent>"]);
  });

  it("is off without composition metadata", () => {
    expect(missing(`<Box><p>x</p></Box>`)).toEqual([]);
    expect(texts(`<DialogContent><p>Body</p></DialogContent>`, "complete-composition", { usage: new Map() })).toEqual([]);
  });

  it("reads the requirements from the built registry index", () => {
    const index = loadUsageIndex(systemDir);
    for (const [item, content, title] of [["dialog", "DialogContent", "DialogTitle"], ["alert-dialog", "AlertDialogContent", "AlertDialogTitle"], ["sheet", "SheetContent", "SheetTitle"], ["drawer", "DrawerContent", "DrawerTitle"]]) {
      expect(index.get(item)?.composition?.[content]?.requires).toEqual([title]);
    }
  });
});

describe("no-theme-overrides", () => {
  it("flags dark-scheme colours on any element, in className and cva()", () => {
    const out = run(`<div className="dark:bg-surface-muted md:dark:text-fg dark:border-gray-700/50 dark:hover:bg-[#111] [[data-color-scheme=dark]_&]:fill-primary" />`, "no-theme-overrides");
    expect(out.map((f) => f.text)).toEqual(["dark:bg-surface-muted", "md:dark:text-fg", "dark:border-gray-700/50", "dark:hover:bg-[#111]", "[[data-color-scheme=dark]_&]:fill-primary"]);
    expect(out[0]).toMatchObject({ severity: "warn", element: "div", category: "color" });
    expect(texts(`cva("dark:bg-black")`, "no-theme-overrides")).toEqual(["dark:bg-black"]);
  });

  it("leaves non-colour dark utilities and plain colours alone", () => {
    expect(texts(`<div className="dark:hidden dark:block dark:border-2 dark:shadow-lg dark:text-body-sm dark:bg-none bg-surface hover:text-fg" />`, "no-theme-overrides")).toEqual([]);
  });

  it("skips the design system's own components", () => {
    expect(texts(`<div className="dark:bg-surface-muted" />`, "no-theme-overrides", { inSystem: true })).toEqual([]);
  });
});

describe("removal before a token swap on a design-system component", () => {
  const spec = new Map([["TableCell", new Map([["padding", "spacing.md"]])]]);
  const code = `import { TableCell } from "@/components/ui/table";\nexport const A = () => <TableCell className="p-[16px] text-right">x</TableCell>;\n`;

  it("recommends deleting a class the component already applies through its spec token", () => {
    const hit = checkTsx(code, ctx({ spec })).findings.find((f) => f.rule === "arbitrary-value")!;
    expect(hit.candidates![0]).toMatchObject({ replacement: "", reason: "already-applied", recommended: true });
    expect(hit.candidates!.slice(1).some((c) => c.replacement === "p-md" && !c.recommended)).toBe(true);
  });

  it("uses the export's spec for aliased cells while keeping the JSX name and import in the report", () => {
    for (const [binding, local] of [["{ TableCell as Cell }", "Cell"], ["* as Grid", "Grid.TableCell"]]) {
      const jsx = `import ${binding} from "@/components/ui/table"; const row = <${local} className="p-[16px] text-right font-bold" />;`;
      const out = checkTsx(jsx, ctx({ spec }));
      expect(out.findings.find(f => f.rule === "arbitrary-value")?.candidates?.[0]).toMatchObject({ reason: "already-applied", recommended: true });
      expect(out.findings.some(f => f.text === "text-right")).toBe(false);
      expect(out.findings.find(f => f.text === "font-bold")).toMatchObject({ element: local, message: expect.stringContaining("pottery info table --spec") });
    }
  });

  it("keeps the token swap recommended on a raw element, where nothing applies the token", () => {
    const raw = `export const A = () => <td className="p-[16px]">x</td>;\n`;
    const hit = checkTsx(raw, ctx({ spec: new Map([["td", new Map([["padding", "spacing.md"]])]]) })).findings.find((f) => f.rule === "arbitrary-value")!;
    expect(hit.candidates![0]).toMatchObject({ replacement: "p-md", recommended: true });
  });
});

describe("the item an import belongs to", () => {
  it("is the component, or the effect or recipe one folder down", () => {
    expect(defaultComponentOf("@/components/ui/button")).toBe("button");
    expect(defaultComponentOf("@/components/ui/effects/grain")).toBe("grain");
    expect(defaultComponentOf("@/components/ui/recipes/scroll-progress")).toBe("scroll-progress");
    expect(defaultComponentOf("@/lib/effects")).toBeUndefined();
    expect(itemOfPath("effects/grain.ts")).toBe("grain");
    expect(itemOfPath("recipes/scene-expand")).toBe("scene-expand");
    expect(itemOfPath("card/card")).toBe("card");
  });
});

describe("responsive Grid spans", () => {
  const grid = (jsx: string, disabled = false) => {
    const result = checkTsx(
      'import R, { Fragment as Group } from "react"; import { Grid as G, GridItem as Cell } from "@/components/ui/grid"; import * as Layout from "@/components/ui/grid"; const view = ' + jsx,
      ctx(disabled ? { rules: resolveRules({ severity: { "grid-span": "off" } }) } : {}),
    );
    expect(result.findings.filter(f => f.rule === "parse-error")).toEqual([]);
    return { issues: result.findings.filter(f => f.rule === "grid-span"), review: result.review };
  };

  it("checks the last occupied line, retaining literal spans and twelve-based shares", () => {
    expect(grid('<G columns={16}><Cell start={9} containerSpan={6}/><Cell span="full"/></G>')).toEqual({ issues: [], review: [] });
    expect(grid('<G columns={16}><Cell start={{base:2,md:"auto"}} span={{base:15,md:16}}/></G>').issues).toEqual([]);
    const conflict = grid('<G container columns={{base:4,lg:16}}><Cell start={{lg:5}} span={{lg:13}}/></G>');
    expect(conflict.issues[0]?.message).toContain("lg");
    expect(grid('<G columns={4}><Cell start={5}/></G>').issues).toHaveLength(1);
  });

  it("compares local spans only to their own tracks, including numeric presets", () => {
    expect(grid('<G container columns={{base:1,md:2,lg:3}}><Cell containerSpan={6}/></G>').issues).toEqual([]);
    expect(grid('<G container columns={{base:1,md:2,lg:3}}><Cell span={{lg:6}}/></G>').issues).toHaveLength(1);
    expect(grid('<G container><Cell containerSpan={{md:3}}/></G>').issues).toHaveLength(1);
    expect(grid('<G container><Cell containerSpan={8}/><Cell containerSpan={{md:2,lg:12}}/></G>').issues).toEqual([]);
    expect(grid('<G container={dynamic}><Cell containerSpan={6}/></G>').issues).toEqual([]);
  });

  it.each([
    ['<G><Cell span={8} /></G>', "base"],
    ['<G columns={2}>{<Cell span={3} />}</G>', "base"],
    ['<G columns={1}>{[<Cell key="a" span={2} />]}</G>', "base"],
    ['<G columns={2}>{true && <Cell span={3} />}</G>', "base"],
    ['<G columns={{base:4,md:2}}><Cell span={{md:3 as const}} /></G>', "md"],
    ['<G columns={{base:4,md:2,lg:4}}><><Cell span={{base:3,lg:4}} /></></G>', "md"],
    ['<Layout.Grid columns={2}><Layout.GridItem span={{lg:3}} /></Layout.Grid>', "lg"],
    ['<G columns={{base:2,md:6} as const}><Cell span={{base:3,md:6}} /></G>', "base"],
    ['<G columns={2}><Group><Cell span={3} /></Group></G>', "base"],
    ['<G columns={2}><R.Fragment><Cell span={3} /></R.Fragment></G>', "base"],
    ['<G columns={3} children={<Cell span={4} />} />', "base"],
    ['<G columns={2} className="flex-1"><Cell className="relative" span={3} /></G>', "base"],
  ])("identifies the first implicit track in %s", (jsx, at) => {
    const { issues, review } = grid(jsx);
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({ severity: "warn", element: "GridItem", message: expect.stringContaining(at) });
    expect(review).toEqual([]);
  });

  it.each([
    '<G columns={{base:1,md:2}}><Cell span={{base:1,md:2}} /></G>',
    '<G><Cell span={{base:4,md:8,lg:12}} /></G>',
    '<G columns={1}><div><Cell span={3} /></div></G>',
    '<G columns={1}><G columns={3}><Cell span={3} /></G></G>',
    '<Grid columns={1}><GridItem span={5} /></Grid>',
    '<G columns={fromData}><Cell /></G>',
    '<G columns={1}>{false && <Cell span={2}/>}</G>',
    '<G columns={1}>{ready && <Cell span={1} />}</G>',
    '<G columns={1}>{list.map(x => <div><Cell span={2} /></div>)}</G>',
    '<G columns={2}>{ready ? <Cell span={2} /> : <Cell />}</G>',
    '<G columns={1}><NotAFragment><Cell span={2} /></NotAFragment></G>',
    '<G columns={1} children={<Cell span={2} />}><Cell span={1}/></G>',
    '<G columns={1}>{rows.map(row => { const render = () => <Cell span={2}/>; return <div>{render()}</div>; })}</G>',
  ])("allows separate layout owners and matching tracks in %s", jsx => {
    expect(grid(jsx)).toEqual({ issues: [], review: [] });
  });

  it.each([
    '<G columns={count}><Cell span={3} /></G>',
    '<G columns={2}>{ready && <Cell span={3} />}</G>',
    '<G columns={1}>{list.map(x => <Cell key={x.id} span={2} />)}</G>',
    '<G columns={1}>{ready ? <Cell /> : <Cell span={3} />}</G>',
    '<G columns={1} style={{gridTemplateColumns:"1fr 1fr"}}><Cell span={2} /></G>',
    '<G columns={1}><Cell span={2} style={{gridColumn:"auto"}} /></G>',
    '<G columns={1}><Cell span={2} className={userClasses} /></G>',
    '<G {...attrs} columns={1}><Cell span={3} /></G>',
    '(G) => <G columns={1}><Cell span={2} /></G>',
    '({ Cell }) => <G columns={1}><Cell span={2} /></G>',
    '<G columns={1}><Cell span={getSpan()} /></G>',
    '<G columns={1}><Cell span={4} {...item} /></G>',
    '<G columns={1} className="md:grid-cols-3"><Cell span={{md:3}} /></G>',
    '<G columns={{base:1, md:other}}><Cell span={{base:1,md:2}} /></G>',
    '<G columns={1}>{rows.map(row => { if (row.ready) return <Cell span={2} />; return null; })}</G>',
    '<G columns={1}>{rows?.map(row => <Cell span={2}/> )}</G>',
    '<G columns={1} className="flex"><Cell span={2} /></G>',
    '<G columns={1} style={{display:"flex"}}><Cell span={2} /></G>',
    '<G columns={1}><Cell className="md:col-auto" span={{md:2}} /></G>',
    '<G columns={1}><Cell className="absolute" span={2} /></G>',
    '<G columns={1}><Cell style={{position: "fixed"}} span={2} /></G>',
    '<G columns={1}><Cell hidden={hidden} span={2} /></G>',
    '(Group) => <G columns={1}><Group><Cell span={2}/></Group></G>',
  ])("holds uncertain tracks for review without inventing an error in %s", jsx => {
    const { issues, review } = grid(jsx);
    expect(issues).toHaveLength(0);
    expect(review).toContainEqual(expect.objectContaining({ reason: expect.stringContaining("GridItem") }));
    expect(grid(jsx, true).review.some(r => r.reason.includes("GridItem"))).toBe(false);
  });

  it("matches the exact grid boundaries for every numeric column/span pair", () => {
    for (let columns = 1; columns <= 12; columns++) {
      const cells = Array.from({ length: 12 }, (_, i) => `<Cell span={${i + 1}} />`);
      const { issues, review } = grid(`<G columns={${columns}}>\n${cells.join("\n")}\n</G>`);
      expect(review).toEqual([]);
      expect(issues.map(f => f.line)).toEqual(cells.slice(columns).map((_, i) => columns + i + 2));
    }
  });
});

it("respects explicit unstyled rendering while retaining checks for dynamic props", () => {
  expect(texts('<Button unstyled className="rounded-full bg-primary" />', "layout-only-classname")).toEqual([]);
  const strict = resolveRules({ severity: { "layout-only-classname": "error" } });
  expect(texts('<Button unstyled className="text-center bg-primary" />', "layout-only-classname", { rules: strict })).toEqual(["text-center", "bg-primary"]);
  expect(texts('<Button unstyled={enabled} className="bg-primary" />', "layout-only-classname")).toEqual(["bg-primary"]);
  expect(texts('<Button unstyled={false} className="bg-primary" />', "layout-only-classname")).toEqual(["bg-primary"]);
});

import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { chromium } from "playwright";
import { it, expect } from "vitest";
import { designSystemModules } from "./modules";

const root = resolve(import.meta.dirname, "..");
const fixture = createRequire(resolve(root, "../tests/consumer/package.json"));

it.runIf(existsSync(chromium.executablePath()))("keeps layout choices at actual subgrid and panel breakpoints", async () => {
  const vite = await import(pathToFileURL(createRequire(fixture.resolve("vitest/package.json")).resolve("vite")).href);
  const server = await vite.createServer({
    root, configFile: false, server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true }, plugins: [designSystemModules(root)], oxc: { jsx: { runtime: "automatic" } },
  });
  const browser = await chromium.launch();
  try {
    const load = (name: string) => server.ssrLoadModule("/components/" + name + "/" + name + ".tsx");
    const { CardGroup, Card, CardTitle, CardDescription, CardHeader, CardContent, CardFooter } = await load("card");
    const { Stat, StatGroup } = await load("stat");
    const { SimpleGrid } = await load("simple-grid");
    const { Grid, GridItem } = await load("grid");
    const { FilterBar } = await load("filter-bar");
    const { Item, ItemContent, ItemTitle } = await load("item");
    const { DescriptionList, DescriptionItem } = await load("description-list");
    const { Empty } = await load("empty");
    const { Box } = await load("box");
    const { Container } = await load("container");
    const { Section } = await load("section");
    const { Stack } = await load("stack");
    const { PageShell } = await load("page-shell");
    const stories = await server.ssrLoadModule("/components/card/card.stories.tsx");
    const { ResponsiveInsets } = await server.ssrLoadModule("/components/box/box.stories.tsx");
    const { IndependentAxes } = await server.ssrLoadModule("/components/grid/grid.stories.tsx");
    const { ReadingWidth } = await server.ssrLoadModule("/components/container/container.stories.tsx");
    const examples = ["Centered", "Horizontal", "Media", "Split", "Profile", "Asymmetric"];
    const pair = (wrap: boolean) => ["A", "B"].map(key => wrap ? h("div", { key }, h(Section, null, key)) : h(Section, { key }, key));
    const html = renderToStaticMarkup(h("div", null,
      h(Grid, { id: "lines", container: true, columns: { base: 4, md: 8, lg: 16 }, gap: "xs" },
        h(GridItem, { start: { base: 1, md: 3 }, span: { base: 4, md: 6, lg: 14 }, subgrid: true },
          h(GridItem, { containerSpan: 6 }, "A"), h(GridItem, { containerSpan: 6 }, "B")),
        h(GridItem, { span: { base: "full", md: 8, lg: "full" } }, "C"),
        h(GridItem, { start: { base: 2, md: "auto" }, rowSpan: { base: 2, lg: 3 } }, "D")),
      h(Container, { id: "edges", gutter: { base: "clamp(8px, 5vw, 40px)", lg: "auto" } }),
      h(PageShell, { id: "rhythm", gutter: "3vw", title: "Title", filters: "Date", sectionGap: "fluid-section" }, "Text"),
      h("div", { style: { width: 680 } },
        h(SimpleGrid, { id: "fill", minChildWidth: "sm" }, h("div")),
        h(SimpleGrid, { id: "fit", minChildWidth: "sm", repeat: "auto-fit" }, h("div"))),
      h(CardGroup, { align: "compare", columns: 2, gridClassName: "gap-0" }, [1, 2, 3, 4].map(key =>
        h(Card, { key, textAlign: "center", actions: "start", className: "gap-xs" },
          h(CardHeader, { className: "gap-lg" }, h(CardTitle, null, "A"), h(CardDescription, null, "B")),
          h(CardContent, null, "C"), h(CardFooter, null, h("span", null, "D"))))),
      h(StatGroup, { label: "Metrics", align: "compare" }, h(Stat, { label: "Total", value: 42, className: "gap-lg" })),
      h("div", { className: "@container w-[320px]" }, h(Stack, { respondTo: "container", gap: { base: "xs", lg: "xl" } })),
      h("div", { id: "standalone" }, [1, 2].map(key => h(Section, { key, spacing: "auto" }, "X"))),
      h("div", { id: "native", className: "grid grid-cols-2 gap-md" }, pair(false)),
      h("div", { id: "nativeFlex", className: "flex flex-col gap-xs" }, pair(false)),
      h(Grid, { id: "ratio", container: true, columns: 4, className: "lg:grid-cols-2" }, h(GridItem, { containerSpan: 6 }, "A")),
      h(Grid, { id: "panelGrid", container: true, className: "max-w-[320px]" }, h(GridItem, null, "B")),
      h(Grid, { id: "cssTracks", container: true, style: { gridTemplateColumns: "1fr 1fr" } },
        h(GridItem, { containerSpan: 12 }, "A")),
      h(Grid, { id: "classTracks", container: true, columns: 3, className: "grid-cols-2" },
        h(GridItem, { containerSpan: 12 }, "A"), h(GridItem, { span: 4, className: "col-span-1" }, "B")),
      h(Grid, { id: "custom", container: true, columns: { base: 1, md: 2, lg: 3 } },
        h(GridItem, { containerSpan: 6 }, "A"), h(GridItem, { span: { base: 1, lg: 2 } }, "B")),
      h(PageShell, { id: "direct" }, pair(false)), h(PageShell, { id: "wrapped" }, pair(true)),
      h("div", { id: "insets" }, ResponsiveInsets.render()),
      h("div", { id: "axes" }, IndependentAxes.render()),
      h("div", { id: "reading" }, ReadingWidth.render()),
      h(Stack, { id: "siblings", gap: "xs" }, pair(false)),
      h(Grid, { id: "peers", columns: 2 }, pair(false)),
      h(PageShell, { id: "no-gap", spacing: "none" }, pair(false)),
      h(Stack, { id: "partial", gap: { lg: "xl" }, direction: { lg: "row" }, rowGap: "xs" }),
      h(Box, { id: "axis", p: { base: "md", lg: "xl" }, px: "xs" }),
      h(Container, { id: "edge", className: "px-0" }),
      h(Container, { id: "position", size: "sm", position: { base: "start", lg: "end" }, gutter: { base: "xs", lg: "none" } }),
      h(CardGroup, { id: "responsive", align: "compare", columns: 2, gridClassName: "gap-0 lg:gap-y-xl" }, [1, 2, 3, 4].map(key =>
        h(Card, { key, className: "gap-xs lg:gap-xl" }, h(CardHeader, null, "Title"), h(CardContent, null, "Body")))),
      h(StatGroup, { id: "measure", align: "compare", label: "Metrics" }, h(Stat, { label: "Total", value: 2, className: "gap-xs lg:gap-xl" })),
      h(CardGroup, { id: "single", align: "compare", gridClassName: "grid-cols-1" }, h(Card, { className: "flex-row" }, "Detail")),
      h("div", { className: "@container max-w-[320px]" },
        h(PageShell, { id: "embedded", respondTo: "container", sidebar: "Nav" }, "Panel")),
      h(CardGroup, { id: "inline", align: "compare", columns: 2 },
        h(Card, { style: { gap: 31 } }, h(CardHeader, null, "Title"), h(CardContent, null, "One")),
        h(Card, { style: { rowGap: 31 } }, h(CardContent, null, "Two"))),
      h(CardGroup, { id: "local", align: "compare", columns: 2 },
        h(Card, { className: "gap-xs @min-[42rem]:gap-xl" }, h(CardHeader, null, "Title"), h(CardContent, null, "Body"))),
      h(CardGroup, { id: "mixed", align: "compare", columns: 2, gridClassName: "gap-lg" },
        h(Card, { unstyled: true }, "Unstyled"), h(Card, null, "Styled")),
      h(StatGroup, { id: "statRows", align: "compare", label: "Rows", gridClassName: "grid-cols-2 gap-xs lg:gap-y-xl" },
        [1, 2, 3, 4].map(key => h(Stat, { key, label: "Metric", value: key }))),
      h(Item, { id: "cssColumn", className: "md:flex-col" }, h(ItemContent, null, h(ItemTitle, null, "Title"))),
      h(FilterBar, { label: "Filter", classNames: { row: "flex-col" }, onApply() {}, onReset() {} }, h("input", { "aria-label": "Search" })),
      h(CardGroup, { id: "noHeaders", columns: 2, align: "compare" },
        [1, 2, 3, 4].map(key => h(Card, { key, variant: "flat" }, key < 3 && h(CardHeader, null, "Title"), h(CardContent, null, "Content")))),
      h(CardGroup, { id: "free", columns: 2, align: "compare" },
        h(Card, { className: "gap-xs @min-[44rem]:gap-xl" }, h(CardHeader, null, "A"), h(CardContent, null, "B")),
        h(Card, { className: "gap-xs @min-[44rem]:gap-xl" }, h(CardHeader, null, "A"), h(CardContent, null, "B"))),
      h(CardGroup, { id: "nestedGap", columns: 2, align: "compare" },
        h(Card, { style: { gap: "clamp(12px, calc(8px + 1vw), 40px) 4px" } }, h(CardHeader, null, "A"), h(CardContent, null, "B"))),
      h(CardGroup, { id: "pairedGap", columns: 2, align: "compare" },
        h(Card, { className: "gap-[21px_8px]" }, h(CardHeader, null, "A"), h(CardContent, null, "B"))),
      h(CardGroup, { id: "variableGap", columns: 2, align: "compare" },
        h(Card, { className: "[--card-body-gap:31px]" }, h(CardHeader, null, "A"), h(CardContent, null, "B"))),
      h(Item, { id: "column", direction: "column" }, h(ItemContent, null, h(ItemTitle, null, "Title"))),
      h(DescriptionList, { id: "terms", gridClassName: "grid-cols-3" }, h(DescriptionItem, { term: "Term" }, "Value")),
      h(Empty, { align: "start", textAlign: "end", title: "Independent" }),
      h("div", { id: "placement", style: { width: 640, display: "grid" } },
        h(Grid, { container: true, className: "w-[240px] justify-self-end" }),
        h(Grid, { container: true, style: { width: 240, justifySelf: "end" } }),
        h(Grid, { container: true, className: "hidden md:grid" })),
      h("div", { style: { width: 700, display: "grid" } },
        h(Grid, { id: "square", container: true, className: "size-[240px] justify-self-end", gap: "clamp(4px, 0px, 20px)" }),
        h(Grid, { id: "minimum", container: true, className: "hidden min-[500px]:grid" }),
        h(Grid, { id: "maximum", container: true, className: "max-[1800px]:hidden" })),
      h(Grid, { id: "viewportHalf", columns: 4 }, h(GridItem, { containerSpan: 6 })),
      ...[480, 650].map(width => h(CardGroup, { key: width, id: "compare" + width, style: { width },
        align: "compare", autoColumns: false, gridClassName: "grid-cols-2" },
        [1, 2].map(i => h(Card, { key: i, variant: "flat" },
          h(CardHeader, null, h(CardTitle, null, "A", i === 1 && h("br"), "B")), h(CardContent, null, "Body"))))),
      examples.map(key => h("div", { id: key, key }, stories[key].render(stories[key].args ?? {}))),
    ));
    const css = (file: string) => readFileSync(file, "utf8");
    const sheet = await fixture("tailwindcss").compile(css(fixture.resolve("tailwindcss/index.css")) + "\n" + css(resolve(root, "dist/tokens.css")));
    const page = await browser.newPage();
    await page.setContent("<!doctype html>" + html);
    const classes = await page.evaluate(() => Array.from(document.querySelectorAll("[class]")).flatMap(el => [...el.classList]));
    await page.addStyleTag({ content: sheet.build(classes) });
    for (const width of [360, 543, 544, 671, 672, 768, 895, 896, 1024, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      const actual = await page.evaluate(() => {
        const el = (selector: string) => document.querySelector(selector)!;
        const css = (selector: string) => getComputedStyle(el(selector));
        const rect = (selector: string) => el(selector).getBoundingClientRect();
        return {
          columns: css("#lines").gridTemplateColumns.split(" ").length,
          subgrid: css("#lines > div").gridTemplateColumns,
          half: rect("#lines > div > div").width * 2 + 8 - rect("#lines > div").width,
          start: css("#lines > div").gridColumnStart,
          end: rect("#lines").right - rect("#lines > div").right,
          full: rect("#lines > :nth-child(2)").width,
          reset: css("#lines > :last-child").gridColumnStart, rows: css("#lines > :last-child").gridRowEnd,
          padding: parseFloat(css("#edges").paddingInlineStart), header: parseFloat(css("#rhythm header").paddingInlineStart),
          filters: parseFloat(css("#rhythm [data-slot=page-shell-filters]").paddingInlineStart),
          body: parseFloat(css("#rhythm [data-slot=page-shell-content]").paddingInlineStart),
          gap: parseFloat(css("#rhythm [data-slot=page-shell-content]").rowGap),
          fill: rect("#fill > div").width, fit: rect("#fit > div").width,
        };
      });
      expect(actual).toMatchObject({ columns: width < 672 ? 4 : width < 896 ? 8 : 16, full: width,
        start: width < 672 ? "1" : "3", reset: width < 672 ? "2" : "auto",
        rows: width < 896 ? "span 2" : "span 3", fit: 680 });
      expect(actual.subgrid).toMatch(/^subgrid/);
      expect(Math.abs(actual.end) + Math.abs(actual.half)).toBeLessThan(0.1);
      expect(actual.fill).toBeCloseTo(216);
      expect(actual.padding).toBeCloseTo(width >= 1024 ? 24 : Math.min(width * 0.05, 40));
      expect(actual.body).toBeCloseTo(width * 0.03);
      expect(actual.header).toBeCloseTo(actual.body);
      expect(actual.filters).toBeCloseTo(actual.body);
      expect(actual.gap).toBeCloseTo(Math.max(64, Math.min(128, 2.343 * 16 + width * 0.07072)), 1);
      expect(await page.evaluate(() => {
        const el = (id: string) => document.getElementById(id)!;
        return [el("square").parentElement!.offsetWidth, getComputedStyle(el("square")).columnGap,
          ...["minimum", "maximum"].map(id => getComputedStyle(el(id).parentElement!).display === "none")];
      })).toEqual([240, "4px", width < 500, true]);
      expect(await page.evaluate(() => [
        getComputedStyle(document.querySelector("#ratio > div")!).gridColumnStart,
        getComputedStyle(document.querySelector("#panelGrid")!).gridTemplateColumns.split(" ").length,
        ...["cssTracks", "classTracks"].map(id => getComputedStyle(document.getElementById(id)!).gridTemplateColumns.split(" ").length),
        getComputedStyle(document.querySelector("#classTracks > :last-child")!).gridColumnStart,
      ]), String(width)).toEqual([width < 1024 ? "span 2" : "span 1", 1, 2, 2, "span 1"]);
      expect(await page.evaluate(() => {
        const parent = document.querySelector("#placement")!;
        return [...Array.from(parent.children).slice(0, 2).map(el => el.getBoundingClientRect().x - parent.getBoundingClientRect().x),
          getComputedStyle(parent.lastElementChild!).display === "none",
          getComputedStyle(document.querySelector("#viewportHalf > div")!).gridColumnStart];
      })).toEqual([400, 400, width < 768, "span 2"]);
      expect(await page.evaluate(() => [480, 650].map(n => {
        const [left, right] = document.querySelectorAll("#compare" + n + " [data-slot=card-content]");
        return left.getBoundingClientRect().top - right.getBoundingClientRect().top;
      }))).toEqual([0, 0]);
      const free = await page.evaluate(() => {
        const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
        const space = (id: string) => Math.round(box(id + " [data-slot=card-content]").top - box(id + " [data-slot=card-header]").bottom);
        return [space("#pairedGap"), space("#free"), space("#nestedGap"), space("#variableGap"),
          box("#noHeaders [data-slot=card]:last-child > div").top - box("#noHeaders [data-slot=card]:last-child").top,
          box("#cssColumn > div").height - box("#cssColumn p").height, box("fieldset").height - box("fieldset input").height];
      });
      expect(free, String(width)).toEqual([21, width < 704 ? 8 : 32, Math.round(8 + width / 100), width < 544 ? 16 : 31, 0, 0, 0]);
      const result = await page.evaluate(() => {
        const pick = (s: string) => document.querySelector(s)!;
        const gap = (a: Element, b: Element) => Math.round(b.getBoundingClientRect().top - a.getBoundingClientRect().bottom);
        const cards = document.querySelectorAll("[data-slot=card]");
        const header = pick("[data-slot=card-header]");
        const stat = pick("[data-slot=stat]");
        return [gap(cards[0], cards[innerWidth >= 544 ? 2 : 1]), gap(header.firstElementChild!, header.lastElementChild!),
          gap(header, pick("[data-slot=card-content]")), gap(stat.firstElementChild!, stat.lastElementChild!),
          getComputedStyle(pick("[data-slot=stack]")).gap, getComputedStyle(pick("h3")).textAlign,
          Math.round(pick("[data-slot=card-footer] span").getBoundingClientRect().left - pick("[data-slot=card-footer]").getBoundingClientRect().left),
          ...["standalone", "direct", "wrapped"].map(id => {
            const [a, b] = document.querySelectorAll("#" + id + " section");
            return gap(a, b);
          })];
      });
      const layout = await page.evaluate(() => {
        const axes = getComputedStyle(document.querySelector("#axes [data-slot=grid]")!);
        const insets = getComputedStyle(document.querySelector("#insets > div")!);
        const reading = document.querySelector("#reading > div")!.getBoundingClientRect();
        return [axes.gridTemplateColumns.split(" ").length, axes.rowGap, axes.columnGap, axes.justifyItems,
          insets.paddingLeft, insets.textAlign, Math.round(reading.right)];
      });
      const tracks = await page.evaluate(() => {
        const cards = document.querySelectorAll("#responsive [data-slot=card]");
        const stat = document.querySelector("#measure [data-slot=stat]")!;
        const gap = (a: Element, b: Element) => Math.round(b.getBoundingClientRect().top - a.getBoundingClientRect().bottom);
        return [gap(cards[0].children[0], cards[0].children[1]), gap(cards[0], cards[innerWidth >= 544 ? 2 : 1]),
          gap(stat.children[0], stat.children[1]), getComputedStyle(document.querySelector("#single [data-slot=card]")!).display];
      });
      expect(tracks, String(width)).toEqual(width < 1024 ? [8, 0, 8, "flex"] : [32, 32, 32, "flex"]);
      expect(await page.evaluate(() => {
        const [a, b, c, d] = Array.from(document.querySelectorAll("#native section,#nativeFlex section"), e => e.getBoundingClientRect());
        const grid = document.getElementById("custom")!;
        return [b.top - a.top, d.top - c.bottom, getComputedStyle(grid).gridTemplateColumns.split(" ").length,
          ...Array.from(grid.children, e => getComputedStyle(e).gridColumnStart)];
      }), String(width)).toEqual([0, 8, width < 672 ? 1 : width < 896 ? 2 : 3, ...Array(2).fill(width < 896 ? "span 1" : "span 2")]);
      expect(await page.locator('#embedded [data-slot="page-shell-sidebar"]').isVisible()).toBe(false);
      const composites = await page.evaluate(() => {
        const boxes = (s: string) => Array.from(document.querySelectorAll(s), el => el.getBoundingClientRect());
        const [header, first, second] = boxes("#inline [data-slot=card-header], #inline [data-slot=card-content]");
        const [a, b] = boxes("#local [data-slot=card] > *");
        const [group, card] = boxes("#mixed, #mixed [data-unstyled]");
        const [one, , three] = boxes("#statRows [data-slot=stat]");
        const [body, title] = boxes("#column > div, #column p");
        const empty = document.querySelector("[data-slot=empty]")!;
        const css = getComputedStyle(empty);
        // Chromium versions serialize start alignment differently. Verify the actual content edge.
        const offset = empty.firstElementChild!.getBoundingClientRect().left - empty.getBoundingClientRect().left - parseFloat(css.paddingLeft);
        return [first.top - header.bottom, innerWidth >= 544 ? first.top - second.top : 0,
          b.top - a.bottom, card.top - group.top, three.top - one.bottom, body.height - title.height,
          getComputedStyle(document.querySelector("#terms")!).gridTemplateColumns.split(" ").length, offset, css.textAlign];
      });
      expect(composites, String(width)).toEqual([31, 0, width < 672 ? 8 : 32, 0, width < 1024 ? 8 : 32, 0, 3, 0, "end"]);
      const combined = await page.evaluate(() => {
        const pair = (id: string) => Array.from(document.querySelectorAll(id + " section"), el => el.getBoundingClientRect());
        const [a, b] = pair("#siblings"), [c, d] = pair("#peers"), [e, f] = pair("#no-gap");
        const stack = getComputedStyle(document.querySelector("#partial")!);
        const box = getComputedStyle(document.querySelector("#axis")!);
        const frame = document.querySelector("#position")!;
        return [getComputedStyle(document.querySelector("#edge")!).paddingLeft, b.top - a.bottom, d.top - c.top, f.top - e.bottom, stack.flexDirection, stack.rowGap, stack.columnGap,
          box.paddingLeft, box.paddingTop, getComputedStyle(frame).paddingLeft,
          innerWidth < 1024 ? frame.getBoundingClientRect().left : innerWidth - frame.getBoundingClientRect().right];
      });
      expect(combined, String(width)).toEqual(["0px", 8, 0, 0, width < 1024 ? "column" : "row", "8px", width < 1024 ? "16px" : "32px",
        "8px", width < 1024 ? "16px" : "32px", width < 1024 ? "8px" : "0px", 0]);
      expect(layout, String(width)).toEqual([width < 672 ? 1 : width < 896 ? 2 : 3, "16px", "4px",
        width < 672 ? "stretch" : width < 896 ? "center" : "end",
        width < 768 ? "12px" : "24px", width < 768 ? "center" : width < 1024 ? "start" : "end", width]);
      expect(await page.evaluate(ids => ids.filter(id => {
        const el = document.getElementById(id)!;
        return el.scrollWidth > el.clientWidth + 1;
      }), examples), "Card examples at " + width).toEqual([]);
      expect(await page.locator("#Centered h3").evaluate(el => getComputedStyle(el).textAlign)).toBe("center");
      expect(await page.locator("#Media h3").evaluate(el => getComputedStyle(el).textAlign)).toBe("end");
      expect(result, String(width)).toEqual([0, 24, 8, 24, "8px", "center", 0, 48, 48, 48]);
    }
  } finally {
    await browser.close();
    await server.close();
  }
}, 60_000);

// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { it, expect } from "vitest";
import { extractPropsSchema, readJsxElement, setJsxProps, SourceEditError } from "../../core/src/source/jsx.js";
import type { InspectResult, Selection } from "./api.ts";
import { previewEdits, rowsOf, withDefaults } from "./screens/Inspect.tsx";

const read = (path: string) => readFileSync(resolve(import.meta.dirname, "../../../design-system/components", path), "utf8");
const layoutSource = read("utils/layout.ts");
const schema = (name: string) => {
  const path = name.replace(/Item|Group/, "").toLowerCase();
  return extractPropsSchema(read(path + "/" + path + ".tsx"), name, { layoutSource });
};
const selection: Selection = { component: "Grid", src: "a.tsx:1:1", instances: 1, props: { gap: { kind: "object" } } };
const inspect = (code: string, name = "Grid"): InspectResult => ({
  revision: "snapshot", ref: { kind: "jsx", file: "a.tsx", line: 1, column: 1 }, schema: schema(name),
  findings: [], element: readJsxElement(code, 1, 1)!,
});

it("offers the installed widths, padding, alignment and numeric tracks", () => {
  const fields = (name: string, key: string) => schema(name).find(s => s.name === key);
  expect(fields("Stack", "respondTo")?.options).toEqual(["viewport", "container"]);
  expect(fields("Box", "maxWidth")?.options).toContain("measure");
  expect(fields("Box", "px")?.options).toContain("inset");
  expect(fields("Grid", "justifyItems")?.options).toEqual(["start", "center", "end", "stretch"]);
  expect(fields("CardGroup", "columns")).toMatchObject({ numeric: true, options: ["1", "2", "3", "4"] });
  expect(fields("Grid", "columns")).toMatchObject({ numeric: true, responsive: true });
});

it("previews and writes multiple breakpoint changes without losing unedited values", () => {
  const code = '<Grid gap="sm" columns={{ base: 1, md: 3 }} align={{ lg: "end" }} />';
  const info = inspect(code);
  const rows = rowsOf(selection, info, "md");
  expect(rows.find(r => r.key === "columns.md")?.attr?.value).toBe(3);
  expect(rows.find(r => r.key === "gap.md")?.attr).toBeUndefined();
  const edits = { "gap.md": "related", "gap.lg": "block", "columns.md": 6, "align.lg": null };
  expect(previewEdits(edits, info)).toEqual({ gap: { base: "sm", md: "related", lg: "block" }, columns: { base: 1, md: 6 }, align: undefined });
  const after = setJsxProps(code, 1, 1, "Grid", edits, info.schema);
  expect(after).toBe('<Grid gap={{"base":"sm","md":"related","lg":"block"}} columns={{"base":1,"md":6}} />');
  expect(setJsxProps('<Grid />', 1, 1, "Grid", { "gap.base": "md" }, info.schema)).toBe('<Grid gap="md" />');
  expect(() => setJsxProps(code, 1, 1, "Grid", { "columns.base": "3" }, info.schema)).toThrow(SourceEditError);
  expect(() => setJsxProps(code, 1, 1, "Grid", { "gap.xl": "sm" }, info.schema)).toThrow(SourceEditError);
});

it("preserves numeric containerSpan presets and explicit maps", () => {
  const code = "<GridItem containerSpan={6} />";
  const info = inspect(code, "GridItem");
  expect(rowsOf(selection, info, "md").some(r => r.key === "containerSpan")).toBe(true);
  expect(() => setJsxProps(code, 1, 1, "GridItem", { "containerSpan.md": 2 }, info.schema)).toThrow(SourceEditError);
  expect(setJsxProps("<GridItem />", 1, 1, "GridItem", { "containerSpan.base": 2 }, info.schema)).toBe('<GridItem containerSpan={{"base":2}} />');
});

it.each(["gap={space}", "gap={{ base: value }}", "gap={{ ...sizes }}", "gap={{ [name]: 'lg' }}",
  "gap={{ md: 'md', md: 'lg' }}", "gap={{ /* keep */ lg: 'sm' }}", "gap={{ sm: 'md' }}", "gap='custom'", "{...props}"])(
  "leaves non-literal or unknown layout inputs alone (%s)", attr => {
    const code = "<Grid " + attr + " />";
    const info = inspect(code);
    expect(rowsOf(selection, info, "lg").find(r => r.key === "gap")?.attr?.kind).toBe("expression");
    expect(() => setJsxProps(code, 1, 1, "Grid", { "gap.md": "group" }, info.schema)).toThrow(SourceEditError);
  });

it("preserves mobile gap and grid defaults when only a wider breakpoint changes", () => {
  const info = inspect("<Grid />");
  const edits = { "gap.lg": "group", "columns.md": 3 };
  expect(previewEdits(withDefaults(edits, info, {}), info)).toEqual({
    gap: { base: "md", lg: "group" }, columns: { base: 4, md: 3, lg: 12 },
  });
  expect(previewEdits(withDefaults({ ...edits, container: true }, info, {}), info).columns).toEqual({ base: 1, md: 3, lg: 12 });
});

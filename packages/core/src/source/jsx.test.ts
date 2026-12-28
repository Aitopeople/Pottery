import { describe, expect, it } from "vitest";
import { extractPropsSchema, findComponentExports, findPageExports, findUiUsages, readMetaTitle, readJsxElement, readStoryArgs, setJsxProps, setStoryArgs, SourceEditError } from "./jsx.js";
import { withLocale } from "../i18n/index.js";

const moduleOf = (s: string) => (s.startsWith("@/components/ui/") ? s.slice("@/components/ui/".length) : undefined);

const PAGE = `import { Button } from "@/components/ui/button";
import * as T from "@/components/ui/tabs";
import { useState } from "react";

export function Page({ busy }: { busy: boolean }) {
  return (
    <div>
      <Button variant="secondary" size={"sm"} disabled={busy}>
        저장
      </Button>
      <T.Tabs defaultValue="a" />
      <Button {...rest} />
    </div>
  );
}
`;

describe("inspect: source", () => {
  it("finds JSX elements imported from the components dir", () => {
    const usages = findUiUsages(PAGE, moduleOf);
    expect(usages.map((u) => [u.name, u.module, u.line, u.column])).toEqual([
      ["Button", "button", 8, 7],
      ["T.Tabs", "tabs", 11, 7],
      ["Button", "button", 12, 7],
    ]);
    expect(PAGE.slice(usages[0].insertAt - 6, usages[0].insertAt)).toBe("Button");
  });

  it("reads literal, computed and children props", () => {
    const info = readJsxElement(PAGE, 8, 7)!;
    expect(info.name).toBe("Button");
    expect(info.endLine).toBe(8);
    expect(info.attributes).toEqual([
      { name: "variant", kind: "literal", value: "secondary", source: '"secondary"' },
      { name: "size", kind: "literal", value: "sm", source: '{"sm"}' },
      { name: "disabled", kind: "expression", source: "{busy}" },
      { name: "children", kind: "literal", value: "저장", source: "저장" },
    ]);
  });

  it("rewrites, adds and removes literal props and keeps formatting", () => {
    const out = setJsxProps(PAGE, 8, 7, "Button", { variant: "danger", size: null, type: "button", children: "삭제" });
    expect(out).toContain('<Button variant="danger" disabled={busy} type="button">\n        삭제\n      </Button>');
    expect(() => setJsxProps(PAGE, 8, 7, "Button", { disabled: true })).toThrow(SourceEditError);
    expect(() => withLocale("ko", () => setJsxProps(PAGE, 8, 7, "Input", { size: "lg" }))).toThrow(/Input이 아니라 Button/);
    expect(() => withLocale("en", () => setJsxProps(PAGE, 8, 7, "Input", { size: "lg" }))).toThrow(/is Button, not Input/);
    // New props go after a spread so they win.
    expect(setJsxProps(PAGE, 12, 7, "Button", { size: "lg", loading: false })).toContain('<Button {...rest} size="lg" loading={false} />');
    expect(setJsxProps(PAGE, 11, 7, "T.Tabs", { defaultValue: 'say "hi"' })).toContain('<T.Tabs defaultValue={"say \\"hi\\""} />');
  });

  it("rewrites story args", () => {
    const story = `export default { title: "Actions/Button", component: Button, args: { children: "저장" } };
export const Default = {};
export const Ghost = { args: { variant: "ghost", size: "sm" } };
`;
    expect(setStoryArgs(story, "Default", { variant: "danger" })).toContain('export const Default = { args: { variant: "danger" } };');
    const ghost = setStoryArgs(story, "Ghost", { variant: "secondary", size: null, disabled: true });
    expect(ghost).toContain('export const Ghost = { args: { variant: "secondary", disabled: true } };');
    expect(() => setStoryArgs(story, "Missing", { a: 1 })).toThrow(SourceEditError);
    expect(readStoryArgs(story, "Ghost")).toEqual([
      { name: "variant", kind: "literal", value: "ghost", source: '"ghost"' },
      { name: "size", kind: "literal", value: "sm", source: '"sm"' },
    ]);
    expect(readStoryArgs(story, "Default")).toEqual([]);
  });

  it("reads a prop schema from the component source", () => {
    const button = `import * as React from "react";
const variants = { primary: "a", secondary: "b", ghost: "c" } as const;
const sizes = { sm: "", md: "" } as const;
interface Shared { /** 버튼 아래 보조 문구 */ hint?: string }
export interface ButtonProps extends Omit<React.ComponentProps<typeof Base>, "className">, Shared {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  tone?: "neutral" | "danger";
  loading?: boolean;
  count?: number;
  icon?: React.ReactNode;
  onPress?: () => void;
  className?: string;
}
export function Button({ variant = "primary", size = "md", loading = false, ...props }: ButtonProps) { return null; }
export const Chip = ({ label }: Omit<ButtonProps, "tone" | "count"> & { label: string }) => null;
`;
    const schema = extractPropsSchema(button, "Button");
    const by = Object.fromEntries(schema.map((s) => [s.name, s]));
    expect(by.variant).toEqual({ name: "variant", type: "select", options: ["primary", "secondary", "ghost"], default: "primary" });
    expect(by.size.options).toEqual(["sm", "md"]);
    expect(by.tone.options).toEqual(["neutral", "danger"]);
    expect(by.loading).toMatchObject({ type: "boolean", default: false });
    expect(by.count.type).toBe("number");
    expect(by.icon.type).toBe("node");
    expect(by.hint).toMatchObject({ type: "string", description: "버튼 아래 보조 문구" });
    expect(by.onPress).toBeUndefined();
    const chip = extractPropsSchema(button, "Chip").map((s) => s.name);
    expect(chip).toContain("label");
    expect(chip).toContain("variant");
    expect(chip).not.toContain("tone");
    expect(chip).not.toContain("count");
    // DOM-typed parts still expose className when they take it.
    const card = `export function Card({ className, ...props }: React.ComponentProps<"div">) { return null; }`;
    expect(extractPropsSchema(card, "Card")).toEqual([{ name: "className", type: "string" }]);
  });

  it("keeps callback contracts out of the editor and distinguishes declarations from inferred props", () => {
    const source = `
      interface Shared { label: string; hidden: number; onClose?(): void }
      type Props = Omit<Shared, "hidden"> & {
        value: number | null;
        onChange: (next: number) => void;
        tone?: "plain" | "bright";
      };
      export function Picker({ className, tone = "plain", ...props }: Props & React.HTMLAttributes<HTMLDivElement>) {}
    `;
    expect(extractPropsSchema(source, "Picker").map(p => p.name)).toEqual(["label", "value", "tone", "className"]);
    expect(extractPropsSchema(source, "Picker", { declarations: true })).toEqual([
      { name: "label", type: "string", required: true, declaration: "label: string" },
      { name: "onClose", type: "other", required: false, declaration: "onClose?(): void" },
      { name: "value", type: "number", required: true, declaration: "value: number | null" },
      { name: "onChange", type: "other", required: true, declaration: "onChange: (next: number) => void" },
      { name: "tone", type: "select", options: ["plain", "bright"], default: "plain", required: false, declaration: 'tone?: "plain" | "bright"' },
      { name: "className", type: "string" },
    ]);
    const partial = "type Row = { label: string }; export function Entry(props: Partial<Row>) {}";
    expect(extractPropsSchema(partial, "Entry", { declarations: true })).toEqual([]);
  });

  it("keeps only common fields of every mode and ignores identically named nested definitions", () => {
    const code = `
      const tones = { warm: "", soft: "" };
      type Size = "small" | "large";
      interface Shared { size?: Size; tone?: keyof typeof tones; active: boolean }
      interface One extends Shared { many?: false; value?: string; caption?: string }
      interface Many extends Shared { many: true; value?: string[]; caption?: string }
      type Options = (One | Many) & { required: number };
      function hidden() {
        interface Shared { unsafe: string }
        const tones = { nested: true };
        function Picker(props: Shared) {}
      }
      export function Picker({ size = "small" }: Options) {}
      export function Generic<Size>({ size }: { size?: Size }) {}
    `;
    const fields = extractPropsSchema(code, "Picker");
    expect(fields).toEqual([
      { name: "caption", type: "string" },
      { name: "size", type: "select", options: ["small", "large"], default: "small" },
      { name: "tone", type: "select", options: ["warm", "soft"] },
      { name: "active", type: "boolean" },
      { name: "required", type: "number" },
    ]);
    expect(extractPropsSchema(code, "Generic")).toEqual([{ name: "size", type: "other" }]);
    expect(extractPropsSchema(code, "Picker", { declarations: true }).filter(p => p.required).map(p => p.name)).toEqual(["active", "required"]);
    expect(extractPropsSchema("type Nested = Nested | { x: string }; function X(p: Nested) {}", "X")).toEqual([]);
    expect(extractPropsSchema("type X = { opt?: boolean } | { opt: boolean }; function Y(p: X) {}", "Y")).toEqual([]);
  });

  it("resolves local editor aliases safely without rewriting declarations", () => {
    const source = `
      type Short = "wrap" | "truncate";
      export type OverflowMode = (Short | "fade") | Short;
      type Click = () => void;
      type Loop = Loop | "bad";
      type Choice<T> = "guess";
      export function Cell({ mode = "wrap" }: { mode?: OverflowMode | null; onClick?: Click; ext: NS.Short; recursive?: Loop; generic: Choice<string> }) {}
    `;
    const fields = extractPropsSchema(source, "Cell");
    expect(fields).toEqual([
      { name: "mode", type: "select", options: ["wrap", "truncate", "fade"], default: "wrap" },
      { name: "ext", type: "other" }, { name: "recursive", type: "other" }, { name: "generic", type: "other" },
    ]);
    const props = extractPropsSchema(source, "Cell", { declarations: true });
    expect(props[0]).toEqual({ ...fields[0], required: false, declaration: "mode?: OverflowMode | null" });
    expect(props[1]).toMatchObject({ name: "onClick", type: "other", declaration: "onClick?: Click" });
  });

  it("finds the components a page module exports", () => {
    const page = `import { memo } from "react";
export default function OrdersPage() { return null; }
export function OrderRow() { return null; }
export const Summary = () => null;
export const Badge2 = memo(() => null);
export const columns = [];
export function useOrders() { return []; }
export type PageProps = { a: string };
const Inner = () => null;
export { Inner as Panel };
`;
    expect(findComponentExports(page)).toEqual(["default", "OrderRow", "Summary", "Badge2", "Panel"]);
    expect(findComponentExports(`const App = () => null;
export default App;`)).toEqual(["default"]);
    expect(findComponentExports(`export const config = { a: 1 };`)).toEqual([]);
  });

  it("keeps as pages only the components that render without props", () => {
    const page = `import { memo, forwardRef } from "react";
import type { Order } from "./orders";
interface DialogProps { order: Order; open: boolean }
type CardProps = { title?: string };
export default function OrdersPage() { return null; }
export function RefundDialog({ order, open }: DialogProps) { return null; }
export function Card({ title }: CardProps) { return null; }
export const Row = ({ order }: { order: Order }) => null;
export const Note = ({ text = "Hi" }) => null;
export const Panel = memo(({ id }: { id?: string }) => null);
export const Field = forwardRef((props: { label: string }, ref) => null);
export function Shell(props: React.ComponentProps<"div">) { return null; }
export function Legacy(props) { return null; }
const Inner = ({ order }: { order: Order }) => null;
export { Inner as Summary };
`;
    expect(findPageExports(page)).toEqual(["default", "Card", "Note", "Panel", "Legacy"]);
    expect(findPageExports(`const App = ({ order }: { order: string }) => null;
export default App;`)).toEqual([]);
  });

  it("reads the CSF meta title, not a title arg further down", () => {
    expect(readMetaTitle(`export default { title: "Actions/Button", component: Button };`)).toBe("Actions/Button");
    expect(readMetaTitle(`const meta = { title: "Data/Card" } satisfies Meta;\nexport default meta;`)).toBe("Data/Card");
    expect(readMetaTitle(`const meta = { component: Card } satisfies Meta;\nexport default meta;\nexport const A = { args: { title: "Welcome" } };`)).toBeUndefined();
    expect(readMetaTitle(`function t() { toast.add({ title: "x" }); }\nexport default { component: Toast };`)).toBeUndefined();
  });

  it("removes neighbouring args and keeps edits after spreads", () => {
    const story = `export const Primary = { args: { a: 1, b: 2 } };\nexport const Three = { args: { a: 1, b: 2, c: 3 } };\nexport const Big = { ...Primary, name: "Big" };\n`;
    expect(setStoryArgs(story, "Primary", { a: null, b: null })).toContain("export const Primary = { args: { } };");
    expect(setStoryArgs(story, "Three", { b: null, c: null })).toContain("export const Three = { args: { a: 1 } };");
    expect(setStoryArgs(story, "Big", { size: "lg" })).toContain('export const Big = { ...Primary, name: "Big", args: { size: "lg" } };');
  });

  it("reads children as rendered and writes them back exactly", () => {
    const code = `import { Button } from "@/components/ui/button";\nconst a = <Button>Save &amp; close</Button>;\n`;
    const info = readJsxElement(code, 2, 11)!;
    expect(info.attributes.find((a) => a.name === "children")?.value).toBe("Save & close");
    expect(setJsxProps(code, 2, 11, "Button", { children: "Save & close" })).toContain('<Button>{"Save & close"}</Button>');
    expect(setJsxProps(code, 2, 11, "Button", { children: "a\nb" })).toContain('<Button>{"a\\nb"}</Button>');
  });
});

it("edits literal slot classes independently without overwriting computed code", () => {
  const component = 'function Card({classNames}: { classNames?: Partial<Record<"root" | "title", string>> }) {}';
  expect(extractPropsSchema(component, "Card")[0].slots).toEqual(["root", "title"]);
  const change = (src: string) => setJsxProps(src, 1, 1, "Card", { "classNames.title": "text-xl", unstyled: true });
  expect(change("<Card />")).toContain('classNames={{"title":"text-xl"}}');
  const edited = change('<Card classNames={{root: "p-0", title: "text-sm"}} />');
  expect(readJsxElement(edited, 1, 1)?.attributes.map(a => [a.name, a.value])).toEqual([
    ["classNames.root", "p-0"], ["classNames.title", "text-xl"], ["unstyled", true],
  ]);
  expect(setJsxProps(edited, 1, 1, "Card", { "classNames.title": null })).toContain('classNames={{"root":"p-0"}}');
  for (const attrs of ['classNames={styles}', 'classNames={{...styles}}', 'classNames={{title: compute()}}', '{...props}']) {
    expect(() => change("<Card " + attrs + " />")).toThrow(SourceEditError);
  }
});

it("retains numeric breakpoint controls alongside custom CSS track strings", () => {
  const schema = extractPropsSchema(`import type { Responsive } from "@/lib/layout";
    type Columns = 1 | 2 | 3;
    export function Grid({ columns }: { columns?: Responsive<Columns | (string & {})> }) { return <div/> }`, "Grid");
  expect(schema).toContainEqual(expect.objectContaining({ name: "columns", options: ["1","2","3"], numeric: true, responsive: true }));
});

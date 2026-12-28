import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, expect, it } from "vitest";
import { resolveConfig } from "../config.js";
import { reviewComponents } from "./component-review.js";

const roots: string[] = [];
afterEach(() => { for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true }); });
const card = "src/components/Card.tsx";
const code = "export function Card() {return <span>Value</span>}";
function project() {
  const root = mkdtempSync(join(tmpdir(), "component-review-"));
  roots.push(root);
  const write = (path: string, source: string) => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), source);
  };
  write(card, code);
  const config = resolveConfig(root, { system: { source: "system" } });
  return { write, scan: () => reviewComponents(config) };
}

it("follows aliases, re-exports, cycles and lazy page imports without running them", () => {
  const { write, scan } = project();
  write("src/pages/Orders.tsx", 'const load = () => import("@/components");');
  write("src/components/index.ts", 'export * from "./Card.js"; export * from "./also";');
  write("src/components/also.ts", 'export * from "./index";');
  const { report, edits } = scan();
  expect(report.parts).toMatchObject([{ file: card, orphan: false, consumers: ["src/components/index.ts"], pages: ["src/pages/Orders.tsx"] }]);
  expect(edits.size).toBe(0);
});

it("keeps story-only usage visible and prevents archiving a file with a caller", () => {
  const { write, scan } = project();
  const id = scan().report.parts[0].archive!;
  expect(id).toBeTruthy();
  write("src/Card.stories.tsx", 'import {Card} from "./components/Card"');
  const { report, edits } = scan();
  expect(report.parts[0]).toMatchObject({ orphan: false, usage: "examples", examples: ["src/Card.stories.tsx"] });
  expect(edits.has(id)).toBe(false);
  expect(report.parts[0].archive).toBeUndefined();
});

it.each(['import(path)', 'import.meta.glob("./components/**")', 'export const x = '])("pauses writes on ambiguous dependency %s", source => {
  const { write, scan } = project();
  write("src/app.tsx", source);
  expect(scan().report.uncertain).toContain("src/app.tsx");
  expect(scan().edits.size).toBe(0);
});

it("only proposes redirects for matching implementations and preserves the old named API", () => {
  const { write, scan } = project();
  write("src/components/Tag.tsx", code.replace("Card", "Tag"));
  write("src/components/Different.tsx", code.replace("Card", "Different").replace("Value", "Other"));
  const { report, edits } = scan();
  const part = report.parts.find(p => p.file === card)!;
  expect(part.duplicates).toEqual(["src/components/Tag.tsx"]);
  expect(edits.get(part.merge[0].id)?.after).toBe('export { Tag as Card } from "./Tag";\n');
  write("src/components/Tag.tsx", code.replace("Value", "Updated"));
  expect(scan().edits.has(part.merge[0].id)).toBe(false);
});

it("protects packages, registered parts and routes", () => {
  const { write, scan } = project();
  write("src/pages/Home.tsx", code);
  write("package.json", JSON.stringify({ exports: { "./Card": "./src/components/Card.tsx" } }));
  expect(scan().edits.size).toBe(0);
  write("package.json", "{}");
  write("pottery.lock", JSON.stringify({ components: { card: { files: { [card]: "a" } } } }));
  expect(scan().report.parts).toMatchObject([{ managed: true, orphan: false }]);
  expect(scan().edits.size).toBe(0);
});

it("finds shared, page-local and route-local sections without treating their folders as pages", () => {
  const { write, scan } = project();
  const part = "src/pages/demo/parts/Tile.tsx";
  const shared = "src/pages/shared/parts/Box.tsx";
  const nested = "src/app/shop/_components/Card.tsx";
  for (const file of [part, shared, nested]) write(file, code);
  write("src/pages/Shop.tsx", 'import "./demo/parts/Tile"');
  const { report } = scan();
  expect(report.parts.find(p => p.file === part)).toMatchObject({ orphan: false, pages: ["src/pages/Shop.tsx"] });
  expect(report.parts.find(p => p.file === shared)).toMatchObject({ orphan: true, managed: false });
  expect(report.parts.find(p => p.file === card)?.duplicates).toEqual([nested, part, shared]);
  expect(report.parts.filter(p => p.archive)).toHaveLength(1);
});

it("reads JSONC aliases and invalidates an archive after adding an alias consumer", () => {
  const { write, scan } = project();
  const id = scan().report.parts[0].archive!;
  write("tsconfig.app.json", '{ // app\n "compilerOptions":{"baseUrl":".","paths":{"@ui/*":["src/components/*"],}},}');
  write("src/pages/Home.tsx", 'import { Card } from "@ui/Card"; export const Home = () => <Card/>');
  const { report, edits } = scan();
  expect(report.parts[0]).toMatchObject({ orphan: false, pages: ["src/pages/Home.tsx"] });
  expect(edits.has(id)).toBe(false);
  write("tsconfig.app.json", "{");
  expect(scan().edits.size).toBe(0);
});

it("keeps unused barrels visible for manual review without breaking imports", () => {
  const { write, scan } = project();
  write("src/components/index.ts", 'export * from "./Card"');
  expect(scan().report.parts[0].orphan).toBe(true);
  expect(scan().edits.size).toBe(0);
});

it("a missing unrelated literal file does not block a standalone orphan", () => {
  const { write, scan } = project();
  write("src/app.tsx", 'import "./missing"');
  expect(scan().report.uncertain).toEqual(["src/app.tsx"]);
  expect(scan().report.parts[0].archive).toBeTruthy();
  write("src/app.tsx", 'import "./components/card"');
  const { report, edits } = scan();
  expect(report.parts.map(p => p.file)).toEqual([card]);
  expect(report.uncertain).toEqual(["src/app.tsx"]);
  expect(edits.size).toBe(0);
});

it("counts a route re-export as a consumer and honors explicit paths over inferred aliases", () => {
  const { write, scan } = project();
  write("tsconfig.json", '{"compilerOptions":{"paths":{"@/*":["./src/custom/*"]}}}');
  write("src/custom/components/Card.tsx", code);
  write("src/app/shop/page.tsx", 'export { Card as default } from "@/components/Card"');
  const { report } = scan();
  expect(report.parts.find(p => p.file === card)?.orphan).toBe(true);
  expect(report.parts.find(p => p.file.includes("custom"))).toMatchObject({ orphan: false, pages: ["src/app/shop/page.tsx"] });
});

it("traces values through named and star exports, separating story cycles and type-only imports", () => {
  const { write, scan } = project();
  write("src/components/Tile.tsx", code.replaceAll("Card", "Tile") + "; export type Props = {}");
  write("src/components/index.ts", 'export * from "./Tile"; export { Card as Action } from "./Card"');
  write("src/main.tsx", 'import { Action, type Props } from "./components"; const view = <Action/>');
  write("src/components/A.tsx", 'import {B} from "./B"; export const A = () => <B/>');
  write("src/components/B.tsx", 'import {A} from "./A"; export const B = () => <A/>');
  write("src/components/A.stories.tsx", 'import "./A"');
  const parts = scan().report.parts;
  expect(parts.filter(p => p.usage === "used").map(p => p.file)).toEqual([card]);
  expect(parts.filter(p => p.usage === "examples").map(p => p.names[0]).sort()).toEqual(["A", "B"]);
  expect(parts.every(p => !p.archive)).toBe(true);
  write("src/main.tsx", 'import type { Props } from "./components/Tile";');
  expect(scan().report.parts.filter(p => p.orphan).map(p => p.names[0]).sort()).toEqual(["Card"]);
  write("src/components/A.stories.tsx", "");
  expect(scan().report.parts.filter(p => !p.typeConsumers).every(p => p.orphan)).toBe(true);
});

it("distinguishes installed, formatted and similar components without widening edits", () => {
  const { write, scan } = project();
  write("pottery.lock", JSON.stringify({ components: { card: { files: { [card]: "a" } } } }));
  write(card, code.replaceAll("span", "strong").replace("Value", "<i>Value</i>"));
  write("src/components/Tile/index.tsx", code.replaceAll("span", "strong").replace("Value", "<i>Value</i>").replace("Card()", "Tile () "));
  write("src/components/Tag.tsx", code.replaceAll("span", "strong").replace("Value", "<i>Value</i>").replace("Card", "Tag").replace("Value", "Other"));
  const {report} = scan();
  const part = report.parts.find(p => p.file === card)!;
  expect(part.unusedInstalled).toBe(true);
  expect(part.duplicates).toEqual(["src/components/Tile/index.tsx"]);
  expect(part.similar).toEqual(["src/components/Tag.tsx"]);
  expect(part.similarity).toEqual({ "src/components/Tag.tsx": ["structure"] });
  expect(report.parts.flatMap(p => p.merge)).toEqual([]);
  expect(report.parts.find(p => p.file.endsWith("index.tsx"))?.archive).toBeUndefined();
});

it("tracks aliases through local barrels and reports unrequested exports without editing them", () => {
  const { write, scan } = project();
  write("components/UI.tsx", "export const Hero = () => <h1/>; export const Ad = () => <aside/>;");
  write("components/index.ts", 'import { Hero as H } from "./UI"; import { Card } from "../src/components/Card"; export { H as Heading, Card };');
  write("app/shop/page.tsx", 'import { Heading } from "../../components"; export default () => <Heading/>');
  write("app/shop/Promo.tsx", code);
  const parts = scan().report.parts;
  expect(parts.find(p => p.file === "components/UI.tsx")).toMatchObject({ pages: ["app/shop/page.tsx"], unusedExports: ["Ad"] });
  expect(parts.find(p => p.file === card)).toMatchObject({ orphan: true, consumers: ["components/index.ts"] });
  expect(parts.find(p => p.file.endsWith("Promo.tsx"))?.orphan).toBe(true);
  expect(scan().edits.size).toBe(0);
});

it("does not equate unrelated bare wrappers or different accessibility roles", () => {
  const { write, scan } = project();
  write("src/components/Badge.tsx", code.replace("Value", "Other"));
  for (const role of ["meter", "progressbar"]) write("src/components/" + role + ".tsx", 'export const Gauge = () => <div role="' + role + '"><div/></div>');
  expect(scan().report.parts.flatMap(p => p.similar)).toEqual([]);
});

it("protects MDX consumers, nonstandard entry files, and public re-exports", () => {
  const { write, scan } = project();
  const old = scan().report.parts[0].archive!;
  write("src/app/page.mdx", 'import {Card} from "../components/Card"\n\n# Details\n<Card />');
  expect(scan().report.parts[0]).toMatchObject({ usage: "used", pages: ["src/app/page.mdx"] });
  expect(scan().edits.has(old)).toBe(false);
  write("src/app/page.mdx", "# Docs");
  write("src/entry-client.tsx", 'import {Card} from "./components/Card"; export const example = <Card/>;');
  expect(scan().report.parts[0].usage).toBe("used");
  write("src/entry-client.tsx", "");
  write("src/public.ts", 'export { Card } from "./components/Card"');
  write("package.json", JSON.stringify({ exports: { ".": { import: "./src/public.ts" } } }));
  expect(scan().report.parts[0]).toMatchObject({ usage: "published", publicEntries: ["src/public.ts"], orphan: false });
  expect(scan().edits.size).toBe(0);
});

it("keeps uncertain MDX usage out of archive and merge plans", () => {
  const { write, scan } = project();
  write("src/guide.mdx", "# Guide\n{import(path)}");
  expect(scan().report.parts[0]).toMatchObject({ usage: "uncertain", orphan: false });
  expect(scan().edits.size).toBe(0);
});

it("resolves bounded story globs without hiding unrelated unused files", () => {
  const { write, scan } = project();
  write("src/components/Card.stories.tsx", 'import {Card} from "./Card"');
  write("src/pages/gallery.stories.tsx", 'const demos = import.meta.glob<Story>("../components/*.stories.tsx", { eager: true })');
  write("src/components/Spare.tsx", "export const Spare = () => <article/>");
  const { report } = scan();
  expect(report.uncertain).toEqual([]);
  expect(report.parts.find(p => p.file === card)?.usage).toBe("examples");
  expect(report.parts.find(p => p.file.endsWith("Spare.tsx"))?.orphan).toBe(true);
  write("src/main.tsx", 'const views = import.meta.glob("./components/*.tsx")');
  expect(scan().report.parts.find(p => p.file === card)?.usage).toBe("used");
  write("src/main.tsx", 'const views = import.meta.glob("./components/*.tsx", options)');
  expect(scan().edits.size).toBe(0);
});

it("recognizes component-named routes and JSX references inside a module", () => {
  const { write, scan } = project();
  write(card, 'export const Badge = () => <i/>; export const Card = () => <div><Badge/></div>');
  const route = "src/app/components/page.tsx";
  write(route, 'import {Card} from "../../components/Card"; export default function Page(){return <Card/>}');
  const { report } = scan();
  expect(report.parts).toHaveLength(1);
  expect(report.parts[0]).toMatchObject({ file: card, pages: [route], usage: "used" });
  expect(report.parts[0].unusedExports).toBeUndefined();
});

it("distinguishes shared classes from structure and expires stale keep decisions", () => {
  const { write, scan } = project();
  const a = 'export const Card = () => <section className="text-center">Hello</section>';
  const b = "src/components/B.tsx";
  write(card, a);
  write(b, a.replace("Hello", "Other"));
  const first = scan().report.parts.find(p => p.file === card)!;
  expect(first.similarity?.[b]).toEqual(["structure", "styles"]);
  expect(first.merge).toEqual([]);
  write(b, a.replace("center", "end"));
  const second = scan().report.parts.find(p => p.file === card)!;
  expect(second.similarity?.[b]).toEqual(["structure"]);
  expect(second.revision).not.toBe(first.revision);
});

it.each([
  ["vite.config.ts", 'export default defineConfig({resolve:{alias:{kit:fileURLToPath(new URL("./src/components",import.meta.url))}}})', "kit/Card"],
  ["vite.config.mjs", 'export default {resolve:{alias:{kit:path.resolve(__dirname,"src/components")}}}', "kit/Card"],
  ["tsconfig.json", '{"compilerOptions":{"baseUrl":"./src"}}', "components/Card"],
])("traces local bare paths in %s without executing configuration", (file, config, specifier) => {
  const { write, scan } = project();
  const id = scan().report.parts[0].archive!;
  write(file, config);
  write("src/pages/stories/News.tsx", 'import {Card} from "' + specifier + '"; export const News = () => <Card/>');
  const result = scan();
  expect(result.report.parts[0]).toMatchObject({ usage: "used", pages: ["src/pages/stories/News.tsx"] });
  expect(result.edits.has(id)).toBe(false);
});

it("holds archive and merge for computed Vite aliases", () => {
  const { write, scan } = project();
  write("vite.config.js", 'export default {resolve:{alias:getPaths()}}');
  write("src/components/Tile.tsx", code.replace("Card", "Tile"));
  expect(scan().report.uncertain).toContain("vite.config.js");
  expect(scan().edits.size).toBe(0);
});

it("renews review when the requested export changes in the same caller", () => {
  const { write, scan } = project();
  write(card, code + "\n" + code.replace("Card", "Tile"));
  const read = (name: string) => {
    write("src/main.tsx", 'import {' + name + '} from "./components/Card"; export const view = <' + name + '/>');
    return scan().report.parts[0];
  };
  const first = read("Card"), next = read("Tile");
  expect(first.unusedExports).toEqual(["Tile"]);
  expect(next.unusedExports).toEqual(["Card"]);
  expect(next.revision).not.toBe(first.revision);
});

it("follows story-only dependencies through re-exports without marking sibling exports used", () => {
  const { write, scan } = project();
  write("src/components/Spare.tsx", "export function Spare(){return <em/>}");
  write("src/components/index.ts", 'export * from "./Card"; export * from "./Spare"');
  write("src/components/Panel.tsx", 'import {Card} from "./index"; export const Panel = () => <Card/>');
  write("src/Panel.stories.tsx", 'import {Panel} from "./components/Panel"; export default {component:Panel}');
  const parts = scan().report.parts;
  const leaf = parts.find(part => part.file === card)!;
  expect(leaf).toMatchObject({ usage: "examples", examples: ["src/Panel.stories.tsx"], orphan: false, unusedInstalled: false });
  expect(leaf.archive).toBeUndefined();
  expect(parts.find(part => part.file.endsWith("Spare.tsx"))?.orphan).toBe(true);
  write("src/main.tsx", 'import {Panel} from "./components/Panel"; export const App = () => <Panel/>');
  expect(scan().report.parts.find(part => part.file === card)).toMatchObject({ usage: "used", examples: ["src/Panel.stories.tsx"] });
});

it.each([true, false])("distinguishes named and default runtime imports, default first %s", first => {
  const { write, scan } = project();
  const named = "export function Button() {return <button/>}";
  const main = "export default function Panel() {return <div/>}";
  write(card, first ? main + named : named + main);
  write("src/main.tsx", 'import Panel from "./components/Card"; export const App = () => <Panel/>');
  write("src/Button.test.tsx", 'import {Button} from "./components/Card"; export const View = () => <Button/>');
  expect(scan().report.parts[0].unusedExports).toEqual(["Button"]);
  write("src/main.tsx", 'import {Button} from "./components/Card"; export const App = () => <Button/>');
  expect(scan().report.parts[0].unusedExports).toEqual(["Panel"]);
});

it.each([".storybook/preview.tsx", ".pottery/preview.tsx"])("protects preview decorators in %s", file => {
  const { write, scan } = project();
  const old = scan().report.parts[0].archive!;
  write(file, 'import {Card} from "../src/components/Card"; export const decorators=[()=> <Card/>]');
  const { report, edits } = scan();
  expect(report.parts[0]).toMatchObject({ usage: "examples", examples: [file], orphan: false });
  expect(edits.has(old)).toBe(false);
});

it("distinguishes an unused binding from a live alias and tracks default aliases", () => {
  const { write, scan } = project();
  write(card, "const Card = () => <div/>; export {Card as default}");
  const statement = 'import Tile from "./components/Card";';
  write("src/main.tsx", statement + 'export const App = () => <section/>');
  expect(scan().report.parts[0]).toMatchObject({ names: ["Card"], usage: "imported", orphan: false });
  expect(scan().edits.size).toBe(0);
  write("src/main.tsx", statement + 'export const App = () => <Tile/>');
  expect(scan().report.parts[0].usage).toBe("used");
});

it("protects resolved paths, runtime stories and framework errors", () => {
  const { write, scan } = project();
  write("src/main.ts", 'require.resolve("./components/Card")');
  expect(scan().edits.size).toBe(0);
  write("src/main.ts", "");
  write("src/app/global-error.tsx", 'export {Demo as default} from "../stories/Demo"');
  write("src/stories/Demo.tsx", 'import {Card} from "../components/Card"; export const Demo = () => <Card/>');
  expect(scan().report.parts[0]).toMatchObject({ usage: "used", pages: ["src/app/global-error.tsx"] });
});

it("keeps matching source with different local dependencies in manual review", () => {
  const { write, scan } = project();
  const a = "src/components/one/A.tsx", b = "src/components/two/B.tsx";
  write(a, 'import {Icon} from "./Icon"; export function A(){return <Icon/>}');
  write(b, 'import {Icon} from "./Icon"; export function B(){return <Icon/>}');
  write("src/components/one/Icon.tsx", "export function Icon(){return <i>Sun</i>}");
  write("src/components/two/Icon.tsx", "export function Icon(){return <i>Moon</i>}");
  const part = scan().report.parts.find(p => p.file === a)!;
  expect(part.dependencies).toEqual(["src/components/one/Icon.tsx"]);
  expect(part.duplicates).toEqual([]);
  expect(part.merge).toEqual([]);
  expect(part.similarity?.[b]).toContain("dependencies");
  write("src/components/one/B.tsx", 'import {Icon} from "./Icon"; export function B(){return <Icon/>}');
  const updated = scan().report.parts.find(p => p.file === a)!;
  expect(updated.duplicates).toEqual(["src/components/one/B.tsx"]);
  expect(updated.merge.map(m => m.target)).toEqual(updated.duplicates);
  expect(updated.revision).not.toEqual(part.revision);
});

it("counts runtime references to the actual binding, preserving idle imports for review", () => {
  const { write, scan } = project();
  const imp = 'import {Card as Tile} from "./components/Card";';
  for (const body of [
    "const metadata = { Tile: true }; metadata.Tile;",
    "export function paint(Tile: string) {return Tile}",
    "type Props = typeof Tile;",
    "export function paint({Tile}: Props) {return <Tile/>}",
    "const view = <Thing Tile='label'/>;",
  ]) {
    write("src/main.tsx", imp + body);
    const result = scan();
    expect(result.report.parts[0], body).toMatchObject({ usage: "imported", orphan: false, pages: [] });
    expect(result.edits.size).toBe(0);
  }
  for (const value of ["<Tile/>", "{Tile}", "Tile as unknown", "<Tile.Title/>", "{ [Tile.name]: 1 }"]) {
    write("src/main.tsx", imp + "export const view = " + value);
    expect(scan().report.parts[0].usage, value).toBe("used");
  }
});

it("requires more than a shared bare HTML tag to suggest similarity", () => {
  const { write, scan } = project();
  write(card, "export const Card = () => <aside>News</aside>");
  write("src/components/Bio.tsx", "export const Bio = () => <aside>About</aside>");
  expect(scan().report.parts.flatMap(p => p.similar)).toEqual([]);
});

it("distinguishes unused functions, named namespace members and escaping namespaces", () => {
  const { write, scan } = project();
  write(card, code + "; export const Idle = () => <b/>");
  const imp = 'import * as Kit from "./components/Card";';
  write("src/main.tsx", imp + "function neverCalled(){return <Kit.Card/>}");
  expect(scan().report.parts[0]).toMatchObject({ usage: "imported", orphan: false });
  write("src/main.tsx", imp + "function render(){return <Kit.Card/>} render()");
  expect(scan().report.parts[0]).toMatchObject({ usage: "used", unusedExports: ["Idle"] });
  write("src/main.tsx", imp + "pick(Kit[key])");
  expect(scan().report.parts[0].unusedExports).toBeUndefined();
});

it("keeps unused sibling exports from activating imports and protects type-only callers", () => {
  const { write, scan } = project();
  write("src/Panel.tsx", 'import { Card } from "./components/Card"; export const Idle = () => <Card/>; export const Panel = () => <i/>');
  write("src/main.tsx", 'import { Panel } from "./Panel"; const view = <Panel/>');
  expect(scan().report.parts.find(p => p.file === card)).toMatchObject({ usage: "imported", pages: [] });
  write("src/main.tsx", 'import type { Card } from "./components/Card"');
  expect(scan().report.parts.find(p => p.file === card)).toMatchObject({ orphan: false, typeConsumers: ["src/main.tsx"] });
});

it("surfaces local duplicates and dead helpers without offering a file edit", () => {
  const { write, scan } = project();
  write("src/Private.tsx", "const First = () => <i/>; const Second = () => <i/>; const Used = () => <b/>; mount(<Used/>);");
  const part = scan().report.parts.find(p => p.file === "src/Private.tsx")!;
  expect(part.locals).toEqual([{name: "First", unused: true, matches: ["Second"], line: 1}, {name: "Second", unused: true, matches: ["First"], line: 1}]);
  expect(part.archive).toBeUndefined();
  expect(part.merge).toEqual([]);
});

it("tracks literal page inputs through a shared component without using branch guesses for archive", () => {
  const { write, scan } = project();
  write("src/pages/Routes.tsx", 'import {View} from "../View"; export function Home(){return <View path=""/>} export function Details(){return <View path="detail/a"/>} export function Dynamic(){return <View path={value}/>}');
  write("src/View.tsx", 'import {Card} from "./components/Card"; export function View({path}){const [part] = path.split("/");return !part ? <i/> : part==="detail" ? <Detail/> : null} function Detail(){return <Card/>}');
  const part = scan().report.parts.find(p => p.file === card)!;
  expect(part.pageExports).toEqual(["src/pages/Routes.tsx::Details", "src/pages/Routes.tsx::Dynamic"]);
  expect(part.usage).toBe("used");
  expect(part.archive).toBeUndefined();
});

it("withdraws archive plans for inline and external HTML modules, including bare relative src", () => {
  const { write, scan } = project();
  const old = scan().report.parts[0].archive!;
  write("index.html", '<script type=module>import {Card} from "./src/components/Card"; render(Card)</script>');
  write("demo/index.html", '<SCRIPT type="module" src="../src/components/Card.tsx?v=1"></SCRIPT>');
  write("other.html", '<script type="module" src="src/components/Card.tsx"></script>');
  expect(scan().edits.has(old)).toBe(false);
  expect(scan().report.parts[0]).toMatchObject({ usage: "used", pages: ["demo/index.html", "index.html", "other.html"] });
  write("index.html", '<script type="application/json">{"html":"<a>"}</script>');
  write("other.html", "<!-- <script src='src/components/Card.tsx'></script> -->");
  write("demo/index.html", "<script src='/src/main.tsx'></script>");
  write("src/main.tsx", 'import {Card} from "./components/Card"; render(Card)');
  expect(scan().report.parts[0].pages).toEqual(["demo/index.html", "src/main.tsx"]);
  write("src/main.tsx", "");
  expect(scan().report.parts[0].archive).toBeTruthy();
});

it.each([
  ["index.html", "<script type=module>import(path)</script>"],
  ["index.html", "<base href='/ui/'><script src='Card.tsx'></script>"],
  ["src/page.astro", "---\nimport {Card} from './components/Card'\n---\n<Card/>"],
  ["src/App.vue", "<script setup>import {Card} from './components/Card'</script>"],
  ["src/App.svelte", "<script>import {Card} from './components/Card'</script>"],
])("keeps unbounded entries out of automatic cleanup (%s)", (file, contents) => {
  const { write, scan } = project();
  write(file, contents);
  expect(scan().report.uncertain).toContain(file);
  expect(scan().report.parts[0].usage).toBe("uncertain");
  expect(scan().edits.size).toBe(0);
});

it("traces split route segments through inline props and logical guards, preserving unknown branches", () => {
  const { write, scan } = project();
  write("src/pages/Routes.tsx", `
    import {View} from "../View"
    export const Index = () => <View path="work"/>
    export const Another = () => <View path="work/other"/>
    export const Detail = () => <View path={"work/detail"}/>
    export const Dynamic = () => <View path="work/other" {...props}/>
  `);
  write("src/View.tsx", `
    import {Card} from "./components/Card";
    export function View({path}) { const [,id] = path.split("/"); return id && <Content slug={id}/> }
    function Content({slug}) { return slug === "detail" ? <Card/> : null }
  `);
  const part = scan().report.parts.find(p => p.file === card)!;
  expect(part.pageExports).toEqual(["src/pages/Routes.tsx::Detail", "src/pages/Routes.tsx::Dynamic"]);
  expect(part.archive).toBeUndefined();
});

it("reports matching exported siblings independently of missing exports without redirecting a module", () => {
  const { write, scan } = project();
  write(card, code + "\n" + code.replace("Card", "Copy") + "\nexport const Other = () => <i/>");
  write("src/main.tsx", 'import {Card,Copy} from "./components/Card"; render(<><Card/><Copy/></>)');
  const { report, edits } = scan();
  expect(report.parts[0]).toMatchObject({ unusedExports: ["Other"], locals: [
    { name: "Card", matches: ["Copy"], unused: false }, { name: "Copy", matches: ["Card"], unused: false },
  ] });
  expect(edits.size).toBe(0);
});

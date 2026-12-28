import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { expect, it } from "vitest";
import type { ComponentReport, CheckReport } from "@ptry/core";
import { startDashboard } from "./index.js";

it("previews without writes, rejects stale cleanup, and restores archives and redirects", { timeout: 45_000 }, async () => {
  const root = mkdtempSync(join(tmpdir(), "pottery-review-"));
  const write = (file: string, text: string) => writeFileSync(join(root, file), text);
  const read = (file: string) => readFileSync(join(root, file), "utf8");
  mkdirSync(join(root, "src/components"), { recursive: true });
  write("package.json", '{"name":"cleanup-test","private":true,"type":"module"}');
  write("pottery.config.ts", "export default " + JSON.stringify({ system: { source: resolve(import.meta.dirname, "../../../design-system") } }));
  const card = "src/components/Card.tsx";
  const code = "export function Card() { return <div>Item</div> }";
  write(card, code);
  const server = await startDashboard({ root, port: 12000 + Math.floor(Math.random() * 200) * 2 });
  try {
    const html = await (await fetch(server.url)).text();
    const token = /name="pottery-token" content="([^"]+)"/.exec(html)![1];
    const api = (path: string, id?: string) => fetch(server.url + "/api/" + path, {
      headers: { "x-pottery-token": token, "Content-Type": "application/json" },
      ...(id ? { method: "POST", body: JSON.stringify({ id }) } : {}),
    });
    const scan = async () => (await (await api("components/review")).json() as ComponentReport).parts.find(p => p.file === card)!;
    const undo = async () => {
      const changes = await (await api("changes")).json() as { entries: { id: string }[] };
      return (await api("changes/revert", changes.entries[0].id)).status;
    };
    const post = (action: string, body: unknown) => fetch(server.url + "/api/components/" + action, {
      headers: { "x-pottery-token": token, "Content-Type": "application/json" },
      method: "POST", body: JSON.stringify(body),
    });
    const first = await scan();
    const id = first.archive!;
    expect((await post("keep", { id: first.revision, keep: true })).status).toBe(200);
    expect(JSON.parse(read(".pottery/component-review.json"))).toEqual([first.revision]);
    expect((await api("components/apply", id)).status).toBe(409);
    expect((await post("keep", { id: first.revision, keep: false })).status).toBe(200);
    expect(id).toBeTruthy();
    const preview = await (await api("components/preview", id)).json() as { archive: string };
    expect(read(card)).toBe(code);
    expect(existsSync(join(root, preview.archive))).toBe(false);
    mkdirSync(join(root, ".storybook"), { recursive: true });
    write(".storybook/preview.tsx", 'import { Card } from "../src/components/Card"; export const decorators = [() => <Card/>]');
    expect(await scan()).toMatchObject({ usage: "examples", orphan: false });
    expect((await api("components/apply", id)).status).toBe(409);
    expect(read(card)).toBe(code);
    rmSync(join(root, ".storybook/preview.tsx"));
    write("tsconfig.json", JSON.stringify({ compilerOptions: { paths: { "@ui/*": ["./src/components/*"] } } }));
    write("src/main.ts", 'import "@ui/Card"');
    expect((await scan()).orphan).toBe(false);
    expect((await api("components/apply", id)).status).toBe(409);
    expect((await api("components/apply", "../package.json")).status).toBe(409);
    write("src/main.ts", "");
    expect((await api("components/apply", id)).status).toBe(200);
    expect(existsSync(join(root, card))).toBe(false);
    expect(read(preview.archive)).toBe(code);
    write(card, "new work");
    expect(await undo()).toBe(409);
    expect(read(card)).toBe("new work");
    rmSync(join(root, card));
    expect(await undo()).toBe(200);
    expect(existsSync(join(root, preview.archive))).toBe(false);
    expect(read(card)).toBe(code);
    write("src/components/Tile.tsx", code.replace("Card", "Tile"));
    const parts = (await (await api("components/review")).json() as ComponentReport).parts;
    const pair = { id: parts[0].revision, other: parts[1].revision };
    expect((await post("compare", pair)).status).toBe(200);
    expect((await post("compare", { ...pair, other: "../package.json" })).status).toBe(409);
    const batch = { id: parts.map(p => p.archive) };
    expect((await post("preview", batch)).status).toBe(200);
    const tile = "src/components/Tile.tsx";
    write(tile, code + " ");
    expect((await post("apply", batch)).status).toBe(409);
    expect(read(card)).toBe(code);
    write(tile, code.replace("Card", "Tile"));
    expect((await post("apply", batch)).status).toBe(200);
    expect(parts.every(p => !existsSync(join(root, p.file)))).toBe(true);
    expect(await undo()).toBe(200);
    const merge = (await scan()).merge[0];
    expect((await api("components/apply", merge.id)).status).toBe(200);
    expect(read(card)).toBe('export { Tile as Card } from "./Tile";\n');
    expect(await undo()).toBe(200);
    expect(read(card)).toBe(code);

    const ui = "src/components/ui";
    const source = ui + "/chip.tsx";
    const story = ui + "/chip.stories.tsx";
    const originals = { [source]: "export const Chip = () => <span/>", [story]: 'import { Chip } from "./chip"; export const Demo = () => <Chip/>' };
    for (const prefix of ["", ".pottery/base/"]) {
      mkdirSync(join(root, prefix, ui), { recursive: true });
      for (const [file, text] of Object.entries(originals)) write(prefix + file, text);
    }
    const files = Object.fromEntries(Object.entries(originals).map(([file, text]) => [file, createHash("sha256").update(text).digest("hex")]));
    const lock = JSON.stringify({ registry: { source: "ds", version: "1" }, components: { chip: { version: "1", implementation: "base-ui", files } } });
    write("pottery.lock", lock);
    const chip = async () => (await (await api("components/review")).json() as ComponentReport).parts.find(p => p.file === source)!;
    expect(await chip()).toMatchObject({ usage: "examples", unusedInstalled: false, orphan: false });
    const remove = (await chip()).archive!;
    expect(remove).toBeTruthy();
    write(story, "// edited");
    expect((await chip()).archive).toBeUndefined();
    expect((await api("components/apply", remove)).status).toBe(409);
    write(story, originals[story]);
    write("src/main.ts", 'import "./components/ui/chip"');
    expect((await chip()).archive).toBeUndefined();
    write("src/main.ts", "");
    expect((await api("components/apply", remove)).status).toBe(200);
    expect(JSON.parse(read("pottery.lock")).components).toEqual({});
    expect(existsSync(join(root, source))).toBe(false);
    expect(await undo()).toBe(200);
    expect(read("pottery.lock")).toBe(lock);
    expect(read(story)).toBe(originals[story]);
    expect(read(".pottery/base/" + source)).toBe(originals[source]);

    rmSync(join(root, ".pottery/base"), { recursive: true });
    const fresh = await chip();
    expect(fresh.missingBase).toBe(true);
    expect(fresh.archive).toBeTruthy();
    expect((await api("components/apply", remove)).status).toBe(409);
    write(source, originals[source] + " // modified");
    expect((await chip()).archive).toBeUndefined();
    write(source, originals[source]);
    expect((await api("components/preview", fresh.archive)).status).toBe(200);
    expect((await api("components/apply", fresh.archive)).status).toBe(200);
    expect(existsSync(join(root, source))).toBe(false);
    expect(await undo()).toBe(200);
    expect(read(source)).toBe(originals[source]);
    expect(read("pottery.lock")).toBe(lock);
    expect(existsSync(join(root, ".pottery/base/" + source))).toBe(false);

    const panel = '<Stack gap={{ base: "sm", lg: "block" }} />';
    write("src/Panel.tsx", panel);
    mkdirSync(join(root, "src/lib"), { recursive: true });
    write("src/lib/layout.ts", readFileSync(resolve(import.meta.dirname, "../../../design-system/components/utils/layout.ts"), "utf8"));
    write(ui + "/stack.tsx", readFileSync(resolve(import.meta.dirname, "../../../design-system/components/stack/stack.tsx"), "utf8"));
    let revision: string | undefined;
    const sourcePost = (action: string, props?: object, file = "Panel", name = "Stack") => fetch(server.url + "/api/source/" + action, {
      headers: { "x-pottery-token": token, "Content-Type": "application/json" }, method: "POST",
      body: JSON.stringify({ revision, src: "src/" + file + ".tsx:1:1", module: "stack", name, props }),
    });
    const alias = '<Rail gap="xs" />;\nimport { Stack as Rail } from "@/components/ui/stack";';
    write("src/Alias.tsx", alias);
    const rail = await (await sourcePost("inspect", undefined, "Alias", "Rail")).json() as { revision: string; schema: { name: string; responsive?: boolean }[] };
    expect(rail.schema.find(f => f.name === "gap")?.responsive).toBe(true);
    revision = rail.revision;
    const saved = await (await sourcePost("props", { "gap.lg": "xl" }, "Alias", "Rail")).json() as { changeId: string };
    expect(read("src/Alias.tsx")).toBe(alias.replace('"xs"', '{{"base":"xs","lg":"xl"}}'));
    expect((await api("source/undo", saved.changeId)).status).toBe(200);
    expect(read("src/Alias.tsx")).toBe(alias);
    const inspect = await (await sourcePost("inspect")).json() as { revision: string; schema: { name: string; options?: string[] }[] };
    revision = inspect.revision;
    expect(inspect.schema.find(f => f.name === "gap")?.options).toContain("related");
    const firstSave = await (await sourcePost("props", { "gap.md": "related" })).json() as { changeId: string };
    expect(firstSave.changeId).toBeTruthy();
    expect(read("src/Panel.tsx")).toContain('"base":"sm","lg":"block","md":"related"');
    const changes = await (await api("changes")).json() as { entries: unknown[] };
    expect(changes.entries[0]).toMatchObject({ beforeProps: { gap: { base: "sm", lg: "block" } } });
    write("src/Other.tsx", panel);
    const other = await (await sourcePost("props", { "gap.md": "lg" }, "Other")).json() as { changeId: string };
    expect((await api("source/undo", firstSave.changeId)).status).toBe(200);
    expect(read("src/Panel.tsx")).toBe(panel);
    expect(read("src/Other.tsx")).toContain('"md":"lg"');
    expect((await api("source/undo", other.changeId)).status).toBe(200);
    expect(await (await sourcePost("props", {})).json()).not.toHaveProperty("changeId");
    write("src/Panel.tsx", '<Stack gap="xs" />');
    expect((await sourcePost("props", { gap: "xl" })).status).toBe(409);
    expect(read("src/Panel.tsx")).toContain('gap="xs"');
    write("src/Panel.tsx", "<Stack gap={theme.space} />");
    const refresh = async () => { revision = (await (await sourcePost("inspect")).json() as { revision: string }).revision; };
    await refresh();
    expect((await sourcePost("props", { "gap.md": "related" })).status).toBe(409);
    expect(read("src/Panel.tsx")).toBe("<Stack gap={theme.space} />");

    const slotSource = '<Chip classNames={{ root: "p-0", title: "text-sm" }} />';
    write("src/Panel.tsx", slotSource);
    await refresh();
    const saveSlots = () => fetch(server.url + "/api/source/props", {
      headers: { "x-pottery-token": token, "Content-Type": "application/json" }, method: "POST",
      body: JSON.stringify({ revision, src: "src/Panel.tsx:1:1", name: "Chip", props: { "classNames.title": "text-[13px]" } }),
    });
    expect((await saveSlots()).status).toBe(200);
    expect(read("src/Panel.tsx")).toContain('"root":"p-0","title":"text-[13px]"');
    const slots = await (await api("drift")).json() as CheckReport;
    expect(slots.findings.some(f => f.designReview && f.text === "text-[13px]")).toBe(true);
    expect(await undo()).toBe(200);
    expect(read("src/Panel.tsx")).toBe(slotSource);
    write("src/Panel.tsx", '<Chip classNames={theme} />');
    await refresh();
    expect((await saveSlots()).status).toBe(409);
    expect(read("src/Panel.tsx")).toBe('<Chip classNames={theme} />');

    const styles = 'export const Space = () => <div className="gap-[16px]" />;';
    write("src/a.tsx", styles);
    write("src/b.tsx", styles);
    const report = await (await api("drift")).json() as CheckReport;
    const hits = report.findings.filter(f => f.designReview && f.text === "gap-[16px]");
    expect(hits).toHaveLength(2);
    const reuse = (revision?: string) => fetch(server.url + "/api/drift/reuse", {
      headers: { "x-pottery-token": token, "Content-Type": "application/json" }, method: "POST",
      body: JSON.stringify({ revision, token: hits[0].candidates![0].token, locations: hits.map(f => JSON.stringify([f.file, f.line, f.column, f.text])) }),
    });
    const decide = (keep: boolean) => fetch(server.url + "/api/drift/keep", {
      headers: { "x-pottery-token": token, "Content-Type": "application/json" }, method: "POST",
      body: JSON.stringify({ ids: hits.map(f => f.styleRevision), keep }),
    });
    const previous = "a".repeat(64);
    write(".pottery/style-review.json", JSON.stringify([previous, hits[1].styleRevision]));
    const stylesReport = async () => ((await (await api("drift")).json()) as CheckReport).findings.filter(f => f.text.startsWith("gap-["));
    expect((await stylesReport()).filter(f => f.styleKept)).toHaveLength(1);
    expect((await decide(true)).status).toBe(200);
    expect(JSON.parse(read(".pottery/style-review.json")).legacy).toEqual([previous]);
    expect(read("src/a.tsx")).toBe(styles);
    const again = await (await api("drift")).json() as CheckReport;
    expect(again.findings.filter(f => f.styleKept && f.text === "gap-[16px]")).toHaveLength(2);
    expect((await reuse()).status).toBe(409);
    write("src/a.tsx", "// moved\n" + styles + " // changed");
    write("src/c.tsx", styles);
    const copied = await stylesReport();
    expect(copied).toHaveLength(3);
    expect(copied.filter(f => f.styleKept)).toHaveLength(2);
    expect(copied.find(f => f.file === "src/c.tsx")).toMatchObject({ styleKept: false, styleRevisit: false });
    write("src/a.tsx", styles.replace("16px", "17px"));
    expect((await stylesReport()).find(f => f.file === "src/a.tsx")).toMatchObject({ styleKept: false, styleRevisit: true });
    write("src/a.tsx", styles.replace("Space", "Other"));
    expect((await stylesReport()).find(f => f.file === "src/a.tsx")?.styleKept).toBe(false);
    write("src/a.tsx", styles.replace("<div", '<><div className="gap-[16px]" /><div').replace("/>;", "/></>;"));
    expect((await stylesReport()).filter(f => f.file === "src/a.tsx" && f.styleKept)).toHaveLength(0);
    const siblings = (left: string, right: string) => 'export const Space = () => <main><div' + left + '>Edit</div><div' + right + '>Delete</div></main>';
    const attr = ' className="gap-[16px]"';
    write("src/a.tsx", siblings(attr, ""));
    const left = (await stylesReport()).find(f => f.file === "src/a.tsx")!;
    expect((await fetch(server.url + "/api/drift/keep", {
      headers: { "x-pottery-token": token, "Content-Type": "application/json" }, method: "POST",
      body: JSON.stringify({ ids: [left.styleRevision], keep: true }),
    })).status).toBe(200);
    write("src/a.tsx", siblings("", attr));
    expect((await stylesReport()).find(f => f.file === "src/a.tsx")).toMatchObject({ styleKept: false, styleRevisit: true });
    write("src/a.tsx", styles + " // changed");
    expect((await decide(false)).status).toBe(409);
    write("src/a.tsx", styles);
    expect((await decide(false)).status).toBe(200);
    const plan = await (await reuse()).json() as { revision: string };
    expect(plan.revision).toBeTruthy();
    expect(read("src/a.tsx")).toBe(styles);
    write("src/b.tsx", styles + " // newer");
    expect((await reuse(plan.revision)).status).toBe(409);
    expect(read("src/a.tsx")).toBe(styles);
    write("src/b.tsx", styles);
    expect((await reuse(plan.revision)).status).toBe(200);
    expect(read("src/a.tsx")).toContain("gap-md");
    expect(read("src/b.tsx")).toContain("gap-md");
    expect(await undo()).toBe(200);
    expect(read("src/b.tsx")).toBe(styles);

    mkdirSync(join(root, "src/styles"), { recursive: true });
    const global = "src/styles/global.css";
    const css = ".a{gap:6px}.b{gap: 6px}.c{gap:6px}";
    write(global, "/* app */\n");
    write("src/cards.css", css);
    const stylesScan = await (await api("drift")).json() as CheckReport;
    const cssHits = stylesScan.findings.filter(f => f.file === "src/cards.css" && f.property === "gap");
    expect(cssHits).toHaveLength(3);
    const promote = (revision?: string, name = "--project-panel") => fetch(server.url + "/api/drift/reuse", {
      headers: { "x-pottery-token": token, "Content-Type": "application/json" }, method: "POST",
      body: JSON.stringify({ revision, token: name, locations: [cssHits[0], cssHits[2]].map(f => JSON.stringify([f.file, f.line, f.column, f.text])) }),
    });
    expect((await promote(undefined, "--project-bad;")).status).toBe(409);
    const stylePreview = await (await promote()).json() as { revision: string; diffs: unknown[] };
    expect(stylePreview.diffs).toHaveLength(2);
    expect(read("src/cards.css")).toBe(css);
    write(global, ":root{--project-panel:20px}");
    expect((await promote(stylePreview.revision)).status).toBe(409);
    write(global, "/* changed */");
    expect((await promote(stylePreview.revision)).status).toBe(409);
    write(global, "/* app */\n");
    expect((await promote(stylePreview.revision)).status).toBe(200);
    expect(read("src/cards.css")).toBe(".a{gap:var(--project-panel)}.b{gap: 6px}.c{gap:var(--project-panel)}");
    expect(read(global)).toContain("--project-panel: 6px");
    expect(await undo()).toBe(200);
    expect(read(global)).toBe("/* app */\n");
    expect(read("src/cards.css")).toBe(css);
  } finally {
    await server.close();
    rmSync(root, { recursive: true, force: true });
  }
});

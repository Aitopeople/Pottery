import { existsSync, readFileSync, readdirSync, statSync, unlinkSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as util from "../util.js";
import { removeTemp, temp, write } from "../../test/template-system.js";
import { restoreInstall, installRecovery } from "./recovery.js";
import { resolveConfig } from "../config.js";
import { installComponents, planInstall } from "./install.js";
import { readLock } from "./lock.js";

afterEach(removeTemp);

const card = "src/components/ui/card.tsx";
const story = "src/components/ui/card.stories.tsx";
const base = ".pottery/base/" + card;
const templates = ["kanban-board", "billing-page"];

function fixture() {
  const root = temp("pottery-install-");
  const config = resolveConfig(root, { system: { source: temp("pottery-registry-") } });
  const dir = config.components.registry;
  const path = (file: string) => join(root, file);
  function publish(version: "0.5.1" | "0.5.5" | "0.5.6") {
    const entry = (name: string) => ({ name, implementations: { "base-ui": "experimental" } });
    write(join(dir, "index.json"), JSON.stringify({ version, items: [entry("card")], templates: templates.map(name => ({ ...entry(name), kind: "template" })) }));
    const item = (name: string, files: object[]) => write(join(dir, "v" + version, "base-ui", name + ".json"), JSON.stringify({
      name, files, type: name === "card" ? "registry:ui" : "registry:block", dependencies: [],
      registryDependencies: name === "card" ? [] : ["card"], meta: { pottery: { maturity: "experimental" } },
    }));
    item("card", [
      { target: "card.stories.tsx", type: "registry:example", content: "// " + version },
      { target: "card.tsx", type: "registry:ui", content: version === "0.5.1" ? "export function Card() {}" : "export function Card(props: { variant?: 'flat' }) {}" },
    ]);
    for (const name of templates) item(name, [{ target: name + ".tsx", type: "registry:page", content: 'import { Card } from "@/components/ui/card";\nexport const Page = () => <Card variant="flat" />;' }]);
  }
  publish("0.5.1");
  return { config, publish, path };
}

const snapshot = (root: string) => readdirSync(root, { recursive: true, encoding: "utf8" }).map(file => {
  const path = join(root, file);
  const stat = statSync(path);
  return [file, stat.mtimeMs, stat.isFile() ? readFileSync(path, "utf8") : null];
});

describe("read-only installation plan", () => {
  it("recovers the latest of two distinct updates and preserves theme edits and unrelated files", () => {
    const { config, publish, path } = fixture();
    const install = () => installComponents(config, ["card"]);
    install();
    publish("0.5.5");
    install();
    const read = (name: string) => readFileSync(path(name), "utf8");
    const files = [card, story, base, ".pottery/base/" + story, "pottery.lock"];
    const v2 = files.map(read);
    write(path("pottery/theme.json"), "// custom light and dark");
    publish("0.5.6");
    install();
    const latest = installRecovery(config.root)!;
    install();
    expect(installRecovery(config.root)?.id).toBe(latest.id);
    restoreInstall(config.root, latest.id);
    expect(files.map(read)).toEqual(v2);
    expect(read("pottery/theme.json")).toBe("// custom light and dark");
  });

  it("guards the reviewed files, mirror and caller sites on apply", () => {
    const { config, path, publish } = fixture();
    const names = ["card"];
    const preview = () => planInstall(config, names).revision;
    const apply = (revision: string) => installComponents(config, names, { expect: revision });
    apply(preview());
    const stale = preview();
    const old = readFileSync(path(base), "utf8");
    write(path(base), "// changed mirror");
    expect(() => apply(stale)).toThrow();
    expect(readFileSync(path(base), "utf8")).toBe("// changed mirror");
    write(path(base), old);
    publish("0.5.5");
    const first = preview();
    write(path("src/caller.tsx"), 'import { Card } from "@/components/ui/card"; export const App = () => <Card />;');
    expect(() => apply(first)).toThrow();
    apply(preview());
    expect(readFileSync(path(card), "utf8")).toContain("variant");
  });

  it("preserves an edited 0.5.1 Card, its companion and lock when two 0.5.5 templates require it", () => {
    const { config, path, publish } = fixture();
    installComponents(config, ["card"]);
    write(path(card), "// team edit");
    write(path("pottery/theme.json"), "{}");
    publish("0.5.5");
    const before = snapshot(config.root);
    const plan = planInstall(config, templates);
    expect(snapshot(config.root)).toEqual(before);
    expect(plan.items.map(i => i.name)).toEqual([...templates, "card"]);
    expect(plan.items[2]).toMatchObject({
      requested: false, paths: templates.map(name => [name, "card"]), previous: "0.5.1",
      files: [
        { file: story, action: "keep", local: "companion" },
        { file: card, action: "review", local: "edited", base: "verified", upstreamChanged: true },
      ],
    });
    expect(installComponents(config, templates)).toEqual(plan.result);
    // Neither template can load if the retained module no longer exports Card.
    for (const name of templates) {
      expect(plan.items.find(i => i.name === name)?.hold).toContain("Card");
      expect(readLock(config.root)?.components[name]).toBeUndefined();
      expect(existsSync(path("src/pages/" + name + ".tsx"))).toBe(false);
    }
    expect(readLock(config.root)?.components.card.version).toBe("0.5.1");
    expect(readFileSync(path(card), "utf8")).toBe("// team edit");
    expect(readFileSync(path(story), "utf8")).toBe("// 0.5.1");
  });

  it.each(["missing", "invalid"] as const)("does not trust a %s original", state => {
    const { config, path } = fixture();
    installComponents(config, ["card"]);
    if (state === "missing") unlinkSync(path(base));
    else write(path(base), "// damaged");
    write(path(card), "// local");
    const preview = planInstall(config, ["card"]);
    expect(preview.items[0].files[1]).toMatchObject({ base: state, action: "review", upstreamChanged: false });
    const changes = preview.items[0].files[1].upgrade!;
    expect(changes.resolution).toBe("unverified");
    expect(changes.comparisons).toMatchObject([{ from: "local", to: "incoming", lines: [{ text: "// local" }, { text: "export function Card() {}" }] }]);
    expect(installComponents(config, ["card"])).toEqual(preview.result);
    expect(readFileSync(path(card), "utf8")).toBe("// local");
  });

  it("compares each edit to the verified original and locates aliased and incoming JSX callers", () => {
    const { config, path, publish } = fixture();
    installComponents(config, ["card"]);
    write(path(card), "export function Card({ dense }: { dense: boolean }) {}");
    write(path("src/pages/own.tsx"), 'import { Card as Tile } from "../components/ui/card";\nconst demo = <Tile dense {...props} />;');
    write(path("src/live.tsx"), 'import { Card } from "@/components/ui/card"; export const live = <Card variant={preferences.style} />;');
    write(path("src/tiles.ts"), 'export { Card as Tile } from "@/components/ui/card";');
    write(path("src/load.ts"), 'import("@/components/ui/card"); import(name);');
    write(path("src/broken.tsx"), 'const unfinished = <Card');
    publish("0.5.5");
    const plan = planInstall(config, templates);
    const upgrade = plan.items[2].files[1].upgrade!;
    for (const name of templates) expect(plan.items.find(i => i.name === name)?.hold).toContain("Card.variant");
    expect(upgrade.resolution).toBe("manual");
    expect(upgrade.comparisons).toMatchObject([
      { from: "original", to: "local", api: { added: ["Card.dense"] } },
      { from: "original", to: "incoming", api: { added: ["Card.variant"] } },
    ]);
    expect(upgrade.callers).toEqual(expect.arrayContaining([
      expect.objectContaining({ file: "src/pages/own.tsx", source: "project", line: 2, imported: "Card", props: ["dense", "..."], uncertain: true }),
      expect.objectContaining({ file: "src/live.tsx", props: ["variant"], uncertain: true }),
      expect.objectContaining({ file: "src/tiles.ts", uncertain: true }),
      expect.objectContaining({ file: "src/load.ts", source: "project", uncertain: true }),
      ...templates.map(name => expect.objectContaining({ file: "src/pages/" + name + ".tsx", source: "incoming", imported: "Card", props: ["variant"] })),
    ]));
    expect(plan.review).toContainEqual({ file: "src/broken.tsx", reason: "syntax" });
    expect(plan.review).toContainEqual({ file: "src/load.ts", reason: "dynamic", line: 1 });
  });

  it("rolls back source, base and lock together if a later destination cannot be created", () => {
    const { config, path } = fixture();
    write(path("src/components"), "project file");
    write(path("pottery.lock"), JSON.stringify({ registry: { version: "0.5.1" }, components: {}, skills: {} }));
    const lock = readFileSync(path("pottery.lock"), "utf8");
    expect(() => installComponents(config, templates)).toThrow("--dry-run");
    expect(readFileSync(path("pottery.lock"), "utf8")).toBe(lock);
    expect(readFileSync(path("src/components"), "utf8")).toBe("project file");
    for (const name of templates) {
      expect(existsSync(path("src/pages/" + name + ".tsx"))).toBe(false);
      expect(existsSync(path(".pottery/base/src/pages/" + name + ".tsx"))).toBe(false);
    }
  });

  it("rechecks ownership after preview, and marks explicit overwrite in a new plan", () => {
    const { config, path } = fixture();
    expect(planInstall(config, ["card"]).items[0].files[1].action).toBe("add");
    write(path(card), "// mine");
    installComponents(config, ["card"]);
    expect(existsSync(path(story))).toBe(false);
    expect(readLock(config.root)?.components.card).toBeUndefined();
    const force = planInstall(config, ["card"], { overwrite: true });
    expect(force.items[0].files[1]).toMatchObject({ action: "change", local: "untracked" });
    expect(readFileSync(path(card), "utf8")).toBe("// mine");
  });

  it("repairs an interrupted install and preserves an edited story on upgrade", () => {
    const { config, path, publish } = fixture();
    write(path(card), "export function Card() {}");
    const retry = planInstall(config, ["card"]);
    expect(retry.items[0].files.map(file => file.action)).toEqual(["add", "keep"]);
    expect(installComponents(config, ["card"])).toEqual(retry.result);
    expect(existsSync(path(base))).toBe(true);
    write(path(story), "// custom");
    publish("0.5.5");
    const plan = planInstall(config, ["card"]);
    expect(plan.items[0].files.map(file => file.action)).toEqual(["review", "change"]);
    expect(installComponents(config, ["card"])).toEqual(plan.result);
    expect(readFileSync(path(story), "utf8")).toBe("// custom");
    expect(readFileSync(path(card), "utf8")).toContain("variant");
  });

  it("preserves a concurrent edit made after the first write and rolls back the remaining files", () => {
    const { config, path } = fixture();
    const atomic = util.writeFileAtomic;
    const spy = vi.spyOn(util, "writeFileAtomic").mockImplementation((file, bytes) => {
      atomic(file, bytes);
      if (file === path(card)) write(path(story), "// editor changed this");
    });
    try {
      expect(() => installComponents(config, ["card"])).toThrow();
      expect(readFileSync(path(story), "utf8")).toBe("// editor changed this");
      expect(existsSync(path(card))).toBe(false);
      expect(existsSync(path(base))).toBe(false);
      expect(readLock(config.root)).toBeFalsy();
    } finally {
      spy.mockRestore();
    }
  });

  it("does not rewrite unchanged files or the lock when the plan is repeated", () => {
    const { config } = fixture();
    installComponents(config, templates);
    const before = snapshot(config.root);
    installComponents(config, templates);
    expect(snapshot(config.root)).toEqual(before);
  });
});

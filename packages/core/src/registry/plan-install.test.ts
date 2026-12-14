import { existsSync, readFileSync, readdirSync, statSync, unlinkSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { removeTemp, temp, write } from "../../test/template-system.js";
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
  function publish(version: "0.5.1" | "0.5.5") {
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
    for (const name of templates) item(name, [{ target: name + ".tsx", type: "registry:page", content: 'export const Page = () => <Card variant="flat" />;' }]);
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
    expect(readLock(config.root)?.components["kanban-board"].preview?.page).toBe("src/pages/kanban-board.tsx");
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
    expect(installComponents(config, ["card"])).toEqual(preview.result);
    expect(readFileSync(path(card), "utf8")).toBe("// local");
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
});

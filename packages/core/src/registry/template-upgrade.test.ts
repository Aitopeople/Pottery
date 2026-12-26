import { existsSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { removeTemp, temp, write } from "../../test/template-system.js";
import { resolveConfig } from "../config.js";
import { installComponents, planInstall } from "./install.js";
import { readLock } from "./lock.js";

afterEach(removeTemp);

const pages = ["alpha", "beta", "other"];
const shared = "src/pages/shared/Table.tsx";
const own = "src/pages/alpha/Panel.tsx";
const extra = "src/pages/alpha/Extra.tsx";

function fixture(initial = pages) {
  const root = temp("pottery-page-upgrade-");
  const config = resolveConfig(root, { system: { source: temp("pottery-registry-") } });
  const dir = config.components.registry;
  const path = (file: string) => join(root, file);
  const read = (file: string) => readFileSync(path(file), "utf8");
  const entries = () => readLock(root)!.components;
  function publish(version: string, table = version) {
    const templates = pages.map(name => ({ name, kind: "template", implementations: { "base-ui": "experimental" } }));
    write(join(dir, "index.json"), JSON.stringify({ version, items: [], templates }));
    for (const name of pages) {
      const part = (target: string, value: string) => ({ target, type: "registry:component", content: "// " + value });
      const files = [
        { target: name + ".tsx", type: "registry:page", content: "// page " + version },
        { target: name + ".stories.tsx", type: "registry:example", content: "// story " + version },
        part("shared/Constants.ts", "stable"),
      ];
      if (name !== "other") files.push(part("shared/Table.tsx", table));
      if (name === "alpha") {
        files.push(part("alpha/Panel.tsx", version));
        if (version === "2") files.push(part("alpha/Extra.tsx", version));
      }
      write(join(dir, "v" + version, "base-ui", name + ".json"), JSON.stringify({
        name, files, type: "registry:block", dependencies: [], registryDependencies: [], meta: { pottery: { maturity: "experimental" } },
      }));
    }
  }
  publish("1");
  installComponents(config, initial);
  return { config, read, path, entries, publish };
}

it.each([["beta", "alpha"], ["alpha", "beta"]].map(names => ({ names })))(
  "installs a new page alongside the old owner of a clean shared part in either order: $names", ({ names }) => {
    const { config, read, publish, entries } = fixture(["alpha"]);
    publish("2");
    const plan = planInstall(config, names);
    expect(plan.result.skipped).toEqual([]);
    expect(installComponents(config, names)).toEqual(plan.result);
    const files = entries();
    expect(files.beta.files[shared]).toBe(files.alpha.files[shared]);
    expect(files.beta.version).toBe("2");
    expect(read(shared)).toContain("// 2");
    expect(read(".pottery/base/" + shared)).toBe(read(shared));
    const again = planInstall(config, [...names].reverse());
    expect(again.items.flatMap(i => i.files).every(f => f.action === "keep")).toBe(true);
  },
);

it("requires the existing owner when the first install of another page changes a shared part", () => {
  const { config, read, publish, entries } = fixture(["alpha"]);
  const before = read(shared);
  publish("2");
  const plan = planInstall(config, ["beta"]);
  expect(plan.items[0].hold).toContain("alpha");
  expect(installComponents(config, ["beta"])).toEqual(plan.result);
  expect(entries().beta).toBeUndefined();
  expect(read(shared)).toBe(before);
});

it("does not claim an edited shared part on first install of another owner", () => {
  const { config, read, path, publish, entries } = fixture(["alpha"]);
  const before = read(shared);
  write(path(shared), "// team table");
  publish("2");
  const result = installComponents(config, ["beta", "alpha"]);
  expect(result.installed).toEqual([]);
  expect(entries().beta).toBeUndefined();
  expect(entries().alpha.version).toBe("1");
  expect(read(shared)).toBe("// team table");
  expect(read(".pottery/base/" + shared)).toBe(before);
});

it.each([pages, [...pages].reverse()].map(names => ({ names })))("holds shared upgrades independent of request order $names", ({ names }) => {
  const { config, read, path, entries, publish } = fixture();
  write(path(own), "// project edit");
  const before = entries();
  const kept = [shared, own, "src/pages/alpha.tsx", "src/pages/beta.tsx", "src/pages/beta.stories.tsx", ".pottery/base/" + own, ".pottery/base/" + shared];
  const original = kept.map(read);
  publish("2");
  const plan = planInstall(config, names);
  expect(plan.result.installed.map(item => item.name)).toEqual(["other"]);
  expect(plan.items.find(item => item.name === "alpha")?.files).toEqual(expect.arrayContaining([
    expect.objectContaining({ file: own, action: "review", upstreamChanged: true }),
    expect.objectContaining({ file: extra, action: "omit", local: "companion" }),
  ]));
  expect(plan.result.skipped.some(s => s.name === "beta" && s.reason.includes(shared))).toBe(true);
  expect(installComponents(config, names)).toEqual(plan.result);
  expect(entries()).toMatchObject({ alpha: before.alpha, beta: before.beta, other: { version: "2" } });
  expect(kept.map(read)).toEqual(original);
  expect(existsSync(path(extra))).toBe(false);
  expect(existsSync(path(".pottery/base/" + extra))).toBe(false);
  expect(installComponents(config, names, { overwrite: true }).skipped).toEqual([]);
  expect(entries().alpha.version).toBe("2");
  expect(read(extra)).toContain("// 2");
});

it("holds each caller of a shared local implementation, then resumes after reconciliation", () => {
  const { config, read, path, entries, publish } = fixture();
  const original = read(shared);
  write(path(shared), "// project table");
  publish("2");
  const plan = planInstall(config, pages);
  expect(installComponents(config, pages)).toEqual(plan.result);
  expect(entries().alpha.version).toBe("1");
  expect(entries().beta.version).toBe("1");
  expect(read(shared)).toBe("// project table");
  expect(read(".pottery/base/" + shared)).toBe(original);
  write(path(shared), original);
  expect(installComponents(config, pages).skipped).toEqual([]);
  expect(read(shared)).toContain("// 2");
  expect(entries().alpha.version).toBe("2");
  expect(entries().beta.version).toBe("2");
});

it("does not change a part behind an installed page absent from the request", () => {
  const { config, read, entries, publish } = fixture();
  const before = read(shared);
  publish("2");
  const plan = planInstall(config, ["alpha"]);
  expect(plan.result.skipped.some(s => s.reason.includes("beta") && s.reason.includes(shared))).toBe(true);
  expect(installComponents(config, ["alpha"])).toEqual(plan.result);
  expect(entries().alpha.version).toBe("1");
  expect(read(shared)).toBe(before);
  expect(installComponents(config, ["alpha", "beta"]).skipped).toEqual([]);
  expect(entries().alpha.version).toBe("2");
});

it("keeps a local story and unchanged upstream part without holding unrelated edits", () => {
  const { config, read, path, entries, publish } = fixture();
  write(path(shared), "// team table");
  write(path("src/pages/alpha.stories.tsx"), "// team story");
  publish("2", "1");
  const result = installComponents(config, pages);
  expect(result.installed.map(i => i.name)).toEqual(pages);
  expect(entries().alpha.version).toBe("2");
  expect(read(shared)).toBe("// team table");
  expect(read("src/pages/alpha.stories.tsx")).toBe("// team story");
  expect(read("src/pages/beta.tsx")).toContain("// page 2");
});

describe("a part the new version ships at another path", () => {
  const old = "src/pages/alpha/parts/Fields.tsx";
  const next = "src/pages/shared/parts/Fields.tsx";
  const content = "src/pages/wizard/content.ts";

  /** Version 1 ships wizard with alpha's part, version 2 with the shared one; `removed` drops it altogether. */
  function moving(removed = false) {
    const root = temp("pottery-part-moved-");
    const config = resolveConfig(root, { system: { source: temp("pottery-registry-") } });
    const dir = config.components.registry;
    const read = (file: string) => readFileSync(join(root, file), "utf8");
    function publish(version: string, part?: string) {
      write(join(dir, "index.json"), JSON.stringify({ version, items: [], templates: [{ name: "wizard", kind: "template", implementations: { "base-ui": "experimental" } }] }));
      const file = (target: string, code: string, type = "registry:component") => ({ target, type, content: code });
      write(join(dir, "v" + version, "base-ui", "wizard.json"), JSON.stringify({
        name: "wizard", type: "registry:block", dependencies: [], registryDependencies: [], meta: { pottery: { maturity: "experimental" } },
        files: [
          file("wizard.tsx", part ? `import { Fields } from "./${part}/parts/Fields"; export const Wizard = () => <Fields />;` : "export const Wizard = () => null;", "registry:page"),
          file("wizard/content.ts", "export const title = 1;"),
          ...(part ? [file(part + "/parts/Fields.tsx", "export const Fields = () => null;")] : []),
        ],
      }));
    }
    publish("1", "alpha");
    installComponents(config, ["wizard"]);
    const entry = () => readLock(root)!.components.wizard;
    return { root, config, read, entry, publish: () => publish("2", removed ? undefined : "shared") };
  }

  it("holds the update while the old copy has a team edit, naming where the part went", () => {
    const { root, config, read, entry, publish } = moving();
    write(join(root, old), "// team field\n" + read(old));
    const before = [read(old), read("src/pages/wizard.tsx")];
    publish();
    const plan = planInstall(config, ["wizard"]);
    expect(plan.items[0]).toMatchObject({ blocker: { code: "local-conflict", file: old }, previous: "1" });
    expect(plan.items[0].files).toContainEqual(expect.objectContaining({ file: old, action: "review", local: "edited" }));
    expect(plan.result.skipped).toEqual([{ name: "wizard", file: old, reason: plan.items[0].hold }]);
    expect(plan.items[0].hold).toContain(next);
    expect(plan.items[0].hold).toContain("--overwrite");
    expect(installComponents(config, ["wizard"])).toEqual(plan.result);
    expect(entry().version).toBe("1");
    expect([read(old), read("src/pages/wizard.tsx")]).toEqual(before);
    expect(existsSync(join(root, next))).toBe(false);
  });

  it("goes through with --overwrite, leaves the edited copy, and is settled on the next add", () => {
    const { root, config, read, entry, publish } = moving();
    write(join(root, old), "// team field");
    publish();
    const result = installComponents(config, ["wizard"], { overwrite: true });
    expect(result.skipped).toEqual([{ name: "wizard", file: old, reason: expect.stringContaining(next) }]);
    expect(entry().version).toBe("2");
    expect(read(old)).toBe("// team field");
    expect(read("src/pages/wizard.tsx")).toContain("shared/parts/Fields");
    expect(Object.keys(entry().files)).not.toContain(old);
    expect(installComponents(config, ["wizard"])).toMatchObject({ installed: [{ files: expect.any(Array) }], skipped: [] });
  });

  it("upgrades past an unedited copy and past an edited content.ts, leaving the unused file on disk", () => {
    const { root, config, read, entry, publish } = moving();
    write(join(root, content), "export const title = 2;");
    publish();
    installComponents(config, ["wizard"]);
    expect(entry().version).toBe("2");
    expect(read(content)).toBe("export const title = 2;");
    expect(existsSync(join(root, old))).toBe(true);
    expect(read("src/pages/wizard.tsx")).toContain("shared/parts/Fields");
  });

  it("also holds when the part is gone, and ignores one the team deleted", () => {
    const edited = moving(true);
    write(join(edited.root, old), "// team field");
    edited.publish();
    expect(planInstall(edited.config, ["wizard"]).items[0].blocker).toEqual({ code: "local-conflict", file: old });
    const deleted = moving(true);
    rmSync(join(deleted.root, old));
    deleted.publish();
    expect(planInstall(deleted.config, ["wizard"]).result.skipped).toEqual([]);
  });
});

import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { removeTemp, temp, write } from "../../test/template-system.js";
import { resolveConfig } from "../config.js";
import { installComponents } from "../registry/install.js";
import { copyLine } from "../registry/provenance.js";
import { loadCheckEnvironment, runCheckWith } from "./engine.js";

const systemDir = resolve(import.meta.dirname, "../../../../design-system");
afterEach(removeTemp);

describe("drift: a file that started as a copy is the product's own code", () => {
  it("leaves the copy to the product where it is used, and checks its file as product code", async () => {
    const config = resolveConfig(temp("pottery-product-"), { system: { source: systemDir }, drift: { include: ["src/**/*.{ts,tsx,css}"] } });
    installComponents(config, ["button"]);
    // What `pottery add button --as status-button` leaves, after the team made it its own: a raw element and a
    // scheme override, which an installed component may hold.
    const dot = 'export const Dot = () => <button className="dark:bg-surface-muted" />;\n';
    const button = join(config.root, "src/components/ui/button.tsx");
    const header = copyLine({ name: "status-button", from: "button", version: "0.2.0", implementation: "base-ui" }, "component");
    write(join(config.root, "src/components/ui/status-button.tsx"), `${header}\n${readFileSync(button, "utf8").replaceAll("Button", "StatusButton")}${dot}`);
    write(button, readFileSync(button, "utf8") + dot);
    // A hand-made file in the components folder has no such line: it still counts as the design system's.
    write(join(config.root, "src/components/ui/pill.tsx"), `export const Pill = (props: { className?: string }) => <i {...props} />;\n${dot}`);
    write(
      join(config.root, "src/pages/orders.tsx"),
      [
        'import { Button } from "@/components/ui/button";',
        'import { Pill } from "@/components/ui/pill";',
        'import { StatusButton } from "@/components/ui/status-button";',
        "export const Orders = () => (",
        '  <><Button className="rounded-full [&_svg]:mt-sm" /><Pill className="rounded-full" /><StatusButton className="rounded-full [&_svg]:mt-sm dark:bg-surface" /></>',
        ");",
        "",
      ].join("\n"),
    );

    const report = runCheckWith(await loadCheckEnvironment(config.root, config));
    const found = report.findings.filter((f) => !f.file.startsWith("src/lib/")).map((f) => [f.file.replace(/^src\//, ""), f.rule, f.text]);
    expect(found).toEqual([
      ["components/ui/pill.tsx", "raw-html", "<button>"],
      // The copy's file is product code: a raw <button> and a dark: override are reported, as in a page.
      ["components/ui/status-button.tsx", "raw-html", "<button>"],
      ["components/ui/status-button.tsx", "no-theme-overrides", "dark:bg-surface-muted"],
      // On a page, className rules hold for what the components folder holds, and not for the copy; value rules hold for all.
      ["pages/orders.tsx", "layout-only-classname", "rounded-full"],
      ["pages/orders.tsx", "no-reach-in-selectors", "[&_svg]:mt-sm"],
      ["pages/orders.tsx", "layout-only-classname", "rounded-full"],
      ["pages/orders.tsx", "no-theme-overrides", "dark:bg-surface"],
    ]);
    expect(report.files.find((f) => f.file === "src/pages/orders.tsx")?.components).toEqual(["button", "pill"]);
  });
});

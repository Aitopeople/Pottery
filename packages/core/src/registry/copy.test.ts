import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { effectsSystem } from "../../test/effects-system.js";
import { removeTemp, temp, write } from "../../test/template-system.js";
import { resolveConfig } from "../config.js";
import { withLocale } from "../i18n/index.js";
import { buildRegistry } from "./build.js";
import { copyComponent, renameComponent, renameIdentifier, renameTarget, type CopySource } from "./copy.js";
import { installComponents, readRegistryIndex, readRegistryItem } from "./install.js";
import { readLock } from "./lock.js";
import { readCopyProvenance, readProvenance } from "./provenance.js";

afterEach(removeTemp);

const BUTTON = `import * as React from "react";
import { Button as BaseButton } from "@base-ui/react/button";
import { cn } from "@/lib/utils";

const variants = { primary: "bg-primary", ghost: "in-data-[slot=button-group]:rounded-none" } as const;

/** Button props. */
export interface ButtonProps extends Omit<React.ComponentProps<typeof BaseButton>, "className"> {
  variant?: keyof typeof variants;
  className?: string;
}

export function Button({ variant = "primary", className, ...props }: ButtonProps) {
  return <BaseButton data-slot="button" className={cn("has-data-[slot=button-icon]:gap-xs", variants[variant], className)} {...props} />;
}
Button.displayName = "Button";

export function ButtonIcon(props: React.ComponentProps<"span">) {
  return <span data-slot="button-icon" {...props} />;
}
`;

const BUTTON_STORIES = `import { Button, ButtonIcon, type ButtonProps } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const props: ButtonProps = { variant: "ghost" };

export default { title: "Actions/Button", component: Button, args: { children: "Button" } };

export const Primary = { args: props };
export const InCard = { render: () => <Card><Button><ButtonIcon />Save</Button></Card> };
`;

function item(root: string, name: string, files: { path: string; target?: string; type: string; content: string }[], extra: Record<string, unknown> = {}) {
  for (const f of files) write(join(root, "components", name, f.path), f.content);
  write(
    join(root, "components", name, "registry-item.json"),
    JSON.stringify({
      name,
      title: name,
      description: `The ${name} component`,
      registryDependencies: ["utils"],
      files: files.map((f) => ({ path: f.path, target: f.target ?? f.path, type: f.type })),
      meta: { owner: "@ds", maturity: { "base-ui": "experimental" }, exports: [] },
      ...extra,
    }),
  );
}

/** The effects fixture system (components, templates, effects, a recipe) with a button written like a real one. */
function project(raw: { rsc?: boolean } = {}) {
  const systemDir = effectsSystem();
  item(
    systemDir,
    "button",
    [
      { path: "button.tsx", type: "registry:ui", content: BUTTON },
      { path: "button.stories.tsx", type: "registry:example", content: BUTTON_STORIES },
    ],
    { dependencies: ["@base-ui/react"], registryDependencies: ["utils", "card"], meta: { owner: "@ds", maturity: { "base-ui": "beta" }, exports: ["Button", "ButtonIcon"], client: true } },
  );
  item(systemDir, "card", [{ path: "card.tsx", type: "registry:ui", content: 'export const Card = (props: { children?: unknown }) => <div data-slot="card" />;\n' }], {
    meta: { owner: "@ds", maturity: { "base-ui": "beta" }, exports: ["Card"] },
  });
  buildRegistry(systemDir);
  return resolveConfig(temp("pottery-product-"), { system: { source: systemDir }, ...raw });
}

const read = (root: string, rel: string) => readFileSync(join(root, rel), "utf8");

describe("pottery add with a local component implementation", () => {
  const ui = "src/components/ui/button.tsx";
  const story = "src/components/ui/button.stories.tsx";

  it("keeps the old stories, base and lock until the implementation can be upgraded", () => {
    const config = project();
    installComponents(config, ["button"]);
    const initial = readLock(config.root)!.components.button;
    const edited = read(config.root, ui) + "// project edit\n";
    write(join(config.root, ui), edited);
    const dir = config.components.registry;
    const index = readRegistryIndex(dir);
    const next = readRegistryItem(dir, index.version, "base-ui", "button");
    next.files.reverse();
    for (const file of next.files) file.content += "// next release\n";
    const version = "9.0.0";
    write(join(dir, "index.json"), JSON.stringify({ ...index, version }));
    for (const name of ["button", "card", "utils"]) {
      const item = name === "button" ? next : readRegistryItem(dir, index.version, "base-ui", name);
      write(join(dir, "v" + version, "base-ui", name + ".json"), JSON.stringify(item));
    }
    const result = installComponents(config, ["button"]);
    expect(result.skipped.map((s) => s.file).sort()).toEqual([story, ui].sort());
    expect(read(config.root, ui)).toBe(edited);
    expect(read(config.root, story)).toBe(BUTTON_STORIES);
    expect(read(config.root, ".pottery/base/" + story)).toBe(BUTTON_STORIES);
    expect(readLock(config.root)!.components.button).toEqual(initial);
    expect(readLock(config.root)!.components.card.version).toBe(version);
    expect(installComponents(config, ["button"], { overwrite: true }).skipped).toEqual([]);
    expect(read(config.root, story)).toContain("// next release");
    expect(readLock(config.root)!.components.button.version).toBe(version);
  });

  it("does not install an incompatible story beside a project-owned file", () => {
    const config = project();
    write(join(config.root, ui), "export const Button = () => null;");
    installComponents(config, ["button"]);
    expect(existsSync(join(config.root, story))).toBe(false);
    expect(readLock(config.root)!.components.button).toBeUndefined();
  });
});

describe("pottery add <name> --as <new-name> for a component", () => {
  it("copies the component under the new name, with its dependencies, outside pottery.lock", () => {
    const config = project();
    const result = copyComponent(config, "button", "status-button");
    expect(result).toMatchObject({ name: "status-button", from: "button", version: "1.0.0", exports: ["StatusButton", "StatusButtonIcon"] });
    expect(result.files).toEqual(["src/components/ui/status-button.tsx", "src/components/ui/status-button.stories.tsx"]);
    expect(result.dependencies.installed.map((i) => i.name)).toEqual(["utils", "card"]);
    // The copy's own package is listed with those of its dependencies.
    expect(result.dependencies.dependencies).toEqual(["@base-ui/react"]);

    const code = read(config.root, "src/components/ui/status-button.tsx");
    expect(code.split("\n")[0]).toBe("// pottery: status-button started as a copy of button@1.0.0 base-ui (your own component now; pottery add leaves it alone)");
    expect(readCopyProvenance(code)).toEqual({ name: "status-button", from: "button", version: "1.0.0", implementation: "base-ui" });
    expect(readProvenance(code)).toBeUndefined();
    // Its names: the exports and their types, the displayName, its slots and the selectors on them.
    expect(code).toContain("export interface StatusButtonProps extends");
    expect(code).toContain('export function StatusButton({ variant = "primary", className, ...props }: StatusButtonProps) {');
    expect(code).toContain('StatusButton.displayName = "StatusButton";');
    expect(code).toContain("export function StatusButtonIcon(");
    expect(code).toContain('data-slot="status-button"');
    expect(code).toContain('data-slot="status-button-icon"');
    expect(code).toContain("has-data-[slot=status-button-icon]:gap-xs");
    // Not its names: another module's export, another component's slot, a comment.
    expect(code).toContain('import { Button as BaseButton } from "@base-ui/react/button";');
    expect(code).toContain("React.ComponentProps<typeof BaseButton>");
    expect(code).toContain("in-data-[slot=button-group]:rounded-none");
    expect(code).toContain("/** Button props. */");

    const story = read(config.root, "src/components/ui/status-button.stories.tsx");
    expect(story).toContain('import { StatusButton, StatusButtonIcon, type StatusButtonProps } from "@/components/ui/status-button";');
    expect(story).toContain('import { Card } from "@/components/ui/card";');
    expect(story).toContain('title: "Actions/Status Button", component: StatusButton, args: { children: "Button" }');
    expect(story).toContain("<Card><StatusButton><StatusButtonIcon />Save</StatusButton></Card>");

    // The original is neither installed nor recorded: only what the copy imports is.
    expect(Object.keys(readLock(config.root)!.components)).toEqual(["card", "utils"]);
    expect(existsSync(join(config.root, "src/components/ui/button.tsx"))).toBe(false);
  });

  it("leaves an installed original, and the copy, alone on the next add", () => {
    const config = project();
    installComponents(config, ["button"]);
    const original = read(config.root, "src/components/ui/button.tsx");
    copyComponent(config, "button", "status-button");
    write(join(config.root, "src/components/ui/status-button.tsx"), `${read(config.root, "src/components/ui/status-button.tsx")}// edited\n`);

    const again = installComponents(config, ["button"], { overwrite: true });
    expect(again.skipped).toEqual([]);
    expect(read(config.root, "src/components/ui/button.tsx")).toBe(original);
    expect(read(config.root, "src/components/ui/status-button.tsx")).toMatch(/\/\/ edited\n$/);
    expect(Object.keys(readLock(config.root)!.components)).toEqual(["button", "card", "utils"]);
    expect(() => installComponents(config, ["status-button"])).toThrow(/Unknown component "status-button"/);
  });

  it("marks the copy as a client component in an RSC project, under its first line", () => {
    const config = project({ rsc: true });
    copyComponent(config, "button", "status-button");
    expect(read(config.root, "src/components/ui/status-button.tsx").split("\n").slice(0, 2)).toEqual([expect.stringMatching(/^\/\/ pottery: status-button started as a copy of button@/), '"use client";']);
    expect(read(config.root, "src/components/ui/status-button.stories.tsx")).not.toContain("use client");
  });

  it.each([
    ["a name the design system does not have", "sparkles", "my-sparkles", /"sparkles" is not a component of this design system\. Components: .*button/],
    ["a page template", "record-list", "order-list", /"record-list" is a page template.*pottery add record-list/],
    ["a recipe", "scroll-progress", "read-progress", /"scroll-progress" is a recipe.*pottery add scroll-progress/],
    ["an effect, which has its own copy", "glow", "soft-glow", /"glow" is a catalog effect: copy it with pottery add effect glow --as <new-name>/],
    ["library code", "utils", "my-utils", /"utils" is library code the components share.*pottery add utils installs it/],
    ["the effects runtime", "effects", "my-effects", /"effects" is library code/],
    ["a name that is not kebab-case", "button", "StatusButton", /must be kebab-case/],
    ["the same name", "button", "button", /--as needs a new name/],
    ["a name a registry item has", "button", "table", /"table" is already the name of a registry item/],
    ["a name the file uses for something else", "button", "base-button", /button\.tsx already uses the name BaseButton for something else, so Button cannot become BaseButton/],
  ])("refuses %s", (_, from, as, message) => {
    const config = project();
    expect(() => withLocale("en", () => copyComponent(config, from, as))).toThrow(message);
    expect(readLock(config.root)).toBeUndefined();
  });

  it("says why in Korean too", () => {
    const config = project();
    expect(() => withLocale("ko", () => copyComponent(config, "utils", "my-utils"))).toThrow("컴포넌트들이 함께 쓰는 라이브러리 코드다");
    expect(() => withLocale("ko", () => copyComponent(config, "record-list", "order-list"))).toThrow("페이지 템플릿이고, --as는 컴포넌트나 카탈로그 효과를 복사한다");
  });

  it("leaves a file in the way, and the dependencies uninstalled, unless asked to overwrite", () => {
    const config = project();
    write(join(config.root, "src/components/ui/status-button.tsx"), "// mine\n");
    expect(() => withLocale("en", () => copyComponent(config, "button", "status-button"))).toThrow(/status-button\.tsx already exists; pass --overwrite/);
    expect(read(config.root, "src/components/ui/status-button.tsx")).toBe("// mine\n");
    expect(readLock(config.root)).toBeUndefined();
    copyComponent(config, "button", "status-button", { overwrite: true });
    expect(read(config.root, "src/components/ui/status-button.tsx")).toContain("export function StatusButton(");
  });

  it("refuses a component with a file that would keep the original's path", () => {
    const config = project();
    item(config.systemDir, "tree", [
      { path: "tree.tsx", type: "registry:ui", content: "export const Tree = () => null;\n" },
      { path: "branch.tsx", type: "registry:ui", content: "export const Branch = () => null;\n" },
    ]);
    buildRegistry(config.systemDir);
    expect(() => withLocale("en", () => copyComponent(config, "tree", "file-tree"))).toThrow(/"tree" cannot be copied under a new name: branch\.tsx is not named after the component/);
    expect(existsSync(join(config.root, "src/components/ui/file-tree.tsx"))).toBe(false);
  });
});

describe("renaming a component", () => {
  it("renames the names that start with the component's, in their own case", () => {
    const to = (id: string, from = "button") => renameIdentifier(id, from, "status-button");
    expect([to("Button"), to("ButtonProps"), to("buttonVariants"), to("useButton"), to("BUTTON_SIZES"), to("BUTTON")]).toEqual([
      "StatusButton",
      "StatusButtonProps",
      "statusButtonVariants",
      undefined,
      "STATUS_BUTTON_SIZES",
      "STATUS_BUTTON",
    ]);
    // Another word that starts the same way is not the component.
    expect([to("Buttonish"), to("Stats", "stat"), to("STATUS", "stat"), to("status", "stat")]).toEqual([undefined, undefined, undefined, undefined]);
    expect([to("InputOTP", "input-otp"), to("InputOTPSlot", "input-otp"), to("statChange", "stat")]).toEqual(["StatusButton", "StatusButtonSlot", "statusButtonChange"]);
  });

  it("renames the files named after the component, and its folder", () => {
    const to = (target: string) => renameTarget(target, "carousel", "photo-strip");
    expect([to("carousel.tsx"), to("carousel.stories.tsx"), to("carousel/index.tsx"), to("carousel/carousel-item.tsx"), to("use-carousel.ts"), to("carousels.tsx")]).toEqual([
      "photo-strip.tsx",
      "photo-strip.stories.tsx",
      "photo-strip/index.tsx",
      "photo-strip/photo-strip-item.tsx",
      "use-carousel.ts",
      "carousels.tsx",
    ]);
  });

  it("follows a component across its files: relative and alias imports, re-exports, aliases and shorthand", () => {
    const sources: CopySource[] = [
      {
        target: "carousel/index.tsx",
        type: "registry:ui",
        content: [
          'export { CarouselItem, type CarouselItemProps as ItemProps } from "./carousel-item";',
          'import { carouselContext as context, CarouselItem } from "./carousel-item";',
          'import { Carousel as Other } from "embla";',
          "const carouselOptions = { loop: true };",
          "export function Carousel({ carousel }: { carousel: string }) {",
          "  const state = { carouselOptions, carousel, Carousel: 1 };",
          "  return <Other.Carousel options={state.carouselOptions}><CarouselItem carousel={carousel} /><context.Provider value={state} /></Other.Carousel>;",
          "}",
          "export { Carousel as default, carouselOptions };",
          "",
        ].join("\n"),
      },
      {
        target: "carousel/carousel-item.tsx",
        type: "registry:ui",
        content: [
          'import * as React from "react";',
          "export const carouselContext = React.createContext<unknown>(null);",
          "export interface CarouselItemProps { carousel: string }",
          "export const CarouselItem = (props: CarouselItemProps) => <div data-slot=\"carousel-item\" className={`*:data-[slot='carousel-item']:p-0 ${props.carousel}`} />;",
          "",
        ].join("\n"),
      },
      {
        target: "carousel.stories.tsx",
        type: "registry:example",
        content: [
          'import { Carousel } from "@/components/ui/carousel";',
          'import { CarouselItem as Item } from "./carousel/carousel-item";',
          'const meta = { title: "Data Display/Carousel", component: Carousel } satisfies object;',
          "export default meta;",
          'export const Default = { render: () => <Carousel carousel="a"><Item carousel="b" /></Carousel>, play: () => document.querySelector(\'[data-slot="carousel-item"]\') };',
          "",
        ].join("\n"),
      },
    ];
    const renamed = renameComponent(sources, "carousel", "photo-strip");
    expect(renamed.identifiers).toEqual({
      carouselOptions: "photoStripOptions",
      Carousel: "PhotoStrip",
      carouselContext: "photoStripContext",
      CarouselItemProps: "PhotoStripItemProps",
      CarouselItem: "PhotoStripItem",
    });
    expect(renamed.files.map((f) => f.target)).toEqual(["photo-strip/index.tsx", "photo-strip/photo-strip-item.tsx", "photo-strip.stories.tsx"]);
    expect(renamed.files[0].content.split("\n")).toEqual([
      'export { PhotoStripItem, type PhotoStripItemProps as ItemProps } from "./photo-strip-item";',
      'import { photoStripContext as context, PhotoStripItem } from "./photo-strip-item";',
      // Another package's Carousel, and a property or a prop called carousel, are not the component's names.
      'import { Carousel as Other } from "embla";',
      "const photoStripOptions = { loop: true };",
      "export function PhotoStrip({ carousel }: { carousel: string }) {",
      "  const state = { carouselOptions: photoStripOptions, carousel, Carousel: 1 };",
      "  return <Other.Carousel options={state.carouselOptions}><PhotoStripItem carousel={carousel} /><context.Provider value={state} /></Other.Carousel>;",
      "}",
      "export { PhotoStrip as default, photoStripOptions };",
      "",
    ]);
    expect(renamed.files[1].content.split("\n").slice(1, 4)).toEqual([
      "export const photoStripContext = React.createContext<unknown>(null);",
      "export interface PhotoStripItemProps { carousel: string }",
      "export const PhotoStripItem = (props: PhotoStripItemProps) => <div data-slot=\"photo-strip-item\" className={`*:data-[slot='photo-strip-item']:p-0 ${props.carousel}`} />;",
    ]);
    expect(renamed.files[2].content.split("\n")).toEqual([
      'import { PhotoStrip } from "@/components/ui/photo-strip";',
      'import { PhotoStripItem as Item } from "./photo-strip/photo-strip-item";',
      'const meta = { title: "Data Display/Photo Strip", component: PhotoStrip } satisfies object;',
      "export default meta;",
      'export const Default = { render: () => <PhotoStrip carousel="a"><Item carousel="b" /></PhotoStrip>, play: () => document.querySelector(\'[data-slot="photo-strip-item"]\') };',
      "",
    ]);
  });
});

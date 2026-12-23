import { describe, expect, it } from "vitest";
import { resolveConfig } from "../config.js";
import type { RegistryItem } from "./build.js";
import { satisfiesRange, splitDependency, withClientDirective } from "./install.js";

describe("the client directive", () => {
  const config = (rsc: boolean) => resolveConfig(import.meta.dirname, { system: { source: "." }, rsc });
  const item = (client: boolean) => ({ meta: { pottery: { client } } }) as RegistryItem;
  const marked = (client: boolean, type: string, content: string, rsc = true) => withClientDirective(config(rsc), item(client), type, content).startsWith('"use client";');
  const hook = "const ref = React.useRef<HTMLDivElement>(null);";

  it("opens the files a server component may import and cannot run", () => {
    expect(marked(true, "registry:ui", "export const A = 1;")).toBe(true);
    expect(marked(false, "registry:ui", hook)).toBe(true);
    expect(marked(false, "registry:ui", "const Context = createContext(null);")).toBe(true);
    expect(marked(false, "registry:page", "export const Page = 1;")).toBe(true);
  });

  it("leaves server-safe components, lib files, stories and projects without rsc alone", () => {
    expect(marked(false, "registry:ui", "export const user = (id: string) => id;")).toBe(false);
    for (const type of ["registry:lib", "registry:component", "registry:example"]) expect(marked(true, type, hook)).toBe(false);
    expect(marked(true, "registry:ui", hook, false)).toBe(false);
    expect(withClientDirective(config(true), item(true), "registry:ui", `"use client";\n${hook}`)).toBe(`"use client";\n${hook}`);
  });

  it("marks a shared part that calls hooks, not the functions beside it", () => {
    const marked = (target: string) => withClientDirective(config(true), item(false), "registry:lib", "export const L = () => useLabels(X);", target).startsWith('"use client";');
    expect([marked("pause-toggle.tsx"), marked("format.ts")]).toEqual([true, false]);
    expect(withClientDirective(config(true), item(false), "registry:lib", "export const L = () => <i />;", "icon.tsx")).not.toContain("use client");
  });
});

it("refuses a registry URL instead of reading it as a folder", () => {
  const registry = (value: string) => resolveConfig(import.meta.dirname, { system: { source: "." }, components: { registry: value } }).components.registry;
  expect(() => registry("https://example.com/registry")).toThrow("components.registry must be a folder path, not a URL");
  expect(registry("C:/system/registry")).toContain("system");
});

describe("registry dependency versions", () => {
  it("splits scoped and plain specs", () => {
    expect(splitDependency("@base-ui/react@^1.9.0")).toEqual({ name: "@base-ui/react", range: "^1.9.0" });
    expect(splitDependency("@base-ui/react")).toEqual({ name: "@base-ui/react" });
    expect(splitDependency("recharts@^3.11.3")).toEqual({ name: "recharts", range: "^3.11.3" });
    expect(splitDependency("clsx")).toEqual({ name: "clsx" });
  });

  it("asks for a newer version only when the installed one is below the range", () => {
    expect(satisfiesRange("1.6.0", "^1.9.0")).toBe(false); // DatePicker needs internals/labelable-provider
    expect(satisfiesRange("1.9.0", "^1.9.0")).toBe(true);
    expect(satisfiesRange("1.12.3", "^1.9.0")).toBe(true);
    expect(satisfiesRange("2.0.0", "^1.9.0")).toBe(false);
    expect(satisfiesRange("0.3.1", "^0.3.0")).toBe(true);
    expect(satisfiesRange("0.4.0", "^0.3.0")).toBe(false);
    expect(satisfiesRange("1.9.5", "~1.9.0")).toBe(true);
    expect(satisfiesRange("1.10.0", "~1.9.0")).toBe(false);
    expect(satisfiesRange("3.0.0", ">=2.1.0")).toBe(true);
    expect(satisfiesRange("1.9.0", "1.9.0")).toBe(true);
    expect(satisfiesRange("1.9.1", "1.9.0")).toBe(false);
  });

  it("treats ranges it does not read as met", () => {
    expect(satisfiesRange("1.0.0", "1.x || 2.x")).toBe(true);
    expect(satisfiesRange("not-a-version", "^1.0.0")).toBe(true);
  });
});

import { describe, expect, it } from "vitest";
import { satisfiesRange, splitDependency } from "./install.js";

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

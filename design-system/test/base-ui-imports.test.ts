import { expect, it } from "vitest";

// Base UI may move or drop `internals` in any release, and these files are copied into products.
it("imports only Base UI's public paths", () => {
  const sources = import.meta.glob<string>("../{components,recipes,templates}/**/*.{ts,tsx}", { query: "?raw", import: "default", eager: true });
  expect(Object.keys(sources).length).toBeGreaterThan(100);
  expect(Object.keys(sources).filter((file) => /@base-ui\/react\/(internals|utils|floating-ui-react)\b/.test(sources[file]))).toEqual([]);
});

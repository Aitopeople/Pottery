import { fileURLToPath } from "node:url";
import { configDefaults, defineConfig } from "vitest/config";
import { designSystemModules } from "./test/modules.ts";

const systemDir = fileURLToPath(new URL(".", import.meta.url));

// Component tests: every story through axe (light and dark) and keyboard tests per component.
export default defineConfig({
  plugins: [designSystemModules(systemDir)],
  oxc: { jsx: { runtime: "automatic" } },
  test: {
    name: "design-system",
    root: systemDir,
    environment: "jsdom",
    // One jsdom per worker instead of one per file, each file still in its own VM context. Building
    // jsdom 61 times was half the run: 77 s → 35 s for these tests.
    pool: "vmThreads",
    include: ["{components,effects,recipes,templates}/**/*.test.{ts,tsx}", "test/**/*.test.{ts,tsx}"],
    // Tests that start a browser run in the root config's `slow` project.
    exclude: [...configDefaults.exclude, "**/*.slow.test.ts"],
    setupFiles: ["./test/setup.ts"],
    testTimeout: 20_000,
  },
});

import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globalSetup: ["./scripts/test-temp.mjs"],
    projects: [
      { test: { name: "packages", setupFiles: ["./scripts/test-worker.mjs"], include: ["scripts/**/*.test.mjs", "packages/**/*.test.ts", "skills/evals/**/*.test.mjs", "design-system/scripts/**/*.test.mjs"], exclude: [...configDefaults.exclude, "**/*.slow.test.ts"] } },
      // Renders components in jsdom, with its own module resolution: see design-system/vitest.config.ts.
      "./design-system/vitest.config.ts",
      // Tests that start a browser or a dev server: `pnpm test:slow`, and CI through `pnpm test:all`.
      { test: { name: "slow", setupFiles: ["./scripts/test-worker.mjs"], include: ["packages/**/*.slow.test.ts", "design-system/**/*.slow.test.ts"] } },
    ],
  },
});

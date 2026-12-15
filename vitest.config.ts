import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      { test: { name: "packages", include: ["packages/**/*.test.ts", "skills/evals/**/*.test.mjs", "design-system/scripts/**/*.test.mjs"], exclude: [...configDefaults.exclude, "**/*.slow.test.ts"] } },
      // Renders components in jsdom, with its own module resolution: see design-system/vitest.config.ts.
      "./design-system/vitest.config.ts",
      // Tests that start a browser or a dev server: `pnpm test:slow`, and CI through `pnpm test:all`.
      { test: { name: "slow", include: ["packages/**/*.slow.test.ts", "design-system/**/*.slow.test.ts"] } },
    ],
  },
});

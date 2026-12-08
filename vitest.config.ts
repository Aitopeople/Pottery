import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      { test: { name: "packages", include: ["packages/**/*.test.ts"] } },
      // Renders components in jsdom, with its own module resolution: see design-system/vitest.config.ts.
      "./design-system/vitest.config.ts",
    ],
  },
});

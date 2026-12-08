import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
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
    include: ["components/**/*.test.tsx", "test/**/*.test.tsx"],
    setupFiles: ["./test/setup.ts"],
    testTimeout: 20_000,
  },
});

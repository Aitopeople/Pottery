import { defineConfig } from "vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";
import { fileURLToPath } from "node:url";

export default defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  base: "./",
  // React Compiler memoizes components and hooks at build time, so screens stop re-rendering on unrelated
  // state (the dashboard re-renders often while a colour is dragged or the inspect overlay moves).
  // Babel path: plugin-react's native `compiler` option is still marked experimental.
  plugins: [react(), babel({ presets: [reactCompilerPreset()] })],
  build: {
    outDir: fileURLToPath(new URL("../dist/app", import.meta.url)),
    emptyOutDir: true,
    // Keep the stable React runtime cacheable across dashboard edits.
    rolldownOptions: {
      output: { codeSplitting: { groups: [{ name: "react", test: /[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/ }] } },
    },
  },
});

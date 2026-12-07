import type { PotteryConfig } from "@pottery/core";

export default {
  system: { source: "../../design-system" },
  components: { dir: "src/components/ui", alias: "@/components/ui", primitives: "base-ui" },
  styles: { global: "src/styles/global.css" },
  drift: { include: ["src/**/*.{ts,tsx,css}"] },
  preview: { setup: ".pottery/preview.tsx" },
  inspect: { url: "http://localhost:5173" },
} satisfies PotteryConfig;

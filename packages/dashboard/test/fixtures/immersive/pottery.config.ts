// A project for verify's immersive checks (verify.slow.test.ts). Its stories draw with src/fx.ts, a
// test-only stand-in for the effects runtime that keeps the probe and still contract of
// design-system/effects/README.md. The matrix is the design system's devices.ts.
export default {
  system: { source: "../../../../../design-system" },
  styles: { global: "src/global.css" },
  preview: { pages: ["src/pages/**/*.tsx"] },
};

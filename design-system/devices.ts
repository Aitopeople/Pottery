// Device matrix for `pottery verify`. Pottery adds real Chromium zoom and 320px reflow.
// textScale overrides the root font for optional --stress observations.
// The run picks one baseline combination, then changes one axis at a time (see the design doc, 사용성 검증).
export default {
  baseline: { viewport: 1280, input: "mouse", colorScheme: "light", contrast: "regular", density: "regular", textScale: 1, engine: "chromium", network: "normal" },
  oneAxis: [
    { viewport: 360, input: "touch" },
    { viewport: 768, input: "touch" },
    { colorScheme: "dark" },
    { contrast: "high" },
    { density: "compact", only: "density-aware" },
    { textScale: 2 },
    { input: "keyboard" },
    { network: "slow", only: "data-loading" },
    // Stories tagged "immersive" (effects, scroll scenes) also run without a GPU (the poster must carry the
    // page), with the main thread 4× slower, and with reduced motion set by <html data-motion="reduce">
    // while the media query stays at no-preference.
    { gpu: "none", only: "immersive" },
    { cpu: "slow", only: "immersive" },
    { motion: "attr", only: "immersive" },
  ],
  overlaps: [
    { viewport: 360, input: "touch", textScale: 2 },
    { colorScheme: "dark", contrast: "high" },
  ],
  // Viewports and engines may follow team analytics; these conditions may not be removed.
  locked: ["contrast:high", "browserZoom:2", "viewport:320", "input:keyboard"],
  sets: {
    pr: { engines: ["chromium"], scope: "affected" },
    full: { engines: ["chromium", "webkit", "firefox"], scope: "all" },
  },
} as const;

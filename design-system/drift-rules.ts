import type { DriftRulesFile } from "@ptry/core";

// Drift rules for this design system. Product projects inherit them and only choose what to scan.
export default {
  extends: "recommended",
  severity: {
    // Change a rule's level for the whole team here, e.g. "primitive-usage": "error".
  },
  tailwind: {
    themeReset: true, // @theme { --*: initial; } → Pottery restores non-conflicting Tailwind defaults after the reset
    arbitraryValues: "token-categories", // arbitrary values are Drift only where css.tokenRequired asks for tokens
    allowArbitrary: [],
    ignoreClasses: [],
  },
  css: {
    tokenRequired: {
      color: "color.*",
      "background-color": "color.*",
      "border-color": "color.*",
      "padding*": "spacing.*",
      "margin*": "spacing.*",
      gap: "spacing.*",
      "border-radius": "radius.*",
      "font-size": "text.*",
      // Motion: durations and cubic-bezier easings (the shorthand too). Reported as warnings by default.
      transition: "transition-duration.*",
      "transition-duration": "transition-duration.*",
      "animation-duration": "transition-duration.*",
      "transition-timing-function": "ease.*",
      "animation-timing-function": "ease.*",
    },
    allow: ["0", "auto", "inherit", "currentColor", "transparent", "100%", "none"],
    allowByProperty: { "border-width": ["1px"] },
  },
  exceptions: {
    requireReason: true,
    reportUnused: true,
  },
  baseline: ".pottery/drift-baseline.tsv",
} satisfies DriftRulesFile;

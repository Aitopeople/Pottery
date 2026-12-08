import { describe, expect, it } from "vitest";
import { axeViolations, renderStory, storyModules, storyNames, type ColorScheme } from "./stories.tsx";

// Every story of every component, in light and dark. Part of the experimental → beta gate (MATURITY.md).
const schemes: ColorScheme[] = ["light", "dark"];

for (const [component, load] of Object.entries(storyModules).sort(([a], [b]) => a.localeCompare(b))) {
  describe(component, async () => {
    const mod = await load();
    for (const name of storyNames(mod)) {
      for (const scheme of schemes) {
        it(`${name} · ${scheme} has no axe violations`, async () => {
          renderStory(mod, name, scheme);
          expect(await axeViolations()).toEqual([]);
        });
      }
    }
  });
}

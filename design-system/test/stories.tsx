import { act, render, type RenderResult } from "@testing-library/react";
import axe from "axe-core";
import { createElement, type ComponentType, type ReactElement } from "react";

/** A CSF story as the dashboard reads it: args merged over the default export's, then render or meta.component. */
interface Story {
  args?: Record<string, unknown>;
  render?: (args: Record<string, unknown>) => ReactElement;
  decorators?: ((Story: ComponentType) => ReactElement)[];
}
interface Meta extends Story {
  title?: string;
  component?: ComponentType<Record<string, unknown>>;
}
export type StoryModule = { default?: Meta } & Record<string, unknown>;

/** Every component's, page template's, effect's and recipe's stories file, keyed by folder name (the others as `template:<name>`, `effect:<name>`, `recipe:<name>`). */
export const storyModules: Record<string, () => Promise<StoryModule>> = Object.fromEntries([
  ...Object.entries(import.meta.glob<StoryModule>("../components/*/*.stories.tsx")).map(([path, load]) => [path.split("/")[2], load] as const),
  ...Object.entries(import.meta.glob<StoryModule>("../templates/*/*.stories.tsx")).map(([path, load]) => [`template:${path.split("/")[2]}`, load] as const),
  ...Object.entries(import.meta.glob<StoryModule>("../effects/*/*.stories.tsx")).map(([path, load]) => [`effect:${path.split("/")[2]}`, load] as const),
  ...Object.entries(import.meta.glob<StoryModule>("../recipes/*/*.stories.tsx")).map(([path, load]) => [`recipe:${path.split("/")[2]}`, load] as const),
]);

export const storyNames = (mod: StoryModule): string[] => Object.keys(mod).filter((k) => k !== "default" && typeof mod[k] === "object" && mod[k] !== null);

export type ColorScheme = "light" | "dark";

/** Render one story into the document, under the given color scheme (`data-color-scheme` on <html>, as the preview does). */
export function renderStory(mod: StoryModule, name: string, scheme: ColorScheme = "light"): RenderResult {
  if (scheme === "dark") document.documentElement.dataset.colorScheme = "dark";
  else delete document.documentElement.dataset.colorScheme;
  const meta = mod.default ?? {};
  const story = mod[name] as Story;
  const args = { ...(meta.args ?? {}), ...(story.args ?? {}) };
  let View: ComponentType = () => (story.render ? story.render(args) : createElement(meta.component!, args));
  for (const d of [...(story.decorators ?? []), ...(meta.decorators ?? [])]) {
    const Inner = View;
    View = () => d(Inner);
  }
  return render(createElement(View));
}

/**
 * axe over the whole document (overlays render in portals outside the container). WCAG A/AA rules only:
 * page-level best practices (landmarks, one h1) do not apply to a component shown on its own.
 * color-contrast is off because jsdom does no layout or CSS cascade; token pairs are contrast-checked by
 * `pottery tokens build` instead, in light and dark. axe also skips aria-hidden-focus here: it needs
 * elementFromPoint to tell what an open modal covers. `pottery verify` checks both in a browser.
 */
export async function axeViolations(): Promise<string[]> {
  // axe reads attributes once, then judges them in later tasks. A popup opened on mount still adjusts
  // its focus stops in a MutationObserver, so let that finish: the check covers the settled page.
  await act(() => new Promise<void>((done) => setTimeout(done, 0)));
  const result = await axe.run(document.body, {
    runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
    rules: { "color-contrast": { enabled: false } },
    resultTypes: ["violations"],
  });
  return result.violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${v.help} — ${n.target.join(" ")}`));
}

import { createElement, type ComponentType, type ReactNode } from "react";

interface StoryModule {
  default: { title?: string; component?: ComponentType<Record<string, unknown>>; args?: Record<string, unknown> };
  [name: string]: unknown;
}

// Every installed component's examples, loaded eagerly so the gallery renders in one pass.
const modules = import.meta.glob<StoryModule>("../components/ui/*.stories.tsx", { eager: true });

function renderStory(mod: StoryModule, name: string): ReactNode {
  const story = mod[name] as { args?: Record<string, unknown>; render?: (args: Record<string, unknown>) => ReactNode };
  const args = { ...(mod.default.args ?? {}), ...(story.args ?? {}) };
  if (story.render) return story.render(args);
  return mod.default.component ? createElement(mod.default.component, args) : null;
}

function Gallery() {
  const entries = Object.values(modules).sort((a, b) => (a.default.title ?? "").localeCompare(b.default.title ?? ""));
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(min(22rem,100%),1fr))] gap-lg">
      {entries.map((mod) => {
        const first = Object.keys(mod).find((k) => k !== "default");
        return (
          <section key={mod.default.title} className="flex flex-col gap-sm rounded-lg border border-line p-md">
            <h2 className="text-label-sm font-semibold text-fg-subtle">{mod.default.title}</h2>
            <div className="min-h-[3rem]">{first ? renderStory(mod, first) : null}</div>
          </section>
        );
      })}
    </div>
  );
}

export default {
  title: "Pages/Gallery",
  component: Gallery,
};

export const AllComponents = {};

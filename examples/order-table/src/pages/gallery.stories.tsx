import { createElement, type ComponentType, type ReactNode } from "react";

type Decorator = (Story: ComponentType) => ReactNode;

interface StoryModule {
  default: { title?: string; component?: ComponentType<Record<string, unknown>>; args?: Record<string, unknown>; decorators?: Decorator[] };
  [name: string]: unknown;
}

// Every installed component's examples, loaded eagerly so the gallery renders in one pass.
const modules = import.meta.glob<StoryModule>("../components/ui/*.stories.tsx", { eager: true });

/**
 * A story drawn the way the preview draws it: args merged, then the story's decorators and the file's
 * around it. Decorators carry context a story needs, such as the label InputOTP is named by.
 */
function renderStory(mod: StoryModule, name: string): ReactNode {
  const story = mod[name] as { args?: Record<string, unknown>; render?: (args: Record<string, unknown>) => ReactNode; decorators?: Decorator[] };
  const args = { ...(mod.default.args ?? {}), ...(story.args ?? {}) };
  const component = mod.default.component;
  let View: ComponentType = () => (story.render ? story.render(args) : component ? createElement(component, args) : null);
  for (const decorate of [...(story.decorators ?? []), ...(mod.default.decorators ?? [])]) {
    const Inner: ComponentType = View;
    View = (): ReactNode => decorate(Inner);
  }
  return createElement(View);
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

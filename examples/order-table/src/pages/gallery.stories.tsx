import { createElement, useState, type ComponentType, type ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { sample } from "@/lib/sample";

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

// Module keys are alphabetical. Picking the first one can open a modal over the whole gallery.
// Wait for interaction before an error summary, command list or marker moves focus or scrolls the page.
const preferred = ["AfterSubmit", "Shortcut", "InText", "Default", "Primary", "Unchecked", "Off", "Right", "Body", "Initials", "Neutral", "Tones", "LeftToRight"];
const entries = Object.values(modules).map((mod) => {
  const name = preferred.find((key) => key in mod) ?? Object.keys(mod).find((key) => /^[A-Z]/.test(key));
  return { title: mod.default.title ?? "", preview: name ? renderStory(mod, name) : null };
}).sort((a, b) => a.title.localeCompare(b.title));

function Gallery() {
  const [query, setQuery] = useState("");
  const label = sample({ en: "Search components", ko: "컴포넌트 검색" });
  const visible = entries.filter(({ title }) => title.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <div className="space-y-lg">
      <div className="flex flex-wrap items-center gap-sm">
        <Input type="search" className="max-w-[22rem]" placeholder={label} aria-label={label} value={query} onChange={(event) => setQuery(event.target.value)} />
        <span role="status" className="text-body-sm text-fg-subtle">
          {sample({ en: `${visible.length} of ${entries.length}`, ko: `전체 ${entries.length}개 중 ${visible.length}개` })}
        </span>
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(22rem,100%),1fr))] gap-lg">
        {visible.map(({ title, preview }) => (
          <section key={title} className="flex min-w-0 flex-col gap-sm rounded-lg border border-line p-md">
            <h2 className="text-label-sm font-semibold text-fg-subtle">{title}</h2>
            <div className="min-h-[3rem] overflow-auto">{preview}</div>
          </section>
        ))}
      </div>
    </div>
  );
}

export default {
  title: "Pages/Gallery",
  component: Gallery,
};

export const AllComponents = {};

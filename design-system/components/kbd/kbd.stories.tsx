import { Kbd, KbdShortcut } from "@/components/ui/kbd";
import { sample } from "@/lib/sample";

export default { title: "Foundation/Kbd", component: Kbd };

export const Shortcut = {
  render: () => (
    <span className="inline-flex items-center gap-2xs text-body-sm text-fg-subtle">
      {sample({ en: "Search", ko: "검색" })} <Kbd>Ctrl</Kbd> <Kbd>K</Kbd>
    </span>
  ),
};

export const ShortcutHints = {
  render: () => (
    <dl className="grid max-w-[20rem] gap-sm text-body-sm">
      {(["subtle", "plain"] as const).map((variant, i) => (
        <div className="flex flex-wrap items-center justify-between gap-xs" key={variant}>
          <dt>{i ? sample({ en: "Go to start", ko: "처음으로" }) : sample({ en: "Search", ko: "검색" })}</dt>
          <dd><KbdShortcut variant={variant} keys={i ? ["G", "G"] : ["Ctrl", "K"]} /></dd>
        </div>
      ))}
    </dl>
  ),
};

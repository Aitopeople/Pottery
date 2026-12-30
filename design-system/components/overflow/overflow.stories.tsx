import * as React from "react";
import { Overflow } from "@/components/ui/overflow";
import { sample } from "@/lib/sample";

export default { title: "Actions/Overflow", component: Overflow };

const name = () => sample({ en: "View actions", ko: "보기 작업" });
const more = () => sample({ en: "More", ko: "더보기" });

function Example({ label, moreLabel, preferDownload = false }: { label: string; moreLabel: string; preferDownload?: boolean }) {
  const [last, setLast] = React.useState("");
  const labels = sample({
    en: { copy: "Copy link", rename: "Rename", share: "Share", download: "Download", history: "Version history" },
    ko: { copy: "링크 복사", rename: "이름 변경", share: "공유", download: "내려받기", history: "버전 기록" },
  });
  return (
    <div className="flex min-w-0 flex-col gap-xs">
      <Overflow label={label} moreLabel={moreLabel} actions={Object.entries(labels).map(([id, text]) => ({
        id, label: text, priority: preferDownload && id === "download" ? 1 : 0, disabled: id === "share", onSelect: () => setLast(text),
      }))} />
      <span role="status" className="text-body-sm text-fg wrap-anywhere">{last}</span>
    </div>
  );
}

export const Default = {
  args: { label: name(), moreLabel: more(), preferDownload: false },
  tags: ["narrow", "reflow", "density-aware"],
  render: (args: { label: string; moreLabel: string; preferDownload: boolean }) => <Example {...args} />,
};

export const Open = {
  tags: ["narrow", "short", "reflow"],
  render: () => <div className="max-w-[12rem]"><Example label={name()} moreLabel={more()} /></div>,
  flow: () => [
    { click: { role: "button", name: more() } }, { waitFor: { role: "menu", name: more() } },
    { press: "End" }, { expectFocus: { role: "menuitem", name: sample({ en: "Version history", ko: "버전 기록" }) } },
  ],
};

export const Constrained = {
  keyboardFlow: () => [
    { press: "Tab" }, { expectFocus: { role: "button", name: more() } },
    { press: "ArrowDown" }, { waitFor: { role: "menu", name: more() } },
    { press: "End" }, { expectFocus: { role: "menuitem", name: sample({ en: "Version history", ko: "버전 기록" }) } },
    { press: "Escape" }, { expectFocus: { role: "button", name: more() } },
  ],
  tags: ["narrow", "reflow"],
  render: () => <div className="max-w-[6rem]"><Example label={name()} moreLabel={more()} /></div>,
  flow: () => [
    { click: { role: "button", name: more() } }, { waitFor: { role: "menu", name: more() } },
    { press: "End" }, { expectFocus: { role: "menuitem", name: sample({ en: "Version history", ko: "버전 기록" }) } },
    { press: "Escape" },
    { expectFocus: { role: "button", name: more() } },
  ],
};

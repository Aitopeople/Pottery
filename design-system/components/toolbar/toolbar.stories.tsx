import { Toolbar, ToolbarButton, ToolbarGroup, ToolbarSeparator } from "@/components/ui/toolbar";
import { sample } from "@/lib/sample";

export default { title: "Actions/Toolbar", component: Toolbar };

export const Default = {
  keyboardFlow: () => {
    const print = { role: "button", name: sample({ en: "Print", ko: "인쇄" }) };
    return [
      { press: "Tab" }, { expectFocus: print },
      { press: "ArrowRight" }, { expectFocus: { role: "button", name: sample({ en: "Share", ko: "공유" }) } },
      { press: "ArrowLeft" }, { expectFocus: print },
    ];
  },
  tags: ["reflow"],
  render: () => (
    <Toolbar aria-label={sample({ en: "Document actions", ko: "문서 작업" })}>
      <ToolbarGroup>
        <ToolbarButton>{sample({ en: "Print", ko: "인쇄" })}</ToolbarButton>
        <ToolbarButton>{sample({ en: "Share", ko: "공유" })}</ToolbarButton>
      </ToolbarGroup>
      <ToolbarSeparator />
      <ToolbarButton>{sample({ en: "Export", ko: "내보내기" })}</ToolbarButton>
    </Toolbar>
  ),
};

export const Disabled = {
  tags: ["reflow"],
  render: () => (
    <Toolbar aria-label={sample({ en: "Document actions", ko: "문서 작업" })}>
      <ToolbarButton>{sample({ en: "Print", ko: "인쇄" })}</ToolbarButton>
      <ToolbarButton disabled>{sample({ en: "Share", ko: "공유" })}</ToolbarButton>
      <ToolbarSeparator />
      <ToolbarButton>{sample({ en: "Export", ko: "내보내기" })}</ToolbarButton>
    </Toolbar>
  ),
};

export const FocusVisible = {
  render: () => (
    <Toolbar aria-label={sample({ en: "Document actions", ko: "문서 작업" })}>
      <ToolbarButton autoFocus>{sample({ en: "Print", ko: "인쇄" })}</ToolbarButton>
      <ToolbarButton>{sample({ en: "Share", ko: "공유" })}</ToolbarButton>
    </Toolbar>
  ),
};

/** Tools stacked in a column; `↑` and `↓` move between them and the separator runs across. */
export const Vertical = {
  render: () => (
    <Toolbar orientation="vertical" aria-label={sample({ en: "Document actions", ko: "문서 작업" })} className="w-fit">
      <ToolbarGroup>
        <ToolbarButton>{sample({ en: "Print", ko: "인쇄" })}</ToolbarButton>
        <ToolbarButton>{sample({ en: "Share", ko: "공유" })}</ToolbarButton>
      </ToolbarGroup>
      <ToolbarSeparator />
      <ToolbarButton>{sample({ en: "Export", ko: "내보내기" })}</ToolbarButton>
    </Toolbar>
  ),
};

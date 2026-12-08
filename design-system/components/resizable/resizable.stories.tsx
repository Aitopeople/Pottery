import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { sample } from "@/lib/sample";

export default { title: "Foundation/Resizable", component: ResizablePanelGroup };

export const Default = {
  render: () => (
    <div className="h-[12rem] max-w-[32rem] overflow-hidden rounded-md border border-line">
      <ResizablePanelGroup orientation="horizontal">
        <ResizablePanel defaultSize="35%" minSize="20%">
          <div className="flex h-full items-center justify-center text-body-sm text-fg-subtle">{sample({ en: "Orders", ko: "주문 목록" })}</div>
        </ResizablePanel>
        <ResizableHandle />
        <ResizablePanel>
          <div className="flex h-full items-center justify-center text-body-sm text-fg-subtle">{sample({ en: "Order details", ko: "주문 상세" })}</div>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  ),
};

export const FocusVisible = {
  render: () => (
    <div className="h-[12rem] max-w-[32rem] overflow-hidden rounded-md border border-line">
      <ResizablePanelGroup orientation="horizontal">
        <ResizablePanel defaultSize="35%" minSize="20%">
          <div className="flex h-full items-center justify-center text-body-sm text-fg-subtle">{sample({ en: "Orders", ko: "주문 목록" })}</div>
        </ResizablePanel>
        {/* Focus on mount: the handle is a <div>, which React's autoFocus does not focus. */}
        <ResizableHandle aria-label={sample({ en: "Resize the orders panel", ko: "주문 목록 크기 조절" })} elementRef={(el) => el?.focus()} />
        <ResizablePanel>
          <div className="flex h-full items-center justify-center text-body-sm text-fg-subtle">{sample({ en: "Order details", ko: "주문 상세" })}</div>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  ),
};

export const Disabled = {
  render: () => (
    <div className="h-[12rem] max-w-[32rem] overflow-hidden rounded-md border border-line">
      <ResizablePanelGroup orientation="horizontal">
        <ResizablePanel defaultSize="35%" minSize="20%">
          <div className="flex h-full items-center justify-center text-body-sm text-fg-subtle">{sample({ en: "Orders", ko: "주문 목록" })}</div>
        </ResizablePanel>
        <ResizableHandle aria-label={sample({ en: "Resize the orders panel", ko: "주문 목록 크기 조절" })} disabled />
        <ResizablePanel>
          <div className="flex h-full items-center justify-center text-body-sm text-fg-subtle">{sample({ en: "Order details", ko: "주문 상세" })}</div>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  ),
};

/** A vertical group: panels stack and the handle is a horizontal line; `↑` and `↓` resize. */
export const Vertical = {
  render: () => (
    <div className="h-[16rem] max-w-[32rem] overflow-hidden rounded-md border border-line">
      <ResizablePanelGroup orientation="vertical">
        <ResizablePanel defaultSize="50%" minSize="20%">
          <div className="flex h-full items-center justify-center text-body-sm text-fg-subtle">{sample({ en: "Orders", ko: "주문 목록" })}</div>
        </ResizablePanel>
        <ResizableHandle aria-label={sample({ en: "Resize the orders panel", ko: "주문 목록 크기 조절" })} />
        <ResizablePanel>
          <div className="flex h-full items-center justify-center text-body-sm text-fg-subtle">{sample({ en: "Order details", ko: "주문 상세" })}</div>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  ),
};

import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";

export default { title: "Foundation/Resizable", component: ResizablePanelGroup };

export const Default = {
  render: () => (
    <div className="h-[12rem] max-w-[32rem] overflow-hidden rounded-md border border-line">
      <ResizablePanelGroup orientation="horizontal">
        <ResizablePanel defaultSize="35%" minSize="20%">
          <div className="flex h-full items-center justify-center text-body-sm text-fg-subtle">주문 목록</div>
        </ResizablePanel>
        <ResizableHandle />
        <ResizablePanel>
          <div className="flex h-full items-center justify-center text-body-sm text-fg-subtle">주문 상세</div>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  ),
};

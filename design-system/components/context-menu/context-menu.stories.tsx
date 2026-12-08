import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuTrigger } from "@/components/ui/context-menu";
import { sample } from "@/lib/sample";

export default {
  title: "Overlay/Context Menu",
  component: ContextMenu,
};

export const Default = {
  render: () => (
    <ContextMenu>
      <ContextMenuTrigger className="flex h-[8rem] w-full max-w-[18rem] items-center justify-center rounded-lg border border-dashed border-line-strong text-body-sm text-fg-subtle">
        {sample({ en: "Right-click here", ko: "여기를 오른쪽 클릭" })}
      </ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem>{sample({ en: "Copy", ko: "복사" })}</ContextMenuItem>
        <ContextMenuItem>{sample({ en: "Open in new tab", ko: "새 탭에서 열기" })}</ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem variant="danger">{sample({ en: "Delete", ko: "삭제" })}</ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  ),
};

export const Open = {
  render: () => (
    <ContextMenu defaultOpen>
      <ContextMenuTrigger className="flex h-[8rem] w-full max-w-[18rem] items-center justify-center rounded-lg border border-dashed border-line-strong text-body-sm text-fg-subtle">
        {sample({ en: "Right-click an order row", ko: "주문 행을 오른쪽 클릭" })}
      </ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem>{sample({ en: "Copy order number", ko: "주문 번호 복사" })}</ContextMenuItem>
        <ContextMenuItem>{sample({ en: "Print shipping label", ko: "송장 출력" })}</ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem variant="danger">{sample({ en: "Cancel order", ko: "주문 취소" })}</ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  ),
};

export const Disabled = {
  render: () => (
    <ContextMenu defaultOpen>
      <ContextMenuTrigger className="flex h-[8rem] w-full max-w-[18rem] items-center justify-center rounded-lg border border-dashed border-line-strong text-body-sm text-fg-subtle">
        {sample({ en: "Right-click an order row", ko: "주문 행을 오른쪽 클릭" })}
      </ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem>{sample({ en: "Copy order number", ko: "주문 번호 복사" })}</ContextMenuItem>
        <ContextMenuItem disabled>{sample({ en: "Print shipping label (before dispatch)", ko: "송장 출력 (출고 전)" })}</ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem variant="danger">{sample({ en: "Cancel order", ko: "주문 취소" })}</ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  ),
};

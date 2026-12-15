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
  tags: ["narrow", "short", "reflow"],
  render: () => (
    <ContextMenu defaultOpen>
      <ContextMenuTrigger className="flex h-[8rem] w-full max-w-[18rem] items-center justify-center rounded-lg border border-dashed border-line-strong text-body-sm text-fg-subtle">
        {sample({ en: "Right-click here", ko: "여기를 오른쪽 클릭" })}
      </ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem>{sample({ en: "Copy link", ko: "링크 복사" })}</ContextMenuItem>
        <ContextMenuItem>{sample({ en: "Paste", ko: "붙여넣기" })}</ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem variant="danger">{sample({ en: "Delete", ko: "삭제" })}</ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  ),
};

export const Disabled = {
  render: () => (
    <ContextMenu defaultOpen>
      <ContextMenuTrigger className="flex h-[8rem] w-full max-w-[18rem] items-center justify-center rounded-lg border border-dashed border-line-strong text-body-sm text-fg-subtle">
        {sample({ en: "Right-click here", ko: "여기를 오른쪽 클릭" })}
      </ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem>{sample({ en: "Copy link", ko: "링크 복사" })}</ContextMenuItem>
        <ContextMenuItem disabled>{sample({ en: "Paste (clipboard empty)", ko: "붙여넣기 (클립보드 비어 있음)" })}</ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem variant="danger">{sample({ en: "Delete", ko: "삭제" })}</ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  ),
};

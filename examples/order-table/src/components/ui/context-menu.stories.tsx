import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuTrigger } from "@/components/ui/context-menu";

export default {
  title: "Overlay/Context Menu",
  component: ContextMenu,
};

export const Default = {
  render: () => (
    <ContextMenu>
      <ContextMenuTrigger className="flex h-[8rem] w-full max-w-[18rem] items-center justify-center rounded-lg border border-dashed border-line-strong text-body-sm text-fg-subtle">
        여기를 오른쪽 클릭
      </ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem>복사</ContextMenuItem>
        <ContextMenuItem>새 탭에서 열기</ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem variant="danger">삭제</ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  ),
};

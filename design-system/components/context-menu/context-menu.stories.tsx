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

export const Open = {
  render: () => (
    <ContextMenu defaultOpen>
      <ContextMenuTrigger className="flex h-[8rem] w-full max-w-[18rem] items-center justify-center rounded-lg border border-dashed border-line-strong text-body-sm text-fg-subtle">
        주문 행을 오른쪽 클릭
      </ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem>주문 번호 복사</ContextMenuItem>
        <ContextMenuItem>송장 출력</ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem variant="danger">주문 취소</ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  ),
};

export const Disabled = {
  render: () => (
    <ContextMenu defaultOpen>
      <ContextMenuTrigger className="flex h-[8rem] w-full max-w-[18rem] items-center justify-center rounded-lg border border-dashed border-line-strong text-body-sm text-fg-subtle">
        주문 행을 오른쪽 클릭
      </ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem>주문 번호 복사</ContextMenuItem>
        <ContextMenuItem disabled>송장 출력 (출고 전)</ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem variant="danger">주문 취소</ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  ),
};

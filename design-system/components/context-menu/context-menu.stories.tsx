import { Button } from "@/components/ui/button";
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuTrigger } from "@/components/ui/context-menu";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { sample } from "@/lib/sample";

export default {
  title: "Overlay/Context Menu",
  component: ContextMenu,
};

const more = () => sample({ en: "More actions", ko: "더보기" });
const copy = () => sample({ en: "Copy", ko: "복사" });
const remove = () => sample({ en: "Delete", ko: "삭제" });

function Example({ open = false, disabled = false }: { open?: boolean; disabled?: boolean }) {
  const first = open ? sample({ en: "Copy link", ko: "링크 복사" }) : copy();
  const second = disabled ? sample({ en: "Paste (clipboard empty)", ko: "붙여넣기 (클립보드 비어 있음)" })
    : open ? sample({ en: "Paste", ko: "붙여넣기" }) : sample({ en: "Open in new tab", ko: "새 탭에서 열기" });

  return (
    <div className="flex w-full max-w-[18rem] flex-col items-end gap-xs">
      <ContextMenu defaultOpen={open}>
        <ContextMenuTrigger className="flex min-h-[8rem] w-full items-center justify-center rounded-lg border border-dashed border-line-strong text-body-sm text-fg-subtle">
          {sample({ en: "Right-click here", ko: "여기를 오른쪽 클릭" })}
        </ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuItem>{first}</ContextMenuItem>
          <ContextMenuItem disabled={disabled}>{second}</ContextMenuItem>
          <ContextMenuSeparator />
          <ContextMenuItem variant="danger">{remove()}</ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="secondary" />}>{more()}</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>{first}</DropdownMenuItem>
          <DropdownMenuItem disabled={disabled}>{second}</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="danger">{remove()}</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export const Default = {
  render: () => <Example />,
  keyboardFlow: () => [
    { press: "Tab" }, { expectFocus: { role: "button", name: more(), expanded: false } },
    { press: "Enter" }, { expectFocus: { role: "menuitem", name: copy() } },
    { press: "End" }, { expectFocus: { role: "menuitem", name: remove() } },
    { press: "Escape" }, { expectFocus: { role: "button", name: more(), expanded: false } },
  ],
};

export const Open = {
  tags: ["narrow", "short", "reflow"],
  render: () => <Example open />,
};

export const Disabled = {
  render: () => <Example open disabled />,
};

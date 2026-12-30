import { useState } from "react";
import { ContextMenuCheckboxItem } from "@/components/ui/context-menu-check";
import { ContextMenuRadioGroup, ContextMenuRadioItem } from "@/components/ui/context-menu-radio";
import { ContextMenuSub, ContextMenuSubTrigger, ContextMenuSubContent } from "@/components/ui/context-menu-submenu";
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

function ViewOptions() {
  const [grid, setGrid] = useState(true);
  const [period, setPeriod] = useState("day");
  const [zoom, setZoom] = useState("100%");
  const labels = sample({
    en: { view: "View", grid: "Grid", period: "Period", day: "Day", week: "Week", zoom: "Zoom", hidden: "Grid off" },
    ko: { view: "보기", grid: "격자", period: "기간", day: "일", week: "주", zoom: "확대", hidden: "격자 숨김" },
  });
  const commands = (
    <>
      <ContextMenuCheckboxItem checked={grid} onCheckedChange={setGrid}>{labels.grid}</ContextMenuCheckboxItem>
      <ContextMenuRadioGroup value={period} onValueChange={setPeriod} aria-label={labels.period}>
        <ContextMenuRadioItem value="day">{labels.day}</ContextMenuRadioItem>
        <ContextMenuRadioItem value="week">{labels.week}</ContextMenuRadioItem>
      </ContextMenuRadioGroup>
      <ContextMenuSub>
        <ContextMenuSubTrigger>{labels.zoom}</ContextMenuSubTrigger>
        <ContextMenuSubContent>
          {["100%", "150%"].map(value => <ContextMenuItem key={value} onClick={() => setZoom(value)}>{value}</ContextMenuItem>)}
        </ContextMenuSubContent>
      </ContextMenuSub>
    </>
  );
  const status = <output>{grid ? labels.grid : labels.hidden} · {period === "day" ? labels.day : labels.week} · {zoom}</output>;
  return (
    <div className="flex flex-wrap items-center gap-sm">
      <ContextMenu>
        <ContextMenuTrigger>{status}</ContextMenuTrigger>
        <ContextMenuContent>{commands}</ContextMenuContent>
      </ContextMenu>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="secondary" />}>{labels.view}</DropdownMenuTrigger>
        <DropdownMenuContent>{commands}</DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export const Choices = { render: () => <ViewOptions /> };

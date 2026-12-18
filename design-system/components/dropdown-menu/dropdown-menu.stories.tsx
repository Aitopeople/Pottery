import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { sample } from "@/lib/sample";

export default {
  title: "Overlay/Dropdown Menu",
  component: DropdownMenu,
};

export const Default = {
  keyboardFlow: () => {
    const trigger = { role: "button", name: sample({ en: "More actions", ko: "더보기" }) };
    return [
      { press: "Tab" }, { expectFocus: { ...trigger, expanded: false } },
      { press: "Enter" }, { expectFocus: { role: "menuitem", name: sample({ en: "Rename", ko: "이름 변경" }) } },
      { press: "End" }, { expectFocus: { role: "menuitem", name: sample({ en: "Delete", ko: "삭제" }) } },
      { press: "Escape" }, { expectFocus: { ...trigger, expanded: false } },
    ];
  },
  render: () => (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="secondary" />}>{sample({ en: "More actions", ko: "더보기" })}</DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem>{sample({ en: "Rename", ko: "이름 변경" })}</DropdownMenuItem>
        <DropdownMenuItem>{sample({ en: "Duplicate", ko: "복제" })}</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="danger">{sample({ en: "Delete", ko: "삭제" })}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  ),
};

export const Open = {
  tags: ["narrow", "short", "reflow"],
  render: () => (
    <DropdownMenu defaultOpen>
      <DropdownMenuTrigger render={<Button variant="secondary" />}>{sample({ en: "More actions", ko: "더보기" })}</DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem>{sample({ en: "Duplicate", ko: "복제" })}</DropdownMenuItem>
        <DropdownMenuItem>{sample({ en: "Rename", ko: "이름 변경" })}</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="danger">{sample({ en: "Delete", ko: "삭제" })}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  ),
};

export const Disabled = {
  render: () => (
    <DropdownMenu defaultOpen>
      <DropdownMenuTrigger render={<Button variant="secondary" />}>{sample({ en: "More actions", ko: "더보기" })}</DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem>{sample({ en: "Rename", ko: "이름 변경" })}</DropdownMenuItem>
        <DropdownMenuItem disabled>{sample({ en: "Share (offline)", ko: "공유 (오프라인)" })}</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="danger">{sample({ en: "Delete", ko: "삭제" })}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  ),
};

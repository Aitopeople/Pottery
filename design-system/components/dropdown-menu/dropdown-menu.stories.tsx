import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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

/** Checkbox and radio items keep the menu open, so several settings can change in one visit. */
export const Choices = {
  tags: ["narrow"],
  render: () => (
    <DropdownMenu defaultOpen>
      <DropdownMenuTrigger render={<Button variant="secondary" />}>{sample({ en: "View", ko: "보기" })}</DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuCheckboxItem defaultChecked>{sample({ en: "Show archived files", ko: "보관한 파일 표시" })}</DropdownMenuCheckboxItem>
        <DropdownMenuCheckboxItem>{sample({ en: "Show file size", ko: "파일 크기 표시" })}</DropdownMenuCheckboxItem>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup defaultValue="name" aria-label={sample({ en: "Sort by", ko: "정렬 기준" })}>
          <DropdownMenuRadioItem value="name">{sample({ en: "Sort by name", ko: "이름순" })}</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="date">{sample({ en: "Sort by date", ko: "날짜순" })}</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  ),
};

export const Submenu = {
  tags: ["narrow", "reflow"],
  keyboardFlow: () => {
    const trigger = { role: "button", name: sample({ en: "More actions", ko: "더보기" }) };
    const move = { role: "menuitem", name: sample({ en: "Move to", ko: "이동" }) };
    return [
      { press: "Tab" }, { expectFocus: { ...trigger, expanded: false } },
      { press: "Enter" }, { expectFocus: { role: "menuitem", name: sample({ en: "Rename", ko: "이름 변경" }) } },
      { press: "ArrowDown" }, { expectFocus: { ...move, expanded: false } },
      { press: "ArrowRight" }, { expectFocus: { role: "menuitem", name: sample({ en: "Archive", ko: "보관함" }) } },
      { press: "ArrowLeft" }, { expectFocus: { ...move, expanded: false } },
      { press: "Escape" }, { expectFocus: { ...trigger, expanded: false } },
    ];
  },
  render: () => (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="secondary" />}>{sample({ en: "More actions", ko: "더보기" })}</DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem>{sample({ en: "Rename", ko: "이름 변경" })}</DropdownMenuItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>{sample({ en: "Move to", ko: "이동" })}</DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuItem>{sample({ en: "Archive", ko: "보관함" })}</DropdownMenuItem>
            <DropdownMenuItem>{sample({ en: "Shared files", ko: "공유 파일" })}</DropdownMenuItem>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="danger">{sample({ en: "Delete", ko: "삭제" })}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  ),
};

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { sample } from "@/lib/sample";

export default {
  title: "Overlay/Popover",
  component: Popover,
};

export const Default = {
  keyboardFlow: () => {
    const trigger = { role: "button", name: sample({ en: "Who can view this file?", ko: "누가 볼 수 있나요?" }) };
    const panel = { role: "dialog", name: sample({ en: "Invited people only", ko: "초대받은 사람만" }), within: true };
    return [
      { press: "Tab" }, { expectFocus: trigger },
      { press: "Enter" }, { expectFocus: panel },
      { press: "Escape" }, { expectFocus: trigger },
    ];
  },
  render: () => (
    <Popover>
      <PopoverTrigger render={<Button variant="soft" />}>{sample({ en: "Who can view this file?", ko: "누가 볼 수 있나요?" })}</PopoverTrigger>
      <PopoverContent>
        <PopoverTitle>{sample({ en: "Invited people only", ko: "초대받은 사람만" })}</PopoverTitle>
        <PopoverDescription>
          {sample({ en: "Anyone else who opens the link needs to request access.", ko: "초대받지 않은 사람은 링크를 열어도 권한을 요청해야 해요." })}
        </PopoverDescription>
      </PopoverContent>
    </Popover>
  ),
};

export const Open = {
  tags: ["reflow"],
  render: () => (
    <Popover defaultOpen>
      <PopoverTrigger render={<Button variant="soft" />}>{sample({ en: "Link expiration", ko: "링크 만료일" })}</PopoverTrigger>
      <PopoverContent>
        <PopoverTitle>{sample({ en: "Expires on Dec 15", ko: "12월 15일 만료" })}</PopoverTitle>
        <PopoverDescription>{sample({ en: "After this date, create a new link to share the file.", ko: "만료 후에는 새 링크를 만들어 파일을 공유해 주세요." })}</PopoverDescription>
      </PopoverContent>
    </Popover>
  ),
};

/** `fit`: sized to its content with compact padding, for a calendar or a small set of choices. */
export const Fit = {
  render: () => (
    <Popover defaultOpen>
      <PopoverTrigger render={<Button variant="soft" />}>{sample({ en: "Label color", ko: "라벨 색" })}</PopoverTrigger>
      <PopoverContent fit>
        <PopoverTitle>{sample({ en: "Label color", ko: "라벨 색" })}</PopoverTitle>
        <PopoverDescription>{sample({ en: "Blue · Green · Gray", ko: "파랑 · 초록 · 회색" })}</PopoverDescription>
      </PopoverContent>
    </Popover>
  ),
};

import { PopoverClose } from "@/components/ui/popover";
export const Coachmark = {render:()=> <Popover>
  <PopoverTrigger render={<Button variant="text" />}>{sample({en:"How pinned views work",ko:"보기 고정 방법"})}</PopoverTrigger>
  <PopoverContent>
    <PopoverTitle>{sample({en:"Keep a view handy",ko:"자주 쓰는 보기 고정"})}</PopoverTitle>
    <PopoverDescription>{sample({en:"Pin a view to keep it at the top of your list.",ko:"보기를 고정하면 목록 맨 위에서 다시 열 수 있습니다."})}</PopoverDescription>
    <PopoverClose render={<Button size="sm" variant="soft" />}>{sample({en:"Got it",ko:"확인"})}</PopoverClose>
  </PopoverContent>
</Popover>};

import { Button } from "@/components/ui/button";
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import { sample } from "@/lib/sample";

export default {
  title: "Overlay/Drawer",
  component: Drawer,
};

export const Default = {
  keyboardFlow: () => {
    const trigger = { role: "button", name: sample({ en: "Filters", ko: "필터" }) };
    const panel = { role: "dialog", name: sample({ en: "Filters", ko: "필터" }), within: true };
    return [
      { press: "Tab" }, { expectFocus: trigger },
      { press: "Enter" }, { expectFocus: panel },
      { press: "Tab" }, { expectFocus: panel }, { press: "Shift+Tab" }, { expectFocus: panel },
      { press: "Escape" }, { expectFocus: trigger },
    ];
  },
  render: () => (
    <Drawer>
      <DrawerTrigger render={<Button variant="secondary" />}>{sample({ en: "Filters", ko: "필터" })}</DrawerTrigger>
      <DrawerContent>
        <DrawerTitle>{sample({ en: "Filters", ko: "필터" })}</DrawerTitle>
        <DrawerDescription>{sample({ en: "Show only files edited in the past week.", ko: "지난 일주일 동안 수정한 파일만 표시해요." })}</DrawerDescription>
        <div className="mt-lg flex justify-end">
          <DrawerClose render={<Button />}>{sample({ en: "Apply", ko: "적용" })}</DrawerClose>
        </div>
      </DrawerContent>
    </Drawer>
  ),
};

export const Open = {
  tags: ["short"],
  render: () => (
    <Drawer defaultOpen>
      <DrawerTrigger render={<Button variant="secondary" />}>{sample({ en: "Sort", ko: "정렬" })}</DrawerTrigger>
      <DrawerContent>
        <DrawerTitle>{sample({ en: "Sort", ko: "정렬" })}</DrawerTitle>
        <DrawerDescription>{sample({ en: "The most recently edited files appear first.", ko: "최근에 수정한 파일부터 보여요." })}</DrawerDescription>
        <div className="mt-lg flex justify-end">
          <DrawerClose render={<Button />}>{sample({ en: "Close", ko: "닫기" })}</DrawerClose>
        </div>
      </DrawerContent>
    </Drawer>
  ),
};

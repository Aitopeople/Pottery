import { Button } from "@/components/ui/button";
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import { sample } from "@/lib/sample";

export default {
  title: "Overlay/Drawer",
  component: Drawer,
};

export const Default = {
  render: () => (
    <Drawer>
      <DrawerTrigger render={<Button variant="secondary" />}>{sample({ en: "Filters", ko: "필터" })}</DrawerTrigger>
      <DrawerContent>
        <DrawerTitle>{sample({ en: "Filters", ko: "필터" })}</DrawerTitle>
        <DrawerDescription>{sample({ en: "Narrow down by order status and date range.", ko: "주문 상태와 기간으로 좁힌다." })}</DrawerDescription>
        <div className="mt-lg flex justify-end">
          <DrawerClose render={<Button />}>{sample({ en: "Apply", ko: "적용" })}</DrawerClose>
        </div>
      </DrawerContent>
    </Drawer>
  ),
};

export const Open = {
  render: () => (
    <Drawer defaultOpen>
      <DrawerTrigger render={<Button variant="secondary" />}>{sample({ en: "Sort", ko: "정렬" })}</DrawerTrigger>
      <DrawerContent>
        <DrawerTitle>{sample({ en: "Sort", ko: "정렬" })}</DrawerTitle>
        <DrawerDescription>{sample({ en: "Shows orders with the most recent first.", ko: "주문 목록을 최근 주문 순으로 보여 준다." })}</DrawerDescription>
        <div className="mt-lg flex justify-end">
          <DrawerClose render={<Button />}>{sample({ en: "Close", ko: "닫기" })}</DrawerClose>
        </div>
      </DrawerContent>
    </Drawer>
  ),
};

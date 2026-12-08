import { Button } from "@/components/ui/button";
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";

export default {
  title: "Overlay/Drawer",
  component: Drawer,
};

export const Default = {
  render: () => (
    <Drawer>
      <DrawerTrigger render={<Button variant="secondary" />}>필터</DrawerTrigger>
      <DrawerContent>
        <DrawerTitle>필터</DrawerTitle>
        <DrawerDescription>주문 상태와 기간으로 좁힌다.</DrawerDescription>
        <div className="mt-lg flex justify-end">
          <DrawerClose render={<Button />}>적용</DrawerClose>
        </div>
      </DrawerContent>
    </Drawer>
  ),
};

export const Open = {
  render: () => (
    <Drawer defaultOpen>
      <DrawerTrigger render={<Button variant="secondary" />}>정렬</DrawerTrigger>
      <DrawerContent>
        <DrawerTitle>정렬</DrawerTitle>
        <DrawerDescription>주문 목록을 최근 주문 순으로 보여 준다.</DrawerDescription>
        <div className="mt-lg flex justify-end">
          <DrawerClose render={<Button />}>닫기</DrawerClose>
        </div>
      </DrawerContent>
    </Drawer>
  ),
};

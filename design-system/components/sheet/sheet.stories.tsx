import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

export default {
  title: "Overlay/Sheet",
  component: Sheet,
};

export const Right = {
  render: () => (
    <Sheet>
      <SheetTrigger render={<Button variant="secondary" />}>주문 상세</SheetTrigger>
      <SheetContent>
        <SheetTitle>ORD-1207-0004</SheetTitle>
        <SheetDescription>최지호 · 121,800원 · 지연</SheetDescription>
        <SheetFooter>
          <SheetClose render={<Button variant="secondary" />}>닫기</SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  ),
};

export const Left = {
  render: () => (
    <Sheet>
      <SheetTrigger render={<Button variant="secondary" />}>메뉴</SheetTrigger>
      <SheetContent side="left">
        <SheetTitle>매장 메뉴</SheetTitle>
        <SheetDescription>주문, 상품, 정산 화면으로 이동한다.</SheetDescription>
        <SheetFooter>
          <SheetClose render={<Button variant="secondary" />}>닫기</SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  ),
};

export const Open = {
  render: () => (
    <Sheet defaultOpen>
      <SheetTrigger render={<Button variant="secondary" />}>주문 상세</SheetTrigger>
      <SheetContent>
        <SheetTitle>ORD-1207-0011</SheetTitle>
        <SheetDescription>박서연 · 48,500원 · 배송 준비</SheetDescription>
        <SheetFooter>
          <SheetClose render={<Button variant="secondary" />}>닫기</SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  ),
};

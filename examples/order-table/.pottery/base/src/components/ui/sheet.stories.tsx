import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { sample } from "@/lib/sample";

export default {
  title: "Overlay/Sheet",
  component: Sheet,
};

export const Right = {
  render: () => (
    <Sheet>
      <SheetTrigger render={<Button variant="secondary" />}>{sample({ en: "Order details", ko: "주문 상세" })}</SheetTrigger>
      <SheetContent>
        <SheetTitle>ORD-1207-0004</SheetTitle>
        <SheetDescription>{sample({ en: "Liam Choi · ₩121,800 · Delayed", ko: "최지호 · 121,800원 · 지연" })}</SheetDescription>
        <SheetFooter>
          <SheetClose render={<Button variant="secondary" />}>{sample({ en: "Close", ko: "닫기" })}</SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  ),
};

export const Left = {
  render: () => (
    <Sheet>
      <SheetTrigger render={<Button variant="secondary" />}>{sample({ en: "Menu", ko: "메뉴" })}</SheetTrigger>
      <SheetContent side="left">
        <SheetTitle>{sample({ en: "Store menu", ko: "매장 메뉴" })}</SheetTitle>
        <SheetDescription>{sample({ en: "Go to orders, products, or settlements.", ko: "주문, 상품, 정산 화면으로 이동한다." })}</SheetDescription>
        <SheetFooter>
          <SheetClose render={<Button variant="secondary" />}>{sample({ en: "Close", ko: "닫기" })}</SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  ),
};

export const Open = {
  render: () => (
    <Sheet defaultOpen>
      <SheetTrigger render={<Button variant="secondary" />}>{sample({ en: "Order details", ko: "주문 상세" })}</SheetTrigger>
      <SheetContent>
        <SheetTitle>ORD-1207-0011</SheetTitle>
        <SheetDescription>{sample({ en: "Emma Kim · ₩48,500 · Preparing to ship", ko: "박서연 · 48,500원 · 배송 준비" })}</SheetDescription>
        <SheetFooter>
          <SheetClose render={<Button variant="secondary" />}>{sample({ en: "Close", ko: "닫기" })}</SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  ),
};

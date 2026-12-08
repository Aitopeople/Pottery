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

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

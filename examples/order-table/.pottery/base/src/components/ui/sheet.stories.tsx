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
      <SheetTrigger render={<Button variant="secondary" />}>{sample({ en: "Event details", ko: "일정 상세" })}</SheetTrigger>
      <SheetContent>
        <SheetTitle>{sample({ en: "Design review", ko: "디자인 리뷰" })}</SheetTitle>
        <SheetDescription>{sample({ en: "Today, 2–3 PM · Room 301", ko: "오늘 오후 2시~3시 · 301호" })}</SheetDescription>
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
      <SheetTrigger render={<Button variant="secondary" />}>{sample({ en: "Agenda", ko: "안건" })}</SheetTrigger>
      <SheetContent side="left">
        <SheetTitle>{sample({ en: "Team meeting agenda", ko: "팀 회의 안건" })}</SheetTitle>
        <SheetDescription>{sample({ en: "Review last week’s progress and set priorities for this week.", ko: "지난주 진행 상황을 공유하고 이번 주 우선순위를 정해요." })}</SheetDescription>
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
      <SheetTrigger render={<Button variant="secondary" />}>{sample({ en: "Event details", ko: "일정 상세" })}</SheetTrigger>
      <SheetContent>
        <SheetTitle>{sample({ en: "Team meeting", ko: "팀 회의" })}</SheetTitle>
        <SheetDescription>{sample({ en: "Today, 4–5 PM · Room 301", ko: "오늘 오후 4시~5시 · 301호" })}</SheetDescription>
        <SheetFooter>
          <SheetClose render={<Button variant="secondary" />}>{sample({ en: "Close", ko: "닫기" })}</SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  ),
};

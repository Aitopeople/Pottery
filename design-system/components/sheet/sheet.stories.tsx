import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { sample } from "@/lib/sample";

export default {
  title: "Overlay/Sheet",
  component: Sheet,
};

export const Right = {
  keyboardFlow: () => {
    const trigger = { role: "button", name: sample({ en: "Event details", ko: "일정 상세" }) };
    const panel = { role: "dialog", name: sample({ en: "Design review", ko: "디자인 리뷰" }), within: true };
    return [
      { press: "Tab" }, { expectFocus: trigger },
      { press: "Enter" }, { expectFocus: panel },
      { press: "Tab" }, { expectFocus: panel }, { press: "Shift+Tab" }, { expectFocus: panel },
      { press: "Escape" }, { expectFocus: trigger },
    ];
  },
  render: () => (
    <Sheet>
      <SheetTrigger render={<Button variant="soft" />}>{sample({ en: "Event details", ko: "일정 상세" })}</SheetTrigger>
      <SheetContent>
        <SheetTitle>{sample({ en: "Design review", ko: "디자인 리뷰" })}</SheetTitle>
        <SheetDescription>{sample({ en: "Today, 2–3 PM · Room 301", ko: "오늘 오후 2시~3시 · 301호" })}</SheetDescription>
        <SheetFooter>
          <SheetClose render={<Button variant="ghost" />}>{sample({ en: "Close", ko: "닫기" })}</SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  ),
};

export const Left = {
  flow: () => [{ click: { role: "button", name: sample({ en: "Agenda", ko: "안건" }) } }],
  tags: ["short"],
  render: () => (
    <Sheet>
      <SheetTrigger render={<Button variant="soft" />}>{sample({ en: "Agenda", ko: "안건" })}</SheetTrigger>
      <SheetContent side="left">
        <SheetTitle>{sample({ en: "Team meeting agenda", ko: "팀 회의 안건" })}</SheetTitle>
        <SheetDescription>{sample({ en: "Review last week’s progress and set priorities for this week.", ko: "지난주 진행 상황을 공유하고 이번 주 우선순위를 정해요." })}</SheetDescription>
        <SheetFooter>
          <SheetClose render={<Button variant="ghost" />}>{sample({ en: "Close", ko: "닫기" })}</SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  ),
};

export const Open = {
  tags: ["short"],
  render: () => (
    <Sheet defaultOpen>
      <SheetTrigger render={<Button variant="soft" />}>{sample({ en: "Event details", ko: "일정 상세" })}</SheetTrigger>
      <SheetContent>
        <SheetTitle>{sample({ en: "Team meeting", ko: "팀 회의" })}</SheetTitle>
        <SheetDescription>{sample({ en: "Today, 4–5 PM · Room 301", ko: "오늘 오후 4시~5시 · 301호" })}</SheetDescription>
        <SheetFooter>
          <SheetClose render={<Button variant="ghost" />}>{sample({ en: "Close", ko: "닫기" })}</SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  ),
};

import { useState } from "react";

function PreviewSteps() {
  const [review, setReview]=useState(false);
  return <Sheet onOpenChange={open=>{if(open)setReview(false);}}>
    <SheetTrigger render={<Button variant="soft"/>}>{sample({en:"Prepare export",ko:"내보내기 준비"})}</SheetTrigger>
    <SheetContent>
      <SheetTitle>{sample({en:"Export",ko:"내보내기"})}</SheetTitle>
      <SheetDescription>{review ? sample({en:"2 / 2 · Review the 24 selected rows.",ko:"2 / 2 · 선택한 24개 행을 확인하세요."}) : sample({en:"1 / 2 · Export selected rows as CSV.",ko:"1 / 2 · 선택 항목을 CSV로 내보냅니다."})}</SheetDescription>
      <SheetFooter>
        <Button variant="text" onClick={()=>setReview(!review)}>{review ? sample({en:"Back",ko:"이전"}) : sample({en:"Review",ko:"검토"})}</Button>
        <SheetClose render={<Button variant="ghost"/>}>{sample({en:"Close",ko:"닫기"})}</SheetClose>
      </SheetFooter>
    </SheetContent>
  </Sheet>;
}
export const ReviewSteps = {render:()=> <PreviewSteps/>};

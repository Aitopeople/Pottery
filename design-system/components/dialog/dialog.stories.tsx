import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { sample } from "@/lib/sample";

export default {
  title: "Overlay/Dialog",
  component: Dialog,
};

export const Default = {
  render: () => (
    <Dialog>
      <DialogTrigger render={<Button variant="secondary" />}>{sample({ en: "Enter tracking number", ko: "송장번호 입력" })}</DialogTrigger>
      <DialogContent>
        <DialogTitle>{sample({ en: "Enter tracking number", ko: "송장번호 입력" })}</DialogTitle>
        <DialogDescription>{sample({ en: "Link a tracking number to order ORD-1207-0004.", ko: "ORD-1207-0004 주문에 송장번호를 연결한다." })}</DialogDescription>
        <div className="mt-md">
          <Input placeholder={sample({ en: "Tracking number", ko: "송장번호" })} aria-label={sample({ en: "Tracking number", ko: "송장번호" })} />
        </div>
        <DialogFooter>
          <DialogClose render={<Button variant="secondary" />}>{sample({ en: "Cancel", ko: "취소" })}</DialogClose>
          <DialogClose render={<Button />}>{sample({ en: "Save", ko: "저장" })}</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
};

export const Open = {
  render: () => (
    <Dialog defaultOpen>
      <DialogTrigger render={<Button variant="secondary" />}>{sample({ en: "Add note", ko: "메모 추가" })}</DialogTrigger>
      <DialogContent>
        <DialogTitle>{sample({ en: "Order note", ko: "주문 메모" })}</DialogTitle>
        <DialogDescription>{sample({ en: "Leave an internal note on order ORD-1207-0011. Customers can't see it.", ko: "ORD-1207-0011 주문에 내부 메모를 남긴다. 고객에게는 보이지 않는다." })}</DialogDescription>
        <div className="mt-md">
          <Input placeholder={sample({ en: "Note", ko: "메모" })} aria-label={sample({ en: "Note", ko: "메모" })} />
        </div>
        <DialogFooter>
          <DialogClose render={<Button variant="secondary" />}>{sample({ en: "Cancel", ko: "취소" })}</DialogClose>
          <DialogClose render={<Button />}>{sample({ en: "Save", ko: "저장" })}</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
};

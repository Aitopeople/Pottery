import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

export default {
  title: "Overlay/Dialog",
  component: Dialog,
};

export const Default = {
  render: () => (
    <Dialog>
      <DialogTrigger render={<Button variant="secondary" />}>송장번호 입력</DialogTrigger>
      <DialogContent>
        <DialogTitle>송장번호 입력</DialogTitle>
        <DialogDescription>ORD-1207-0004 주문에 송장번호를 연결한다.</DialogDescription>
        <div className="mt-md">
          <Input placeholder="송장번호" aria-label="송장번호" />
        </div>
        <DialogFooter>
          <DialogClose render={<Button variant="secondary" />}>취소</DialogClose>
          <DialogClose render={<Button />}>저장</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
};

export const Open = {
  render: () => (
    <Dialog defaultOpen>
      <DialogTrigger render={<Button variant="secondary" />}>메모 추가</DialogTrigger>
      <DialogContent>
        <DialogTitle>주문 메모</DialogTitle>
        <DialogDescription>ORD-1207-0011 주문에 내부 메모를 남긴다. 고객에게는 보이지 않는다.</DialogDescription>
        <div className="mt-md">
          <Input placeholder="메모" aria-label="메모" />
        </div>
        <DialogFooter>
          <DialogClose render={<Button variant="secondary" />}>취소</DialogClose>
          <DialogClose render={<Button />}>저장</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
};

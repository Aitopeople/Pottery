import { AlertDialog, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { sample } from "@/lib/sample";

export default {
  title: "Overlay/Alert Dialog",
  component: AlertDialog,
};

export const Default = {
  render: () => (
    <AlertDialog>
      <AlertDialogTrigger render={<Button variant="danger" />}>{sample({ en: "Cancel order", ko: "주문 취소" })}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogTitle>{sample({ en: "Cancel this order?", ko: "주문을 취소할까?" })}</AlertDialogTitle>
        <AlertDialogDescription>
          {sample({ en: "The payment will be refunded and the customer notified. This can't be undone.", ko: "결제가 환불되고 고객에게 취소 알림이 간다. 되돌릴 수 없다." })}
        </AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogClose render={<Button variant="secondary" />}>{sample({ en: "Go back", ko: "돌아가기" })}</AlertDialogClose>
          <AlertDialogClose render={<Button variant="danger" />}>{sample({ en: "Cancel order", ko: "주문 취소" })}</AlertDialogClose>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  ),
};

export const Open = {
  render: () => (
    <AlertDialog defaultOpen>
      <AlertDialogTrigger render={<Button variant="danger" />}>{sample({ en: "Delete product", ko: "상품 삭제" })}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogTitle>{sample({ en: "Delete this product?", ko: "상품을 삭제할까?" })}</AlertDialogTitle>
        <AlertDialogDescription>{sample({ en: "Its stock and sales history will be deleted too. This can't be undone.", ko: "재고와 판매 기록이 함께 지워진다. 되돌릴 수 없다." })}</AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogClose render={<Button variant="secondary" />}>{sample({ en: "Go back", ko: "돌아가기" })}</AlertDialogClose>
          <AlertDialogClose render={<Button variant="danger" />}>{sample({ en: "Delete", ko: "삭제" })}</AlertDialogClose>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  ),
};

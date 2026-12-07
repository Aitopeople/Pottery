import { AlertDialog, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

export default {
  title: "Overlay/Alert Dialog",
  component: AlertDialog,
};

export const Default = {
  render: () => (
    <AlertDialog>
      <AlertDialogTrigger render={<Button variant="danger" />}>주문 취소</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogTitle>주문을 취소할까?</AlertDialogTitle>
        <AlertDialogDescription>결제가 환불되고 고객에게 취소 알림이 간다. 되돌릴 수 없다.</AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogClose render={<Button variant="secondary" />}>돌아가기</AlertDialogClose>
          <AlertDialogClose render={<Button variant="danger" />}>주문 취소</AlertDialogClose>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  ),
};

import { AlertDialog, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { sample } from "@/lib/sample";

export default {
  title: "Overlay/Alert Dialog",
  component: AlertDialog,
};

export const Default = {
  keyboardFlow: () => {
    const trigger = { role: "button", name: sample({ en: "Discard changes", ko: "변경 사항 버리기" }) };
    return [
      { press: "Tab" }, { expectFocus: { ...trigger, expanded: false } },
      { press: "Enter" }, { expectFocus: { role: "button", name: sample({ en: "Cancel", ko: "취소" }) } },
      { press: "Escape" }, { expectFocus: { ...trigger, expanded: false } },
    ];
  },
  render: () => (
    <AlertDialog>
      <AlertDialogTrigger render={<Button variant="danger" />}>{sample({ en: "Discard changes", ko: "변경 사항 버리기" })}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogTitle>{sample({ en: "Discard your changes?", ko: "변경 사항을 버릴까요?" })}</AlertDialogTitle>
        <AlertDialogDescription>
          {sample({ en: "You'll lose all changes since your last save.", ko: "마지막으로 저장한 뒤에 수정한 내용이 사라져요." })}
        </AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogClose render={<Button variant="secondary" />}>{sample({ en: "Cancel", ko: "취소" })}</AlertDialogClose>
          <AlertDialogClose render={<Button variant="danger" />}>{sample({ en: "Discard changes", ko: "변경 사항 버리기" })}</AlertDialogClose>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  ),
};

export const Open = {
  render: () => (
    <AlertDialog defaultOpen>
      <AlertDialogTrigger render={<Button variant="danger" />}>{sample({ en: "Delete folder", ko: "폴더 삭제" })}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogTitle>{sample({ en: "Delete this folder?", ko: "폴더를 삭제할까요?" })}</AlertDialogTitle>
        <AlertDialogDescription>{sample({ en: "The folder and all its files will be permanently deleted.", ko: "폴더와 안에 있는 파일을 모두 삭제해요. 복구할 수 없어요." })}</AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogClose render={<Button variant="secondary" />}>{sample({ en: "Cancel", ko: "취소" })}</AlertDialogClose>
          <AlertDialogClose render={<Button variant="danger" />}>{sample({ en: "Delete", ko: "삭제" })}</AlertDialogClose>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  ),
};

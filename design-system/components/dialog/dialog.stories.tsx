import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { sample } from "@/lib/sample";

export default {
  title: "Overlay/Dialog",
  component: Dialog,
};

export const Default = {
  keyboardFlow: () => {
    const trigger = { role: "button", name: sample({ en: "Rename", ko: "이름 변경" }) };
    const dialog = { role: "dialog", name: trigger.name, within: true };
    return [
      { press: "Tab" }, { expectFocus: trigger }, { press: "Enter" }, { expectFocus: dialog },
      { press: "Tab" }, { expectFocus: dialog }, { press: "Shift+Tab" }, { expectFocus: dialog },
      { press: "Escape" }, { expectFocus: trigger },
    ];
  },
  args: { size: "md", dismissible: true },
  argTypes: { size: { options: ["sm", "md", "lg"] } },
  render: ({ size, dismissible }: { size: "sm" | "md" | "lg"; dismissible: boolean }) => (
    <Dialog disablePointerDismissal={!dismissible}>
      <DialogTrigger render={<Button variant="secondary" />}>{sample({ en: "Rename", ko: "이름 변경" })}</DialogTrigger>
      <DialogContent size={size}>
        <DialogTitle>{sample({ en: "Rename", ko: "이름 변경" })}</DialogTitle>
        <DialogDescription>{sample({ en: "Enter a new name for this folder.", ko: "폴더의 새 이름을 입력해 주세요." })}</DialogDescription>
        <div className="mt-md">
          <Input placeholder={sample({ en: "New name", ko: "새 이름" })} aria-label={sample({ en: "New name", ko: "새 이름" })} />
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
  tags: ["short"],
  render: () => (
    <Dialog defaultOpen>
      <DialogTrigger render={<Button variant="secondary" />}>{sample({ en: "Add note", ko: "메모 추가" })}</DialogTrigger>
      <DialogContent>
        <DialogTitle>{sample({ en: "Add note", ko: "메모 추가" })}</DialogTitle>
        <DialogDescription>{sample({ en: "Only you can see this note.", ko: "이 메모는 나만 볼 수 있어요." })}</DialogDescription>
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

/** `flush`: no padding, so a list or an image runs to the dialog's edges. The content brings its own spacing. */
export const Flush = {
  render: () => (
    <Dialog defaultOpen>
      <DialogTrigger render={<Button variant="secondary" />}>{sample({ en: "Recent documents", ko: "최근 문서" })}</DialogTrigger>
      <DialogContent flush>
        <div className="border-b border-line p-lg">
          <DialogTitle>{sample({ en: "Recent documents", ko: "최근 문서" })}</DialogTitle>
        </div>
        <ul className="flex flex-col py-xs text-body-sm text-fg">
          <li className="px-lg py-xs">{sample({ en: "Team meeting notes", ko: "팀 회의록" })}</li>
          <li className="px-lg py-xs">{sample({ en: "Project brief", ko: "프로젝트 개요" })}</li>
        </ul>
        <div className="flex justify-end gap-sm border-t border-line p-lg">
          <DialogClose render={<Button variant="secondary" />}>{sample({ en: "Close", ko: "닫기" })}</DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  ),
};

/** `still`: fades without scaling, for a dialog opened many times a day from the keyboard. Open it next to `Default` to compare. */
export const Still = {
  render: () => (
    <Dialog>
      <DialogTrigger render={<Button variant="secondary" />}>{sample({ en: "Find on page", ko: "페이지에서 찾기" })}</DialogTrigger>
      <DialogContent still>
        <DialogTitle>{sample({ en: "Find on page", ko: "페이지에서 찾기" })}</DialogTitle>
        <div className="mt-md">
          <Input placeholder={sample({ en: "Search text", ko: "검색어" })} aria-label={sample({ en: "Search text", ko: "검색어" })} />
        </div>
        <DialogFooter>
          <DialogClose render={<Button variant="secondary" />}>{sample({ en: "Close", ko: "닫기" })}</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
};

import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { ToastProvider, useToast } from "@/components/ui/toast";
import { sample } from "@/lib/sample";

function Trigger() {
  const toast = useToast();
  return (
    <Button
      onClick={() =>
        toast.add({
          title: sample({ en: "File saved", ko: "파일을 저장했어요" }),
          description: sample({ en: "Find it in Recent files.", ko: "최근 파일에서 확인할 수 있어요." }),
        })
      }
    >
      {sample({ en: "Show notification", ko: "알림 표시" })}
    </Button>
  );
}

const labels = sample({ en: undefined, ko: { close: "닫기", viewport: "알림" } });

export default { title: "Feedback/Toast", component: ToastProvider };

export const Default = {
  render: () => (
    <ToastProvider labels={labels}>
      <Trigger />
    </ToastProvider>
  ),
};

function ShownOnMount({ action = false }: { action?: boolean }) {
  const toast = useToast();
  const added = useRef(false);
  useEffect(() => {
    if (added.current) return;
    added.current = true;
    if (action) {
      const id = toast.add({
        title: sample({ en: "File deleted", ko: "파일을 삭제했어요" }),
        description: sample({ en: "It stays in Trash for 30 days.", ko: "30일 동안 휴지통에 남아 있어요." }),
        timeout: 0,
        actionProps: { children: sample({ en: "Undo", ko: "실행 취소" }), onClick: () => toast.close(id) },
      });
      return;
    }
    toast.add({
      title: sample({ en: "Link copied", ko: "링크를 복사했어요" }),
      description: sample({ en: "Paste it into a message to share it.", ko: "메시지에 붙여넣어 공유하세요." }),
      timeout: 0,
    });
  }, [toast, action]);
  return <Button variant="secondary">{action ? sample({ en: "Delete file", ko: "파일 삭제" }) : sample({ en: "Copy link", ko: "링크 복사" })}</Button>;
}

export const Open = {
  render: () => (
    <ToastProvider labels={labels}>
      <ShownOnMount />
    </ToastProvider>
  ),
};

/** `actionProps` adds a button; its `onClick` does the work and closes the toast. */
export const WithAction = {
  tags: ["narrow"],
  render: () => (
    <ToastProvider labels={labels}>
      <ShownOnMount action />
    </ToastProvider>
  ),
};

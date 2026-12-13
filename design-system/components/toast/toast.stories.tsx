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

function ShownOnMount() {
  const toast = useToast();
  const added = useRef(false);
  useEffect(() => {
    if (added.current) return;
    added.current = true;
    toast.add({
      title: sample({ en: "Link copied", ko: "링크를 복사했어요" }),
      description: sample({ en: "Paste it into a message to share it.", ko: "메시지에 붙여넣어 공유하세요." }),
      timeout: 0,
    });
  }, [toast]);
  return <Button variant="secondary">{sample({ en: "Copy link", ko: "링크 복사" })}</Button>;
}

export const Open = {
  render: () => (
    <ToastProvider labels={labels}>
      <ShownOnMount />
    </ToastProvider>
  ),
};

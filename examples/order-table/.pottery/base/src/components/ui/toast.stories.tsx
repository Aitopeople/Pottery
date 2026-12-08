import { Button } from "@/components/ui/button";
import { ToastProvider, useToast } from "@/components/ui/toast";
import { sample } from "@/lib/sample";

function Trigger() {
  const toast = useToast();
  return (
    <Button
      onClick={() =>
        toast.add({
          title: sample({ en: "Printed 23 shipping labels", ko: "송장 23건을 출력했다" }),
          description: sample({ en: "They're in the print queue.", ko: "인쇄 대기열에 들어갔다." }),
        })
      }
    >
      {sample({ en: "Show notification", ko: "알림 띄우기" })}
    </Button>
  );
}

export default { title: "Feedback/Toast", component: ToastProvider };

export const Default = {
  render: () => (
    <ToastProvider labels={sample({ en: undefined, ko: { close: "닫기" } })}>
      <Trigger />
    </ToastProvider>
  ),
};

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
          title: sample({ en: "Printed 23 shipping labels", ko: "송장 23건을 출력했다" }),
          description: sample({ en: "They're in the print queue.", ko: "인쇄 대기열에 들어갔다." }),
        })
      }
    >
      {sample({ en: "Show notification", ko: "알림 띄우기" })}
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
      title: sample({ en: "Marked 12 orders as shipping", ko: "주문 12건을 배송 중으로 바꿨다" }),
      description: sample({ en: "Customers were notified that shipping started.", ko: "고객에게 배송 시작 알림이 갔다." }),
      timeout: 0,
    });
  }, [toast]);
  return <Button variant="secondary">{sample({ en: "Change status", ko: "상태 변경" })}</Button>;
}

export const Open = {
  render: () => (
    <ToastProvider labels={labels}>
      <ShownOnMount />
    </ToastProvider>
  ),
};

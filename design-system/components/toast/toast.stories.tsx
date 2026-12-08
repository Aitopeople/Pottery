import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { ToastProvider, useToast } from "@/components/ui/toast";

function Trigger() {
  const toast = useToast();
  return <Button onClick={() => toast.add({ title: "송장 23건을 출력했다", description: "인쇄 대기열에 들어갔다." })}>알림 띄우기</Button>;
}

export default { title: "Feedback/Toast", component: ToastProvider };

export const Default = {
  render: () => (
    <ToastProvider>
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
    toast.add({ title: "주문 12건을 배송 중으로 바꿨다", description: "고객에게 배송 시작 알림이 갔다.", timeout: 0 });
  }, [toast]);
  return <Button variant="secondary">상태 변경</Button>;
}

export const Open = {
  render: () => (
    <ToastProvider>
      <ShownOnMount />
    </ToastProvider>
  ),
};

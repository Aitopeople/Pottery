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

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export default {
  title: "Feedback/Alert",
  component: Alert,
  argTypes: { tone: { options: ["info", "success", "warning", "danger"] } },
};

export const Tones = {
  render: () => (
    <div className="flex max-w-[32rem] flex-col gap-sm">
      <Alert tone="info">
        <AlertTitle>배송사 점검</AlertTitle>
        <AlertDescription>오늘 22시부터 1시간 동안 송장 조회가 늦어질 수 있다.</AlertDescription>
      </Alert>
      <Alert tone="danger">
        <AlertTitle>결제 승인 실패 3건</AlertTitle>
        <AlertDescription>카드사 응답이 없어 재시도가 필요하다.</AlertDescription>
      </Alert>
    </div>
  ),
};

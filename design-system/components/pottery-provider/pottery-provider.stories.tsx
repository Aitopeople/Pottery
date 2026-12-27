import { PotteryProvider, useFormat } from "@/components/ui/pottery-provider";
import { sample } from "@/lib/sample";

export default { title: "Foundation/PotteryProvider", component: PotteryProvider };

const updatedAt = Date.UTC(2026, 11, 22, 16, 30);

function Order() {
  const f = useFormat();
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-md gap-y-2xs text-body-sm text-fg">
      <dt className="text-fg-subtle">{sample({ en: "Budget", ko: "예산" })}</dt>
      <dd>{f.money(48200000)}</dd>
      <dt className="text-fg-subtle">{sample({ en: "Updated", ko: "수정 시각" })}</dt>
      <dd>{f.dateTime(updatedAt)}</dd>
    </dl>
  );
}

export const Seoul = {
  render: () => (
    <PotteryProvider timeZone="Asia/Seoul">
      <Order />
    </PotteryProvider>
  ),
};

export const NewYork = {
  render: () => (
    <PotteryProvider timeZone="America/New_York">
      <Order />
    </PotteryProvider>
  ),
};

import { Timeline, TimelineItem } from "@/components/ui/timeline";
import { formatMoney } from "@/lib/format";
import { sample } from "@/lib/sample";

export default { title: "Data display/Timeline", component: Timeline };

const label = () => sample({ en: "Account history", ko: "계정 기록" });
const labels = () => sample({ en: undefined, ko: { empty: "아직 기록이 없어요" } });
const at = (day: number, hour: number, minute: number) => new Date(2026, 11, day, hour, minute);

const events = () => [
  <TimelineItem key="grade" time={at(8, 14, 20)} actor={sample({ en: "Alex Kim (support)", ko: "박지훈 (고객지원)" })}>
    {sample({ en: "Changed the plan from Free to Pro", ko: "등급을 일반에서 VIP로 바꿨어요" })}
  </TimelineItem>,
  <TimelineItem key="phone" time={at(8, 9, 5)} actor={sample({ en: "Jordan Lee", ko: "김서연" })}>
    {sample({ en: "Updated the phone number", ko: "휴대폰 번호를 바꿨어요" })}
  </TimelineItem>,
  <TimelineItem key="order" time={at(6, 21, 41)} actor={sample({ en: "Jordan Lee", ko: "김서연" })}>
    {sample({ en: "Placed order #20261206-0142", ko: "주문 20261206-0142를 결제했어요" })}
  </TimelineItem>,
  <TimelineItem key="dormant" time={at(1, 3, 0)} actor={sample({ en: "System", ko: "시스템" })}>
    {sample({ en: "Woke the account from dormant after a sign-in", ko: "로그인해서 휴면 상태를 풀었어요" })}
  </TimelineItem>,
];

/** Four events, newest first: who did what, and when. */
export const Default = {
  render: () => (
    <Timeline label={label()} labels={labels()}>
      {events()}
    </Timeline>
  ),
};

/** Items given oldest first are still shown newest first, sorted by `time`. */
export const SortedByTime = {
  render: () => (
    <Timeline label={label()} labels={labels()}>
      {events().reverse()}
    </Timeline>
  ),
};

/** Events with no actor, such as automatic ones, show the time alone. */
export const NoActor = {
  render: () => (
    <Timeline label={label()} labels={labels()}>
      <TimelineItem time={at(9, 0, 0)}>{sample({ en: "Sent the yearly renewal reminder", ko: "연간 갱신 안내를 보냈어요" })}</TimelineItem>
      <TimelineItem time={at(2, 0, 0)}>{sample({ en: `Charged the yearly plan: ${formatMoney(99000, { locale: "en" })}`, ko: `연간 요금 ${formatMoney(99000, { locale: "ko" })}을 결제했어요` })}</TimelineItem>
    </Timeline>
  ),
};

/** Long text, and a long Korean name with no spaces, wrap under the marker's column. */
export const LongContent = {
  render: () => (
    <div className="max-w-[24rem]">
      <Timeline label={label()} labels={labels()}>
        <TimelineItem time={at(8, 14, 20)} actor={sample({ en: "Maximilian Featherstonehaugh-Montgomery (operations)", ko: "남궁프란체스카마리아알렉산드라 (운영팀)" })}>
          {sample({
            en: `Refunded ${formatMoney(1234567890, { locale: "en" })} to the original card after the customer reported that the parcel arrived damaged and sent photos`,
            ko: `고객이파손된택배사진을보내서원래결제한카드로${formatMoney(1234567890, { locale: "ko" })}을환불했어요`,
          })}
        </TimelineItem>
        <TimelineItem time={at(7, 10, 0)} actor={sample({ en: "System", ko: "시스템" })}>
          {sample({ en: "Opened a return request", ko: "반품 요청을 열었어요" })}
        </TimelineItem>
      </Timeline>
    </div>
  ),
};

/** No events yet: a line that says so instead of an empty list. */
export const Empty = {
  render: () => <Timeline label={label()} labels={labels()} />,
};

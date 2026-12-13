import { Timeline, TimelineItem } from "@/components/ui/timeline";
import { sample } from "@/lib/sample";

export default { title: "Data display/Timeline", component: Timeline };

const label = () => sample({ en: "Account history", ko: "계정 기록" });
const labels = () => sample({ en: undefined, ko: { empty: "아직 기록이 없어요" } });
const at = (day: number, hour: number, minute: number) => new Date(2026, 11, day, hour, minute);

const events = (showActor = true) => [
  <TimelineItem key="photo" time={at(8, 14, 20)} actor={showActor ? sample({ en: "Alex Kim", ko: "박지훈" }) : undefined}>
    {sample({ en: "Added a profile photo", ko: "프로필 사진을 추가했어요" })}
  </TimelineItem>,
  <TimelineItem key="phone" time={at(8, 9, 5)} actor={showActor ? sample({ en: "Jordan Lee", ko: "김서연" }) : undefined}>
    {sample({ en: "Updated the phone number", ko: "휴대폰 번호를 바꿨어요" })}
  </TimelineItem>,
  <TimelineItem key="signup" time={at(6, 21, 41)} actor={showActor ? sample({ en: "Jordan Lee", ko: "김서연" }) : undefined}>
    {sample({ en: "Verified the email address", ko: "이메일 주소를 인증했어요" })}
  </TimelineItem>,
  <TimelineItem key="created" time={at(1, 3, 0)} actor={showActor ? sample({ en: "System", ko: "시스템" }) : undefined}>
    {sample({ en: "Created the account", ko: "계정을 만들었어요" })}
  </TimelineItem>,
];

/** Four events, newest first: who did what, and when. */
export const Default = {
  args: { label: label(), showActor: true, eventCount: 4 },
  argTypes: { eventCount: { options: [0, 1, 2, 3, 4] } },
  render: ({ label, showActor, eventCount }: { label: string; showActor: boolean; eventCount: number }) => (
    <Timeline label={label} labels={labels()}>
      {events(showActor).slice(0, eventCount)}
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
      <TimelineItem time={at(9, 0, 0)}>{sample({ en: "Backed up settings", ko: "설정을 백업했어요" })}</TimelineItem>
      <TimelineItem time={at(2, 0, 0)}>{sample({ en: "Synced profile information", ko: "프로필 정보를 동기화했어요" })}</TimelineItem>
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
            en: "Updated the email address for account notifications and sent a verification link to the new address",
            ko: "계정 알림을 받을 이메일 주소를 변경하고 새 주소로 인증 링크를 보냈어요",
          })}
        </TimelineItem>
        <TimelineItem time={at(7, 10, 0)} actor={sample({ en: "System", ko: "시스템" })}>
          {sample({ en: "Requested email verification", ko: "이메일 인증을 요청했어요" })}
        </TimelineItem>
      </Timeline>
    </div>
  ),
};

/** No events yet: a line that says so instead of an empty list. */
export const Empty = {
  render: () => <Timeline label={label()} labels={labels()} />,
};

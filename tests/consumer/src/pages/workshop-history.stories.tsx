import { useRef, useState } from "react";
import { sample } from "@/lib/sample";
import { useAIRevision } from "@/components/ui/ai-label-revision";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Message } from "@/components/ui/message";
import { MessageScroller } from "@/components/ui/message-scroller";
import { Timeline } from "@/components/ui/timeline";

const t = (en: string, ko: string) => sample({ en, ko });
export default { title: "Pages/Workshop history", component: MessageScroller };

function Reminder() {
  const original = t("Clay class starts at 2 pm.", "도예 수업은 오후 2시에 시작합니다.");
  const draft = useAIRevision("clay-v1", original);
  const [before, capture] = useState(original);
  const [notice, announce] = useState("");
  const trigger = useRef<HTMLButtonElement>(null);
  const pending = useRef<ReturnType<typeof draft.start> | null>(null);
  const stale = draft.value !== before;
  const changed = draft.candidate && draft.candidate.value !== before;
  const author = t("AI assistant", "AI 도우미");
  const scope = t("Only the reminder text changes. Seat availability has not been checked.",
    "안내 문구만 바뀝니다. 남은 좌석은 확인하지 않았습니다.");
  return <section className="grid min-w-0 grid-cols-1 gap-sm sm:p-md wrap-anywhere">
    <h2 className="text-lg font-semibold">{t("Class reminder", "수업 안내")}</h2>
    <MessageScroller aria-label={t("Review history", "검토 내역")} className="h-48">
      <Message bubble={false} name={t("Instructor", "강사")}>
        {t("Please include the room in the reminder.", "안내에 강의실도 넣어 주세요.")}
      </Message>
      <Message bubble={false} avatar={null} from="assistant" name={author} sources={<a href="#clay-schedule" className="underline">
        {t("View the timetable", "시간표 원문 보기")}</a>}>
        {original}
      </Message>
      <Message bubble={false} name={t("Coordinator", "운영자")}>{scope}</Message>
      {draft.candidate && <Message bubble={false} avatar={null} from="assistant" name={author}>
        {t("Suggested reminder", "새 안내 제안")} · {draft.candidate.value}
      </Message>}
    </MessageScroller>
    <label>{t("Current reminder", "현재 안내 문구")}
      <Textarea rows={3} value={draft.value} onChange={event => { announce(""); draft.edit(event.target.value); }} />
    </label>
    <Button ref={trigger} disabled={!!draft.candidate} focusableWhenDisabled onClick={() => {
      if (pending.current) {
        pending.current.resolve(t("Clay class starts at 2 pm in Studio B.", "도예 수업은 오후 2시에 B실에서 시작합니다."));
        pending.current = null;
      } else {
        announce(t("Preparing a suggestion", "제안을 준비하고 있습니다"));
        capture(draft.value);
        pending.current = draft.start();
      }
    }}>{draft.generating ? t("Show sample response", "예시 응답 보기") : t("Regenerate reminder", "안내 다시 생성")}</Button>
    <p role="status">{draft.candidate ? (stale
      ? t("Your text changed. Discard this suggestion and regenerate.", "직접 수정한 내용이 있습니다. 이 제안을 버리고 다시 생성하세요.")
      : changed ? t("Review the change", "변경 내용 검토") : t("No change", "변경 없음")) : notice}</p>
    {draft.candidate && <>
      <Timeline label={t("Compare reminders", "안내 비교")} order="given">
        <li>{t("Before regeneration", "생성 직전")} · {changed ? <del>{before}</del> : before}</li>
        <li>{t("Suggestion", "제안")} · {changed ? <ins>{draft.candidate.value}</ins> : draft.candidate.value}</li>
      </Timeline>
      <div className="flex flex-wrap gap-xs">
        <Button disabled={stale || !changed} onClick={() => { trigger.current?.focus(); draft.accept(); announce(t("Suggestion applied", "제안을 적용했습니다")); }}>
          {t("Use suggestion", "제안 적용")}</Button>
        <Button variant="secondary" onClick={() => { trigger.current?.focus(); draft.dismiss(); announce(t("Suggestion discarded", "제안을 버렸습니다")); }}>
          {t("Discard suggestion", "제안 버리기")}</Button>
      </div>
    </>}
    <h3 tabIndex={-1} id="clay-schedule">{t("Timetable", "수업 시간표")}</h3>
    <p>{t("Clay · 2 pm · Studio B", "도예 · 오후 2시 · B실")}</p>
  </section>;
}

export const ReminderReview = { render: () => <Reminder /> };

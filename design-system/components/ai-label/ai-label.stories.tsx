import * as React from "react";
import { AILabel } from "@/components/ui/ai-label";
import { AIExplanation } from "@/components/ui/ai-label-explanation";
import { useAIRevision } from "@/components/ui/ai-label-revision";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { sample } from "@/lib/sample";

const t = (en: string, ko: string) => sample({ en, ko });
export default { title: "AI/AI Label", component: AILabel };
export const Default = { render: () => <div className="flex flex-wrap items-center gap-sm">
  <AILabel /><AILabel stage="assisted" /><AILabel stage="edited" /><AILabel stage="generating" />
</div> };

function Origin({ edited = false }: { edited?: boolean }) {
  return <AIExplanation trigger={<AILabel stage={edited ? "edited" : "generated"} />}
    title={t("How this draft was made", "초안을 만든 방법")}>
    <p className="text-body-sm">{t("Sample generated from the workshop schedule. Check the time with the organizer.", "워크숍 일정표를 바탕으로 생성한 예시입니다. 시간은 주최자에게 확인하세요.")}</p>
  </AIExplanation>;
}

export const Attribution = { render: () => <Table aria-label={t("Workshops", "워크숍")}>
  <TableHeader><TableRow><TableHead>{t("Room", "장소")}</TableHead><TableHead>{t("Summary", "요약")}</TableHead></TableRow></TableHeader>
  <TableBody><TableRow><TableCell>{t("Studio 2", "스튜디오 2")}</TableCell>
    <TableCell><div className="flex flex-wrap items-center gap-xs">{t("Drawing at 2 pm", "오후 2시 드로잉")}<Origin /></div></TableCell>
  </TableRow></TableBody>
</Table> };

function Workshop() {
  const revision = useAIRevision("session-2", t("Drawing at 2 pm", "오후 2시 드로잉"));
  const input = React.useRef<HTMLInputElement>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const request = React.useRef<ReturnType<typeof revision.start> | undefined>(undefined);
  React.useEffect(() => () => clearTimeout(timer.current), []);
  const generate = () => {
    if (revision.generating) {
      clearTimeout(timer.current);
      request.current?.cancel();
      return;
    }
    const job = revision.start();
    request.current = job;
    timer.current = setTimeout(() => job.resolve(t("2 pm · Studio drawing workshop", "오후 2시 · 스튜디오 드로잉 워크숍")), 1800);
  };
  const id = React.useId();
  return <div className="grid w-full max-w-md gap-sm">
    <div className="flex flex-wrap items-center gap-xs">
      <label htmlFor={id} className="text-label-md">{t("Summary", "요약")}</label>
      <span id={id+"-origin"}><Origin edited={revision.edited} /></span>
    </div>
    <Input id={id} aria-describedby={id+"-origin"} ref={input} value={revision.value} onChange={e => revision.edit(e.currentTarget.value)} />
    <div className="flex flex-wrap items-center gap-xs">
      <Button size="sm" variant="soft" onClick={generate}>{revision.generating ? t("Stop", "생성 중지") : t("Regenerate", "다시 생성")}</Button>
      {revision.edited && <Button size="sm" variant="text" onClick={() => { revision.restore(); input.current?.focus(); }}>{t("Restore original", "원본 복원")}</Button>}
    </div>
    <div role="status" className="text-body-sm">{revision.generating ? <AILabel stage="generating" /> : revision.candidate && <>
      <AILabel /> {revision.candidate.value}
    </>}</div>
    {revision.candidate && <div className="flex flex-wrap gap-xs">
      <Button size="sm" onClick={() => { revision.accept(); input.current?.focus(); }}>{t("Use suggestion", "새 제안 적용")}</Button>
      <Button size="sm" variant="ghost" onClick={() => { revision.dismiss(); input.current?.focus(); }}>{t("Discard", "제안 버리기")}</Button>
    </div>}
  </div>;
}
export const Revisions = { render: () => <Workshop /> };

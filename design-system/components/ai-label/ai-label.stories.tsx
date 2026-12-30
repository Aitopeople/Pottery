import * as React from "react";
import { AILabel } from "@/components/ui/ai-label";
import { AIExplanation } from "@/components/ui/ai-label-explanation";
import { useAIRevision } from "@/components/ui/ai-label-revision";
import { aiLabelIcons } from "@/components/ui/ai-label-icons";
import { AIRevisionActions } from "@/components/ui/ai-label-actions";
import { AIProposal } from "@/components/ui/ai-label-proposal";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { sample } from "@/lib/sample";

const t = (en: string, ko: string) => sample({ en, ko });
export default { title: "AI/AI Label", component: AILabel };
export const Default = { render: () => <div className="flex flex-wrap items-center gap-sm">
  <AILabel /><AILabel icons={aiLabelIcons(16)} size="md" stage="assisted" />
  <AILabel icons={aiLabelIcons()} stage="edited" /><AILabel icons={aiLabelIcons()} motion="spin" stage="generating" />
</div> };

function Origin({ edited = false }: { edited?: boolean }) {
  return <AIExplanation trigger={<AILabel stage={edited ? "edited" : "generated"} />}
    title={t("How this draft was made", "초안을 만든 방법")}
    sources={<p>{t("Source · Workshop schedule", "참고 자료 · 워크숍 일정표")}</p>}
    guidance={t("Check the time with the organizer.", "시간은 주최자에게 확인하세요.")} />;
}

export const Attribution = { render: () => <Table aria-label={t("Workshops", "워크숍")}>
  <TableHeader><TableRow><TableHead>{t("Room", "장소")}</TableHead><TableHead>{t("Summary", "요약")}</TableHead></TableRow></TableHeader>
  <TableBody><TableRow><TableCell>{t("Studio 2", "스튜디오 2")}</TableCell>
    <TableCell><div className="flex flex-wrap items-center gap-xs">{t("Drawing at 2 pm", "오후 2시 드로잉")}<Origin /></div></TableCell>
  </TableRow></TableBody>
</Table> };

function Workshop({ instant = false, failFirst = false }: { instant?: boolean; failFirst?: boolean }) {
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
    const fail = failFirst && !request.current;
    const job = revision.start();
    request.current = job;
    if (fail) return job.reject();
    const complete = () => job.resolve(t("2 pm · Studio drawing workshop", "오후 2시 · 스튜디오 드로잉 워크숍"));
    if (instant) return complete();
    job.preview(t("2 pm · Studio", "오후 2시 · 스튜디오"));
    timer.current = setTimeout(complete, 1800);
  };
  const id = React.useId();
  return <div className="grid w-full max-w-md gap-sm">
    <div className="flex flex-wrap items-center gap-xs">
      <label htmlFor={id} className="text-body-sm">{t("Summary", "요약")}</label>
      <span id={id+"-origin"}><Origin edited={revision.edited} /></span>
    </div>
    <Input id={id} aria-describedby={id+"-origin"} ref={input} value={revision.value} onChange={e => revision.edit(e.currentTarget.value)} />
    <div className="flex flex-wrap items-center gap-xs">
      <AIRevisionActions actions={[
        { id: id + "-generate", action: revision.generating ? "stop" : "regenerate", variant: "soft",
          label: revision.generating ? t("Stop", "생성 중지") : regenerate().name,
          disabled: !!revision.candidate, focusableWhenDisabled: !!revision.candidate, onClick: generate },
        revision.edited && { action: "restore", variant: "text", onClick: () => { revision.restore(); input.current?.focus(); } },
      ]} />
    </div>
    <span role="status" className="sr-only">{revision.generating ? t("AI generating", "AI 생성 중") :
      revision.candidate && t("New suggestion", "새 제안")}</span>
    <AIProposal revision={revision} className="grid gap-xs text-body-sm"
      heading={<AILabel className="justify-self-start" icons={aiLabelIcons()} motion="spin"
        stage={revision.generating ? "generating" : "generated"} />}>
      <div className="flex flex-wrap gap-xs">
        <AIRevisionActions actions={[
          { action: "accept", label: t("Use suggestion", "새 제안 적용"), variant: "primary", onClick: () => { revision.accept(); input.current?.focus(); } },
          { action: "dismiss", label: t("Discard", "제안 버리기"), onClick: () => { revision.dismiss(); input.current?.focus(); } },
        ]} />
      </div>
    </AIProposal>
  </div>;
}
export const Revisions = { tags: ["reflow"], render: () => <Workshop /> };

const regenerate = () => ({ role: "button", name: t("Regenerate", "다시 생성") });
export const Failed = {
  tags: ["reflow"],
  render: () => <Workshop instant failFirst />,
  flow: () => [{ click: regenerate() }],
};
export const Review = {
  tags: ["reflow"],
  render: () => <Workshop instant />,
  flow: () => [{ click: regenerate() }],
  keyboardFlow: () => [
    { press: "Tab" }, { press: "Tab" }, { press: "Tab" }, { expectFocus: regenerate() },
    { press: "Enter" }, { press: "Tab" }, { expectFocus: { role: "button", name: t("Use suggestion", "새 제안 적용") } },
    { press: "Tab" }, { expectFocus: { role: "button", name: t("Discard", "제안 버리기") } },
    { press: "Enter" }, { expectFocus: { role: "textbox", name: t("Summary", "요약") } },
  ],
};

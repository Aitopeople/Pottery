import { useRef, useState } from "react";
import { sample } from "@/lib/sample";
import { Direction } from "@/components/ui/direction";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger, DialogTitle, DialogContent } from "@/components/ui/dialog";
import { Select } from "@/components/ui/select";
import { AILabel } from "@/components/ui/ai-label";
import { AIExplanation } from "@/components/ui/ai-label-explanation";
import { AIProposal } from "@/components/ui/ai-label-proposal";
import { useWorkshopDraft, type DraftStream } from "./use-workshop-draft";

const t = (en: string, ko: string) => sample({ en, ko });
export default { title: "Pages/Workshop review", component: AILabel };

export function Region() {
  const [rtl, setRtl] = useState(true);
  const container = useRef<HTMLDivElement>(null);
  return <div dir={rtl ? "ltr" : "rtl"}>
    <div ref={container} />
    <Direction dir={rtl ? "rtl" : "ltr"}>
      <div data-color-scheme={rtl ? "dark" : "light"} data-page-theme={rtl ? "ink" : "paper"}
        data-motion={rtl ? "reduce" : undefined} className="grid min-w-0 grid-cols-1 gap-sm bg-surface p-sm text-fg">
        <Button onClick={() => setRtl(!rtl)}>{t("Switch direction", "방향 전환")}</Button>
        <AIExplanation trigger={<AILabel />} title={t("Source", "출처")}
          contentProps={{ portalContainer: container }} sources={t("Workshop calendar", "수업 일정표")}
          guidance={<Button onClick={() => setRtl(!rtl)}>{t("Change theme", "테마 전환")}</Button>} />
        <Dialog>
          <DialogTrigger render={<Button variant="secondary" />}>{t("Details", "상세 정보")}</DialogTrigger>
          <DialogContent><DialogTitle>{t("Schedule", "일정")}</DialogTitle></DialogContent>
        </Dialog>
        <Select aria-label={t("Venue", "장소")} options={[{ value: "a", label: t("Hall", "강당") }]} />
      </div>
    </Direction>
  </div>;
}
export const LocalTheme = { render: () => <Region /> };

// Each response is released by the reader. A stopped request can still deliver its next chunk.
type Step = "more" | "fail" | "finish";
function ControlledDraft({ id }: { id: string }) {
  const trigger = useRef<HTMLButtonElement>(null);
  const pending = useRef(new Map<AbortSignal, (step: Step) => void>());
  const [late, setLate] = useState(false);
  const stream: DraftStream = async function* (value, signal) {
    const words = value.split(" ");
    while (true) {
      const step = await new Promise<Step>(resolve => pending.current.set(signal, resolve));
      pending.current.delete(signal);
      if (step === "fail") throw new Error("Interrupted");
      if (step === "finish" || words.length < 2) {
        yield words.join(" ");
        return;
      }
      yield words.shift() + " ";
    }
  };
  const draft = useWorkshopDraft([id, t("Drawing at noon", "정오 드로잉 수업")], id, false, 0, stream);
  function deliver(step: Step, aborted = false) {
    trigger.current?.focus();
    for (const [signal, resolve] of pending.current) if (signal.aborted === aborted) resolve(step);
    if (aborted) setLate(false);
  }
  return <div className="grid min-w-0 grid-cols-1 gap-sm">
    <p>{draft.value}</p>
    <Button ref={trigger} disabled={!!draft.candidate} focusableWhenDisabled onClick={() => {
      if (draft.generating) { draft.stop(); setLate(true); }
      else void draft.generate();
    }}>{draft.generating ? t("Stop", "중지") : draft.failed ? t("Retry", "재시도") : t("Generate", "생성")}</Button>
    {draft.generating && <div className="flex flex-wrap gap-xs">
      <Button onClick={() => deliver("more")}>{t("Next part", "다음 조각")}</Button>
      <Button onClick={() => deliver("fail")}>{t("Interrupt", "오류 발생")}</Button>
      <Button onClick={() => deliver("finish")}>{t("Finish", "완료")}</Button>
    </div>}
    {late && <Button onClick={() => deliver("finish", true)}>{t("Deliver late result", "늦은 응답 전송")}</Button>}
    <span role="status">{draft.candidate && t("Ready to review", "검토 가능")}</span>
    <AIProposal revision={draft}>
      <Button onClick={() => { trigger.current?.focus(); draft.accept(); }}>{t("Accept", "적용")}</Button>
      <Button onClick={() => { trigger.current?.focus(); draft.discard(); }}>{t("Discard", "버리기")}</Button>
    </AIProposal>
  </div>;
}

function Stream() {
  const [second, select] = useState(false);
  return <div className="grid min-w-0 gap-sm">
    <Button variant="secondary" onClick={() => select(!second)}>{t("Switch workshop", "수업 전환")}</Button>
    <div hidden={second}><ControlledDraft id="A" /></div>
    <div hidden={!second}><ControlledDraft id="B" /></div>
  </div>;
}
export const StreamRecovery = { render: () => <Stream /> };

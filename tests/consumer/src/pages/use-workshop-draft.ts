import { useEffect, useRef, useState } from "react";
import { useAIRevision } from "@/components/ui/ai-label-revision";

export type Stage =
  | "empty"
  | "generating"
  | "ready"
  | "edited"
  | "restored"
  | "regenerating"
  | "review"
  | "applied"
  | "stopped"
  | "discarded";
export const labels: Record<Stage, string> = {
  empty: "생성 전",
  generating: "생성 중",
  ready: "생성 완료",
  edited: "사용자 수정",
  restored: "원본 복원",
  regenerating: "재생성 중",
  review: "새 제안 도착",
  applied: "새 제안 적용",
  stopped: "생성 중지",
  discarded: "제안 버림",
};
export function useWorkshopDraft(versions: string[], identity: string, auto: boolean, reset: number) {
  const blank = auto || reset > 0;
  const revision = useAIRevision<string>(identity + ":" + reset, blank ? "" : versions[0]);
  const [log, setLog] = useState<Stage[]>([blank ? "empty" : "ready"]);
  const [done, setDone] = useState(false);
  const [stream, setStream] = useState("");
  const task = useRef<ReturnType<typeof revision.start> | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const immediate = useRef(false);
  const index = useRef(blank ? 0 : 1);
  const track = (stage: Stage) => setLog((log) => (log.at(-1) === stage ? log : [...log.slice(-5), stage]));

  function generate() {
    if (task.current || revision.candidate) return;
    const first = !revision.original && !revision.edited;
    immediate.current = first;
    const job = revision.start();
    task.current = job;
    let next = versions[index.current % versions.length];
    if (next === revision.original || next === revision.value)
      next = versions[++index.current % versions.length];
    setStream("");
    track(first ? "generating" : "regenerating");
    const start = performance.now();
    const chars = Array.from(next);
    timer.current = window.setInterval(() => {
      const fraction = Math.min(1, (performance.now() - start) / 2400);
      setStream(chars.slice(0, Math.floor(chars.length * fraction)).join(""));
      if (fraction < 1) return;
      window.clearInterval(timer.current);
      index.current++;
      task.current = null;
      job.resolve(next);
    }, 80);
  }

  function stop() {
    window.clearInterval(timer.current);
    task.current?.cancel();
    task.current = null;
    setStream("");
    track("stopped");
  }

  useEffect(() => {
    if (reset) {
      index.current = 0;
      setLog(["empty"]);
      setStream("");
    }
    return () => {
      window.clearInterval(timer.current);
      task.current = null;
    };
  }, [reset]);
  useEffect(() => {
    if (!revision.candidate) return;
    if (immediate.current && !revision.edited) {
      revision.accept();
      track("ready");
    } else track("review");
  }, [revision.candidate]);

  function edit(value: string) {
    immediate.current = false;
    if (!revision.edited) track("edited");
    revision.edit(value);
  }
  function restore() {
    revision.restore();
    track("restored");
  }
  function accept() {
    if (revision.candidate) {
      revision.accept();
      track("applied");
    }
  }
  function discard() {
    revision.dismiss();
    track("discarded");
  }

  // Replay on an isolated instance. Advance only after the previous transition committed.
  const actions = useRef({ generate, edit, restore, accept });
  actions.current = { generate, edit, restore, accept };
  const latest = log.at(-1)!;
  useEffect(() => {
    if (!auto) return;
    const schedule: Partial<Record<Stage, [number, () => void]>> = {
      empty: [400, () => actions.current.generate()],
      ready: [2000, () => actions.current.edit(versions[2])],
      edited: [2200, () => actions.current.restore()],
      restored: [1800, () => actions.current.generate()],
      review: [3000, () => actions.current.accept()],
      applied: [400, () => setDone(true)],
    };
    const step = schedule[latest];
    if (!step) return;
    const id = window.setTimeout(step[1], step[0]);
    return () => window.clearTimeout(id);
  }, [latest, auto, versions]);

  return { ...revision, generate, edit, restore, stop, accept, discard, log, stream, latest, done, auto };
}
export type Draft = ReturnType<typeof useWorkshopDraft>;

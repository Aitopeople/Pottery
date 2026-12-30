import { useEffect, useRef, useState } from "react";
import { useAIRevision } from "@/components/ui/ai-label-revision";

export type Stage =
  | "empty"
  | "generating"
  | "ready"
  | "manual"
  | "cleared"
  | "failed"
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
  manual: "직접 입력",
  cleared: "내용 삭제",
  failed: "생성 실패",
  edited: "사용자 수정",
  restored: "원본 복원",
  regenerating: "재생성 중",
  review: "새 제안 도착",
  applied: "새 제안 적용",
  stopped: "생성 중지",
  discarded: "제안 버림",
};
export type DraftStream = (text: string, signal: AbortSignal) => AsyncIterable<string>;

async function* localDraft(text: string, signal: AbortSignal) {
  const chars = Array.from(text);
  const start = performance.now();
  let sent = 0;
  while (sent < chars.length && !signal.aborted) {
    await new Promise<void>(resolve => {
      const finish = () => {
        window.clearTimeout(timer);
        signal.removeEventListener("abort", finish);
        resolve();
      };
      const timer = window.setTimeout(finish, 80);
      signal.addEventListener("abort", finish, { once: true });
    });
    if (signal.aborted) return;
    const end = Math.min(chars.length, Math.floor(chars.length * (performance.now() - start) / 2400));
    if (end > sent) yield chars.slice(sent, end).join("");
    sent = end;
  }
}

export function useWorkshopDraft(versions: string[], identity: string, auto: boolean, reset: number, stream: DraftStream = localDraft) {
  const blank = auto || reset > 0;
  const revision = useAIRevision<string>(identity + ":" + reset, blank ? "" : versions[0]);
  const [log, setLog] = useState<Stage[]>([blank ? "empty" : "ready"]);
  const [done, setDone] = useState(false);
  const task = useRef<ReturnType<typeof revision.start> | null>(null);
  const transport = useRef<AbortController | null>(null);
  const immediate = useRef(false);
  const index = useRef(blank ? 0 : 1);
  const track = (stage: Stage) => setLog((log) => (log.at(-1) === stage ? log : [...log.slice(-5), stage]));

  async function generate() {
    if (task.current || revision.candidate) return;
    const first = !revision.original && !revision.edited;
    immediate.current = first;
    const job = revision.start();
    task.current = job;
    let next = versions[index.current % versions.length];
    if (next === revision.original || next === revision.value)
      next = versions[++index.current % versions.length];
    track(first ? "generating" : "regenerating");
    const controller = transport.current = new AbortController();
    let value = "";
    try {
      for await (const part of stream(next, controller.signal)) {
        if (task.current !== job) return;
        value += part;
        job.preview(value);
      }
      if (task.current !== job) return;
      if (!value) throw new Error("Empty draft");
      index.current++;
      job.resolve(value);
    } catch {
      if (task.current !== job) return;
      job.reject();
      track("failed");
    } finally {
      if (task.current === job) {
        task.current = null;
        transport.current = null;
      }
    }
  }

  function stop() {
    transport.current?.abort();
    task.current?.cancel();
    task.current = null;
    track("stopped");
  }

  useEffect(() => {
    if (reset) {
      index.current = 0;
      setLog(["empty"]);
    }
    return () => {
      transport.current?.abort();
      task.current = null;
    };
  }, [reset, identity]);
  useEffect(() => {
    if (!revision.candidate) return;
    if (immediate.current && !revision.edited) {
      revision.accept();
      track("ready");
    } else track("review");
  }, [revision.candidate]);

  function edit(value: string) {
    immediate.current = false;
    track(!value ? "cleared" : revision.original ? "edited" : "manual");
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

  return { ...revision, generate, edit, restore, stop, accept, discard, log, latest, done, auto };
}
export type Draft = ReturnType<typeof useWorkshopDraft>;

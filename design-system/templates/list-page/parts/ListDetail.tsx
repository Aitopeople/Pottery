import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { useFormat } from "@/components/ui/pottery-provider";
import { ListError } from "../../shared/parts/ListError";

type Answer = { content: ReactNode } | "forbidden" | "missing";

export interface ListDetailProps {
  title: string;
  /** Supply a page frame only when this section owns the page. */
  frame?: (props: { title: ReactNode; description?: ReactNode; actions?: ReactNode; filters?: ReactNode; children: ReactNode }) => ReactNode;
  filters?: ReactNode;
  actions?: ReactNode;
  description?: ReactNode;
  /** Record IDs on this page, in display order. */
  ids: string[];
  /** Keep the search toolbar mounted while fresh results replace the current records. */
  suspended?: boolean;
  children: (trigger: (id: string) => ReactNode, active: string | null, open: (id: string) => void) => ReactNode;
  /** Check permission on every request. Keep this function stable until the authorization context changes. */
  load: (id: string, signal: AbortSignal) => Promise<Answer>;
}

const readDetail = () => typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("detail") || null;

function section({ title, description, actions, filters, children }: Parameters<NonNullable<ListDetailProps["frame"]>>[0]) {
  return <section className="flex min-w-0 flex-col gap-md">
    <header><h1 className="text-page-title font-semibold">{title}</h1>{description}{actions}</header>
    {filters}{children}
  </section>;
}

/** One history entry per visit to the detail pane, even after comparing several records. */
export function ListDetail({ frame = section, title, filters, actions, description, ids, children, load, suspended }: ListDetailProps) {
  const f = useFormat();
  const [requested, setId] = useState(readDetail);
  const id = suspended ? null : requested;
  const heading = useRef<HTMLSpanElement>(null);
  const triggers = useRef(new Map<string, HTMLElement>());
  const previous = useRef<string | null>(null);
  const position = useRef<{ left: number; top: number } | null>(null);

  useEffect(() => {
    const restore = () => setId(readDetail());
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);

  useLayoutEffect(() => {
    if (!suspended && !id && previous.current) {
      const row = triggers.current.get(previous.current);
      const target = row ?? heading.current;
      if (row && position.current) window.scrollTo(position.current);
      target?.focus({ preventScroll: true });
      target?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    }
    previous.current = id;
  }, [id, suspended]);

  function open(next: string) {
    if (suspended) return;
    const url = new URL(window.location.href);
    url.searchParams.set("detail", next);
    if (!id) {
      position.current = { left: window.scrollX, top: window.scrollY };
      history.pushState({ ...history.state, potteryListDetail: true }, "", url);
    } else {
      history.replaceState(history.state, "", url);
    }
    setId(next);
  }

  function back() {
    if (history.state?.potteryListDetail) return history.back();
    // A shared URL has no list entry behind it.
    const url = new URL(window.location.href);
    url.searchParams.delete("detail");
    history.replaceState(history.state, "", url);
    setId(null);
  }

  const index = id ? ids.indexOf(id) : -1;
  const next = index >= 0 ? ids[index + 1] : undefined;
  const trigger = (key: string) => (
    <Button
      size="sm"
      flush
      className="max-w-full tabular-nums whitespace-normal wrap-anywhere"
      variant={key === id ? "primary" : "ghost"}
      aria-current={key === id ? "true" : undefined}
      ref={(node) => { if (node) triggers.current.set(key, node); else triggers.current.delete(key); }}
      onClick={() => open(key)}
    >
      <span className={key === id ? undefined : "text-primary-fg hover:underline"}>{key}</span>
    </Button>
  );

  return frame({
    title: <span ref={heading} tabIndex={-1}>{title}</span>, description,
    actions: id ? undefined : actions, filters: id ? undefined : filters,
    children: (
      <div className="@container">
        <div className="flex items-start gap-lg">
          <div className={id ? "hidden min-w-0 flex-1 @md:block" : "min-w-0 flex-1"}>
            {/* eslint-disable-next-line react-hooks/refs -- a render prop: trigger and open read the refs only on a press or a mount */}
            {children(trigger, id, open)}
          </div>
          {id && (
            <div className="min-w-0 flex-1 wrap-anywhere @md:max-w-(--container-sm)">
              <Card variant="filled">
                <DetailBody key={id} id={id} load={load} />
                <div className="flex flex-wrap gap-sm">
                  <Button variant="secondary" onClick={back}>{f.text({ en: "Back to list", ko: "목록으로 돌아가기" })}</Button>
                  {next && <Button onClick={() => open(next)}>{f.text({ en: `Next: ${next}`, ko: `다음 ${next}` })}</Button>}
                </div>
              </Card>
            </div>
          )}
        </div>
      </div>
    ),
  });
}

function DetailBody({ id, load }: Pick<ListDetailProps, "load"> & { id: string }) {
  const f = useFormat();
  const heading = useRef<HTMLHeadingElement>(null);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ source: typeof load; value: Answer | "error" } | null>(null);
  // A change of account may require fresh authorization for the same record.
  const answer = result?.source === load ? result.value : null;
  if (result && result.source !== load) setResult(null);

  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView?.({ block: "nearest" });
  }, [attempt]);
  useEffect(() => {
    const controller = new AbortController();
    const update = (value: Answer | "error") => { if (!controller.signal.aborted) setResult({ source: load, value }); };
    load(id, controller.signal).then(update, () => update("error"));
    return () => controller.abort();
  }, [id, load, attempt]);

  return (
    <>
      <CardTitle ref={heading} headingLevel={2} tabIndex={-1}>{id}</CardTitle>
      <CardContent>
        {answer === null ? (
          <p role="status">{f.text({ en: "Loading details", ko: "상세 정보를 불러오고 있어요" })}</p>
        ) : answer === "error" ? (
          <ListError
            title={f.text({ en: "Couldn't load details", ko: "상세 정보를 불러오지 못했어요" })}
            description={f.text({ en: "Check your connection and try again.", ko: "연결을 확인하고 다시 시도해 주세요." })}
            onRetry={() => { setResult(null); setAttempt((n) => n + 1); }}
          />
        ) : answer === "forbidden" ? (
          <p role="alert">{f.text({ en: "You don't have permission to view this record.", ko: "이 항목을 볼 권한이 없어요." })}</p>
        ) : answer === "missing" ? (
          <p role="alert">{f.text({ en: "This record is no longer available.", ko: "더 이상 볼 수 없는 항목이에요." })}</p>
        ) : answer.content}
      </CardContent>
    </>
  );
}

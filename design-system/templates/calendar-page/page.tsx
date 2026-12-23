import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, List, Plus } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { Grid } from "@/components/ui/grid";
import { PageShell } from "@/components/ui/page-shell";
import { useFormat } from "@/components/ui/pottery-provider";
import { Skeleton } from "@/components/ui/skeleton";
import { VStack } from "@/components/ui/stack";
import { contentIn } from "./content";
import { Agenda } from "./parts/Agenda";
import { EventEditor } from "./parts/EventEditor";
import { ScheduleMonth } from "./parts/ScheduleMonth";
import { onDay, schedule, type Slot } from "./parts/schedule";
import type { CalendarContent, CalendarPageProps, ScheduleEntry } from "./parts/types";

export type { CalendarPageProps, CalendarContent, ScheduleEntry } from "./parts/types";

export function CalendarPage({ content: given, ...props }: CalendarPageProps = {}) {
  const f = useFormat();
  const content = useMemo(() => given ?? contentIn(f), [given, f]);
  // Supply a separate React key for each resource. A change of zone also resets civil dates.
  return <Schedule key={content.timeZone + "/" + content.initialDate} content={content} {...props} />;
}

function Schedule({ content, status = "ready", readOnly, defaultView = "calendar", onSave, onRetry }: CalendarPageProps & { content: CalendarContent }) {
  const f = useFormat();
  const [view, setView] = useState(defaultView);
  const [day, setDay] = useState(content.initialDate);
  const [selected, setSelected] = useState<string>();
  const [editing, setEditing] = useState<ScheduleEntry | "new">();
  const [local, setLocal] = useState<ScheduleEntry[]>();
  const [focus, setFocus] = useState<"add" | "edit" | "row">();
  const [notice, setNotice] = useState("");
  const entries = onSave ? content.entries : local ?? content.entries;
  const zone = content.timeZone;
  const slots = useMemo(() => schedule(f, entries, zone), [f, entries, zone]);
  const calendar = view === "calendar";
  const ready = status === "ready";
  const adding = editing === "new";
  const current = editing && editing !== "new" ? entries.find(entry => entry.id === editing.id) : undefined;
  const unavailable = Boolean(editing && (readOnly || !ready || (!adding && !current)));
  const changed = !!current && editing !== undefined && editing !== "new" && (
    current.title !== editing.title || current.start !== editing.start || current.end !== editing.end || current.kind !== editing.kind
  );
  if (unavailable) {
    setEditing(undefined);
    setSelected(undefined);
    setNotice(f.text({ en: "Editing is no longer available.", ko: "더 이상 일정을 수정할 수 없어요." }));
  }
  // Ignore late responses after access changes, removal or leaving this resource.
  const revision = useRef(0);
  useLayoutEffect(() => () => { revision.current += 1; }, [editing]);
  const create = f.text({ en: "Add event", ko: "일정 추가" });
  const edit = f.text({ en: "Edit event", ko: "일정 수정" });

  function resetNotice() {
    setNotice("");
    setFocus(undefined);
  }
  function selectDay(date: string) {
    resetNotice();
    setDay(date);
    if (!slots.some(slot => slot.entry.id === selected && onDay(slot, date))) setSelected(undefined);
  }
  function select(slot: Slot) {
    resetNotice();
    setSelected(slot.entry.id === selected ? undefined : slot.entry.id);
    if (!onDay(slot, day)) setDay(slot.day);
  }
  async function save(next: ScheduleEntry) {
    const request = revision.current;
    if (onSave) await onSave(next);
    else setLocal(adding ? [...entries, next] : entries.map(entry => entry.id === next.id ? next : entry));
    if (request !== revision.current) return;
    setSelected(next.id);
    const [updated] = schedule(f, [next], zone);
    if (!onDay(updated, day)) setDay(updated.day);
    setNotice(f.text({ en: "Event saved.", ko: "일정을 저장했어요." }));
    setEditing(undefined);
    setFocus("row");
  }

  if (editing && !unavailable) return (
    <PageShell width="narrow" title={adding ? create : edit} description={zone}>
      <EventEditor original={editing === "new" ? undefined : editing} entries={entries} day={day} zone={zone} changed={changed}
        onCancel={() => { setFocus(adding ? "add" : "edit"); setEditing(undefined); }} onSave={save} />
    </PageShell>
  );

  const agenda = (
    <Agenda day={calendar ? day : undefined} slots={calendar ? slots.filter(slot => onDay(slot, day)) : slots}
      selected={selected} onSelect={select} focus={focus === "add" ? undefined : focus} message={notice}
      onEdit={readOnly ? undefined : slot => { resetNotice(); setEditing(slot.entry); }} />
  );

  return (
    <PageShell
      width="lg"
      title={content.title}
      description={status === "loading"
        ? <span role="status">{f.text({ en: "Loading events…", ko: "일정을 불러오고 있어요…" })}</span>
        : <span className="wrap-anywhere">{zone}</span>}
      actions={ready && !readOnly ? (
        <Button autoFocus={focus === "add"} onClick={() => { resetNotice(); setEditing("new"); }}>
          <Plus aria-hidden size={16} />{create}
        </Button>
      ) : undefined}
      filters={ready && entries.length > 0 ? (
        <>
          <Button variant="ghost" aria-pressed={calendar} onClick={() => { resetNotice(); setView("calendar"); }}>
            <CalendarDays aria-hidden size={16} />{f.text({ en: "Calendar", ko: "달력" })}
          </Button>
          <Button variant="ghost" aria-pressed={!calendar} onClick={() => { resetNotice(); setView("list"); }}>
            <List aria-hidden size={16} />{f.text({ en: "List", ko: "목록" })}
          </Button>
        </>
      ) : undefined}
    >
      {status === "loading" ? (
        <VStack gap="md" aria-busy="true">
          {[0, 1, 2].map(key => <Skeleton key={key} className="h-control-lg w-full" />)}
        </VStack>
      ) : status === "error" ? (
        <Alert tone="danger">
          <AlertTitle>{f.text({ en: "Couldn't load the schedule", ko: "일정을 불러오지 못했어요" })}</AlertTitle>
          <AlertDescription>{f.text({ en: "Check your connection and try again.", ko: "연결 상태를 확인하고 다시 시도해 주세요." })}</AlertDescription>
          {onRetry && <div className="mt-xs"><Button variant="secondary" onClick={onRetry}>{f.text({ en: "Try again", ko: "다시 시도" })}</Button></div>}
        </Alert>
      ) : !entries.length ? (
        <Empty headingLevel={2} icon={<CalendarDays />} title={f.text({ en: "No events yet", ko: "아직 일정이 없어요" })}
          description={f.text({ en: "Bookings and deadlines will appear here.", ko: "예약과 마감 일정이 여기에 표시돼요." })} />
      ) : calendar ? (
        <Grid columns={{ base: 1, md: 2 }} gap={{ base: "md", md: "xl" }}>
          <div className="min-w-0 self-start rounded-lg bg-surface-subtle p-xs md:p-md">
            <ScheduleMonth slots={slots} day={day} zone={zone} onSelect={selectDay} />
          </div>
          {agenda}
        </Grid>
      ) : agenda}
    </PageShell>
  );
}

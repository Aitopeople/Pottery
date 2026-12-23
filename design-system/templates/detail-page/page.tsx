import { useId, useMemo, useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { PageShell } from "@/components/ui/page-shell";
import { useFormat } from "@/components/ui/pottery-provider";
import { useToast } from "@/components/ui/toast";
import { josa } from "@/lib/format";
import { ListError } from "../shared/parts/ListError";
import { StatusActions } from "../shared/parts/StatusActions";
import { contentIn, type Entry } from "./content";
import { ActivityTimeline } from "./parts/ActivityTimeline";
import { DetailLoading } from "./parts/DetailLoading";
import { FieldSection } from "./parts/FieldSection";
import { KeyFigures } from "./parts/KeyFigures";
import { RecordSummary } from "./parts/RecordSummary";
import { StatusNotice } from "./parts/StatusNotice";
import { TransitionActions } from "./parts/TransitionActions";
import type { DetailContent, DetailStatus, DetailTransition } from "./parts/types";

/** Moves the record on: resolves with the record as it now is, rejects when the move failed. */
export type RunTransition = (transition: DetailTransition, record: Entry) => Promise<Entry>;

export interface DetailPageProps {
  /** What the record is: its states and moves, its fields, numbers and history, and the record itself (content.ts). */
  content?: DetailContent<Entry>;
  /**
   * `loading` before the record arrives, `error` when it could not be loaded, `not-found` when there is no
   * record at this address, `forbidden` when this person may not see it. Passed in, so each can be shown alone.
   */
  status?: "ready" | "loading" | "error" | "not-found" | "forbidden";
  /** Load the record again after an error. */
  onRetry?: () => void;
  /** The history loads on its own: it can still be on its way, or fail, while the record shows. */
  activityStatus?: "ready" | "loading" | "error";
  /** Load the history again after an error. */
  onRetryActivity?: () => void;
  /** The service that moves the record on. Passed in, so a story can pass one that never answers or fails. */
  transition: RunTransition;
  /**
   * Checks whether this person may see a personal value (and logs the view). With it, `personal` fields are
   * hidden until revealed; without it they are written plainly, for products whose rules do not ask for masking.
   */
  onReveal?: (key: string) => boolean | Promise<boolean>;
}

const capitalize = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

/**
 * Detail page: what state one record is in, and what happens next. The frame is PageShell's: the h1 names the
 * record, the line under it gives its state and identifier, and the header's actions are the moves open from
 * that state. Below, in order: what the state means, the record's numbers, its fields in groups, and its
 * history. Everything about the record comes from `content`. Needs a ToastProvider around the app, for the
 * notice that a move is done.
 */
export function DetailPage(props: DetailPageProps) {
  const f = useFormat();
  const content = useMemo(() => props.content ?? contentIn(f), [props.content, f]);
  // A new record needs its own permission checks, even when a field has the same value.
  return <RecordPage key={content.recordId(content.record)} {...props} content={content} />;
}

function RecordPage({
  content,
  status = "ready",
  onRetry = () => {},
  activityStatus = "ready",
  onRetryActivity = () => {},
  transition,
  onReveal,
}: DetailPageProps & { content: DetailContent<Entry> }) {
  const f = useFormat();
  const toast = useToast();
  const [record, setRecord] = useState(content.record);
  const [failure, setFailure] = useState<string | null>(null);
  const failureId = useId();
  // Another record (a new address, another story) replaces the one shown.
  const [loaded, setLoaded] = useState(content.record);
  if (loaded !== content.record) {
    setLoaded(content.record);
    setRecord(content.record);
    setFailure(null);
  }

  const { entity, text, statuses, statusField } = content;
  // The page's own sentences, written from what the record is.
  const { one } = entity.en;
  const { noun } = entity.ko;

  if (status === "not-found" || status === "forbidden") {
    const copy = status === "not-found" ? text.notFound : text.forbidden;
    return (
      <PageShell width="lg" title={copy.title} description={copy.description}>
        <StatusActions actions={[text.back]} />
      </PageShell>
    );
  }

  if (status === "loading" || status === "error") {
    return (
      // While loading, a blank line (a no-break space, which does not collapse) holds the state line's place.
      <PageShell width="lg" title={text.heading} description={status === "loading" ? " " : undefined}>
        {status === "loading" ? (
          <DetailLoading
            status={f.text({ en: `Loading ${one}`, ko: `${josa(noun, "을/를")} 불러오고 있어요` })}
            sections={content.sections.map((s) => ({ title: s.title, fields: s.fields.length }))}
          />
        ) : (
          <ListError
            title={f.text({ en: `Couldn't load this ${one}`, ko: `${josa(noun, "을/를")} 불러오지 못했어요` })}
            description={f.text({
              en: "The connection to the server was lost. Check your network and try again.",
              ko: "서버와 연결이 끊겼어요. 네트워크를 확인하고 다시 시도해 주세요.",
            })}
            onRetry={onRetry}
          />
        )}
      </PageShell>
    );
  }

  const value = String(record[statusField]);
  const current: DetailStatus = statuses.find((s) => s.value === value) ?? { value, label: value, tone: "neutral" };
  const open = content.transitions.filter((t) => t.from.includes(value));

  const run = async (t: DetailTransition) => {
    setFailure(null);
    const next = await transition(t, record);
    setRecord(next);
    toast.add({ title: t.done });
  };

  return (
    <PageShell width="lg"
      title={content.title(record)}
      description={
        <RecordSummary
          status={current}
          recordId={content.recordId(record)}
          recordIdLabel={f.text({ en: `${capitalize(one)} ID`, ko: `${noun} 번호` })}
        />
      }
      actions={
        open.length > 0 && (
          <TransitionActions transitions={open} run={run} onFailed={(t) => setFailure(t.failed)} cancel={f.text({ en: "Go back", ko: "돌아가기" })} />
        )
      }
    >
      {failure && (
        <Alert tone="danger" aria-labelledby={failureId}>
          <AlertDescription id={failureId}>{failure}</AlertDescription>
        </Alert>
      )}
      {current.notice && <StatusNotice title={current.notice.title} description={current.notice.description} tone={current.tone} />}
      {content.figures && <KeyFigures label={content.figures.label} items={content.figures.items} record={record} />}
      <div className="grid min-w-0 gap-lg divide-y divide-line-subtle [&>*:not(:first-child)]:pt-lg">
        {content.sections.map((section) => (
        <FieldSection key={section.id} title={section.title} fields={section.fields} record={record} statuses={statuses} onReveal={onReveal} />
      ))}
      </div>
      {content.activity && (
        <ActivityTimeline
          title={content.activity.title}
          empty={content.activity.empty}
          events={content.activity.events}
          status={activityStatus}
          loadingText={f.text({ en: `Loading ${content.activity.title.toLowerCase()}`, ko: `${josa(content.activity.title, "을/를")} 불러오고 있어요` })}
          errorText={{
            title: f.text({ en: `Couldn't load ${content.activity.title.toLowerCase()}`, ko: `${josa(content.activity.title, "을/를")} 불러오지 못했어요` }),
            description: f.text({
              en: `The rest of this ${one} is up to date. Try loading it again.`,
              ko: `나머지 ${noun} 정보는 최신이에요. 다시 불러와 보세요.`,
            }),
          }}
          onRetry={onRetryActivity}
        />
      )}
    </PageShell>
  );
}

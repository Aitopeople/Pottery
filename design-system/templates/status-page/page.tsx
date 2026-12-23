import { useMemo } from "react";
import { CircleAlert, FileQuestion, LockKeyhole, Wrench } from "lucide-react";
import { PageShell } from "@/components/ui/page-shell";
import { useFormat } from "@/components/ui/pottery-provider";
import { contentIn } from "./content";
import { MaintenanceWindow } from "./parts/MaintenanceWindow";
import { StatusActions, type StatusAction } from "../shared/parts/StatusActions";
import { StatusReference } from "./parts/StatusReference";
import type { StatusContent, StatusKind } from "./parts/types";

export interface StatusPageProps {
  /** Which case this is: 404, 403, 500 or planned maintenance. */
  kind: StatusKind;
  /** Where home, access, support and outage news are, and what each case says (content.ts). */
  content?: StatusContent;
  /** What support needs to find a failure: a reference from the server, when it happened, and the address asked for. */
  reference?: { id?: string; at?: Date; path?: string };
  /** For `maintenance`: when it started, and when it is expected to end (null when nobody knows yet). */
  maintenance?: { from: Date; until: Date | null };
  /** Try again, for `server-error` and `maintenance`. Reloads the page by default. */
  onRetry?: () => void;
  /** Go back, for `not-found`. Goes back in the browser's history by default. */
  onBack?: () => void;
}

const reload = () => window.location.reload();
const goBack = () => window.history.back();

/** The ways out of each case, the most useful first. Home is in every case, so none is a dead end. */
function waysOut(kind: StatusKind, content: StatusContent, onRetry: () => void, onBack: () => void): StatusAction[] {
  const { home, access, support, statusUpdates, text } = content;
  switch (kind) {
    case "not-found":
      return [home, { label: text.back, onClick: onBack }];
    case "forbidden":
      return access ? [access, home] : [home];
    case "server-error":
      return [{ label: text.retry, onClick: onRetry }, home, ...(support ? [support] : [])];
    case "maintenance":
      return [{ label: text.retry, onClick: onRetry }, ...(statusUpdates ? [statusUpdates] : [])];
  }
}

/**
 * Status page: why this page cannot be shown, and where to go. The frame is PageShell's: the h1 says what
 * happened in plain words, the line under it says why, and the ways out come first in the content; the details
 * support needs come last. Everything the product says comes from `content`.
 */
export function StatusPage({ kind, content: given, reference, maintenance, onRetry = reload, onBack = goBack }: StatusPageProps) {
  const f = useFormat();
  const content = useMemo(() => given ?? contentIn(f), [given, f]);
  const copy = content.kinds[kind];
  const Symbol = { "not-found": FileQuestion, forbidden: LockKeyhole, "server-error": CircleAlert, maintenance: Wrench }[kind];
  const { text } = content;
  return (
    <div className="flex min-h-dvh flex-col justify-center">
      <PageShell width="narrow"
        title={<span className="flex flex-col items-start gap-md">
          <span className="rounded-lg bg-primary-subtle p-sm text-primary-fg"><Symbol aria-hidden size={32} /></span>
          {copy.title}
        </span>} description={copy.description}>
        <StatusActions actions={waysOut(kind, content, onRetry, onBack)} />
        {kind === "maintenance"
          ? maintenance && (
              <MaintenanceWindow
                title={text.window}
                terms={{ started: text.started, expectedBack: text.expectedBack }}
                from={maintenance.from}
                until={maintenance.until}
                unknownEnd={text.unknownEnd}
              />
            )
          : (
              <StatusReference
                title={text.reference}
                terms={{ code: text.code, referenceId: text.referenceId, time: text.time, path: text.path }}
                code={copy.code}
                referenceId={reference?.id}
                at={reference?.at}
                path={reference?.path}
              />
            )}
      </PageShell>
    </div>
  );
}

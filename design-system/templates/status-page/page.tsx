import { PageShell } from "@/components/ui/page-shell";
import { content as exampleContent } from "./content";
import { MaintenanceWindow } from "./parts/MaintenanceWindow";
import { StatusActions, type StatusAction } from "./parts/StatusActions";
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
export function StatusPage({ kind, content = exampleContent, reference, maintenance, onRetry = reload, onBack = goBack }: StatusPageProps) {
  const copy = content.kinds[kind];
  const { text } = content;
  return (
    <PageShell title={copy.title} description={copy.description}>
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
  );
}

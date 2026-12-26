import { useId } from "react";
import { DescriptionItem, DescriptionList } from "@/components/ui/description-list";
import { useFormat } from "@/components/ui/pottery-provider";

export interface StatusReferenceProps {
  /** The heading: "For support". */
  title: string;
  /** The terms, in the page's language. */
  terms: { code: string; referenceId: string; time: string; path: string };
  /** The HTTP status. */
  code?: number;
  /** What support needs to find this failure in the logs. */
  referenceId?: string;
  /** When it happened, written in the reader's language and the app's time zone. */
  at?: Date;
  /** The address that was asked for, in full. */
  path?: string;
}

/**
 * The details a person passes on when they ask for help: the code, a reference and the time, and the address
 * they asked for. Below the ways out, quiet, and only what is known; nothing here is needed to move on.
 */
export function StatusReference({ title, terms, code, referenceId, at, path }: StatusReferenceProps) {
  const f = useFormat();
  const titleId = useId();
  if (code == null && !referenceId && !at && !path) return null;
  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-sm rounded-lg bg-surface-subtle p-md">
      <h2 id={titleId} className="text-body-md font-semibold text-fg">
        {title}
      </h2>
      <DescriptionList>
        {code != null && <DescriptionItem term={terms.code}>{code}</DescriptionItem>}
        {referenceId && (
          <DescriptionItem term={terms.referenceId}>
            <code className="font-mono">{referenceId}</code>
          </DescriptionItem>
        )}
        {at && (
          <DescriptionItem term={terms.time}>
            <time dateTime={at.toISOString()}>{f.dateTime(at)}</time>
          </DescriptionItem>
        )}
        {path && (
          <DescriptionItem term={terms.path} span="full">
            <code className="font-mono">{path}</code>
          </DescriptionItem>
        )}
      </DescriptionList>
    </section>
  );
}

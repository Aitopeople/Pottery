import { useId } from "react";
import { DescriptionItem, DescriptionList } from "@/components/ui/description-list";
import { useFormat } from "@/components/ui/pottery-provider";

export interface MaintenanceWindowProps {
  /** The heading: "Maintenance window". */
  title: string;
  terms: { started: string; expectedBack: string };
  from: Date;
  /** When it is expected to end; null when nobody knows yet. */
  until: Date | null;
  /** Said in place of the end when it is not known: where news will be posted. */
  unknownEnd: string;
}

/**
 * When maintenance started and when the product expects to be back, in the reader's language and the app's time zone.
 * An end nobody knows is said plainly, never guessed.
 */
export function MaintenanceWindow({ title, terms, from, until, unknownEnd }: MaintenanceWindowProps) {
  const f = useFormat();
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-sm">
      <h2 id={titleId} className="text-body-md font-semibold text-fg">
        {title}
      </h2>
      <DescriptionList>
        <DescriptionItem term={terms.started}>
          <time dateTime={from.toISOString()}>{f.dateTime(from)}</time>
        </DescriptionItem>
        <DescriptionItem term={terms.expectedBack}>{until ? <time dateTime={until.toISOString()}>{f.dateTime(until)}</time> : unknownEnd}</DescriptionItem>
      </DescriptionList>
    </section>
  );
}

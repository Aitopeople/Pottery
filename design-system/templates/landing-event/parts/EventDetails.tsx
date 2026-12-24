import type { EventLandingContent } from "./types";

/** What someone needs before saying yes, beside the action. */
export function EventDetails({ details }: { details: EventLandingContent["details"] }) {
  return (
    <dl className="grid grid-cols-1 gap-md md:grid-cols-3 md:gap-xl">
      {details.map(({ term, value }) => (
        <div key={term} className="min-w-0 border-t-2 border-fg pt-xs">
          <dt className="text-body-sm text-fg-subtle">{term}</dt>
          <dd className="text-body-lg font-semibold wrap-anywhere">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

import { DescriptionItem, DescriptionList } from "@/components/ui/description-list";
import type { EventLandingContent } from "./types";

/** What someone needs before saying yes, on the first screen. */
export function EventDetails({ details }: { details: EventLandingContent["details"] }) {
  return (
    <DescriptionList columns={1}>
      {details.map(({ term, value }) => <DescriptionItem key={term} term={term}>{value}</DescriptionItem>)}
    </DescriptionList>
  );
}

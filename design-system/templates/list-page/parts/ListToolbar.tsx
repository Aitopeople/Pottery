import { Input } from "@/components/ui/input";
import { Select, type SelectOption } from "@/components/ui/select";

/** The filter's value for "no filter": an option of its own, so a person can always go back to everything. */
export const ALL = "all";

export interface ListToolbarProps {
  query: string;
  onQueryChange: (query: string) => void;
  /** What the search box looks through, in the words people use: "Search order or customer". */
  searchPlaceholder: string;
  /** The search box's name for screen readers. */
  searchLabel: string;
  /** The one filter most people narrow by. Leave it out when the records have no such field. */
  filter?: {
    label: string;
    /** The first option, which shows every record: "All statuses". */
    allLabel: string;
    options: SelectOption[];
    value: string;
    onChange: (value: string) => void;
  };
}

/**
 * Search and one filter, for PageShell's filters row: both change the whole list, so they sit above it
 * and not inside the table. A second or third filter goes here too; more than that wants a filter panel.
 */
export function ListToolbar({ query, onQueryChange, searchPlaceholder, searchLabel, filter }: ListToolbarProps) {
  return (
    <>
      <Input
        type="search"
        className="w-full md:max-w-(--container-sm)"
        placeholder={searchPlaceholder}
        aria-label={searchLabel}
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
      />
      {filter && (
        <Select
          aria-label={filter.label}
          options={[{ value: ALL, label: filter.allLabel }, ...filter.options]}
          value={filter.value}
          onValueChange={(v) => filter.onChange(v ?? ALL)}
        />
      )}
    </>
  );
}

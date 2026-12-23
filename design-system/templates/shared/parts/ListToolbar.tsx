import { useId, useRef } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { useFormat } from "@/components/ui/pottery-provider";
import { Select, type SelectOption } from "@/components/ui/select";

/** The filter's value for "no filter": an option of its own, so a person can always go back to everything. */
export const ALL = "all";

export interface ListToolbarProps {
  query: string;
  onQueryChange: (query: string) => void;
  /** What the search box looks through, in the words people use for those fields. */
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
  const f = useFormat();
  const hint = useId();
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="flex w-full min-w-0 flex-wrap items-start gap-xs md:gap-sm">
      <div className="w-full min-w-0 md:flex-1 md:max-w-(--container-sm)">
        <InputGroup>
          <InputGroupAddon><Search size={16} aria-hidden /></InputGroupAddon>
          <InputGroupInput
            ref={input}
            type="search"
            placeholder={f.text({ en: "Search", ko: "검색" })}
            aria-label={searchLabel}
            aria-describedby={hint}
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
          />
        </InputGroup>
        <p id={hint} className="mt-2xs text-body-sm text-fg-subtle wrap-anywhere">{searchPlaceholder}</p>
      </div>
      {filter && (
        <Select
          aria-label={filter.label}
          options={[{ value: ALL, label: filter.allLabel }, ...filter.options]}
          value={filter.value}
          onValueChange={(v) => filter.onChange(v ?? ALL)}
        />
      )}
      {filter && filter.value !== ALL && (
        <Button size="sm" variant="ghost" onClick={() => { input.current?.focus(); filter.onChange(ALL); }}>
          {f.text({ en: "Clear filter (1)", ko: "필터 해제 (1)" })}
        </Button>
      )}
    </div>
  );
}

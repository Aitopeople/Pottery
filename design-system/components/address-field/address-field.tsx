import * as React from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useLabels } from "@/components/ui/pottery-provider";
import { cn } from "@/lib/utils";

const count = (n: number) => new Intl.NumberFormat("en-US").format(n);

const defaultLabels = {
  legend: "Address",
  search: "Search for an address",
  searchHint: "Street, building or postcode",
  searchButton: "Search",
  searching: "Searching…",
  results: (n: number) => (n === 1 ? "1 address found" : `${count(n)} addresses found`),
  resultsList: "Addresses found",
  noResults: "No addresses found. Check the spelling, or search by street name or postcode.",
  emptyQuery: "Enter a street, building or postcode to search.",
  failed: "Couldn't search for addresses. Try again.",
  retry: "Try again",
  cancel: "Keep current address",
  postcode: "Postcode",
  change: "Change address",
  detail: "Detail address",
  detailHint: "Apartment, unit or floor",
  selected: (address: string) => `Selected ${address}`,
};
const koreanLabels: typeof defaultLabels = {
  legend: "주소",
  search: "주소 검색",
  searchHint: "도로명, 건물명 또는 우편번호",
  searchButton: "검색",
  searching: "검색하는 중…",
  results: (n) => `주소 ${new Intl.NumberFormat("ko-KR").format(n)}개를 찾았어요`,
  resultsList: "찾은 주소",
  noResults: "찾은 주소가 없어요. 맞춤법을 확인하거나 도로명이나 우편번호로 검색해 보세요.",
  emptyQuery: "검색할 도로명, 건물명 또는 우편번호를 입력해 주세요.",
  failed: "주소를 검색하지 못했어요. 다시 시도해 주세요.",
  retry: "다시 시도",
  cancel: "지금 주소 유지",
  postcode: "우편번호",
  change: "주소 변경",
  detail: "상세 주소",
  detailHint: "동, 호수, 층",
  selected: (address) => `${address} 주소를 골랐어요`,
};
const allLabels = { en: defaultLabels, ko: koreanLabels };

export interface AddressValue {
  postcode: string;
  /** The address the search returned, as one line. Empty until one is picked. */
  address: string;
  /** What the person types after picking: apartment, unit, floor. */
  detail: string;
}

export interface AddressResult {
  /** Normalized to an empty string for results without a postcode. */
  postcode: string;
  address: string;
  /** A second line that helps tell results apart: the lot-number address, a building name, a district. */
  extra?: string;
}

type AddressMatch = AddressResult | Omit<AddressResult, "postcode">;

export interface AddressFieldProps {
  value: AddressValue;
  /** Called with the whole value. On a pick, the second argument is the result picked (with its `extra`). */
  onChange: (value: AddressValue, result?: AddressResult) => void;
  /**
   * Looks the query up with the product's address provider (Kakao, juso.go.kr, Google Places …) and resolves
   * to the matches. A rejection is shown as a failed search the person can try again.
   */
  onSearch: (query: string) => Promise<AddressMatch[]>;
  /** The legend. Defaults to `labels.legend`. */
  label?: React.ReactNode;
  /**
   * Put on the control that needs input next: the search box until an address is picked, then the detail
   * box or the Change address button when detail is hidden. An ErrorSummary link to `#id` lands there.
   */
  id?: string;
  invalid?: boolean;
  /** An error from the form, shown under the control that needs input next. */
  error?: React.ReactNode;
  disabled?: boolean;
  required?: boolean;
  /** Defaults to following required. Hide the input when selecting an address completes the task. */
  detail?: "optional" | "required" | "hidden";
  className?: string;
  /** Built-in text, in the current language. Pass only the entries to change. */
  labels?: Partial<typeof defaultLabels>;
}

type Search = { status: "idle" } | { status: "empty-query" } | { status: "searching"; query: string } | { status: "done"; results: AddressResult[] } | { status: "failed"; query: string };

/** Enter while an IME composition (Korean, Japanese …) is open confirms the composition, not the search. */
const composing = (event: React.KeyboardEvent) => event.nativeEvent.isComposing || event.keyCode === 229;

/**
 * Search and select an address with the product's own lookup and detail policy.
 */
export function AddressField({ value, onChange, onSearch, label, id, invalid, error, disabled, required, detail, className, labels }: AddressFieldProps) {
  const l = useLabels(allLabels, labels);
  const [changing, setChanging] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [search, setSearch] = React.useState<Search>({ status: "idle" });
  const [announcement, setAnnouncement] = React.useState("");
  const request = React.useRef(0);
  const focusNext = React.useRef<"detail" | "search" | "change" | null>(null);
  const searchId = React.useId();
  const errorId = React.useId();
  const searchRef = React.useRef<HTMLInputElement>(null);
  const detailRef = React.useRef<HTMLInputElement>(null);
  const changeRef = React.useRef<HTMLButtonElement>(null);
  const listRef = React.useRef<HTMLUListElement>(null);

  const picking = changing || value.address === "";
  const showDetail = detail !== "hidden";
  const needsDetail = detail === "required" || (detail == null && required);

  // Another address, or a change of access, ends the search and drops its late answer.
  const subject = JSON.stringify([!!disabled, value.address, value.postcode]);
  const [searched, setSearched] = React.useState(subject);
  if (searched !== subject) {
    setSearched(subject);
    setSearch({ status: "idle" });
  }
  React.useLayoutEffect(() => () => { request.current += 1; }, [subject]);
  // Focus moves after the step it belongs to has rendered: the detail box after a pick, and so on.
  React.useEffect(() => {
    if (!focusNext.current) return;
    ({ detail: detailRef, search: searchRef, change: changeRef })[focusNext.current].current?.focus();
    focusNext.current = null;
  });

  const run = async (text: string) => {
    const q = text.trim();
    if (search.status === "searching" && search.query === q) return;
    const current = ++request.current;
    if (!q) {
      searchRef.current?.focus();
      setSearch({ status: "empty-query" });
      return;
    }
    setSearch({ status: "searching", query: q });
    try {
      const matches = await onSearch(q);
      if (current === request.current) {
        const results = matches.map(match => "postcode" in match ? match : { ...match, postcode: "" });
        setSearch({ status: "done", results });
      }
    } catch {
      if (current === request.current) setSearch({ status: "failed", query: q });
    }
  };

  const pick = (result: AddressResult) => {
    request.current++;
    onChange({ postcode: result.postcode, address: result.address, detail: "" }, result);
    setChanging(false);
    setSearch({ status: "idle" });
    setQuery("");
    setAnnouncement(l.selected([result.postcode, result.address].filter(Boolean).join(" ")));
    focusNext.current = showDetail ? "detail" : "change";
  };

  const startChange = () => {
    setChanging(true);
    setAnnouncement("");
    focusNext.current = "search";
  };
  const cancelChange = () => {
    request.current++;
    setChanging(false);
    setSearch({ status: "idle" });
    focusNext.current = "change";
  };

  const results = search.status === "done" ? search.results : [];
  const resultButtons = () => Array.from(listRef.current?.querySelectorAll<HTMLButtonElement>("button") ?? []);
  const onResultKey = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const next = index + (event.key === "ArrowDown" ? 1 : -1);
    if (next < 0) searchRef.current?.focus();
    else resultButtons()[Math.min(next, results.length - 1)]?.focus();
  };

  const status =
    search.status === "searching" ? l.searching
    : search.status === "done" ? (search.results.length ? l.results(search.results.length) : l.noResults)
    : search.status === "empty-query" ? l.emptyQuery
    : search.status === "failed" ? l.failed
    : announcement;
  const problem = search.status === "failed" || search.status === "empty-query" || (search.status === "done" && search.results.length === 0);

  return (
    <fieldset data-slot="address-field" data-state={picking ? "searching" : "picked"} disabled={disabled} className={cn("flex min-w-0 flex-col gap-sm", className)}>
      <legend className="mb-2xs max-w-full text-body-sm font-medium wrap-anywhere text-fg">
        {label ?? l.legend}
      </legend>

      {picking ? (
        <Field invalid={invalid} className="flex flex-col gap-2xs">
          {/* Use one native association. Referencing this same hidden label again via
              aria-labelledby causes Firefox to crash during the results accessibility audit. */}
          <label className="sr-only" htmlFor={id ?? searchId}>{l.search}</label>
          <div className="flex flex-wrap gap-xs">
            <Input
              ref={searchRef}
              id={id ?? searchId}
              type="search"
              enterKeyHint="search"
              autoComplete="off"
              aria-required={required || undefined}
              value={query}
              onValueChange={(next) => {
                request.current++;
                setSearch({ status: "idle" });
                setQuery(next);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !composing(event)) {
                  event.preventDefault(); // Never submits the form around it.
                  void run(query);
                } else if (event.key === "ArrowDown" && results.length) {
                  event.preventDefault();
                  resultButtons()[0]?.focus();
                }
              }}
              className="grow basis-[12rem]"
            />
            <Button variant="secondary" loading={search.status === "searching"} onClick={() => void run(query)}>
              {l.searchButton}
            </Button>
          </div>
          <FieldDescription>{l.searchHint}</FieldDescription>
          {error != null && <FieldError match>{error}</FieldError>}
        </Field>
      ) : (
        <>
          <div data-slot="address-field-picked" className={cn("flex flex-wrap items-start justify-between gap-sm rounded-md border bg-surface-subtle px-sm py-xs", !showDetail && invalid ? "border-danger-fg" : "border-line")}>
            <p className="flex min-w-0 grow basis-[12rem] flex-col gap-3xs">
              {value.postcode && (
                <span className="text-label-sm wrap-anywhere text-fg-subtle">
                  {l.postcode} <span className="tabular-nums">{value.postcode}</span>
                </span>
              )}
              <span className="text-body-sm wrap-anywhere text-fg">{value.address}</span>
            </p>
            <Button
              ref={changeRef}
              variant="secondary"
              size="sm"
              id={showDetail ? undefined : id}
              aria-describedby={!showDetail && error != null ? errorId : undefined}
              onClick={startChange}
            >
              {l.change}
            </Button>
          </div>
          {showDetail ? (
            <Field invalid={invalid} className="flex flex-col gap-2xs">
              <FieldLabel>{l.detail}</FieldLabel>
              <Input ref={detailRef} id={id} autoComplete="address-line2" aria-required={needsDetail || undefined} value={value.detail} onValueChange={(detail) => onChange({ ...value, detail })} />
              <FieldDescription>{l.detailHint}</FieldDescription>
              {error != null && <FieldError match>{error}</FieldError>}
            </Field>
          ) : error != null && (
            <p id={errorId} className="text-caption wrap-anywhere text-danger-fg">{error}</p>
          )}
        </>
      )}

      {/* One place in the tree in both steps, so what it says is announced: counts, failures, the pick. */}
      <p role="status" data-slot="address-field-status" className={cn("text-label-sm wrap-anywhere", problem ? "text-danger-fg" : "text-fg-subtle", search.status === "idle" && "sr-only")}>
        {status}
      </p>

      {picking && (
        <>
          {results.length > 0 && (
            <ul ref={listRef} aria-label={l.resultsList} data-slot="address-field-results" className="flex flex-col divide-y divide-line overflow-hidden rounded-md border border-line">
              {results.map((result, index) => (
                <li key={`${result.postcode} ${result.address} ${index}`}>
                  <button
                    type="button"
                    onClick={() => pick(result)}
                    onKeyDown={(event) => onResultKey(event, index)}
                    className="flex w-full flex-col justify-center gap-3xs px-sm py-xs text-start transition-colors duration-instant hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-focus pointer-coarse:min-h-touch"
                  >
                    <span className="text-body-sm wrap-anywhere text-fg">
                      {result.postcode && <span className="font-medium tabular-nums">{result.postcode} </span>}
                      {result.address}
                    </span>
                    {result.extra && <span className="text-label-sm wrap-anywhere text-fg-subtle">{result.extra}</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}

          {(search.status === "failed" || (changing && value.address !== "")) && (
            <div className="flex flex-wrap gap-xs">
              {search.status === "failed" && (
                <Button variant="secondary" size="sm" onClick={() => {
                  searchRef.current?.focus();
                  void run(search.query);
                }}>
                  {l.retry}
                </Button>
              )}
              {changing && value.address !== "" && (
                <Button variant="ghost" size="sm" onClick={cancelChange}>
                  {l.cancel}
                </Button>
              )}
            </div>
          )}
        </>
      )}
    </fieldset>
  );
}

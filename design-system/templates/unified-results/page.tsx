import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";
import { PageShell } from "@/components/ui/page-shell";
import { Stack } from "@/components/ui/stack";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Empty } from "@/components/ui/empty";
import { Button } from "@/components/ui/button";
import { useFormat } from "@/components/ui/pottery-provider";
import { contentIn, type SearchContent, type SearchRecord } from "./content";
import { SearchMatches } from "./parts/SearchMatches";

export type { SearchContent, SearchRecord, SearchKind } from "./content";

export interface SearchResultsProps {
  content?: SearchContent;
  /** Keep these parameters private to the page. Enable only for non-sensitive queries. */
  syncUrl?: boolean;
  onOpen?: (record: SearchRecord) => void;
  status?: "loading" | "error" | "ready";
  onRetry?: () => void;
}

function readFilters() {
  const params = new URLSearchParams(window.location.search);
  return { q: params.get("q") ?? "", kind: params.get("kind") ?? "" };
}

export function SearchResultsPage({ content: given, syncUrl = false, onOpen, status = "ready", onRetry }: SearchResultsProps) {
  const f = useFormat();
  const content = useMemo(() => given ?? contentIn(f), [given, f]);
  const [filters, setFilters] = useState({ q: "", kind: "" });
  const input = useRef<HTMLInputElement>(null);
  const firstLoad = useRef(true);
  const { records, kinds } = content;
  const kind = kinds.some(k => k.id === filters.kind) ? filters.kind : "";
  const update = useCallback((q: string, id: string) => {
    setFilters({ q, kind: id });
    if (!syncUrl) return;
    const url = new URL(window.location.href);
    for (const [key, value] of [["q", q], ["kind", id]] as const) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    window.history.replaceState(window.history.state, "", url);
  }, [syncUrl]);
  useEffect(() => {
    // The server renders an empty field. Only the first mount can adopt text typed
    // before hydration. Never publish a private query when syncUrl changes later.
    const typed = firstLoad.current && input.current?.value;
    firstLoad.current = false;
    const restore = () => setFilters(readFilters());
    if (typed) update(typed, syncUrl ? readFilters().kind : "");
    else if (syncUrl) restore();
    if (!syncUrl) return;
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, [syncUrl, update]);

  const terms = filters.q.normalize().toLowerCase().trim().split(/\s+/);
  const matched = records.filter(r => {
    const text = [r.title, r.path, r.summary].join(" ").normalize().toLowerCase();
    return terms.every(word => text.includes(word));
  });
  const visible = kind ? matched.filter(r => r.kind === kind) : matched;
  const options = [{ id: "", label: f.text({ en: "All", ko: "전체" }) }, ...kinds];
  const ready = status === "ready";
  const count = f.count(visible.length, { en: { one: "result", other: "results" }, ko: { noun: "검색 결과", counter: "건" } });
  const reset = () => {
    update(matched.length ? filters.q : "", "");
    input.current?.focus({ preventScroll: true });
    input.current?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  };
  return (
    <PageShell scrollbarGutter="stable" width="md" title={content.title} filters={
      <Stack gap="sm" className="w-full min-w-0">
        <InputGroup className="@container">
          <InputGroupAddon className="@max-[14rem]:hidden"><Search size={18} aria-hidden /></InputGroupAddon>
          <InputGroupInput ref={input} type="search" className="scroll-my-xs" aria-label={content.searchLabel || content.placeholder} placeholder={content.placeholder}
            value={filters.q} onChange={e => update(e.target.value, kind)} />
        </InputGroup>
        <Stack direction="row" wrap gap="xs" role="group" aria-label={f.text({ en: "Result type", ko: "결과 유형" })}>
          {options.map(option => (
            <Button key={option.id} size="sm" className="grow basis-auto md:grow-0" variant="ghost" aria-pressed={option.id === kind} onClick={() => update(filters.q, option.id)}>
              {option.label}{" "}
              {ready && <span className="ms-2xs rounded-sm bg-surface-subtle px-2xs text-label-sm text-fg tabular-nums">{option.id ? matched.filter(r => r.kind === option.id).length : matched.length}</span>}
            </Button>
          ))}
        </Stack>
      </Stack>
    }>
      {status === "loading" ? <p role="status">{f.text({ en: "Searching…", ko: "검색하고 있어요…" })}</p>
        : status === "error" ? <Alert tone="danger">
          <AlertTitle>{f.text({ en: "Search is unavailable", ko: "검색 결과를 불러오지 못했어요" })}</AlertTitle>
          {onRetry && <Button className="mt-xs" variant="secondary" onClick={onRetry}>{f.text({ en: "Try again", ko: "다시 시도" })}</Button>}
        </Alert>
        : <section>
          <p role="status" className="text-body-sm font-medium text-fg-subtle">{count}</p>
          {visible.length ? <SearchMatches records={visible} kinds={kinds} onOpen={onOpen} />
            : !records.length ? <Empty headingLevel={2} title={f.text({ en: "Nothing to search yet", ko: "아직 검색할 자료가 없어요" })} />
            : <Empty headingLevel={2}
              title={matched.length ? f.text({ en: "No results of this type", ko: "선택한 유형에 해당하는 결과가 없어요" }) : f.text({ en: "No matches", ko: "검색 결과가 없어요" })}
              action={<Button variant="secondary" onClick={reset}>{matched.length ? f.text({ en: "Show all types", ko: "모든 유형 보기" }) : f.text({ en: "Clear search", ko: "검색 초기화" })}</Button>} />}
        </section>}
    </PageShell>
  );
}

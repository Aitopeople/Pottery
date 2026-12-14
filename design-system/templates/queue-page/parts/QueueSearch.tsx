import { useId, useLayoutEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { ko } from "react-day-picker/locale";
import { Button } from "@/components/ui/button";
import { DateRangePicker } from "@/components/ui/date-range-picker";
import { Input } from "@/components/ui/input";
import { MultiValueInput, SearchField, SearchPanel } from "@/components/ui/search-panel";
import { sample } from "@/lib/sample";

/** The search panel's conditions, as they sit in the URL. Dates are `YYYY-MM-DD`; empty means none. */
export type QueueFilters = { q: string; ids: string[]; basis: string; from: string; to: string };

/** A day as the URL writes it, in local time: `2026-12-09`. */
export function toDay(date: Date): string {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}

/** A `YYYY-MM-DD` day back to a local date; `undefined` for empty or broken text. */
export function fromDay(text: string | undefined): Date | undefined {
  const m = text ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(text) : null;
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : undefined;
}

export interface QueueSearchProps {
  /** The conditions behind the current results, independent of the draft. */
  applied?: QueueFilters;
  defaultExpanded?: boolean;
  /** The conditions as they are being edited; they apply on Search. */
  value: QueueFilters;
  onChange: (value: QueueFilters) => void;
  /** Search pressed, or Enter in the keyword: apply `value` to the list. */
  onSearch: () => void;
  /** Reset pressed: every condition back to its default, applied at once. */
  onReset: () => void;
  text: {
    period: string;
    keyword: { label: string; placeholder: string };
    ids: { label: string; placeholder: string };
  };
  /** The dates the period can count on: "Request date", "Order date". */
  bases: { value: string; label: string }[];
  /** At most this many numbers in one search. */
  maxIds?: number;
}

// The components' built-in text is English; the Korean is passed in. `sample` also lets the pseudo-language
// preview stretch the English.
const panelLabels = sample({ en: { title: "Search filters", search: "Search", reset: "Reset" }, ko: { title: "검색 조건", search: "검색", reset: "초기화" } });
const valueLabels = sample({
  en: undefined,
  ko: {
    hint: "쉼표, 띄어쓰기, 줄바꿈으로 여러 개를 넣어요",
    count: (count: number, duplicates: number) => `${count}개${duplicates ? `, 중복 ${duplicates}개 제외` : ""}`,
    tooMany: (count: number, max: number) => `${count}개를 넣었어요. 한 번에 ${max}개까지 검색해요`,
  },
});
const rangeLabels = sample({
  en: undefined,
  ko: {
    placeholder: "기간 선택",
    presets: "빠른 기간",
    today: "오늘",
    yesterday: "어제",
    last7: "최근 7일",
    last30: "최근 30일",
    thisMonth: "이번 달",
    lastMonth: "지난달",
    from: "시작일",
    to: "종료일",
    invalid: "2026-12-09처럼 입력해 주세요",
    endBeforeStart: "종료일이 시작일보다 앞서요",
    basis: "기간 기준",
    clear: "지우기",
  },
});

/**
 * The condition panel above a back-office queue: a period on a date people choose (requested, ordered), the
 * numbers they paste from a spreadsheet or a message, and a keyword. Conditions apply on Search, not on every
 * keystroke, because a queue's searches are deliberate and each one is a request to the server.
 */
export function QueueSearch({ value, applied, defaultExpanded, onChange, onSearch, onReset, text, bases, maxIds = 100 }: QueueSearchProps) {
  const keywordId = useId();
  const moreId = useId();
  const more = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const unit = useRef<HTMLSpanElement>(null);
  const idsRef = useRef<HTMLTextAreaElement>(null);
  const [override, setOverride] = useState(defaultExpanded);
  const [wide, setWide] = useState(true);
  const [initialFilters] = useState(() => !!(value.from || value.to || value.ids.length));
  const expanded = override ?? (wide && initialFilters);
  const Chevron = expanded ? ChevronUp : ChevronDown;
  const focusIds = useRef(false);
  useLayoutEffect(() => {
    if (override !== undefined || typeof ResizeObserver === "undefined") return;
    const measure = () => {
      const width = bar.current!.getBoundingClientRect().width;
      if (!width) return;
      const narrow = width < 40 * unit.current!.getBoundingClientRect().width;
      // Do not collapse a field while the user is typing or choosing a date.
      if (narrow && (more.current?.contains(document.activeElement) || more.current?.querySelector('[aria-expanded="true"]'))) setOverride(true);
      setWide(!narrow);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(bar.current!);
    observer.observe(unit.current!);
    measure();
    return () => observer.disconnect();
  }, [override]);
  useLayoutEffect(() => {
    if (expanded && focusIds.current) {
      idsRef.current?.focus();
      focusIds.current = false;
    }
  }, [expanded]);
  const search = () => {
    if (value.ids.length > maxIds) {
      if (expanded) idsRef.current?.focus();
      else {
        focusIds.current = true;
        setOverride(true);
      }
      return;
    }
    onSearch();
  };
  const from = fromDay(value.from);
  const to = fromDay(value.to);
  const count = applied ? [applied.q.trim(), applied.ids.length, applied.from || applied.to].filter(Boolean).length : 0;
  const changed = applied && (value.q !== applied.q || value.from !== applied.from || value.to !== applied.to ||
    value.basis !== applied.basis || JSON.stringify(value.ids) !== JSON.stringify(applied.ids));
  return (
    <SearchPanel variant="filled" columns={2} onSearch={search} onReset={onReset} labels={panelLabels}>
      <SearchField label={text.keyword.label} htmlFor={keywordId} wide>
        <Input id={keywordId} type="search" className="w-full" placeholder={text.keyword.placeholder} value={value.q} onChange={(e) => onChange({ ...value, q: e.target.value })} />
      </SearchField>
      <div ref={bar} className="relative col-span-full flex flex-wrap items-center gap-xs px-md py-xs wrap-anywhere">
        <span ref={unit} aria-hidden className="invisible absolute size-[1rem]" />
        <Button type="button" size="sm" variant="secondary" aria-expanded={expanded} aria-controls={moreId} onClick={() => setOverride(!expanded)}>
          {sample({ en: "Date and IDs", ko: "기간·번호" })}<Chevron aria-hidden />
        </Button>
        {applied && <span role="status" className="text-fg-subtle">
          {sample({ en: `${count} ${count === 1 ? "filter" : "filters"} applied`, ko: `조건 ${count}개 적용` })}
          {changed && sample({ en: " · Unapplied changes", ko: " · 변경 사항 미적용" })}
        </span>}
      </div>
      <div ref={more} id={moreId} hidden={!expanded} className={expanded ? "contents" : undefined}>
        <SearchField label={text.period}>
          <DateRangePicker
            aria-label={text.period}
            className="w-full max-w-(--container-sm)"
            value={from && to ? { from, to } : null}
            onChange={(range) => onChange({ ...value, from: range ? toDay(range.from) : "", to: range ? toDay(range.to) : "" })}
            presets="default"
            basis={bases.length > 1 ? { options: bases, value: value.basis, onChange: (basis) => onChange({ ...value, basis }) } : undefined}
            locale={sample({ en: undefined, ko })}
            labels={rangeLabels}
          />
        </SearchField>
        <SearchField label={text.ids.label}>
          <MultiValueInput ref={idsRef} value={value.ids} onChange={(ids) => onChange({ ...value, ids })} placeholder={text.ids.placeholder} max={maxIds} labels={valueLabels} />
        </SearchField>
      </div>
    </SearchPanel>
  );
}

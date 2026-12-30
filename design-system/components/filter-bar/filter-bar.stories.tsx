import { SearchField } from "@/components/ui/filter-bar-search";
import * as React from "react";
import { Field, FieldControl, FieldLabel } from "@/components/ui/field";
import { FilterBar } from "@/components/ui/filter-bar";
import { sample } from "@/lib/sample";

export default { title: "Forms/Filter bar", component: FilterBar };

const label = () => sample({ en: "Filter results", ko: "결과 필터" });
const name = () => sample({ en: "Keyword", ko: "검색어" });
const first = () => sample({ en: "Pencil", ko: "연필" });
const next = () => sample({ en: "Brush", ko: "붓" });
const labels = () => ({
  ...sample({
    en: { applied: "Applied filters", apply: "Apply", applying: "Applying…", reset: "Reset", dirty: "Changes have not been applied." },
    ko: { applied: "적용한 조건", apply: "적용", applying: "적용 중…", reset: "초기화", dirty: "수정한 조건을 아직 적용하지 않았어요." },
  }),
  clear: (value: string) => sample({ en: "Remove " + value, ko: value + " 삭제" }),
});

function Example({ pending, failOnce, label, compact }: { compact?: boolean; pending?: boolean; failOnce?: boolean; label: string }) {
  const [applied, setApplied] = React.useState(first);
  const [draft, setDraft] = React.useState(first);
  const [failed, setFailed] = React.useState(false);
  const attempts = React.useRef(0);
  function reset() {
    setApplied("");
    setDraft("");
    setFailed(false);
  }
  return (
    <FilterBar label={label} direction={compact ? "column" : "row"} growFields={!compact}
      classNames={compact ? { row: "items-center", actions: "justify-center" } : undefined}
      applied={applied ? [{ id: "keyword", label: applied }] : []}
      dirty={draft !== applied} pending={pending} labels={labels()}
      error={failed ? sample({ en: "Couldn’t load results. Apply again to retry.", ko: "결과를 불러오지 못했어요. 다시 적용해 주세요." }) : undefined}
      onApply={() => {
        if (failOnce && ++attempts.current === 1) return setFailed(true);
        setApplied(draft);
        setFailed(false);
      }} onReset={reset} onRemove={reset}>
      <Field><FieldLabel>{name()}</FieldLabel>
        <FieldControl value={draft} onValueChange={setDraft} />
      </Field>
    </FilterBar>
  );
}

export const Default = {
  keyboardFlow: () => [
    { press: "Tab" }, { expectFocus: { role: "textbox", name: name() } },
    { press: "Tab" }, { expectFocus: { role: "button", name: labels().reset } },
    { press: "Tab" }, { expectFocus: { role: "button", name: labels().apply } },
    { press: "Tab" }, { expectFocus: { role: "button", name: labels().clear(first()) } },
    { press: "Enter" }, { expectFocus: { role: "button", name: labels().apply } },
  ],
  args: { label: label(), pending: false },
  tags: ["narrow", "reflow", "density-aware"],
  render: (args: { label: string; pending: boolean }) => <Example {...args} />,
};

export const Retry = {
  tags: ["narrow", "reflow"],
  render: () => <Example label={label()} failOnce />,
  flow: () => [
    { fill: { label: name(), value: next() } }, { press: "Enter" },
    { waitFor: { role: "alert", name: "" } }, { click: { role: "button", name: labels().apply } },
    { waitFor: { role: "button", name: labels().clear(next()) } },
  ],
};

export const Pending = {
  render: () => <Example label={label()} pending />,
};

export const CenteredSearch = {
  tags: ["narrow", "reflow"],
  render: () => <Example compact label={label()} />,
};

function LiveSearch() {
  const [value, setValue] = React.useState("");
  const items = [first(), next()].filter(item => item.toLowerCase().includes(value.toLowerCase()));
  return <div className="flex flex-col gap-md">
    <FilterBar label={label()} growFields={false}>
      <input type="search" aria-label={name()} placeholder={name()} value={value} onChange={e => setValue(e.target.value)}
        className="w-full max-w-[15rem] rounded-md border border-line bg-surface p-xs" />
    </FilterBar>
    <output>{items.join(" · ") || sample({ en: "No matches", ko: "일치하는 항목이 없어요" })}</output>
  </div>;
}

export const Immediate = { tags: ["reflow"], render: () => <LiveSearch /> };

function CompactField() {
  const [query, setQuery] = React.useState("");
  const label = sample({ en: "Search", ko: "검색" });
  return <SearchField label={label} trigger={label} value={query} onValueChange={setQuery}
    clearLabel={sample({ en: "Clear", ko: "지우기" })} />;
}

export const CompactSearch = { render: () => <CompactField /> };

import * as React from "react";
import { Button } from "@/components/ui/button";
import { CheckboxGroup, CheckboxGroupItem } from "@/components/ui/checkbox-group";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { MultiValueInput, SearchField, SearchPanel } from "@/components/ui/search-panel";
import { sample } from "@/lib/sample";

export default { title: "Forms/Search Panel", component: SearchPanel };

// English too, not only Korean: under `lang:pseudo` the English is what gets pseudo-translated.
const panelLabels = () => sample({ en: { title: "Search filters", search: "Search", reset: "Reset" }, ko: { title: "검색 조건", search: "검색", reset: "초기화" } });
const valueLabels = () =>
  sample({
    en: {
      hint: "Separate values with commas, spaces or line breaks",
      count: (count: number, duplicates: number) =>
        `${count} ${count === 1 ? "value" : "values"}${duplicates ? `, ${duplicates} ${duplicates === 1 ? "duplicate" : "duplicates"} left out` : ""}`,
      tooMany: (count: number, max: number) => `${count} values entered. Search up to ${max} at a time`,
    },
    ko: {
      hint: "쉼표, 띄어쓰기, 줄바꿈으로 나눠 입력해요",
      count: (count: number, duplicates: number) => `${count}개 입력${duplicates ? ` · 중복 ${duplicates}개 제외` : ""}`,
      tooMany: (count: number, max: number) => `${count}개를 입력했어요. 한 번에 ${max}개까지 검색할 수 있어요`,
    },
  });

type DateEndpoint = React.ComponentProps<typeof Input> & { "aria-label": string };

function DatePair({ start, end }: { start: DateEndpoint; end: DateEndpoint }) {
  return (
    <div className="@container/dates min-w-0 w-[22rem]">
      <div className="grid grid-cols-1 items-center gap-xs @[22rem]/dates:grid-cols-[1fr_auto_1fr]">
        <label className="grid min-w-0 gap-2xs">
          <span aria-hidden className="text-label-sm text-fg-subtle @[22rem]/dates:hidden">{start["aria-label"]}</span>
          <Input type="date" {...start} />
        </label>
        <span aria-hidden className="hidden text-fg-subtle @[22rem]/dates:block">~</span>
        <label className="grid min-w-0 gap-2xs">
          <span aria-hidden className="text-label-sm text-fg-subtle @[22rem]/dates:hidden">{end["aria-label"]}</span>
          <Input type="date" {...end} />
        </label>
      </div>
    </div>
  );
}

/* Search tasks by date, ID, status and keyword. */

const TODAY = "2026-12-09";
const daysBefore = (days: number) => {
  const d = new Date(`${TODAY}T00:00:00`);
  d.setDate(d.getDate() - days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

interface TaskConditions {
  basis: string;
  from: string;
  to: string;
  ids: string[];
  statuses: string[];
  keywordType: string;
  keyword: string;
}

const initialConditions: TaskConditions = { basis: "created", from: daysBefore(7), to: TODAY, ids: [], statuses: ["todo", "active"], keywordType: "assignee", keyword: "" };

const statuses = () => [
  { value: "todo", label: sample({ en: "To do", ko: "할 일" }) },
  { value: "active", label: sample({ en: "In progress", ko: "진행 중" }) },
  { value: "review", label: sample({ en: "In review", ko: "검토 중" }) },
  { value: "done", label: sample({ en: "Done", ko: "완료" }) },
  { value: "hold", label: sample({ en: "On hold", ko: "보류" }) },
];

const presets = () => [
  { days: 0, label: sample({ en: "Today", ko: "오늘" }) },
  { days: 7, label: sample({ en: "7 days", ko: "7일" }) },
  { days: 30, label: sample({ en: "30 days", ko: "30일" }) },
  { days: 90, label: sample({ en: "90 days", ko: "90일" }) },
];

/** The page that holds the conditions: the panel shows them, Search hands them to whatever loads the list. */
function TaskSearch({ variant, start = initialConditions, collapsible, defaultOpen, columns }: { variant?: "outlined" | "filled"; start?: Partial<TaskConditions>; collapsible?: boolean; defaultOpen?: boolean; columns?: 1 | 2 }) {
  const [c, setC] = React.useState<TaskConditions>({ ...initialConditions, ...start });
  const [searched, setSearched] = React.useState<TaskConditions | null>(null);
  const set = <K extends keyof TaskConditions>(key: K, value: TaskConditions[K]) => setC((prev) => ({ ...prev, [key]: value }));
  return (
    <div className="flex flex-col gap-sm">
      <SearchPanel
        variant={variant}
        labels={panelLabels()}
        columns={columns}
        collapsible={collapsible}
        defaultOpen={defaultOpen}
        onSearch={() => setSearched(c)}
        onReset={() => setC(initialConditions)}
      >
        <SearchField label={sample({ en: "Period", ko: "기간" })}>
          <div className="w-[8rem] @max-[24rem]/search-panel:w-full">
            <NativeSelect aria-label={sample({ en: "Date to search by", ko: "기간 기준" })} value={c.basis} onChange={(e) => set("basis", e.target.value)}>
              <option value="created">{sample({ en: "Created", ko: "생성일" })}</option>
              <option value="updated">{sample({ en: "Updated", ko: "수정일" })}</option>
              <option value="due">{sample({ en: "Due", ko: "마감일" })}</option>
            </NativeSelect>
          </div>
          <DatePair
            start={{ "aria-label": sample({ en: "From", ko: "시작일" }), value: c.from, max: c.to, onChange: (e) => set("from", e.target.value) }}
            end={{ "aria-label": sample({ en: "To", ko: "종료일" }), value: c.to, min: c.from, onChange: (e) => set("to", e.target.value) }}
          />
          <div className="grid w-full grid-cols-2 gap-2xs @[18rem]/search-panel:flex @[18rem]/search-panel:w-auto @[18rem]/search-panel:flex-wrap">
            {presets().map((p) => (
              <Button key={p.days} type="button" variant="secondary" size="sm" onClick={() => setC((prev) => ({ ...prev, from: daysBefore(p.days), to: TODAY }))}>
                {p.label}
              </Button>
            ))}
          </div>
        </SearchField>
        <SearchField label={sample({ en: "Task IDs", ko: "작업 ID" })}>
          <MultiValueInput
            value={c.ids}
            onChange={(ids) => set("ids", ids)}
            max={100}
            placeholder={sample({ en: "Paste task IDs here", ko: "작업 ID를 붙여 넣어 주세요" })}
            labels={valueLabels()}
          />
        </SearchField>
        <SearchField label={sample({ en: "Task status", ko: "작업 상태" })}>
          <CheckboxGroup
            aria-label={sample({ en: "Task status", ko: "작업 상태" })}
            value={c.statuses}
            onValueChange={(value) => set("statuses", value)}
          >
            {statuses().map((s) => (
              <CheckboxGroupItem key={s.value} value={s.value}>
                {s.label}
              </CheckboxGroupItem>
            ))}
          </CheckboxGroup>
        </SearchField>
        <SearchField label={sample({ en: "Keyword", ko: "검색어" })}>
          <div className="w-[9rem] @max-[24rem]/search-panel:w-full">
            <NativeSelect aria-label={sample({ en: "Search in", ko: "검색 항목" })} value={c.keywordType} onChange={(e) => set("keywordType", e.target.value)}>
              <option value="assignee">{sample({ en: "Assignee", ko: "담당자" })}</option>
              <option value="title">{sample({ en: "Title", ko: "제목" })}</option>
              <option value="project">{sample({ en: "Project", ko: "프로젝트" })}</option>
            </NativeSelect>
          </div>
          <div className="min-w-[min(12rem,100%)] flex-1">
            <Input aria-label={sample({ en: "Keyword", ko: "검색어" })} value={c.keyword} onChange={(e) => set("keyword", e.target.value)} />
          </div>
        </SearchField>
      </SearchPanel>
      {searched && (
        <p role="status" className="min-w-0 text-body-sm wrap-anywhere text-fg-subtle">
          {sample({
            en: `Searched ${searched.from} to ${searched.to} · Task IDs (${searched.ids.length}) · Statuses (${searched.statuses.length})`,
            ko: `${searched.from} ~ ${searched.to}, 작업 ID ${searched.ids.length}개, 상태 ${searched.statuses.length}개로 검색했어요`,
          })}
        </p>
      )}
    </div>
  );
}

const pasted = ["T-142", "T-143", "T-157", "T-157", "T-204"].join("\n");

/** Task filters with a label column beside the conditions, Search and Reset under them. One column at 360px. */
export const Default = {
  tags: ["reflow"],
  args: { columns: 1, collapsible: false },
  argTypes: { columns: { options: [1, 2] } },
  render: (args: { columns: 1 | 2; collapsible: boolean }) => <TaskSearch {...args} />,
};

/** A header toggle shows and hides the conditions, so the list gets the room. */
export const Filled = { tags: ["reflow"], render: () => <TaskSearch variant="filled" collapsible /> };
export const Collapsible = { tags: ["reflow"], render: () => <TaskSearch collapsible /> };

/** Collapsed: only the header shows; the toggle says it is collapsed (`aria-expanded`). */
export const Collapsed = {
  keyboardFlow: () => {
    const toggle = { role: "button", name: panelLabels().title };
    return [
      { press: "Tab" }, { expectFocus: { ...toggle, expanded: false } },
      { press: "Enter" }, { expectFocus: { ...toggle, expanded: true } },
      { press: "Enter" }, { expectFocus: { ...toggle, expanded: false } },
    ];
  },
  render: () => <TaskSearch collapsible defaultOpen={false} />,
};

/** Task IDs already entered, one per line: the input says how many it read. */
export const ValuesRead = {
  render: () => <TaskSearch start={{ ids: ["T-142", "T-143", "T-157", "T-204"] }} />,
};

/** A column pasted from a spreadsheet with one ID repeated: the input reads four and says it left the repeat out. */
export const Pasted = {
  render: () => <TaskSearch />,
  flow: () => [{ fill: { label: sample({ en: "Task IDs", ko: "작업 ID" }), value: pasted } }],
};

/** More values than one search takes: the count turns into an error that says the limit. */
export const TooMany = {
  render: () => <TaskSearch start={{ ids: Array.from({ length: 120 }, (_, i) => `T-${i + 101}`) }} />,
};

/** After Search: the page received the conditions and says what it searched. */
export const Searched = {
  render: () => <TaskSearch start={{ ids: ["T-142", "T-143"] }} />,
  flow: () => [{ click: { role: "button", name: sample({ en: "Search", ko: "검색" }) } }],
};

/** Reset puts every condition back to the page's defaults. */
export const ResetAfterChanges = {
  render: () => <TaskSearch start={{ ids: ["T-142"], statuses: ["hold"], keyword: sample({ en: "Olivia", ko: "김하늘" }) }} />,
  flow: () => [{ click: { role: "button", name: sample({ en: "Reset", ko: "초기화" }) } }],
};

/* A global support desk with two fields per row on wide screens. */

function TicketSearch() {
  const [ids, setIds] = React.useState<string[]>([]);
  const [priorities, setPriorities] = React.useState<string[]>(["urgent", "high"]);
  const [assignee, setAssignee] = React.useState("anyone");
  const [from, setFrom] = React.useState(daysBefore(30));
  const [to, setTo] = React.useState(TODAY);
  const reset = () => {
    setIds([]);
    setPriorities(["urgent", "high"]);
    setAssignee("anyone");
    setFrom(daysBefore(30));
    setTo(TODAY);
  };
  return (
    <SearchPanel columns={2} labels={sample({ en: { title: "Ticket filters", search: "Search", reset: "Reset" }, ko: { title: "티켓 검색 조건", search: "검색", reset: "초기화" } })} onReset={reset}>
      <SearchField label={sample({ en: "Created", ko: "접수일" })}>
        <DatePair
          start={{ "aria-label": sample({ en: "Created from", ko: "접수 시작일" }), value: from, onChange: (e) => setFrom(e.target.value) }}
          end={{ "aria-label": sample({ en: "Created to", ko: "접수 종료일" }), value: to, onChange: (e) => setTo(e.target.value) }}
        />
      </SearchField>
      <SearchField label={sample({ en: "Assignee", ko: "담당자" })} htmlFor="ticket-assignee">
        <div className="w-full max-w-[16rem]">
          <NativeSelect id="ticket-assignee" value={assignee} onChange={(e) => setAssignee(e.target.value)}>
            <option value="anyone">{sample({ en: "Anyone", ko: "전체" })}</option>
            <option value="me">{sample({ en: "Assigned to me", ko: "나에게 배정" })}</option>
            <option value="none">{sample({ en: "Unassigned", ko: "미배정" })}</option>
          </NativeSelect>
        </div>
      </SearchField>
      <SearchField label={sample({ en: "Priority", ko: "우선순위" })}>
        <CheckboxGroup aria-label={sample({ en: "Priority", ko: "우선순위" })} value={priorities} onValueChange={setPriorities}>
          <CheckboxGroupItem value="urgent">{sample({ en: "Urgent", ko: "긴급" })}</CheckboxGroupItem>
          <CheckboxGroupItem value="high">{sample({ en: "High", ko: "높음" })}</CheckboxGroupItem>
          <CheckboxGroupItem value="normal">{sample({ en: "Normal", ko: "보통" })}</CheckboxGroupItem>
          <CheckboxGroupItem value="low">{sample({ en: "Low", ko: "낮음" })}</CheckboxGroupItem>
        </CheckboxGroup>
      </SearchField>
      <SearchField label={sample({ en: "Requester email", ko: "요청자 이메일" })} htmlFor="ticket-email">
        <div className="w-full max-w-[20rem]">
          <Input id="ticket-email" type="email" />
        </div>
      </SearchField>
      <SearchField label={sample({ en: "Ticket IDs", ko: "티켓 번호" })} wide>
        <MultiValueInput value={ids} onChange={setIds} max={200} rows={2} labels={valueLabels()} />
      </SearchField>
    </SearchPanel>
  );
}

/** Two fields per row from `lg` up, for a panel with many short conditions; a long one takes the whole row with `wide`. */
export const TwoColumns = { render: () => <TicketSearch /> };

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

/* A Korean seller center's order list: period, many order numbers at once, statuses and a keyword. */

const TODAY = "2026-12-09";
const daysBefore = (days: number) => {
  const d = new Date(`${TODAY}T00:00:00`);
  d.setDate(d.getDate() - days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

interface OrderConditions {
  basis: string;
  from: string;
  to: string;
  ids: string[];
  statuses: string[];
  keywordType: string;
  keyword: string;
}

const initialConditions: OrderConditions = { basis: "ordered", from: daysBefore(7), to: TODAY, ids: [], statuses: ["paid", "preparing"], keywordType: "buyer", keyword: "" };

const statuses = () => [
  { value: "paid", label: sample({ en: "Paid", ko: "결제 완료" }) },
  { value: "preparing", label: sample({ en: "Preparing", ko: "배송 준비" }) },
  { value: "shipping", label: sample({ en: "Shipping", ko: "배송 중" }) },
  { value: "delivered", label: sample({ en: "Delivered", ko: "배송 완료" }) },
  { value: "canceled", label: sample({ en: "Canceled", ko: "취소" }) },
];

const presets = () => [
  { days: 0, label: sample({ en: "Today", ko: "오늘" }) },
  { days: 7, label: sample({ en: "7 days", ko: "7일" }) },
  { days: 30, label: sample({ en: "30 days", ko: "30일" }) },
  { days: 90, label: sample({ en: "90 days", ko: "90일" }) },
];

/** The page that holds the conditions: the panel shows them, Search hands them to whatever loads the list. */
function OrderSearch({ start = initialConditions, collapsible, defaultOpen }: { start?: Partial<OrderConditions>; collapsible?: boolean; defaultOpen?: boolean }) {
  const [c, setC] = React.useState<OrderConditions>({ ...initialConditions, ...start });
  const [searched, setSearched] = React.useState<OrderConditions | null>(null);
  const set = <K extends keyof OrderConditions>(key: K, value: OrderConditions[K]) => setC((prev) => ({ ...prev, [key]: value }));
  return (
    <div className="flex flex-col gap-sm">
      <SearchPanel
        labels={panelLabels()}
        collapsible={collapsible}
        defaultOpen={defaultOpen}
        onSearch={() => setSearched(c)}
        onReset={() => setC(initialConditions)}
      >
        <SearchField label={sample({ en: "Period", ko: "기간" })}>
          <div className="w-[8rem]">
            <NativeSelect aria-label={sample({ en: "Date to search by", ko: "기간 기준" })} value={c.basis} onChange={(e) => set("basis", e.target.value)}>
              <option value="ordered">{sample({ en: "Ordered", ko: "주문일" })}</option>
              <option value="paid">{sample({ en: "Paid", ko: "결제일" })}</option>
              <option value="shipped">{sample({ en: "Shipped", ko: "발송일" })}</option>
            </NativeSelect>
          </div>
          <div className="flex flex-wrap items-center gap-xs">
            <div className="w-[10rem]">
              <Input type="date" aria-label={sample({ en: "From", ko: "시작일" })} value={c.from} max={c.to} onChange={(e) => set("from", e.target.value)} />
            </div>
            <span aria-hidden className="text-fg-subtle">
              ~
            </span>
            <div className="w-[10rem]">
              <Input type="date" aria-label={sample({ en: "To", ko: "종료일" })} value={c.to} min={c.from} onChange={(e) => set("to", e.target.value)} />
            </div>
          </div>
          <div className="flex flex-wrap gap-2xs">
            {presets().map((p) => (
              <Button key={p.days} type="button" variant="secondary" size="sm" onClick={() => setC((prev) => ({ ...prev, from: daysBefore(p.days), to: TODAY }))}>
                {p.label}
              </Button>
            ))}
          </div>
        </SearchField>
        <SearchField label={sample({ en: "Order numbers", ko: "주문번호" })}>
          <MultiValueInput
            value={c.ids}
            onChange={(ids) => set("ids", ids)}
            max={100}
            placeholder={sample({ en: "Paste order numbers from a spreadsheet", ko: "엑셀에서 주문번호를 붙여 넣어요" })}
            labels={valueLabels()}
          />
        </SearchField>
        <SearchField label={sample({ en: "Order status", ko: "주문 상태" })}>
          <CheckboxGroup
            aria-label={sample({ en: "Order status", ko: "주문 상태" })}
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
          <div className="w-[9rem]">
            <NativeSelect aria-label={sample({ en: "Search in", ko: "검색 항목" })} value={c.keywordType} onChange={(e) => set("keywordType", e.target.value)}>
              <option value="buyer">{sample({ en: "Buyer name", ko: "구매자명" })}</option>
              <option value="phone">{sample({ en: "Buyer phone", ko: "구매자 연락처" })}</option>
              <option value="product">{sample({ en: "Product name", ko: "상품명" })}</option>
            </NativeSelect>
          </div>
          <div className="min-w-[12rem] flex-1">
            <Input aria-label={sample({ en: "Keyword", ko: "검색어" })} value={c.keyword} onChange={(e) => set("keyword", e.target.value)} />
          </div>
        </SearchField>
      </SearchPanel>
      {searched && (
        <p role="status" className="text-body-sm text-fg-subtle">
          {sample({
            en: `Searched ${searched.from} to ${searched.to}, ${searched.ids.length} order numbers, ${searched.statuses.length} statuses`,
            ko: `${searched.from}~${searched.to}, 주문번호 ${searched.ids.length}개, 상태 ${searched.statuses.length}개로 검색했어요`,
          })}
        </p>
      )}
    </div>
  );
}

const pasted = ["2026120900012", "2026120900013", "2026120800157", "2026120800157", "2026120711904"].join("\n");

/** The Korean seller center's panel: a label column beside the conditions, Search and Reset under them. One column at 360px. */
export const Default = { render: () => <OrderSearch /> };

/** A header toggle shows and hides the conditions, so the list gets the room. */
export const Collapsible = { render: () => <OrderSearch collapsible /> };

/** Collapsed: only the header shows; the toggle says it is collapsed (`aria-expanded`). */
export const Collapsed = { render: () => <OrderSearch collapsible defaultOpen={false} /> };

/** Order numbers already entered, one per line: the input says how many it read. */
export const ValuesRead = {
  render: () => <OrderSearch start={{ ids: ["2026120900012", "2026120900013", "2026120800157", "2026120711904"] }} />,
};

/** A column pasted from a spreadsheet with one number repeated: the input reads four and says it left the repeat out. */
export const Pasted = {
  render: () => <OrderSearch />,
  flow: () => [{ fill: { label: sample({ en: "Order numbers", ko: "주문번호" }), value: pasted } }],
};

/** More values than one search takes: the count turns into an error that says the limit. */
export const TooMany = {
  render: () => <OrderSearch start={{ ids: Array.from({ length: 120 }, (_, i) => `20261209${String(i + 1).padStart(5, "0")}`) }} />,
};

/** After Search: the page received the conditions and says what it searched. */
export const Searched = {
  render: () => <OrderSearch start={{ ids: ["2026120900012", "2026120900013"] }} />,
  flow: () => [{ click: { role: "button", name: sample({ en: "Search", ko: "검색" }) } }],
};

/** Reset puts every condition back to the page's defaults. */
export const ResetAfterChanges = {
  render: () => <OrderSearch start={{ ids: ["2026120900012"], statuses: ["canceled"], keyword: sample({ en: "Olivia", ko: "김하늘" }) }} />,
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
        <div className="w-[10rem]">
          <Input type="date" aria-label={sample({ en: "Created from", ko: "접수 시작일" })} value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <span aria-hidden className="text-fg-subtle">
          ~
        </span>
        <div className="w-[10rem]">
          <Input type="date" aria-label={sample({ en: "Created to", ko: "접수 종료일" })} value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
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

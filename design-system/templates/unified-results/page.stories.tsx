import { useState } from "react";
import { sample } from "@/lib/sample";
import { content } from "./content";
import { SearchResultsPage } from "./page";

export default { title: "Templates/Search results", component: SearchResultsPage, args: { content } };
function RetryExample() {
  const [failed, setFailed] = useState(true);
  return <SearchResultsPage status={failed ? "error" : "ready"} onRetry={() => setFailed(false)} />;
}

export const Default = {};
export const Loading = { args: { status: "loading" } };
export const ErrorRetry = { render: () => <RetryExample /> };
export const Recovered = { ...ErrorRetry, flow: () => [{ click: { role: "button", name: sample({ en: "Try again", ko: "다시 시도" }) } }] };
export const EmptyFirstUse = { args: { content: { ...content, records: [] } } };
export const NoResults = {
  flow: () => [{ fill: { label: content.searchLabel || content.placeholder, value: sample({ en: "Unpublished", ko: "미공개" }) } }],
};
const [first, ...rest] = content.records;
const other = content.kinds.find(k => k.id !== first?.kind);
export const EmptyType = first && other ? {
  args: { content: { ...content, records: [first] } },
  flow: () => [{ click: { role: "button", name: `${other.label} 0` } }],
} : {};
export const LongText = first ? {
  args: { content: { ...content, records: [{ ...first, title: first.title.repeat(8), path: first.path.repeat(4) }, ...rest] } },
} : {};
